import json
import re
from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Product, User
from ..schemas import ProductCreate
from ..security import get_optional_user, log_audit, require_roles, sanitize_phone, sanitize_text, sanitize_url

router = APIRouter(prefix="/api/products", tags=["Products / Marketplace Catalog"])


def _slugify(text: str) -> str:
    s = re.sub(r"[^a-zA-Z0-9\s-]", "", text.lower())
    s = re.sub(r"[\s_-]+", "-", s).strip("-")
    return s or "produk-arang"


def _serialize_product(p: Product) -> dict:
    try:
        gallery = json.loads(p.gallery_urls) if p.gallery_urls else []
    except Exception:
        gallery = []
    return {
        "id": p.id,
        "slug": p.slug,
        "name": p.name,
        "charcoal_type": p.charcoal_type,
        "grade": p.grade,
        "description": p.description,
        "image_url": p.image_url or "",
        "gallery_urls": gallery,
        "video_url": p.video_url or "",
        "province": p.province or "Maluku Utara",
        "kabupaten": p.kabupaten,
        "kecamatan": p.kecamatan,
        "managed_by_admin_name": p.managed_by_admin_name or "Admin Resmi",
        "managed_by_admin_whatsapp": p.managed_by_admin_whatsapp or "",
        "source_artisan_id": p.source_artisan_id,
        "source_supplier_id": p.source_supplier_id,
        "stock_tons": p.stock_tons,
        "bag_count": p.bag_count,
        "weight_per_bag_kg": p.weight_per_bag_kg,
        "total_kg": round(p.stock_tons * 1000, 1),
        "dryness_level": p.dryness_level,
        "moisture_percent": p.moisture_percent,
        "physical_specs": p.physical_specs,
        "monthly_production_capacity_tons": p.monthly_production_capacity_tons,
        "shipping_readiness": p.shipping_readiness,
        "indicative_price_idr": p.indicative_price_idr,
        "price_negotiable": p.price_negotiable,
        "is_verified": p.is_verified,
        "is_featured": p.is_featured,
        "publication_status": p.publication_status,
        "created_at": p.created_at.isoformat() if p.created_at else None,
        "updated_at": p.updated_at.isoformat() if p.updated_at else None,
    }


@router.get("")
def list_products(
    search: str = "",
    charcoal_type: str = "",
    province: str = "",
    kabupaten: str = "",
    kecamatan: str = "",
    min_stock: Optional[float] = None,
    featured_only: bool = False,
    include_all: bool = False,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    q = db.query(Product)
    is_admin = current_user and current_user.role in ("super_admin", "admin_operasional", "admin_perdagangan")
    if not (include_all and is_admin):
        q = q.filter(Product.publication_status == "published")

    if search:
        s = f"%{sanitize_text(search, 120)}%"
        q = q.filter(
            (Product.name.ilike(s))
            | (Product.description.ilike(s))
            | (Product.kabupaten.ilike(s))
            | (Product.kecamatan.ilike(s))
            | (Product.grade.ilike(s))
        )
    if charcoal_type:
        q = q.filter(Product.charcoal_type == sanitize_text(charcoal_type, 120))
    if province:
        q = q.filter(Product.province == sanitize_text(province, 120))
    if kabupaten:
        q = q.filter(Product.kabupaten == sanitize_text(kabupaten, 120))
    if kecamatan:
        q = q.filter(Product.kecamatan == sanitize_text(kecamatan, 120))
    if min_stock is not None:
        q = q.filter(Product.stock_tons >= min_stock)
    if featured_only:
        q = q.filter(Product.is_featured == True)

    rows = q.order_by(Product.is_featured.desc(), Product.created_at.desc()).all()
    return [_serialize_product(p) for p in rows]


@router.get("/{identifier}")
def get_product(
    identifier: str,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    clean = sanitize_text(identifier, 220) or ""
    if clean.isdigit():
        p = db.query(Product).filter(Product.id == int(clean)).first()
    else:
        p = db.query(Product).filter(Product.slug == clean).first()

    if not p:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan.")

    is_admin = current_user and current_user.role in ("super_admin", "admin_operasional", "admin_perdagangan")
    if p.publication_status != "published" and not is_admin:
        raise HTTPException(status_code=404, detail="Produk tidak tersedia.")

    return _serialize_product(p)


@router.post("", status_code=201)
def create_product(
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    base_slug = _slugify(payload.name)
    slug = base_slug
    idx = 1
    while db.query(Product).filter(Product.slug == slug).first():
        idx += 1
        slug = f"{base_slug}-{idx}"

    gallery = [sanitize_url(u) for u in (payload.gallery_urls or []) if u]

    p = Product(
        slug=slug,
        name=sanitize_text(payload.name, 200) or "",
        charcoal_type=sanitize_text(payload.charcoal_type, 120) or "Arang Batok Kelapa",
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        description=sanitize_text(payload.description, 3000),
        image_url=sanitize_url(payload.image_url) if payload.image_url else "",
        gallery_urls=json.dumps(gallery),
        video_url=sanitize_url(payload.video_url) if payload.video_url else "",
        province=sanitize_text(payload.province, 120) or "Maluku Utara",
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        kecamatan=sanitize_text(payload.kecamatan, 120) or "",
        nearest_port_id=None,
        managed_by_admin_name=sanitize_text(payload.managed_by_admin_name, 150) or current_user.full_name,
        managed_by_admin_whatsapp=sanitize_phone(payload.managed_by_admin_whatsapp) or (current_user.phone or ""),
        source_artisan_id=payload.source_artisan_id,
        source_supplier_id=payload.source_supplier_id,
        stock_tons=payload.stock_tons,
        bag_count=payload.bag_count or int((payload.stock_tons * 1000) / payload.weight_per_bag_kg),
        weight_per_bag_kg=payload.weight_per_bag_kg,
        dryness_level=sanitize_text(payload.dryness_level, 80),
        moisture_percent=payload.moisture_percent,
        physical_specs=sanitize_text(payload.physical_specs, 1000),
        monthly_production_capacity_tons=payload.monthly_production_capacity_tons,
        shipping_readiness=sanitize_text(payload.shipping_readiness, 80) or "Siap Kirim",
        indicative_price_idr=payload.indicative_price_idr,
        price_negotiable=payload.price_negotiable,
        is_verified=payload.is_verified,
        is_featured=payload.is_featured,
        publication_status=payload.publication_status,
    )
    db.add(p)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_PRODUCT", "product", str(p.id), p.name)
    db.commit()
    db.refresh(p)
    return _serialize_product(p)


@router.put("/{product_id}")
def update_product(
    product_id: int,
    payload: ProductCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan.")

    p.name = sanitize_text(payload.name, 200) or p.name
    p.charcoal_type = sanitize_text(payload.charcoal_type, 120) or p.charcoal_type
    p.grade = sanitize_text(payload.grade, 50) or p.grade
    p.description = sanitize_text(payload.description, 3000)
    if payload.image_url is not None:
        p.image_url = sanitize_url(payload.image_url) if payload.image_url else ""
    if payload.gallery_urls is not None:
        p.gallery_urls = json.dumps([sanitize_url(u) for u in payload.gallery_urls if u])
    if payload.video_url is not None:
        p.video_url = sanitize_url(payload.video_url) if payload.video_url else ""
    p.province = sanitize_text(payload.province, 120) or p.province
    p.kabupaten = sanitize_text(payload.kabupaten, 120) or p.kabupaten
    p.kecamatan = sanitize_text(payload.kecamatan, 120) or p.kecamatan
    p.managed_by_admin_name = sanitize_text(payload.managed_by_admin_name, 150) or p.managed_by_admin_name
    if payload.managed_by_admin_whatsapp is not None:
        p.managed_by_admin_whatsapp = sanitize_phone(payload.managed_by_admin_whatsapp) or ""
    p.source_artisan_id = payload.source_artisan_id
    p.source_supplier_id = payload.source_supplier_id
    p.stock_tons = payload.stock_tons
    p.bag_count = payload.bag_count
    p.weight_per_bag_kg = payload.weight_per_bag_kg
    p.dryness_level = sanitize_text(payload.dryness_level, 80)
    p.moisture_percent = payload.moisture_percent
    p.physical_specs = sanitize_text(payload.physical_specs, 1000)
    p.monthly_production_capacity_tons = payload.monthly_production_capacity_tons
    p.shipping_readiness = sanitize_text(payload.shipping_readiness, 80) or p.shipping_readiness
    p.indicative_price_idr = payload.indicative_price_idr
    p.price_negotiable = payload.price_negotiable
    p.is_verified = payload.is_verified
    p.is_featured = payload.is_featured
    p.publication_status = payload.publication_status

    log_audit(db, current_user.id, current_user.full_name, "UPDATE_PRODUCT", "product", str(p.id), p.name)
    db.commit()
    db.refresh(p)
    return _serialize_product(p)


@router.delete("/{product_id}")
def delete_product(
    product_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    p = db.query(Product).filter(Product.id == product_id).first()
    if not p:
        raise HTTPException(status_code=404, detail="Produk tidak ditemukan.")
    name = p.name
    db.delete(p)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_PRODUCT", "product", str(product_id), name)
    db.commit()
    return {"ok": True}
