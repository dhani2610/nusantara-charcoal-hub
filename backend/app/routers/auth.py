from typing import List
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import User
from ..schemas import (
    AdminCreateUserRequest,
    BuyerRegisterRequest,
    BuyerVerifyRequest,
    LoginRequest,
    UpdateProfileRequest,
    UserOut,
)
from ..security import (
    create_access_token,
    get_current_user,
    hash_password,
    log_audit,
    require_roles,
    sanitize_phone,
    sanitize_text,
    verify_password,
)

router = APIRouter(prefix="/api/auth", tags=["Auth & Users"])


@router.post("/login")
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    email = (sanitize_text(payload.email, 180) or "").lower()
    user = db.query(User).filter(User.email == email).first()
    if not user or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Email atau kata sandi salah.",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Akun Anda telah dinonaktifkan. Hubungi Super Admin.",
        )

    token = create_access_token({"sub": str(user.id), "role": user.role})
    log_audit(db, user.id, user.full_name, "LOGIN", "user", str(user.id), f"Login sebagai {user.role}")
    db.commit()

    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
    }


@router.post("/register-buyer", status_code=status.HTTP_201_CREATED)
def register_buyer(payload: BuyerRegisterRequest, db: Session = Depends(get_db)):
    email = (sanitize_text(payload.email, 180) or "").lower()
    if "@" not in email or "." not in email:
        raise HTTPException(status_code=400, detail="Format email tidak valid.")
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email sudah terdaftar.")

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=sanitize_text(payload.full_name, 150) or "",
        phone=sanitize_phone(payload.phone),
        role="buyer",
        company_name=sanitize_text(payload.company_name, 200),
        country=sanitize_text(payload.country, 100) or "Indonesia",
        address=sanitize_text(payload.address, 500),
        business_type=sanitize_text(payload.business_type, 120),
        product_needs=sanitize_text(payload.product_needs, 500),
        monthly_purchase_capacity_tons=payload.monthly_purchase_capacity_tons,
        verification_status="pending",
        is_active=True,
    )
    db.add(user)
    db.flush()
    log_audit(db, user.id, user.full_name, "REGISTER_BUYER", "user", str(user.id), f"Registrasi buyer: {user.company_name or user.full_name}")
    db.commit()
    db.refresh(user)

    token = create_access_token({"sub": str(user.id), "role": user.role})
    return {
        "access_token": token,
        "token_type": "bearer",
        "user": UserOut.model_validate(user),
        "message": "Registrasi berhasil. Akun Anda sedang menunggu verifikasi admin untuk mengikuti lelang.",
    }


@router.get("/me", response_model=UserOut)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user


@router.put("/me", response_model=UserOut)
def update_my_profile(
    payload: UpdateProfileRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if payload.full_name is not None:
        current_user.full_name = sanitize_text(payload.full_name, 150) or current_user.full_name

    if payload.email is not None:
        new_email = (sanitize_text(payload.email, 180) or "").lower()
        if "@" not in new_email or "." not in new_email:
            raise HTTPException(status_code=400, detail="Format email tidak valid.")
        if new_email != current_user.email:
            exists = db.query(User).filter(User.email == new_email, User.id != current_user.id).first()
            if exists:
                raise HTTPException(status_code=400, detail="Email sudah digunakan oleh akun lain.")
            current_user.email = new_email

    if payload.phone is not None:
        current_user.phone = sanitize_phone(payload.phone)

    if payload.new_password:
        if not payload.current_password:
            raise HTTPException(status_code=400, detail="Masukkan kata sandi saat ini untuk mengganti kata sandi.")
        if not verify_password(payload.current_password, current_user.password_hash):
            raise HTTPException(status_code=400, detail="Kata sandi saat ini salah.")
        current_user.password_hash = hash_password(payload.new_password)

    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPDATE_PROFILE",
        "user",
        str(current_user.id),
        f"Pembaruan profil/akun ({current_user.email})",
    )
    db.commit()
    db.refresh(current_user)
    return current_user


@router.get("/users", response_model=List[UserOut])
def list_users(
    role: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    query = db.query(User)
    if current_user.role == "admin_perdagangan":
        query = query.filter(User.role == "buyer")
    elif role:
        query = query.filter(User.role == sanitize_text(role, 40))
    return query.order_by(User.created_at.desc()).all()


@router.post("/admin-users", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_admin_user(
    payload: AdminCreateUserRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    email = (sanitize_text(payload.email, 180) or "").lower()
    if db.query(User).filter(User.email == email).first():
        raise HTTPException(status_code=400, detail="Email sudah digunakan.")

    user = User(
        email=email,
        password_hash=hash_password(payload.password),
        full_name=sanitize_text(payload.full_name, 150) or "",
        phone=sanitize_phone(payload.phone),
        role=payload.role,
        verification_status="verified",
        is_active=True,
    )
    db.add(user)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_USER", "user", str(user.id), f"Buat akun {user.role}: {user.email}")
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Tidak dapat menghapus akun sendiri.")
    email = user.email
    db.delete(user)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_USER", "user", str(user_id), f"Hapus user {email}")
    db.commit()
    return {"ok": True}


@router.patch("/buyers/{buyer_id}/verify", response_model=UserOut)
def verify_buyer(
    buyer_id: int,
    payload: BuyerVerifyRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    buyer = db.query(User).filter(User.id == buyer_id, User.role == "buyer").first()
    if not buyer:
        raise HTTPException(status_code=404, detail="Buyer tidak ditemukan.")
    buyer.verification_status = payload.verification_status
    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "VERIFY_BUYER",
        "user",
        str(buyer.id),
        f"Status verifikasi buyer diubah menjadi {payload.verification_status}",
    )
    db.commit()
    db.refresh(buyer)
    return buyer


@router.patch("/users/{user_id}/toggle-active", response_model=UserOut)
def toggle_user_active(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Tidak dapat menonaktifkan akun sendiri.")
    user.is_active = not user.is_active
    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "TOGGLE_USER",
        "user",
        str(user.id),
        f"Status aktif akun diubah menjadi {user.is_active}",
    )
    db.commit()
    db.refresh(user)
    return user


@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="Pengguna tidak ditemukan.")
    if user.id == current_user.id:
        raise HTTPException(status_code=400, detail="Tidak dapat menghapus akun sendiri.")
    email = user.email
    db.delete(user)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_USER", "user", str(user_id), f"Hapus user {email}")
    db.commit()
    return {"ok": True}
