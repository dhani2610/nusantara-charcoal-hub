import io
from collections import defaultdict
from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from openpyxl import Workbook
from sqlalchemy.orm import Session

from ..database import get_db
from ..models import (
    Artisan,
    Auction,
    LocalSupplier,
    Order,
    Port,
    Product,
    RFQ,
    StockBatch,
    User,
)
from ..security import require_roles

router = APIRouter(prefix="/api/analytics", tags=["Analytics & Reporting"])


@router.get("/public-summary")
def public_summary(db: Session = Depends(get_db)):
    """Safe aggregate statistics for the Public Homepage (synced live with Artisans & StockBatches)."""
    active_artisans_list = db.query(Artisan).filter(Artisan.membership_status == "aktif").all()
    artisans_count = len(active_artisans_list)
    suppliers_count = db.query(LocalSupplier).filter(LocalSupplier.is_active == True).count()
    products = db.query(Product).filter(Product.publication_status == "published").all()
    active_batches = (
        db.query(StockBatch)
        .filter(
            StockBatch.quantity_tons > 0,
            StockBatch.status.notin_(["terjual", "dibatalkan", "sudah_dikirim"]),
        )
        .all()
    )

    # Primary source of truth: StockBatches (anti double-counting) & Active Artisans capacity
    # Fallback to Products if no batches/artisans exist yet
    batch_stock_tons = round(sum(b.quantity_tons for b in active_batches), 1)
    product_stock_tons = round(sum(p.stock_tons for p in products), 1)
    total_ready_tons = batch_stock_tons if active_batches else product_stock_tons

    artisan_capacity = round(sum(a.monthly_capacity_tons for a in active_artisans_list), 1)
    product_capacity = round(sum(p.monthly_production_capacity_tons for p in products), 1)
    total_monthly_capacity = artisan_capacity if artisan_capacity > 0 else product_capacity

    open_auctions = db.query(Auction).filter(Auction.status == "open").count()

    by_kabupaten = defaultdict(float)
    if active_batches:
        for b in active_batches:
            by_kabupaten[b.kabupaten] += b.quantity_tons
    else:
        for p in products:
            by_kabupaten[p.kabupaten] += p.stock_tons

    return {
        "active_artisans": artisans_count,
        "active_suppliers": suppliers_count,
        "published_products": len(products),
        "total_ready_stock_tons": total_ready_tons,
        "total_monthly_capacity_tons": total_monthly_capacity,
        "open_auctions": open_auctions,
        "supply_by_kabupaten": [
            {"kabupaten": k, "stock_tons": round(v, 1)}
            for k, v in sorted(by_kabupaten.items(), key=lambda x: -x[1])
            if v > 0
        ],
    }


@router.get("/regional-stock")
def public_regional_stock(
    province: str = "",
    kabupaten: str = "",
    kecamatan: str = "",
    db: Session = Depends(get_db),
):
    """
    Aggregates actual available stock by Province -> Kabupaten (or Kecamatan when filtered)
    from StockBatches (primary) with Artisan capacity, falling back to Products if no batches exist.
    Returns ONLY regions that actually have stock > 0!
    """
    active_batches = (
        db.query(StockBatch)
        .filter(
            StockBatch.quantity_tons > 0,
            StockBatch.status.notin_(["terjual", "dibatalkan", "sudah_dikirim"]),
        )
        .all()
    )
    active_artisans = db.query(Artisan).filter(Artisan.membership_status == "aktif").all()
    products = db.query(Product).filter(
        Product.publication_status == "published",
        Product.stock_tons > 0,
    ).all()

    grouped = {}
    group_by_kecamatan = bool(kabupaten.strip() or kecamatan.strip())

    def add_entry(prov: str, kab: str, kec: str, stock: float, cap: float, count_inc: int):
        if not kab:
            return
        if province and prov.lower() != province.strip().lower():
            return
        if kabupaten and kab.lower() != kabupaten.strip().lower():
            return
        if kecamatan and kec.lower() != kecamatan.strip().lower():
            return

        key = (prov, kab, kec) if group_by_kecamatan else (prov, kab)
        if key not in grouped:
            grouped[key] = {
                "province": prov,
                "kabupaten": kab,
                "kecamatan_list": [],
                "total_stock_tons": 0.0,
                "monthly_capacity_tons": 0.0,
                "product_count": 0,
            }
        if kec and kec not in grouped[key]["kecamatan_list"]:
            grouped[key]["kecamatan_list"].append(kec)
        grouped[key]["total_stock_tons"] = round(grouped[key]["total_stock_tons"] + stock, 1)
        grouped[key]["monthly_capacity_tons"] = round(grouped[key]["monthly_capacity_tons"] + cap, 1)
        grouped[key]["product_count"] += count_inc

    if active_batches:
        for b in active_batches:
            add_entry(
                (b.province or "Maluku Utara").strip(),
                (b.kabupaten or "").strip(),
                (b.kecamatan or "").strip(),
                b.quantity_tons,
                0.0,
                1,
            )
        # Attach monthly production capacity from active artisans in matching regions
        for a in active_artisans:
            prov = (a.province or "Maluku Utara").strip()
            kab = (a.kabupaten or "").strip()
            kec = (a.kecamatan or "").strip()
            key = (prov, kab, kec) if group_by_kecamatan else (prov, kab)
            if key in grouped:
                grouped[key]["monthly_capacity_tons"] = round(
                    grouped[key]["monthly_capacity_tons"] + a.monthly_capacity_tons, 1
                )
    else:
        for p in products:
            add_entry(
                (p.province or "Maluku Utara").strip(),
                (p.kabupaten or "").strip(),
                (p.kecamatan or "").strip(),
                p.stock_tons,
                p.monthly_production_capacity_tons,
                1,
            )

    rows = []
    for v in grouped.values():
        if v["total_stock_tons"] > 0:
            rows.append({
                "province": v["province"],
                "kabupaten": v["kabupaten"],
                "kecamatan": ", ".join(v["kecamatan_list"]),
                "total_stock_tons": v["total_stock_tons"],
                "monthly_capacity_tons": v["monthly_capacity_tons"],
                "product_count": v["product_count"],
            })
    rows.sort(key=lambda x: -x["total_stock_tons"])
    return rows


@router.get("/dashboard")
def admin_dashboard_stats(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    artisans = db.query(Artisan).all()
    suppliers = db.query(LocalSupplier).all()
    batches = db.query(StockBatch).all()
    rfqs = db.query(RFQ).all()
    auctions = db.query(Auction).all()
    orders = db.query(Order).all()
    buyers = db.query(User).filter(User.role == "buyer").all()

    active_artisans = [a for a in artisans if a.membership_status == "aktif"]
    active_suppliers = [s for s in suppliers if s.is_active]

    verified_stock = sum(
        b.quantity_tons for b in batches if b.status in ("stok_terverifikasi", "siap_dijual")
    )
    ready_to_sell_stock = sum(b.quantity_tons for b in batches if b.status == "siap_dijual")

    stock_by_grade = defaultdict(float)
    stock_by_kabupaten = defaultdict(float)
    stock_by_port = defaultdict(float)
    for b in batches:
        if b.status not in ("terjual", "dibatalkan", "sudah_dikirim"):
            stock_by_grade[b.grade] += b.quantity_tons
            stock_by_kabupaten[b.kabupaten] += b.quantity_tons
            port_name = b.target_port.name if b.target_port else "Belum Ditentukan"
            stock_by_port[port_name] += b.quantity_tons

    artisans_by_kabupaten = defaultdict(int)
    for a in artisans:
        artisans_by_kabupaten[a.kabupaten] += 1

    total_sold_tons = sum(o.quantity_tons for o in orders if o.status in ("dalam_pengiriman", "diterima_buyer", "selesai"))
    total_order_value = sum(o.total_value_idr for o in orders)

    return {
        "members": {
            "total_artisans": len(artisans),
            "active_artisans": len(active_artisans),
            "total_suppliers": len(suppliers),
            "active_suppliers": len(active_suppliers),
            "total_buyers": len(buyers),
            "verified_buyers": len([b for b in buyers if b.verification_status == "verified"]),
            "artisans_by_kabupaten": dict(artisans_by_kabupaten),
            "artisans_list": [
                {
                    "id": a.id,
                    "member_code": a.member_code,
                    "full_name": a.full_name,
                    "kabupaten": a.kabupaten,
                    "kecamatan": a.kecamatan,
                    "desa": a.desa or "-",
                    "supplier_name": a.supplier.name if a.supplier else "-",
                    "monthly_capacity_tons": a.monthly_capacity_tons,
                    "membership_status": a.membership_status,
                }
                for a in artisans
            ],
            "suppliers_list": [
                {
                    "id": s.id,
                    "supplier_code": s.supplier_code,
                    "name": s.name,
                    "pic_name": s.pic_name,
                    "kabupaten": s.kabupaten,
                    "kecamatan": s.kecamatan,
                    "artisan_count": len(s.artisans),
                    "collection_capacity_tons": s.collection_capacity_tons,
                    "is_active": s.is_active,
                }
                for s in suppliers
            ],
        },
        "inventory": {
            "monthly_capacity_tons": round(sum(a.monthly_capacity_tons for a in active_artisans), 1),
            "verified_stock_tons": round(verified_stock, 1),
            "ready_to_sell_tons": round(ready_to_sell_stock, 1),
            "stock_by_grade": [{"grade": k, "tons": round(v, 1)} for k, v in stock_by_grade.items()],
            "stock_by_kabupaten": [{"kabupaten": k, "tons": round(v, 1)} for k, v in stock_by_kabupaten.items()],
            "stock_by_port": [{"port": k, "tons": round(v, 1)} for k, v in stock_by_port.items()],
        },
        "trade": {
            "total_rfqs": len(rfqs),
            "open_rfqs": len([r for r in rfqs if r.status in ("submitted", "reviewing", "quoted", "negotiating")]),
            "total_auctions": len(auctions),
            "open_auctions": len([a for a in auctions if a.status == "open"]),
            "total_orders": len(orders),
            "total_sold_tons": round(total_sold_tons, 1),
            "total_transaction_value_idr": round(total_order_value, 0),
        },
    }


@router.get("/export/excel")
def export_report_excel(
    db: Session = Depends(get_db),
    current_user: User = Depends(require_roles("super_admin", "admin_operasional", "admin_perdagangan")),
):
    wb = Workbook()

    # Sheet 1: Stock Inventory
    ws1 = wb.active
    ws1.title = "Stok & Inventaris"
    ws1.append(["Kode Batch", "Jenis", "Grade", "Pemilik", "Kabupaten", "Kecamatan", "Tonase (Ton)", "Status", "Pelabuhan Tujuan"])
    for b in db.query(StockBatch).all():
        owner = b.supplier.name if b.owner_type == "supplier" and b.supplier else (b.artisan.full_name if b.artisan else "-")
        ws1.append([
            b.batch_code,
            b.charcoal_type,
            b.grade,
            f"{b.owner_type.upper()}: {owner}",
            b.kabupaten,
            b.kecamatan,
            b.quantity_tons,
            b.status,
            b.target_port.name if b.target_port else "-",
        ])

    # Sheet 2: Orders / Transactions
    ws2 = wb.create_sheet("Transaksi & Pesanan")
    ws2.append(["Kode Pesanan", "Buyer", "Perusahaan", "Produk", "Volume (Ton)", "Harga/kg (IDR)", "Total Nilai (IDR)", "Pembayaran", "Status"])
    for o in db.query(Order).all():
        ws2.append([
            o.order_code,
            o.buyer_name,
            o.buyer_company or "-",
            o.product_name,
            o.quantity_tons,
            o.agreed_price_idr_per_kg,
            o.total_value_idr,
            o.payment_status,
            o.status,
        ])

    # Sheet 3: Artisans
    ws3 = wb.create_sheet("Pengrajin & Petani")
    ws3.append(["ID Anggota", "Nama", "Kabupaten", "Kecamatan", "Desa", "Kapasitas/Bln (Ton)", "Status"])
    for a in db.query(Artisan).all():
        ws3.append([a.member_code, a.full_name, a.kabupaten, a.kecamatan, a.desa or "-", a.monthly_capacity_tons, a.membership_status])

    stream = io.BytesIO()
    wb.save(stream)
    stream.seek(0)
    return StreamingResponse(
        stream,
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="laporan-nusantara-charcoal-hub.xlsx"'},
    )
