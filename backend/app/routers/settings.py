from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import SiteSetting, User
from ..schemas import SiteSettingUpdate
from ..security import (
    get_current_user,
    log_audit,
    require_roles,
    sanitize_hex_color,
    sanitize_phone,
    sanitize_text,
    sanitize_url,
    save_uploaded_file,
)

router = APIRouter(prefix="/api", tags=["Site Settings & Secure Uploads"])


def _serialize_settings(s: SiteSetting) -> dict:
    return {
        "id": s.id,
        "site_name": s.site_name,
        "site_tagline": s.site_tagline,
        "logo_url": s.logo_url or "",
        "favicon_url": s.favicon_url or "",
        "hero_title": s.hero_title,
        "hero_subtitle": s.hero_subtitle,
        "hero_badge_text": s.hero_badge_text or "Platform Resmi Komunitas Arang Batok Kelapa • Indonesia",
        "section_supply_title": s.section_supply_title or "Stok Aktual Berdasarkan Wilayah",
        "section_supply_subtitle": s.section_supply_subtitle or "Pantau ketersediaan stok arang batok kelapa terverifikasi per kabupaten dan kecamatan di seluruh Indonesia.",
        "section_catalog_title": s.section_catalog_title or "Pasokan Arang Batok Kelapa Terverifikasi",
        "section_catalog_subtitle": s.section_catalog_subtitle or "Produk pilihan langsung dari jaringan pengrajin dan supplier lokal.",
        "section_auction_title": s.section_auction_title or "Penawaran Lot Arang Batok Kelapa",
        "section_auction_subtitle": s.section_auction_subtitle or "Ikuti lelang komoditas transparan dengan verifikasi langsung oleh Admin.",
        "section_about_title": s.section_about_title or "Tata Kelola Perdagangan Terpadu",
        "section_about_subtitle": s.section_about_subtitle or "Seluruh proses konsolidasi, kualitas, dan transaksi dikelola secara profesional.",
        "pillar_1_title": s.pillar_1_title or "Kendali Penuh Admin",
        "pillar_1_desc": s.pillar_1_desc or "Seluruh verifikasi stok, kualitas, negosiasi, dan transaksi dikelola transparan melalui admin resmi.",
        "pillar_2_title": s.pillar_2_title or "Konsolidasi Pasokan",
        "pillar_2_desc": s.pillar_2_desc or "Menggabungkan stok dari banyak pengrajin & supplier lokal untuk memenuhi pesanan volume besar.",
        "pillar_3_title": s.pillar_3_title or "Anti Double-Counting",
        "pillar_3_desc": s.pillar_3_desc or "Setiap batch stok memiliki riwayat kepemilikan & alokasi ketat sehingga volume selalu akurat.",
        "pillar_4_title": s.pillar_4_title or "Pemberdayaan Pengrajin",
        "pillar_4_desc": s.pillar_4_desc or "Pengrajin desa cukup fokus pada kualitas produksi; pemasaran & perdagangan ditangani terpusat.",
        "theme_preset": s.theme_preset,
        "theme_primary_color": s.theme_primary_color,
        "theme_secondary_color": s.theme_secondary_color,
        "theme_accent_color": s.theme_accent_color,
        "whatsapp_number": s.whatsapp_number,
        "whatsapp_default_message": s.whatsapp_default_message,
        "contact_email": s.contact_email,
        "contact_address": s.contact_address,
        "social_instagram": s.social_instagram or "",
        "social_facebook": s.social_facebook or "",
        "social_linkedin": s.social_linkedin or "",
        "social_youtube": s.social_youtube or "",
        "social_tiktok": s.social_tiktok or "",
        "seo_meta_title": s.seo_meta_title,
        "seo_meta_description": s.seo_meta_description,
        "seo_meta_keywords": s.seo_meta_keywords,
        "seo_og_image": s.seo_og_image or "",
        "seo_canonical_url": s.seo_canonical_url or "",
        "seo_google_verification": s.seo_google_verification or "",
        "seo_robots_index": s.seo_robots_index,
        "updated_at": s.updated_at.isoformat() if s.updated_at else None,
    }


@router.get("/settings")
def get_site_settings(db: Session = Depends(get_db)):
    setting = db.query(SiteSetting).first()
    if not setting:
        setting = SiteSetting(id=1)
        db.add(setting)
        db.commit()
        db.refresh(setting)
    return _serialize_settings(setting)


@router.put("/settings")
def update_site_settings(
    payload: SiteSettingUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin")),
):
    setting = db.query(SiteSetting).first()
    if not setting:
        setting = SiteSetting(id=1)
        db.add(setting)

    data = payload.model_dump(exclude_unset=True)

    text_fields = [
        "site_name",
        "site_tagline",
        "hero_title",
        "hero_subtitle",
        "hero_badge_text",
        "section_supply_title",
        "section_supply_subtitle",
        "section_catalog_title",
        "section_catalog_subtitle",
        "section_auction_title",
        "section_auction_subtitle",
        "section_about_title",
        "section_about_subtitle",
        "pillar_1_title",
        "pillar_1_desc",
        "pillar_2_title",
        "pillar_2_desc",
        "pillar_3_title",
        "pillar_3_desc",
        "pillar_4_title",
        "pillar_4_desc",
        "theme_preset",
        "whatsapp_default_message",
        "contact_email",
        "contact_address",
        "seo_meta_title",
        "seo_meta_description",
        "seo_meta_keywords",
        "seo_google_verification",
    ]
    for f in text_fields:
        if f in data and data[f] is not None:
            setattr(setting, f, sanitize_text(data[f], 1000))

    url_fields = [
        "logo_url",
        "favicon_url",
        "social_instagram",
        "social_facebook",
        "social_linkedin",
        "social_youtube",
        "social_tiktok",
        "seo_og_image",
        "seo_canonical_url",
    ]
    for f in url_fields:
        if f in data:
            setattr(setting, f, sanitize_url(data[f]) if data[f] else "")

    if "theme_primary_color" in data and data["theme_primary_color"]:
        setting.theme_primary_color = sanitize_hex_color(data["theme_primary_color"], "#059669")
    if "theme_secondary_color" in data and data["theme_secondary_color"]:
        setting.theme_secondary_color = sanitize_hex_color(data["theme_secondary_color"], "#047857")
    if "theme_accent_color" in data and data["theme_accent_color"]:
        setting.theme_accent_color = sanitize_hex_color(data["theme_accent_color"], "#10b981")

    if "whatsapp_number" in data and data["whatsapp_number"] is not None:
        setting.whatsapp_number = sanitize_phone(data["whatsapp_number"]) or ""

    if "seo_robots_index" in data and data["seo_robots_index"] is not None:
        setting.seo_robots_index = bool(data["seo_robots_index"])

    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPDATE_SETTINGS",
        "site_settings",
        "1",
        "Pembaruan pengaturan website, SEO, tema, WhatsApp, dan media sosial.",
    )
    db.commit()
    db.refresh(setting)
    return _serialize_settings(setting)


@router.post("/upload")
async def secure_upload(
    file: UploadFile = File(...),
    category: str = Form("image"),
    subdir: str = Form("general"),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    # Buyers may only upload payment proof documents
    if current_user.role == "buyer" and subdir != "payments":
        raise HTTPException(
            status_code=403,
            detail="Buyer hanya diizinkan mengunggah bukti pembayaran.",
        )
    if category not in ("image", "video", "document"):
        raise HTTPException(status_code=400, detail="Kategori upload tidak valid.")

    url = await save_uploaded_file(file, category=category, subdir=subdir)
    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPLOAD_FILE",
        "media",
        url,
        f"Upload file ({category}) ke {subdir}",
    )
    db.commit()
    return {"url": url, "category": category}
