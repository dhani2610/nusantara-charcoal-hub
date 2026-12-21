import hashlib
import hmac
import html
import io
import os
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import Iterable, Optional

import jwt
from fastapi import Depends, HTTPException, UploadFile, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from PIL import Image, UnidentifiedImageError
from sqlalchemy.orm import Session

from .config import (
    ACCESS_TOKEN_EXPIRE_MINUTES,
    ALGORITHM,
    MAX_DOC_SIZE_BYTES,
    MAX_IMAGE_SIZE_BYTES,
    MAX_VIDEO_SIZE_BYTES,
    SECRET_KEY,
    UPLOAD_DIR,
)
from .database import get_db

security_scheme = HTTPBearer(auto_error=False)

# ---------------------------------------------------------------------------
# Password Hashing (PBKDF2-HMAC-SHA256)
# ---------------------------------------------------------------------------

PBKDF2_ITERATIONS = 260_000


def hash_password(password: str) -> str:
    salt = secrets.token_bytes(16)
    dk = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, PBKDF2_ITERATIONS)
    return f"pbkdf2_sha256${PBKDF2_ITERATIONS}${salt.hex()}${dk.hex()}"


def verify_password(password: str, stored_hash: str) -> bool:
    try:
        algo, iter_str, salt_hex, dk_hex = stored_hash.split("$")
        if algo != "pbkdf2_sha256":
            return False
        iterations = int(iter_str)
        salt = bytes.fromhex(salt_hex)
        expected = bytes.fromhex(dk_hex)
        actual = hashlib.pbkdf2_hmac("sha256", password.encode("utf-8"), salt, iterations)
        return hmac.compare_digest(actual, expected)
    except Exception:
        return False


# ---------------------------------------------------------------------------
# JWT Tokens
# ---------------------------------------------------------------------------

def create_access_token(data: dict, expires_delta: Optional[timedelta] = None) -> str:
    to_encode = data.copy()
    expire = datetime.now(timezone.utc) + (
        expires_delta or timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
    )
    to_encode.update({"exp": expire, "iat": datetime.now(timezone.utc)})
    return jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)


def decode_access_token(token: str) -> dict:
    try:
        return jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
    except jwt.ExpiredSignatureError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Sesi login telah berakhir. Silakan login kembali.",
        )
    except jwt.InvalidTokenError:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token autentikasi tidak valid.",
        )


# ---------------------------------------------------------------------------
# Input Sanitization (XSS, HTML Injection, Control Chars, URL Validation)
# ---------------------------------------------------------------------------

_SCRIPT_STYLE_RE = re.compile(r"(?is)<(script|style|iframe|object|embed)[^>]*>.*?</\1>")
_HTML_TAG_RE = re.compile(r"(?s)<[^>]*>")
_CONTROL_CHAR_RE = re.compile(r"[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]")
_HEX_COLOR_RE = re.compile(r"^#[0-9a-fA-F]{6}$")
_SAFE_URL_RE = re.compile(r"^(https?://|/)", re.IGNORECASE)


def sanitize_text(value: Optional[str], max_length: int = 5000) -> Optional[str]:
    if value is None:
        return None
    text = str(value)
    text = _CONTROL_CHAR_RE.sub("", text)
    text = _SCRIPT_STYLE_RE.sub("", text)
    text = _HTML_TAG_RE.sub("", text)
    text = html.unescape(text)
    # Remove any leftover angle brackets to prevent tag reconstruction
    text = text.replace("<", "").replace(">", "")
    text = text.strip()
    if len(text) > max_length:
        text = text[:max_length]
    return text


def sanitize_url(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    url = sanitize_text(value, max_length=1000)
    if not url:
        return ""
    lower = url.lower().strip()
    if lower.startswith(("javascript:", "data:", "vbscript:", "file:")):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="URL tidak diizinkan karena alasan keamanan.",
        )
    if not _SAFE_URL_RE.match(url):
        # Allow bare domain or relative path only if prefixed safely
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="URL harus dimulai dengan http://, https://, atau /",
        )
    return url


def sanitize_hex_color(value: Optional[str], default: str = "#059669") -> str:
    if not value:
        return default
    cleaned = value.strip()
    if _HEX_COLOR_RE.match(cleaned):
        return cleaned.lower()
    raise HTTPException(
        status_code=status.HTTP_400_BAD_REQUEST,
        detail="Format warna harus hex 6 digit, contoh: #059669",
    )


def sanitize_phone(value: Optional[str]) -> Optional[str]:
    if value is None:
        return None
    cleaned = re.sub(r"[^\d+]", "", str(value).strip())
    if cleaned.startswith("+"):
        cleaned = "+" + cleaned[1:].replace("+", "")
    return cleaned[:25]


# ---------------------------------------------------------------------------
# Secure File Upload Validation & Re-encoding
# ---------------------------------------------------------------------------

ALLOWED_IMAGE_EXTS = {".jpg", ".jpeg", ".png", ".webp"}
ALLOWED_VIDEO_EXTS = {".mp4", ".webm"}
ALLOWED_DOC_EXTS = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}


def _detect_magic_type(header: bytes) -> Optional[str]:
    if header.startswith(b"\xff\xd8\xff"):
        return "jpeg"
    if header.startswith(b"\x89PNG\r\n\x1a\n"):
        return "png"
    if header.startswith(b"RIFF") and len(header) >= 12 and header[8:12] == b"WEBP":
        return "webp"
    if header.startswith(b"%PDF-"):
        return "pdf"
    if len(header) >= 12 and header[4:8] == b"ftyp":
        return "mp4"
    if header.startswith(b"\x1a\x45\xdf\xa3"):
        return "webm"
    return None


async def save_uploaded_file(
    upload: UploadFile,
    category: str = "image",
    subdir: str = "general",
) -> str:
    """
    Securely validates extension, magic bytes, file size, re-encodes images
    to strip EXIF/polyglot payloads, and stores under a randomized UUID name.
    Returns the public relative URL path (e.g., /uploads/products/<uuid>.webp).
    """
    if not upload.filename:
        raise HTTPException(status_code=400, detail="Nama file tidak valid.")

    # Prevent path traversal in original filename
    orig_name = Path(upload.filename).name
    ext = Path(orig_name).suffix.lower()

    if category == "image":
        allowed_exts = ALLOWED_IMAGE_EXTS
        max_size = MAX_IMAGE_SIZE_BYTES
    elif category == "video":
        allowed_exts = ALLOWED_VIDEO_EXTS
        max_size = MAX_VIDEO_SIZE_BYTES
    elif category == "document":
        allowed_exts = ALLOWED_DOC_EXTS
        max_size = MAX_DOC_SIZE_BYTES
    else:
        raise HTTPException(status_code=400, detail="Kategori upload tidak valid.")

    if ext not in allowed_exts:
        raise HTTPException(
            status_code=400,
            detail=f"Format file {ext or '(tanpa ekstensi)'} tidak diizinkan. Diizinkan: {', '.join(sorted(allowed_exts))}",
        )

    # Read content with strict size cap
    chunks = []
    total = 0
    while True:
        chunk = await upload.read(64 * 1024)
        if not chunk:
            break
        total += len(chunk)
        if total > max_size:
            raise HTTPException(
                status_code=413,
                detail=f"Ukuran file melebihi batas maksimal ({max_size // (1024 * 1024)} MB).",
            )
        chunks.append(chunk)

    data = b"".join(chunks)
    if not data:
        raise HTTPException(status_code=400, detail="File kosong.")

    magic = _detect_magic_type(data[:32])
    safe_subdir = re.sub(r"[^a-zA-Z0-9_-]", "", subdir) or "general"
    target_dir = UPLOAD_DIR / safe_subdir
    target_dir.mkdir(parents=True, exist_ok=True)

    file_id = uuid.uuid4().hex

    if magic in ("jpeg", "png", "webp") and (category in ("image", "document")):
        # Verify & re-encode image via Pillow to strip EXIF & malicious trailing bytes
        try:
            img = Image.open(io.BytesIO(data))
            img.verify()
            img = Image.open(io.BytesIO(data))
            # Prevent decompression bombs (limit max pixels)
            if img.width * img.height > 25_000_000:
                raise HTTPException(status_code=400, detail="Resolusi gambar terlalu besar.")
            out_ext = ".png" if magic == "png" else (".webp" if magic == "webp" else ".jpg")
            out_path = target_dir / f"{file_id}{out_ext}"
            if out_ext == ".jpg":
                if img.mode in ("RGBA", "P"):
                    img = img.convert("RGB")
                img.save(out_path, format="JPEG", quality=88, optimize=True)
            elif out_ext == ".png":
                img.save(out_path, format="PNG", optimize=True)
            else:
                img.save(out_path, format="WEBP", quality=88)
            return f"/uploads/{safe_subdir}/{out_path.name}"
        except HTTPException:
            raise
        except (UnidentifiedImageError, Exception):
            raise HTTPException(
                status_code=400,
                detail="File gambar rusak atau tidak valid.",
            )

    if category == "video" and magic in ("mp4", "webm"):
        out_ext = ".mp4" if magic == "mp4" else ".webm"
        out_path = target_dir / f"{file_id}{out_ext}"
        with open(out_path, "wb") as f:
            f.write(data)
        return f"/uploads/{safe_subdir}/{out_path.name}"

    if category == "document" and magic == "pdf":
        out_path = target_dir / f"{file_id}.pdf"
        with open(out_path, "wb") as f:
            f.write(data)
        return f"/uploads/{safe_subdir}/{out_path.name}"

    raise HTTPException(
        status_code=400,
        detail="Isi file tidak sesuai dengan format yang diizinkan (validasi magic bytes gagal).",
    )


# ---------------------------------------------------------------------------
# Auth & RBAC Dependencies
# ---------------------------------------------------------------------------

def get_current_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: Session = Depends(get_db),
):
    from .models import User

    if not credentials or not credentials.credentials:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Autentikasi diperlukan.",
        )
    payload = decode_access_token(credentials.credentials)
    user_id = payload.get("sub")
    if not user_id:
        raise HTTPException(status_code=401, detail="Token tidak valid.")
    user = db.query(User).filter(User.id == int(user_id)).first()
    if not user or not user.is_active:
        raise HTTPException(status_code=401, detail="Akun tidak ditemukan atau dinonaktifkan.")
    return user


def get_optional_user(
    credentials: Optional[HTTPAuthorizationCredentials] = Depends(security_scheme),
    db: Session = Depends(get_db),
):
    from .models import User

    if not credentials or not credentials.credentials:
        return None
    try:
        payload = decode_access_token(credentials.credentials)
        user_id = payload.get("sub")
        if not user_id:
            return None
        user = db.query(User).filter(User.id == int(user_id)).first()
        return user if user and user.is_active else None
    except Exception:
        return None


def require_roles(*allowed_roles: str):
    def dependency(user=Depends(get_current_user)):
        if user.role not in allowed_roles:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Anda tidak memiliki hak akses untuk tindakan ini.",
            )
        return user

    return dependency


def log_audit(
    db: Session,
    user_id: Optional[int],
    user_name: str,
    action: str,
    entity_type: str,
    entity_id: Optional[str] = None,
    details: Optional[str] = None,
):
    from .models import AuditLog

    entry = AuditLog(
        user_id=user_id,
        user_name=sanitize_text(user_name, 150) or "System",
        action=sanitize_text(action, 100) or "",
        entity_type=sanitize_text(entity_type, 100) or "",
        entity_id=sanitize_text(str(entity_id), 100) if entity_id is not None else None,
        details=sanitize_text(details, 1000),
    )
    db.add(entry)
