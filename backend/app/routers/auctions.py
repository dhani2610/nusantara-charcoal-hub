from typing import Optional
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import Auction, AuctionBid, User
from ..schemas import AuctionBidCreate, AuctionCreate, AuctionStatusUpdate
from ..security import get_current_user, get_optional_user, log_audit, require_roles, sanitize_text

router = APIRouter(prefix="/api/auctions", tags=["Charcoal Auctions / Lelang"])


def _serialize_auction(a: Auction, include_reserve: bool = False) -> dict:
    bids_data = [
        {
            "id": b.id,
            "buyer_id": b.buyer_id,
            "buyer_label": b.buyer.company_name or b.buyer.full_name if b.buyer else f"Buyer #{b.buyer_id}",
            "bid_price_idr": b.bid_price_idr,
            "notes": b.notes,
            "created_at": b.created_at.isoformat() if b.created_at else None,
        }
        for b in a.bids
    ]
    data = {
        "id": a.id,
        "lot_code": a.lot_code,
        "title": a.title,
        "product_id": a.product_id,
        "charcoal_type": a.charcoal_type,
        "grade": a.grade,
        "volume_tons": a.volume_tons,
        "specs": a.specs,
        "kabupaten": a.kabupaten,
        "port_name": a.port_name,
        "opening_price_idr": a.opening_price_idr,
        "current_highest_bid_idr": a.current_highest_bid_idr,
        "bid_count": len(bids_data),
        "bids": bids_data,
        "start_time": a.start_time.isoformat() if a.start_time else None,
        "end_time": a.end_time.isoformat() if a.end_time else None,
        "status": a.status,
        "winner_buyer_id": a.winner_buyer_id,
        "winner_name": (a.winner_buyer.company_name or a.winner_buyer.full_name) if a.winner_buyer else None,
        "cancel_reason": a.cancel_reason,
    }
    if include_reserve:
        data["reserve_price_idr"] = a.reserve_price_idr
    return data


@router.get("")
def list_auctions(
    status: str = "",
    db: Session = Depends(get_db),
    current_user: Optional[User] = Depends(get_optional_user),
):
    q = db.query(Auction)
    if status:
        q = q.filter(Auction.status == sanitize_text(status, 30))
    rows = q.order_by(Auction.created_at.desc()).all()
    is_admin = bool(current_user and current_user.role in ("super_admin", "admin_perdagangan"))
    return [_serialize_auction(a, include_reserve=is_admin) for a in rows]


@router.post("", status_code=201)
def create_auction(
    payload: AuctionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    count = db.query(Auction).count()
    code = f"NCH-AUC-{count + 1:03d}"
    while db.query(Auction).filter(Auction.lot_code == code).first():
        count += 1
        code = f"NCH-AUC-{count + 1:03d}"

    auc = Auction(
        lot_code=code,
        title=sanitize_text(payload.title, 200) or "",
        product_id=payload.product_id,
        charcoal_type=sanitize_text(payload.charcoal_type, 120) or "Arang Batok Kelapa",
        grade=sanitize_text(payload.grade, 50) or "Grade A",
        volume_tons=payload.volume_tons,
        specs=sanitize_text(payload.specs, 1000),
        kabupaten=sanitize_text(payload.kabupaten, 120) or "",
        port_name=sanitize_text(payload.port_name, 150) or "",
        opening_price_idr=payload.opening_price_idr,
        reserve_price_idr=payload.reserve_price_idr,
        end_time=payload.end_time,
        status="open",
    )
    db.add(auc)
    db.flush()
    log_audit(db, current_user.id, current_user.full_name, "CREATE_AUCTION", "auction", auc.lot_code, auc.title)
    db.commit()
    db.refresh(auc)
    return _serialize_auction(auc, include_reserve=True)


@router.put("/{auction_id}")
def update_auction(
    auction_id: int,
    payload: AuctionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")
    auc.title = sanitize_text(payload.title, 200) or auc.title
    auc.charcoal_type = sanitize_text(payload.charcoal_type, 120) or auc.charcoal_type
    auc.volume_tons = payload.volume_tons
    auc.specs = sanitize_text(payload.specs, 1000)
    auc.kabupaten = sanitize_text(payload.kabupaten, 120) or auc.kabupaten
    auc.opening_price_idr = payload.opening_price_idr
    auc.reserve_price_idr = payload.reserve_price_idr
    auc.end_time = payload.end_time
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_AUCTION", "auction", auc.lot_code, auc.title)
    db.commit()
    db.refresh(auc)
    return _serialize_auction(auc, include_reserve=True)


@router.delete("/{auction_id}")
def delete_auction(
    auction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")
    code = auc.lot_code
    db.query(AuctionBid).filter(AuctionBid.auction_id == auction_id).delete()
    db.delete(auc)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_AUCTION", "auction", code, "Hapus lot lelang")
    db.commit()
    return {"ok": True}


@router.post("/{auction_id}/bids", status_code=201)
def place_bid(
    auction_id: int,
    payload: AuctionBidCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    if current_user.role != "buyer":
        raise HTTPException(status_code=403, detail="Hanya akun Buyer yang dapat mengajukan penawaran lelang.")
    if current_user.verification_status != "verified":
        raise HTTPException(
            status_code=403,
            detail="Akun Buyer Anda harus diverifikasi oleh Admin terlebih dahulu sebelum mengikuti lelang.",
        )

    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")
    if auc.status != "open":
        raise HTTPException(status_code=400, detail="Lelang sudah ditutup atau dibatalkan.")

    min_allowed = max(auc.opening_price_idr, auc.current_highest_bid_idr or 0)
    if payload.bid_price_idr <= min_allowed and auc.current_highest_bid_idr is not None:
        raise HTTPException(
            status_code=400,
            detail=f"Penawaran harus lebih tinggi dari penawaran tertinggi saat ini (Rp {int(min_allowed):,}/kg).",
        )
    if payload.bid_price_idr < auc.opening_price_idr:
        raise HTTPException(
            status_code=400,
            detail=f"Penawaran minimal sebesar harga pembukaan (Rp {int(auc.opening_price_idr):,}/kg).",
        )

    bid = AuctionBid(
        auction_id=auc.id,
        buyer_id=current_user.id,
        bid_price_idr=payload.bid_price_idr,
        notes=sanitize_text(payload.notes, 500),
    )
    db.add(bid)
    auc.current_highest_bid_idr = payload.bid_price_idr
    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "PLACE_BID",
        "auction",
        auc.lot_code,
        f"Penawaran Rp {int(payload.bid_price_idr):,}/kg",
    )
    db.commit()
    db.refresh(auc)
    return _serialize_auction(auc, include_reserve=False)


@router.patch("/{auction_id}/status")
def update_auction_status(
    auction_id: int,
    payload: AuctionStatusUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")

    if payload.status == "cancelled" and not (payload.cancel_reason or "").strip():
        raise HTTPException(status_code=400, detail="Pembatalan lelang wajib mencantumkan alasan.")

    auc.status = payload.status
    if payload.winner_buyer_id is not None:
        auc.winner_buyer_id = payload.winner_buyer_id
    if payload.cancel_reason:
        auc.cancel_reason = sanitize_text(payload.cancel_reason, 500)

    log_audit(
        db,
        current_user.id,
        current_user.full_name,
        "UPDATE_AUCTION_STATUS",
        "auction",
        auc.lot_code,
        f"Status -> {auc.status}",
    )
    db.commit()
    db.refresh(auc)
    return _serialize_auction(auc, include_reserve=True)


@router.put("/{auction_id}")
def update_auction(
    auction_id: int,
    payload: AuctionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")
    auc.title = sanitize_text(payload.title, 200) or auc.title
    auc.charcoal_type = sanitize_text(payload.charcoal_type, 120) or auc.charcoal_type
    auc.volume_tons = payload.volume_tons
    auc.specs = sanitize_text(payload.specs, 1000)
    auc.kabupaten = sanitize_text(payload.kabupaten, 120) or auc.kabupaten
    auc.opening_price_idr = payload.opening_price_idr
    auc.reserve_price_idr = payload.reserve_price_idr
    auc.end_time = payload.end_time
    log_audit(db, current_user.id, current_user.full_name, "UPDATE_AUCTION", "auction", auc.lot_code, auc.title)
    db.commit()
    db.refresh(auc)
    return _serialize_auction(auc, include_reserve=True)


@router.delete("/{auction_id}")
def delete_auction(
    auction_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_perdagangan")),
):
    auc = db.query(Auction).filter(Auction.id == auction_id).first()
    if not auc:
        raise HTTPException(status_code=404, detail="Lot lelang tidak ditemukan.")
    code = auc.lot_code
    db.query(AuctionBid).filter(AuctionBid.auction_id == auction_id).delete()
    db.delete(auc)
    log_audit(db, current_user.id, current_user.full_name, "DELETE_AUCTION", "auction", code, "Hapus lot lelang")
    db.commit()
    return {"ok": True}
