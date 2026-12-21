from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Order, User
from ..schemas import ORDER_STATUSES, OrderCreate, OrderUpdate
from ..security import get_current_user, log_audit, require_roles, sanitize_text, sanitize_url

router = APIRouter(prefix="/api/orders", tags=["Orders & Shipping"])


def _serialize_order(o: Order) -> dict:
    return {
        "id": o.id,
        "order_code": o.order_code,
        "rfq_id": o.rfq_id,
        "auction_id": o.auction_id,
        "buyer_id": o.buyer_id,
        "buyer_name": o.buyer_name,
        "buyer_company": o.buyer_company,
        "product_name": o.product_name,
        "grade": o.grade,
        "quantity_tons": o.quantity_tons,
        "agreed_price_idr_per_kg": o.agreed_price_idr_per_kg,
        "total_value_idr": o.total_value_idr,
        "logistics_cost_idr": o.logistics_cost_idr,
        "supply_source_summary": o.supply_source_summary,
        "origin_port": o.origin_port,
        "destination_port": o.destination_port,
        "container_number": o.container_number,
        "payment_status": o.payment_status,
        "payment_proof_url": o.payment_proof_url or "",
        "document_url": o.document_url or "",
        "status": o.status,
        "notes": o.notes,
        "created_at": o.created_at.isoformat() if o.created_at else None,
        "updated_at": o.updated_at.isoformat() if o.updated_at else None,
    }


@router.get("")
def list_orders(
    status: str = "",
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    q = db.query(Order)
    if current_user.role == "buyer":
        q = q.filter(Order.buyer_id == current_user.id)
    elif current_user.role not in ("super_admin", "admin_perdagangan", "admin_operasional"):
        raise HTTPException(status_code=403, detail="Akses ditolak.")

    if status:
        q = q.filter(Order.status == sanitize_text(status, 40))

    rows = q.order_by(Order.updated_at.desc()).all()
    return [_serialize_order(o) for o in rows]


@router.post("", status_code=201)
def create_order(
    payload: OrderCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    count = db.query(Order).count()
    code = f"ORD-2026-{count + 1:03d}"
    while db.query(Order).filter(Order.order_code == code).first():
        count += 1
        code = f"ORD-2026-{count + 1:03d}"

    total_val = payload.quantity_tons * 1000 * payload.agreed_price_idr_per_kg
    order = Order(
        order_code=code,
        rfq_id=payload.rfq_id,
        auction_id=payload.auction_id,
        buyer_id=payload.buyer_id,
        buyer_name=sanitize_text(payload.buyer_name, 150) or "",
        buyer_company=sanitize_text(payload.buyer_company, 200),
        product_name=sanitize_text(payload.product_name, 200) or "",
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        quantity_tons=payload.quantity_tons,
        agreed_price_idr_per_kg=payload.agreed_price_idr_per_kg,
        total_value_idr=total_val,
        logistics_cost_idr=payload.logistics_cost_idr,
        supply_source_summary=sanitize_text(payload.supply_source_summary, 2000),
        origin_port=sanitize_text(payload.origin_port, 150),
        destination_port=sanitize_text(payload.destination_port, 150),
        container_number=sanitize_text(payload.container_number, 100),
        status="pesanan_dikonfirmasi",
        notes=sanitize_text(payload.notes, 1000),
    )
    db.add(order)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_ORDER", "order", order.order_code, f"{order.quantity_tons}t - Rp {int(total_val):,}")
    db.commit()
    db.refresh(order)
    return _serialize_order(order)


@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan.")
    code = order.order_code
    db.delete(order)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_ORDER", "order", code, "Hapus pesanan")
    db.commit()
    return {"ok": True}


@router.patch("/{order_id}")
def update_order(
    order_id: int,
    payload: OrderUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan.")

    # Buyers can only attach their own payment proof
    if current_user.role == "buyer":
        if order.buyer_id != current_user.id:
            raise HTTPException(status_code=403, detail="Akses ditolak.")
        if payload.payment_proof_url:
            order.payment_proof_url = sanitize_url(payload.payment_proof_url)
            if order.payment_status == "unpaid":
                order.payment_status = "dp_paid"
            log_audit(db, current_user.id, current_user.full_name, "UPLOAD_PAYMENT_PROOF", "order", order.order_code, "Buyer mengunggah bukti pembayaran")
            db.commit()
            db.refresh(order)
            return _serialize_order(order)
        raise HTTPException(status_code=403, detail="Buyer hanya dapat mengunggah bukti pembayaran.")

    if current_user.role not in ("super_admin", "admin_perdagangan", "admin_operasional"):
        raise HTTPException(status_code=403, detail="Akses ditolak.")

    if payload.status:
        if payload.status not in ORDER_STATUSES:
            raise HTTPException(status_code=400, detail="Status pesanan tidak valid.")
        order.status = payload.status
    if payload.payment_status:
        order.payment_status = payload.payment_status
    if payload.payment_proof_url is not None:
        order.payment_proof_url = sanitize_url(payload.payment_proof_url) if payload.payment_proof_url else ""
    if payload.document_url is not None:
        order.document_url = sanitize_url(payload.document_url) if payload.document_url else ""
    if payload.container_number is not None:
        order.container_number = sanitize_text(payload.container_number, 100)
    if payload.logistics_cost_idr is not None:
        order.logistics_cost_idr = payload.logistics_cost_idr
    if payload.supply_source_summary is not None:
        order.supply_source_summary = sanitize_text(payload.supply_source_summary, 2000)
    if payload.notes is not None:
        order.notes = sanitize_text(payload.notes, 1000)

    log_audit(db, current_user.id, current_user.full_name, "UPDATE_ORDER", "order", order.order_code, f"Status: {order.status}, Payment: {order.payment_status}")
    db.commit()
    db.refresh(order)
    return _serialize_order(order)


@router.delete("/{order_id}")
def delete_order(
    order_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    order = db.query(Order).filter(Order.id == order_id).first()
    if not order:
        raise HTTPException(status_code=404, detail="Pesanan tidak ditemukan.")
    code = order.order_code
    db.delete(order)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_ORDER", "order", code, "Hapus pesanan")
    db.commit()
    return {"ok": True}
