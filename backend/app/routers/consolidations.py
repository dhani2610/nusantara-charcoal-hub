from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Consolidation, ConsolidationItem, StockBatch, StockHistory, User
from ..schemas import ConsolidationCreate, ConsolidationItemCreate, ConsolidationStatusUpdate
from ..security import log_audit, require_roles, sanitize_text

router = APIRouter(prefix="/api/consolidations", tags=["Supply Consolidation"])


def _serialize_consolidation(c: Consolidation) -> dict:
    collected = round(sum(i.allocated_tons for i in c.items), 2)
    shortage = round(max(0.0, c.target_tonnage - collected), 2)
    return {
        "id": c.id,
        "consolidation_code": c.consolidation_code,
        "title": c.title,
        "target_tonnage": c.target_tonnage,
        "collected_tonnage": collected,
        "shortage_tonnage": shortage,
        "fulfillment_percent": round(min(100.0, (collected / c.target_tonnage) * 100), 1) if c.target_tonnage > 0 else 0,
        "grade": c.grade,
        "target_port_name": c.target_port_name,
        "status": c.status,
        "qc_notes": c.qc_notes,
        "order_id": c.order_id,
        "items": [
            {
                "id": i.id,
                "source_type": i.source_type,
                "supplier_id": i.supplier_id,
                "artisan_id": i.artisan_id,
                "batch_id": i.batch_id,
                "source_name": i.source_name,
                "allocated_tons": i.allocated_tons,
                "qc_status": i.qc_status,
            }
            for i in c.items
        ],
        "created_at": c.created_at.isoformat() if c.created_at else None,
    }


@router.get("")
def list_consolidations(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    rows = db.query(Consolidation).order_by(Consolidation.created_at.desc()).all()
    return [_serialize_consolidation(c) for c in rows]


@router.post("", status_code=201)
def create_consolidation(
    payload: ConsolidationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    count = db.query(Consolidation).count()
    code = f"KONS-2026-{count + 1:03d}"
    while db.query(Consolidation).filter(Consolidation.consolidation_code == code).first():
        count += 1
        code = f"KONS-2026-{count + 1:03d}"

    c = Consolidation(
        consolidation_code=code,
        title=sanitize_text(payload.title, 200) or "",
        target_tonnage=payload.target_tonnage,
        collected_tonnage=0.0,
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        target_port_name=sanitize_text(payload.target_port_name, 150),
        order_id=payload.order_id,
        qc_notes=sanitize_text(payload.qc_notes, 1000),
        status="planning",
    )
    db.add(c)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_CONSOLIDATION", "consolidation", c.consolidation_code, c.title)
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.put("/{cons_id}")
def update_consolidation(
    cons_id: int,
    payload: ConsolidationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    c.title = sanitize_text(payload.title, 200) or c.title
    c.target_tonnage = payload.target_tonnage
    c.qc_notes = sanitize_text(payload.qc_notes, 1000)
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_CONSOLIDATION", "consolidation", c.consolidation_code, c.title)
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.delete("/{cons_id}")
def delete_consolidation(
    cons_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    code = c.consolidation_code
    db.delete(c)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_CONSOLIDATION", "consolidation", code, "Hapus konsolidasi")
    db.commit()
    return {"ok": True}


@router.post("/{cons_id}/items", status_code=201)
def add_consolidation_item(
    cons_id: int,
    payload: ConsolidationItemCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")

    # If tied to a specific stock batch, mark it allocated to prevent double selling
    if payload.batch_id:
        batch = db.query(StockBatch).filter(StockBatch.id == payload.batch_id).first()
        if not batch:
            raise HTTPException(status_code=404, detail="Batch stok tidak ditemukan.")
        if batch.status in ("dialokasikan", "terjual", "sudah_dikirim", "dibatalkan"):
            raise HTTPException(status_code=400, detail="Batch stok sudah dialokasikan atau terjual.")
        old_status = batch.status
        batch.status = "dialokasikan"
        batch.allocated_consolidation_id = c.id
        db.add(
            StockHistory(
                batch_id=batch.id,
                quantity_before=batch.quantity_tons,
                quantity_after=batch.quantity_tons,
                status_before=old_status,
                status_after="dialokasikan",
                change_source="consolidation_alloc",
                changed_by_id=current_user.id,
                changed_by_name=current_user.full_name,
                reason=f"Dialokasikan ke {c.consolidation_code}",
            )
        )

    item = ConsolidationItem(
        consolidation_id=c.id,
        source_type=payload.source_type,
        supplier_id=payload.supplier_id,
        artisan_id=payload.artisan_id,
        batch_id=payload.batch_id,
        source_name=sanitize_text(payload.source_name, 180) or "",
        allocated_tons=payload.allocated_tons,
        qc_status="pending",
    )
    db.add(item)
    db.flush()
    c.collected_tonnage = round(sum(i.allocated_tons for i in c.items), 2)
    log_audit(db, current_user.id, current_user.full_name, "ADD_CONSOLIDATION_ITEM", "consolidation", c.consolidation_code, f"+{payload.allocated_tons}t dari {item.source_name}")
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.put("/{cons_id}")
def update_consolidation(
    cons_id: int,
    payload: ConsolidationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    c.title = sanitize_text(payload.title, 200) or c.title
    c.target_tonnage = payload.target_tonnage
    c.qc_notes = sanitize_text(payload.qc_notes, 1000)
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_CONSOLIDATION", "consolidation", c.consolidation_code, c.title)
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.delete("/{cons_id}")
def delete_consolidation(
    cons_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    code = c.consolidation_code
    db.delete(c)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_CONSOLIDATION", "consolidation", code, "Hapus konsolidasi")
    db.commit()
    return {"ok": True}


@router.patch("/{cons_id}/status")
def update_consolidation_status(
    cons_id: int,
    payload: ConsolidationStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    c.status = payload.status
    if payload.qc_notes is not None:
        c.qc_notes = sanitize_text(payload.qc_notes, 1000)
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_CONSOLIDATION", "consolidation", c.consolidation_code, f"Status -> {c.status}")
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.put("/{cons_id}")
def update_consolidation(
    cons_id: int,
    payload: ConsolidationCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    c.title = sanitize_text(payload.title, 200) or c.title
    c.target_tonnage = payload.target_tonnage
    c.qc_notes = sanitize_text(payload.qc_notes, 1000)
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_CONSOLIDATION", "consolidation", c.consolidation_code, c.title)
    db.commit()
    db.refresh(c)
    return _serialize_consolidation(c)


@router.delete("/{cons_id}")
def delete_consolidation(
    cons_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    c = db.query(Consolidation).filter(Consolidation.id == cons_id).first()
    if not c:
        raise HTTPException(status_code=404, detail="Lot konsolidasi tidak ditemukan.")
    code = c.consolidation_code
    db.delete(c)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_CONSOLIDATION", "consolidation", code, "Hapus konsolidasi")
    db.commit()
    return {"ok": True}
