from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import LocalSupplier, StockBatch, StockHistory, User
from ..schemas import STOCK_STATUSES, StockBatchCreate, StockBatchUpdate
from ..security import log_audit, require_roles, sanitize_text

router = APIRouter(prefix="/api/inventory", tags=["Stock & Inventory (Anti-Double-Count)"])


def _serialize_batch(b: StockBatch) -> dict:
    return {
        "id": b.id,
        "batch_code": b.batch_code,
        "product_id": b.product_id,
        "charcoal_type": b.charcoal_type,
        "grade": b.grade,
        "owner_type": b.owner_type,
        "artisan_id": b.artisan_id,
        "artisan_name": b.artisan.full_name if b.artisan else None,
        "supplier_id": b.supplier_id,
        "supplier_name": b.supplier.name if b.supplier else None,
        "source_artisan_id": b.source_artisan_id,
        "province": b.province or "Maluku Utara",
        "kabupaten": b.kabupaten,
        "kecamatan": b.kecamatan,
        "desa": b.desa,
        "storage_location": b.storage_location,
        "target_port_id": b.target_port_id,
        "target_port_name": b.target_port.name if b.target_port else None,
        "quantity_tons": b.quantity_tons,
        "bag_count": b.bag_count,
        "status": b.status,
        "allocated_order_id": b.allocated_order_id,
        "allocated_consolidation_id": b.allocated_consolidation_id,
        "notes": b.notes,
        "updated_at": b.updated_at.isoformat() if b.updated_at else None,
    }


@router.get("/batches")
def list_batches(
    kabupaten: str = "",
    status: str = "",
    owner_type: str = "",
    artisan_id: int = 0,
    supplier_id: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    q = db.query(StockBatch)
    if kabupaten:
        q = q.filter(StockBatch.kabupaten == sanitize_text(kabupaten, 120))
    if status:
        q = q.filter(StockBatch.status == sanitize_text(status, 40))
    if owner_type:
        q = q.filter(StockBatch.owner_type == sanitize_text(owner_type, 30))
    if artisan_id:
        q = q.filter((StockBatch.artisan_id == artisan_id) | (StockBatch.source_artisan_id == artisan_id))
    if supplier_id:
        q = q.filter(StockBatch.supplier_id == supplier_id)
    rows = q.order_by(StockBatch.updated_at.desc()).all()
    return [_serialize_batch(b) for b in rows]


@router.post("/batches", status_code=201)
def create_batch(
    payload: StockBatchCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    if payload.status not in STOCK_STATUSES:
        raise HTTPException(status_code=400, detail="Status stok tidak valid.")

    count = db.query(StockBatch).count()
    code = f"STK-2026-{count + 1:03d}"
    while db.query(StockBatch).filter(StockBatch.batch_code == code).first():
        count += 1
        code = f"STK-2026-{count + 1:03d}"

    batch = StockBatch(
        batch_code=code,
        product_id=payload.product_id,
        charcoal_type=sanitize_text(payload.charcoal_type, 120) or "Arang Batok Kelapa",
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        owner_type=payload.owner_type,
        artisan_id=payload.artisan_id if payload.owner_type == "artisan" else None,
        supplier_id=payload.supplier_id if payload.owner_type == "supplier" else None,
        source_artisan_id=payload.artisan_id,
        province=sanitize_text(payload.province, 120) or "Maluku Utara",
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        kecamatan=sanitize_text(payload.kecamatan, 120) or "",
        desa=sanitize_text(payload.desa, 120),
        storage_location=sanitize_text(payload.storage_location, 200),
        target_port_id=payload.target_port_id,
        quantity_tons=payload.quantity_tons,
        bag_count=payload.bag_count or int(payload.quantity_tons * 20),
        status=payload.status,
        notes=sanitize_text(payload.notes, 1000),
    )
    db.add(batch)
    db.flush()

    db.add(
        StockHistory(
            batch_id=batch.id,
            quantity_before=0.0,
            quantity_after=batch.quantity_tons,
            status_before=None,
            status_after=batch.status,
            change_source="create_batch",
            changed_by_id=current_user.id,
            changed_by_name=current_user.full_name,
            reason=sanitize_text(payload.notes, 500) or "Penambahan batch stok baru.",
        )
    )
    log_audit(db, current_user.id, current_user.full_name, "CREATE_STOCK_BATCH", "stock_batch", batch.batch_code, f"{batch.quantity_tons} ton ({batch.status})")
    db.commit()
    db.refresh(batch)
    return _serialize_batch(batch)


@router.delete("/batches/{batch_id}")
def delete_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    batch = db.query(StockBatch).filter(StockBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch stok tidak ditemukan.")
    code = batch.batch_code
    db.query(StockHistory).filter(StockHistory.batch_id == batch_id).delete()
    db.delete(batch)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_STOCK_BATCH", "stock_batch", code, "Hapus batch stok")
    db.commit()
    return {"ok": True}


@router.patch("/batches/{batch_id}")
def update_batch(
    batch_id: int,
    payload: StockBatchUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    batch = db.query(StockBatch).filter(StockBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch stok tidak ditemukan.")

    qty_before = batch.quantity_tons
    status_before = batch.status
    change_source = "manual_update"

    if payload.status:
        if payload.status not in STOCK_STATUSES:
            raise HTTPException(status_code=400, detail="Status stok tidak valid.")
        # Prevent re-opening already sold stock
        if status_before == "terjual" and payload.status in ("siap_dijual", "stok_terverifikasi"):
            raise HTTPException(
                status_code=400,
                detail="Stok yang sudah terjual tidak boleh dikembalikan menjadi stok bebas.",
            )
        batch.status = payload.status

    if payload.quantity_tons is not None:
        batch.quantity_tons = payload.quantity_tons
    if payload.bag_count is not None:
        batch.bag_count = payload.bag_count
    if payload.storage_location is not None:
        batch.storage_location = sanitize_text(payload.storage_location, 200)
    if payload.target_port_id is not None:
        batch.target_port_id = payload.target_port_id

    # Anti-double-counting transfer: artisan -> supplier
    if payload.transfer_to_supplier_id is not None:
        sup = db.query(LocalSupplier).filter(LocalSupplier.id == payload.transfer_to_supplier_id).first()
        if not sup:
            raise HTTPException(status_code=404, detail="Supplier tujuan tidak ditemukan.")
        if batch.owner_type == "artisan" and batch.artisan_id:
            batch.source_artisan_id = batch.artisan_id
        batch.owner_type = "supplier"
        batch.artisan_id = None
        batch.supplier_id = sup.id
        change_source = "transfer_to_supplier"

    db.add(
        StockHistory(
            batch_id=batch.id,
            quantity_before=qty_before,
            quantity_after=batch.quantity_tons,
            status_before=status_before,
            status_after=batch.status,
            change_source=change_source,
            changed_by_id=current_user.id,
            changed_by_name=current_user.full_name,
            reason=sanitize_text(payload.reason, 500) or "Pembaruan stok",
        )
    )
    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPDATE_STOCK_BATCH",
        "stock_batch",
        batch.batch_code,
        f"{qty_before}t->{batch.quantity_tons}t | {status_before}->{batch.status} | {payload.reason}",
    )
    db.commit()
    db.refresh(batch)
    return _serialize_batch(batch)


@router.delete("/batches/{batch_id}")
def delete_batch(
    batch_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional")),
):
    batch = db.query(StockBatch).filter(StockBatch.id == batch_id).first()
    if not batch:
        raise HTTPException(status_code=404, detail="Batch stok tidak ditemukan.")
    code = batch.batch_code
    db.query(StockHistory).filter(StockHistory.batch_id == batch_id).delete()
    db.delete(batch)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_STOCK_BATCH", "stock_batch", code, "Hapus batch stok")
    db.commit()
    return {"ok": True}


@router.get("/history")
def list_stock_history(
    batch_id: int = 0,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    q = db.query(StockHistory)
    if batch_id:
        q = q.filter(StockHistory.batch_id == batch_id)
    rows = q.order_by(StockHistory.created_at.desc()).limit(100).all()
    return [
        {
            "id": h.id,
            "batch_id": h.batch_id,
            "quantity_before": h.quantity_before,
            "quantity_after": h.quantity_after,
            "status_before": h.status_before,
            "status_after": h.status_after,
            "change_source": h.change_source,
            "changed_by_name": h.changed_by_name,
            "reason": h.reason,
            "created_at": h.created_at.isoformat() if h.created_at else None,
        }
        for h in rows
    ]
