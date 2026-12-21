from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Artisan, StockBatch, User
from ..schemas import ArtisanCreate
from ..security import log_audit, require_roles, sanitize_phone, sanitize_text

router = APIRouter(prefix="/api/artisans", tags=["Artisans / Pengrajin (Admin Only)"])


def _serialize_artisan(a: Artisan, db: Session) -> dict:
    # Only count stock batches currently owned by this artisan (anti-double-counting!)
    own_stock = (
        db.query(StockBatch)
        .filter(
            StockBatch.owner_type == "artisan",
            StockBatch.artisan_id == a.id,
            StockBatch.status.notin_(["terjual", "dibatalkan", "sudah_dikirim"]),
        )
        .all()
    )
    return {
        "id": a.id,
        "member_code": a.member_code,
        "full_name": a.full_name,
        "internal_id_number": a.internal_id_number,
        "phone": a.phone,
        "province": a.province,
        "kabupaten": a.kabupaten,
        "kecamatan": a.kecamatan,
        "desa": a.desa,
        "latitude": a.latitude,
        "longitude": a.longitude,
        "monthly_capacity_tons": a.monthly_capacity_tons,
        "charcoal_type": a.charcoal_type,
        "supplier_id": a.supplier_id,
        "supplier_name": a.supplier.name if a.supplier else None,
        "membership_status": a.membership_status,
        "current_stock_tons": round(sum(b.quantity_tons for b in own_stock), 2),
        "notes": a.notes,
        "created_at": a.created_at.isoformat() if a.created_at else None,
    }


@router.get("")
def list_artisans(
    search: str = "",
    kabupaten: str = "",
    status: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    q = db.query(Artisan)
    if search:
        s = f"%{sanitize_text(search, 100)}%"
        q = q.filter((Artisan.full_name.ilike(s)) | (Artisan.member_code.ilike(s)) | (Artisan.desa.ilike(s)))
    if kabupaten:
        q = q.filter(Artisan.kabupaten == sanitize_text(kabupaten, 120))
    if status:
        q = q.filter(Artisan.membership_status == sanitize_text(status, 30))
    rows = q.order_by(Artisan.id.desc()).all()
    return [_serialize_artisan(a, db) for a in rows]


@router.post("", status_code=201)
def create_artisan(
    payload: ArtisanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    count = db.query(Artisan).count()
    code = sanitize_text(payload.member_code, 40) if payload.member_code else f"NCH-{count + 1:04d}"
    while db.query(Artisan).filter(Artisan.member_code == code).first():
        count += 1
        code = f"NCH-{count + 1:04d}"

    artisan = Artisan(
        member_code=code,
        full_name=sanitize_text(payload.full_name, 150) or "",
        internal_id_number=sanitize_text(payload.internal_id_number, 80),
        phone=sanitize_phone(payload.phone),
        province=sanitize_text(payload.province, 120) or "Maluku Utara",
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        kecamatan=sanitize_text(payload.kecamatan, 120) or "",
        desa=sanitize_text(payload.desa, 120),
        latitude=payload.latitude,
        longitude=payload.longitude,
        monthly_capacity_tons=payload.monthly_capacity_tons,
        charcoal_type=sanitize_text(payload.charcoal_type, 120) or "Arang Batok Kelapa",
        supplier_id=payload.supplier_id,
        membership_status=payload.membership_status,
        notes=sanitize_text(payload.notes, 1000),
    )
    db.add(artisan)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_ARTISAN", "artisan", artisan.member_code, artisan.full_name)
    db.commit()
    db.refresh(artisan)
    return _serialize_artisan(artisan, db)


@router.put("/{artisan_id}")
def update_artisan(
    artisan_id: int,
    payload: ArtisanCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    artisan = db.query(Artisan).filter(Artisan.id == artisan_id).first()
    if not artisan:
        raise HTTPException(status_code=404, detail="Pengrajin tidak ditemukan.")
    artisan.full_name = sanitize_text(payload.full_name, 150) or artisan.full_name
    artisan.internal_id_number = sanitize_text(payload.internal_id_number, 80)
    artisan.phone = sanitize_phone(payload.phone)
    artisan.province = sanitize_text(payload.province, 120) or artisan.province
    artisan.kabupaten = sanitize_text(payload.kabupaten, 120) or artisan.kabupaten
    artisan.kecamatan = sanitize_text(payload.kecamatan, 120) or artisan.kecamatan
    artisan.desa = sanitize_text(payload.desa, 120)
    artisan.monthly_capacity_tons = payload.monthly_capacity_tons
    artisan.charcoal_type = sanitize_text(payload.charcoal_type, 120) or artisan.charcoal_type
    artisan.supplier_id = payload.supplier_id
    artisan.membership_status = payload.membership_status
    artisan.notes = sanitize_text(payload.notes, 1000)

    log_audit(db, current_user.id, current_user.full_name, "UPDATE_ARTISAN", "artisan", artisan.member_code, artisan.full_name)
    db.commit()
    db.refresh(artisan)
    return _serialize_artisan(artisan, db)


@router.delete("/{artisan_id}")
def delete_artisan(
    artisan_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    artisan = db.query(Artisan).filter(Artisan.id == artisan_id).first()
    if not artisan:
        raise HTTPException(status_code=404, detail="Pengrajin tidak ditemukan.")
    code = artisan.member_code
    db.delete(artisan)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_ARTISAN", "artisan", code, "Hapus data pengrajin")
    db.commit()
    return {"ok": True}
