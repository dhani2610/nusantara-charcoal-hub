from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, RFQ, RFQMessage, User
from ..schemas import RFQAdminUpdate, RFQCreate, RFQMessageCreate
from ..security import get_current_user, get_optional_user, log_audit, require_roles, sanitize_phone, sanitize_text

router = APIRouter(prefix="/api/rfqs", tags=["RFQ & Negotiation"])


def _serialize_rfq(r: RFQ) -> dict:
    return {
        "id": r.id,
        "rfq_code": r.rfq_code,
        "buyer_id": r.buyer_id,
        "buyer_name": r.buyer_name,
        "buyer_company": r.buyer_company,
        "buyer_email": r.buyer_email,
        "buyer_phone": r.buyer_phone,
        "product_id": r.product_id,
        "charcoal_type": r.charcoal_type,
        "grade": r.grade,
        "quantity_tons": r.quantity_tons,
        "destination_port": r.destination_port,
        "target_price_idr": r.target_price_idr,
        "needed_by_date": r.needed_by_date,
        "notes": r.notes,
        "admin_quoted_price_idr": r.admin_quoted_price_idr,
        "status": r.status,
        "messages": [
            {
                "id": m.id,
                "sender_name": m.sender_name,
                "sender_role": m.sender_role,
                "message": m.message,
                "offered_price_idr": m.offered_price_idr,
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in r.messages
        ],
        "created_at": r.created_at.isoformat() if r.created_at else None,
        "updated_at": r.updated_at.isoformat() if r.updated_at else None,
    }


@router.get("")
def list_rfqs(
    status: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(RFQ)
    if current_user.role == "buyer":
        q = q.filter(RFQ.buyer_id == current_user.id)
    elif current_user.role not in ("super_admin", "admin_perdagangan", "admin_operasional"):
        raise HTTPException(status_code=403, detail="Akses ditolak.")

    if status:
        q = q.filter(RFQ.status == sanitize_text(status, 40))

    rows = q.order_by(RFQ.updated_at.desc()).all()
    return [_serialize_rfq(r) for r in rows]


@router.post("", status_code=201)
def create_rfq(
    payload: RFQCreate,
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    count = db.query(RFQ).count()
    code = f"RFQ-2026-{count + 1:03d}"
    while db.query(RFQ).filter(RFQ.rfq_code == code).first():
        count += 1
        code = f"RFQ-2026-{count + 1:03d}"

    rfq = RFQ(
        rfq_code=code,
        buyer_id=current_user.id if current_user and current_user.role == "buyer" else None,
        buyer_name=sanitize_text(payload.buyer_name, 150) or "",
        buyer_company=sanitize_text(payload.buyer_company, 200),
        buyer_email=(sanitize_text(payload.buyer_email, 180) or "").lower(),
        buyer_phone=sanitize_phone(payload.buyer_phone),
        product_id=payload.product_id,
        charcoal_type=sanitize_text(payload.charcoal_type, 120) or "Arang Batok Kelapa",
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        quantity_tons=payload.quantity_tons,
        destination_port=sanitize_text(payload.destination_port, 180) or "",
        target_price_idr=payload.target_price_idr,
        needed_by_date=sanitize_text(payload.needed_by_date, 60),
        notes=sanitize_text(payload.notes, 2000),
        status="submitted",
    )
    db.add(rfq)
    db.flush()

    log_audit(
        db,
        current_user.id if current_user else None,
        rfq.buyer_name,
        "CREATE_RFQ",
        "rfq",
        rfq.rfq_code,
        f"{rfq.quantity_tons} ton {rfq.grade} -> {rfq.destination_port}",
    )
    db.commit()
    db.refresh(rfq)
    return _serialize_rfq(rfq)


@router.patch("/{rfq_id}")
def update_rfq_admin(
    rfq_id: int,
    payload: RFQAdminUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    rfq = db.query(RFQ).filter(RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ tidak ditemukan.")

    if payload.admin_quoted_price_idr is not None:
        rfq.admin_quoted_price_idr = payload.admin_quoted_price_idr
    if payload.status:
        rfq.status = payload.status

    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPDATE_RFQ",
        "rfq",
        rfq.rfq_code,
        f"Status: {rfq.status}, Quote: {rfq.admin_quoted_price_idr}",
    )
    db.commit()
    db.refresh(rfq)
    return _serialize_rfq(rfq)


@router.post("/{rfq_id}/messages", status_code=201)
def add_rfq_message(
    rfq_id: int,
    payload: RFQMessageCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    rfq = db.query(RFQ).filter(RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ tidak ditemukan.")

    if current_user.role == "buyer" and rfq.buyer_id != current_user.id:
        raise HTTPException(status_code=403, detail="Anda tidak memiliki akses ke RFQ ini.")

    msg = RFQMessage(
        rfq_id=rfq.id,
        sender_id=current_user.id,
        sender_name=current_user.full_name,
        sender_role=current_user.role,
        message=sanitize_text(payload.message, 2000) or "",
        offered_price_idr=payload.offered_price_idr,
    )
    db.add(msg)
    if rfq.status == "submitted":
        rfq.status = "negotiating"
    if payload.offered_price_idr and current_user.role in ("super_admin", "admin_perdagangan"):
        rfq.admin_quoted_price_idr = payload.offered_price_idr

    db.commit()
    db.refresh(rfq)
    return _serialize_rfq(rfq)


@router.post("/{rfq_id}/convert-to-order", status_code=201)
def convert_rfq_to_order(
    rfq_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    rfq = db.query(RFQ).filter(RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ tidak ditemukan.")

    price = rfq.admin_quoted_price_idr or rfq.target_price_idr or 8500
    count = db.query(Order).count()
    ord_code = f"ORD-2026-{count + 1:03d}"
    while db.query(Order).filter(Order.order_code == ord_code).first():
        count += 1
        ord_code = f"ORD-2026-{count + 1:03d}"

    order = Order(
        order_code=ord_code,
        rfq_id=rfq.id,
        buyer_id=rfq.buyer_id,
        buyer_name=rfq.buyer_name,
        buyer_company=rfq.buyer_company,
        product_name=f"{rfq.charcoal_type} {rfq.grade}",
        grade=rfq.grade,
        quantity_tons=rfq.quantity_tons,
        agreed_price_idr_per_kg=price,
        total_value_idr=rfq.quantity_tons * 1000 * price,
        destination_port=rfq.destination_port,
        status="pesanan_dikonfirmasi",
        notes=f"Dikonversi dari {rfq.rfq_code}",
    )
    db.add(order)
    rfq.status = "converted_to_order"
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CONVERT_RFQ_ORDER", "order", order.order_code, f"Dari {rfq.rfq_code}")
    db.commit()
    db.refresh(order)
    return {"order_id": order.id, "order_code": order.order_code}


@router.delete("/{rfq_id}")
def delete_rfq(
    rfq_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    rfq = db.query(RFQ).filter(RFQ.id == rfq_id).first()
    if not rfq:
        raise HTTPException(status_code=404, detail="RFQ tidak ditemukan.")
    code = rfq.rfq_code
    db.query(RFQMessage).filter(RFQMessage.rfq_id == rfq_id).delete()
    db.delete(rfq)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_RFQ", "rfq", code, "Hapus RFQ")
    db.commit()
    return {"ok": True}
