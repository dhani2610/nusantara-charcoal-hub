import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LocalSupplier, StockBatch, User
from ..schemas import SupplierCreate
from ..security import log_audit, require_roles, sanitize_phone, sanitize_text

router = APIRouter(prefix="/api/suppliers", tags=["Local Suppliers (Admin Only)"])


def _serialize_supplier(s: LocalSupplier, db: Session) -> dict:
    own_stock = (
        db.query(StockBatch)
        .filter(
            StockBatch.owner_type == "supplier",
            StockBatch.supplier_id == s.id,
            StockBatch.status.notin_(["terjual", "dibatalkan", "sudah_dikirim"]),
        )
        .all()
    )
    return {
        "id": s.id,
        "supplier_code": s.supplier_code,
        "name": s.name,
        "pic_name": s.pic_name,
        "phone": s.phone,
        "province": s.province or "Maluku Utara",
        "kabupaten": s.kabupaten,
        "kecamatan": s.kecamatan,
        "service_area": s.service_area,
        "collection_capacity_tons": s.collection_capacity_tons,
        "nearest_port_id": s.nearest_port_id,
        "nearest_port_name": s.nearest_port.name if s.nearest_port else None,
        "artisan_count": len(s.artisans),
        "managed_stock_tons": round(sum(b.quantity_tons for b in own_stock), 2),
        "is_active": s.is_active,
        "notes": s.notes,
        "created_at": s.created_at.isoformat() if s.created_at else None,
    }


@router.get("")
def list_suppliers(
    search: str = "",
    kabupaten: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    q = db.query(LocalSupplier)
    if search:
        s = f"%{sanitize_text(search, 100)}%"
        q = q.filter((LocalSupplier.name.ilike(s)) | (LocalSupplier.supplier_code.ilike(s)) | (LocalSupplier.pic_name.ilike(s)))
    if kabupaten:
        q = q.filter(LocalSupplier.kabupaten == sanitize_text(kabupaten, 120))
    rows = q.order_by(LocalSupplier.id.desc()).all()
    return [_serialize_supplier(s, db) for s in rows]


@router.post("", status_code=201)
def create_supplier(
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    count = db.query(LocalSupplier).count()
    prefix = re.sub(r"[^A-Z]", "", (payload.kabupaten or "MLU").upper())[:6] or "MLU"
    code = sanitize_text(payload.supplier_code, 40) if payload.supplier_code else f"SUP-{prefix}-{count + 1:03d}"
    while db.query(LocalSupplier).filter(LocalSupplier.supplier_code == code).first():
        count += 1
        code = f"SUP-{prefix}-{count + 1:03d}"

    supplier = LocalSupplier(
        supplier_code=code,
        name=sanitize_text(payload.name, 180) or "",
        pic_name=sanitize_text(payload.pic_name, 150) or "",
        phone=sanitize_phone(payload.phone),
        province=sanitize_text(payload.province, 120) or "Maluku Utara",
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        kecamatan=sanitize_text(payload.kecamatan, 120) or "",
        service_area=sanitize_text(payload.service_area, 255),
        collection_capacity_tons=payload.collection_capacity_tons,
        nearest_port_id=payload.nearest_port_id,
        is_active=payload.is_active,
        notes=sanitize_text(payload.notes, 1000),
    )
    db.add(supplier)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_SUPPLIER", "supplier", supplier.supplier_code, supplier.name)
    db.commit()
    db.refresh(supplier)
    return _serialize_supplier(supplier, db)


@router.put("/{supplier_id}")
def update_supplier(
    supplier_id: int,
    payload: SupplierCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    supplier = db.query(LocalSupplier).filter(LocalSupplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier tidak ditemukan.")
    supplier.name = sanitize_text(payload.name, 180) or supplier.name
    supplier.pic_name = sanitize_text(payload.pic_name, 150) or supplier.pic_name
    supplier.phone = sanitize_phone(payload.phone)
    supplier.province = sanitize_text(payload.province, 120) or supplier.province
    supplier.kabupaten = sanitize_text(payload.kabupaten, 120) or supplier.kabupaten
    supplier.kecamatan = sanitize_text(payload.kecamatan, 120) or supplier.kecamatan
    supplier.service_area = sanitize_text(payload.service_area, 255)
    supplier.collection_capacity_tons = payload.collection_capacity_tons
    supplier.nearest_port_id = payload.nearest_port_id
    supplier.is_active = payload.is_active
    supplier.notes = sanitize_text(payload.notes, 1000)

    log_audit(db, current_user.id, current_user.full_name, "UPDATE_SUPPLIER", "supplier", supplier.supplier_code, supplier.name)
    db.commit()
    db.refresh(supplier)
    return _serialize_supplier(supplier, db)


@router.delete("/{supplier_id}")
def delete_supplier(
    supplier_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    supplier = db.query(LocalSupplier).filter(LocalSupplier.id == supplier_id).first()
    if not supplier:
        raise HTTPException(status_code=404, detail="Supplier tidak ditemukan.")
    code = supplier.supplier_code
    db.delete(supplier)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_SUPPLIER", "supplier", code, "Hapus supplier lokal")
    db.commit()
    return {"ok": True}
