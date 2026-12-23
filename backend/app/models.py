from datetime import datetime, timezone
from sqlalchemy import (
    Boolean,
    Column,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
)
from sqlalchemy.orm import relationship

from .database import Base


def utcnow():
    return datetime.now(timezone.utc)


class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    email = Column(String(180), unique=True, index=True, nullable=False)
    password_hash = Column(String(255), nullable=False)
    full_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=True)
    # Roles: super_admin, admin_operasional, admin_perdagangan, buyer
    role = Column(String(40), nullable=False, default="buyer", index=True)
    is_active = Column(Boolean, default=True, nullable=False)

    # Buyer-specific profile fields
    company_name = Column(String(200), nullable=True)
    country = Column(String(100), nullable=True, default="Indonesia")
    address = Column(Text, nullable=True)
    business_type = Column(String(120), nullable=True)
    product_needs = Column(Text, nullable=True)
    monthly_purchase_capacity_tons = Column(Float, nullable=True)
    # pending, verified, rejected
    verification_status = Column(String(30), default="verified", nullable=False)

    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class SiteSetting(Base):
    __tablename__ = "site_settings"

    id = Column(Integer, primary_key=True, default=1)
    site_name = Column(String(150), nullable=False, default="Nusantara Charcoal Hub")
    site_tagline = Column(
        String(255),
        nullable=False,
        default="Pusat Perdagangan & Konsolidasi Arang Batok Kelapa Maluku Utara",
    )
    logo_url = Column(String(500), nullable=True, default="")
    favicon_url = Column(String(500), nullable=True, default="")
    hero_title = Column(
        String(255),
        nullable=False,
        default="Pasokan Arang Batok Kelapa Terverifikasi dari Maluku Utara",
    )
    hero_subtitle = Column(
        Text,
        nullable=False,
        default="Menghubungkan ratusan pengrajin, supplier lokal, dan buyer nasional maupun internasional dalam satu sistem perdagangan terintegrasi.",
    )
    hero_badge_text = Column(
        String(255),
        nullable=False,
        default="Platform Resmi Komunitas Arang Batok Kelapa • Indonesia",
    )
    section_supply_title = Column(
        String(255),
        nullable=False,
        default="Stok Aktual Berdasarkan Wilayah",
    )
    section_supply_subtitle = Column(
        Text,
        nullable=False,
        default="Pantau ketersediaan stok arang batok kelapa terverifikasi per kabupaten dan kecamatan di seluruh Indonesia.",
    )
    section_catalog_title = Column(
        String(255),
        nullable=False,
        default="Pasokan Arang Batok Kelapa Terverifikasi",
    )
    section_catalog_subtitle = Column(
        Text,
        nullable=False,
        default="Produk pilihan langsung dari jaringan pengrajin dan supplier lokal.",
    )
    section_auction_title = Column(
        String(255),
        nullable=False,
        default="Penawaran Lot Arang Batok Kelapa",
    )
    section_auction_subtitle = Column(
        Text,
        nullable=False,
        default="Ikuti lelang komoditas transparan dengan verifikasi langsung oleh Admin.",
    )
    section_about_title = Column(
        String(255),
        nullable=False,
        default="Tata Kelola Perdagangan Terpadu",
    )
    section_about_subtitle = Column(
        Text,
        nullable=False,
        default="Seluruh proses konsolidasi, kualitas, dan transaksi dikelola secara profesional.",
    )
    pillar_1_title = Column(String(150), nullable=False, default="Kendali Penuh Admin")
    pillar_1_desc = Column(Text, nullable=False, default="Seluruh verifikasi stok, kualitas, negosiasi, dan transaksi dikelola transparan melalui admin resmi.")
    pillar_2_title = Column(String(150), nullable=False, default="Konsolidasi Pasokan")
    pillar_2_desc = Column(Text, nullable=False, default="Menggabungkan stok dari banyak pengrajin & supplier lokal untuk memenuhi pesanan volume besar.")
    pillar_3_title = Column(String(150), nullable=False, default="Anti Double-Counting")
    pillar_3_desc = Column(Text, nullable=False, default="Setiap batch stok memiliki riwayat kepemilikan & alokasi ketat sehingga volume selalu akurat.")
    pillar_4_title = Column(String(150), nullable=False, default="Pemberdayaan Pengrajin")
    pillar_4_desc = Column(Text, nullable=False, default="Pengrajin desa cukup fokus pada kualitas produksi; pemasaran & perdagangan ditangani terpusat.")

    # Dynamic Theme Colors (Hijau Putih default, customizable!)
    theme_preset = Column(String(50), nullable=False, default="emerald")
    theme_primary_color = Column(String(20), nullable=False, default="#059669")
    theme_secondary_color = Column(String(20), nullable=False, default="#047857")
    theme_accent_color = Column(String(20), nullable=False, default="#10b981")

    # Admin Contact & WhatsApp Overlay
    whatsapp_number = Column(String(30), nullable=False, default="6281234567890")
    whatsapp_default_message = Column(
        String(500),
        nullable=False,
        default="Halo Admin Nusantara Charcoal Hub, saya tertarik dengan pasokan arang batok kelapa.",
    )
    contact_email = Column(String(180), nullable=False, default="admin@nusantaracharcoal.id")
    contact_address = Column(
        String(300),
        nullable=False,
        default="Jl. Pahlawan Revolusi, Ternate, Maluku Utara, Indonesia",
    )

    # Social Media Links
    social_instagram = Column(String(300), nullable=True, default="https://instagram.com/nusantaracharcoal")
    social_facebook = Column(String(300), nullable=True, default="https://facebook.com/nusantaracharcoal")
    social_linkedin = Column(String(300), nullable=True, default="https://linkedin.com/company/nusantaracharcoal")
    social_youtube = Column(String(300), nullable=True, default="")
    social_tiktok = Column(String(300), nullable=True, default="")

    # SEO Settings
    seo_meta_title = Column(
        String(200),
        nullable=False,
        default="Nusantara Charcoal Hub | Marketplace & Supplier Arang Batok Kelapa Maluku Utara",
    )
    seo_meta_description = Column(
        Text,
        nullable=False,
        default="Platform perdagangan, konsolidasi pasokan, dan lelang arang batok kelapa kualitas ekspor langsung dari jaringan pengrajin dan supplier lokal Maluku Utara.",
    )
    seo_meta_keywords = Column(
        Text,
        nullable=False,
        default="arang batok kelapa, coconut shell charcoal, supplier arang maluku utara, ekspor arang batok, marketplace arang, halmahera selatan, pelabuhan babang, nusantara charcoal hub",
    )
    seo_og_image = Column(String(500), nullable=True, default="")
    seo_canonical_url = Column(String(300), nullable=True, default="http://localhost:3000")
    seo_google_verification = Column(String(200), nullable=True, default="")
    seo_robots_index = Column(Boolean, default=True, nullable=False)

    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class Region(Base):
    __tablename__ = "regions"

    id = Column(Integer, primary_key=True, index=True)
    province = Column(String(120), nullable=False, default="Maluku Utara")
    kabupaten = Column(String(120), nullable=False, index=True)
    kecamatan = Column(String(120), nullable=False, index=True)
    desa = Column(String(120), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class Port(Base):
    __tablename__ = "ports"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(150), nullable=False, unique=True)
    kabupaten = Column(String(120), nullable=False, index=True)
    location = Column(String(255), nullable=True)
    service_type = Column(String(120), nullable=True)  # e.g., Kontainer, Curah, Domestik & Ekspor
    served_regions = Column(Text, nullable=True)       # Comma-separated served kabupaten/kecamatan
    logistics_notes = Column(Text, nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class LocalSupplier(Base):
    __tablename__ = "local_suppliers"

    id = Column(Integer, primary_key=True, index=True)
    supplier_code = Column(String(40), unique=True, index=True, nullable=False)  # e.g. SUP-HALSEL-001
    name = Column(String(180), nullable=False)
    pic_name = Column(String(150), nullable=False)
    phone = Column(String(30), nullable=True)
    province = Column(String(120), nullable=False, default="Maluku Utara")
    kabupaten = Column(String(120), nullable=False, index=True)
    kecamatan = Column(String(120), nullable=False, index=True)
    service_area = Column(String(255), nullable=True)
    collection_capacity_tons = Column(Float, default=0.0, nullable=False)
    nearest_port_id = Column(Integer, ForeignKey("ports.id"), nullable=True)
    is_active = Column(Boolean, default=True, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    nearest_port = relationship("Port", lazy="joined")
    artisans = relationship("Artisan", back_populates="supplier")


class Artisan(Base):
    __tablename__ = "artisans"

    id = Column(Integer, primary_key=True, index=True)
    member_code = Column(String(40), unique=True, index=True, nullable=False)  # e.g. NCH-0001
    full_name = Column(String(150), nullable=False)
    internal_id_number = Column(String(80), nullable=True)
    phone = Column(String(30), nullable=True)
    province = Column(String(120), default="Maluku Utara", nullable=False)
    kabupaten = Column(String(120), nullable=False, index=True)
    kecamatan = Column(String(120), nullable=False, index=True)
    desa = Column(String(120), nullable=True)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    monthly_capacity_tons = Column(Float, default=0.0, nullable=False)
    charcoal_type = Column(String(120), default="Arang Batok Kelapa", nullable=False)
    supplier_id = Column(Integer, ForeignKey("local_suppliers.id"), nullable=True)
    membership_status = Column(String(30), default="aktif", nullable=False)  # aktif, nonaktif
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    supplier = relationship("LocalSupplier", back_populates="artisans", lazy="joined")


class Product(Base):
    __tablename__ = "products"

    id = Column(Integer, primary_key=True, index=True)
    slug = Column(String(220), unique=True, index=True, nullable=False)
    name = Column(String(200), nullable=False)
    charcoal_type = Column(String(120), nullable=False, index=True)  # Arang Batok Kelapa, Briket Shisha, Granular, dll
    grade = Column(String(50), nullable=False, index=True)           # Grade A, Grade B, Grade Super Ekspor
    description = Column(Text, nullable=True)
    image_url = Column(String(500), nullable=True)
    gallery_urls = Column(Text, nullable=True)                       # JSON list of image URLs
    video_url = Column(String(500), nullable=True)

    province = Column(String(120), nullable=False, default="Maluku Utara", index=True)
    kabupaten = Column(String(120), nullable=False, index=True)
    kecamatan = Column(String(120), nullable=False, index=True)
    nearest_port_id = Column(Integer, ForeignKey("ports.id"), nullable=True)
    managed_by_admin_name = Column(String(150), nullable=True, default="Hendra Wijaya")
    managed_by_admin_whatsapp = Column(String(30), nullable=True, default="6281234567890")
    source_artisan_id = Column(Integer, ForeignKey("artisans.id"), nullable=True)
    source_supplier_id = Column(Integer, ForeignKey("local_suppliers.id"), nullable=True)

    stock_tons = Column(Float, default=0.0, nullable=False)
    bag_count = Column(Integer, default=0, nullable=False)
    weight_per_bag_kg = Column(Float, default=50.0, nullable=False)
    dryness_level = Column(String(80), nullable=True)                # Kering Oven / Kering Jemur <10%
    moisture_percent = Column(Float, nullable=True)
    physical_specs = Column(Text, nullable=True)                     # Mesh size, kadar abu, fixed carbon
    monthly_production_capacity_tons = Column(Float, default=0.0, nullable=False)
    shipping_readiness = Column(String(80), default="Siap Kirim", nullable=False)

    indicative_price_idr = Column(Float, nullable=True)              # Per kg IDR
    price_negotiable = Column(Boolean, default=True, nullable=False)
    is_verified = Column(Boolean, default=True, nullable=False)
    is_featured = Column(Boolean, default=False, nullable=False)
    # published, draft, archived
    publication_status = Column(String(30), default="published", nullable=False, index=True)

    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    nearest_port = relationship("Port", lazy="joined")


# 10 Stock Statuses per specification:
# 1. stok_dilaporkan
# 2. menunggu_verifikasi
# 3. stok_terverifikasi
# 4. siap_dijual
# 5. dialokasikan
# 6. dalam_pengumpulan
# 7. siap_dikirim
# 8. sudah_dikirim
# 9. terjual
# 10. dibatalkan

class StockBatch(Base):
    __tablename__ = "stock_batches"

    id = Column(Integer, primary_key=True, index=True)
    batch_code = Column(String(50), unique=True, index=True, nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    charcoal_type = Column(String(120), nullable=False)
    grade = Column(String(50), nullable=False)

    # Anti-double-counting ownership tracking:
    # owner_type is either 'artisan' or 'supplier'.
    # If transferred from artisan to supplier, source_artisan_id records origin while
    # owner_type becomes 'supplier' (never counted twice!).
    owner_type = Column(String(30), nullable=False, default="artisan")  # artisan | supplier
    artisan_id = Column(Integer, ForeignKey("artisans.id"), nullable=True)
    supplier_id = Column(Integer, ForeignKey("local_suppliers.id"), nullable=True)
    source_artisan_id = Column(Integer, ForeignKey("artisans.id"), nullable=True)

    province = Column(String(120), nullable=False, default="Maluku Utara", index=True)
    kabupaten = Column(String(120), nullable=False, index=True)
    kecamatan = Column(String(120), nullable=False, index=True)
    desa = Column(String(120), nullable=True)
    storage_location = Column(String(200), nullable=True)
    target_port_id = Column(Integer, ForeignKey("ports.id"), nullable=True)

    quantity_tons = Column(Float, nullable=False, default=0.0)
    bag_count = Column(Integer, nullable=False, default=0)
    status = Column(String(40), nullable=False, default="stok_dilaporkan", index=True)
    allocated_order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    allocated_consolidation_id = Column(Integer, ForeignKey("consolidations.id"), nullable=True)

    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    artisan = relationship("Artisan", foreign_keys=[artisan_id], lazy="joined")
    supplier = relationship("LocalSupplier", foreign_keys=[supplier_id], lazy="joined")
    target_port = relationship("Port", lazy="joined")


class StockHistory(Base):
    __tablename__ = "stock_history"

    id = Column(Integer, primary_key=True, index=True)
    batch_id = Column(Integer, ForeignKey("stock_batches.id"), nullable=False, index=True)
    quantity_before = Column(Float, nullable=False)
    quantity_after = Column(Float, nullable=False)
    status_before = Column(String(40), nullable=True)
    status_after = Column(String(40), nullable=True)
    change_source = Column(String(100), nullable=False)  # e.g. manual_update, transfer_to_supplier, consolidation_alloc
    changed_by_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    changed_by_name = Column(String(150), nullable=False)
    reason = Column(Text, nullable=False)
    created_at = Column(DateTime, default=utcnow, nullable=False)


class Auction(Base):
    __tablename__ = "auctions"

    id = Column(Integer, primary_key=True, index=True)
    lot_code = Column(String(50), unique=True, index=True, nullable=False)  # e.g. NCH-AUC-001
    title = Column(String(200), nullable=False)
    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    charcoal_type = Column(String(120), nullable=False)
    grade = Column(String(50), nullable=False)
    volume_tons = Column(Float, nullable=False)
    specs = Column(Text, nullable=True)
    kabupaten = Column(String(120), nullable=False)
    port_name = Column(String(150), nullable=False)

    opening_price_idr = Column(Float, nullable=False)   # per kg
    reserve_price_idr = Column(Float, nullable=True)    # hidden min price
    current_highest_bid_idr = Column(Float, nullable=True)

    start_time = Column(DateTime, default=utcnow, nullable=False)
    end_time = Column(DateTime, nullable=False)
    # open, closed, awarded, cancelled
    status = Column(String(30), default="open", nullable=False, index=True)
    winner_buyer_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    cancel_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    bids = relationship("AuctionBid", back_populates="auction", order_by="desc(AuctionBid.bid_price_idr)")
    winner_buyer = relationship("User", foreign_keys=[winner_buyer_id], lazy="joined")


class AuctionBid(Base):
    __tablename__ = "auction_bids"

    id = Column(Integer, primary_key=True, index=True)
    auction_id = Column(Integer, ForeignKey("auctions.id"), nullable=False, index=True)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    bid_price_idr = Column(Float, nullable=False)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    auction = relationship("Auction", back_populates="bids")
    buyer = relationship("User", lazy="joined")


class RFQ(Base):
    __tablename__ = "rfqs"

    id = Column(Integer, primary_key=True, index=True)
    rfq_code = Column(String(50), unique=True, index=True, nullable=False)  # RFQ-2026-001
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    buyer_name = Column(String(150), nullable=False)
    buyer_company = Column(String(200), nullable=True)
    buyer_email = Column(String(180), nullable=False)
    buyer_phone = Column(String(30), nullable=True)

    product_id = Column(Integer, ForeignKey("products.id"), nullable=True)
    charcoal_type = Column(String(120), nullable=False)
    grade = Column(String(50), nullable=False)
    quantity_tons = Column(Float, nullable=False)
    destination_port = Column(String(180), nullable=False)
    target_price_idr = Column(Float, nullable=True)
    needed_by_date = Column(String(60), nullable=True)
    notes = Column(Text, nullable=True)

    admin_quoted_price_idr = Column(Float, nullable=True)
    # submitted, reviewing, quoted, negotiating, agreed, rejected, converted_to_order
    status = Column(String(40), default="submitted", nullable=False, index=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)

    messages = relationship("RFQMessage", back_populates="rfq", order_by="asc(RFQMessage.created_at)")


class RFQMessage(Base):
    __tablename__ = "rfq_messages"

    id = Column(Integer, primary_key=True, index=True)
    rfq_id = Column(Integer, ForeignKey("rfqs.id"), nullable=False, index=True)
    sender_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    sender_name = Column(String(150), nullable=False)
    sender_role = Column(String(40), nullable=False)
    message = Column(Text, nullable=False)
    offered_price_idr = Column(Float, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    rfq = relationship("RFQ", back_populates="messages")


class Consolidation(Base):
    __tablename__ = "consolidations"

    id = Column(Integer, primary_key=True, index=True)
    consolidation_code = Column(String(50), unique=True, index=True, nullable=False)  # KONS-2026-001
    title = Column(String(200), nullable=False)
    target_tonnage = Column(Float, nullable=False)
    collected_tonnage = Column(Float, default=0.0, nullable=False)
    grade = Column(String(50), nullable=False)
    target_port_name = Column(String(150), nullable=True)
    # planning, collecting, qc_check, ready_to_ship, shipped, completed
    status = Column(String(40), default="planning", nullable=False)
    qc_notes = Column(Text, nullable=True)
    order_id = Column(Integer, ForeignKey("orders.id"), nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)

    items = relationship("ConsolidationItem", back_populates="consolidation", cascade="all, delete-orphan")


class ConsolidationItem(Base):
    __tablename__ = "consolidation_items"

    id = Column(Integer, primary_key=True, index=True)
    consolidation_id = Column(Integer, ForeignKey("consolidations.id"), nullable=False, index=True)
    source_type = Column(String(30), nullable=False)  # supplier | artisan
    supplier_id = Column(Integer, ForeignKey("local_suppliers.id"), nullable=True)
    artisan_id = Column(Integer, ForeignKey("artisans.id"), nullable=True)
    batch_id = Column(Integer, ForeignKey("stock_batches.id"), nullable=True)
    source_name = Column(String(180), nullable=False)
    allocated_tons = Column(Float, nullable=False)
    qc_status = Column(String(40), default="pending", nullable=False)  # pending, passed, rejected
    created_at = Column(DateTime, default=utcnow, nullable=False)

    consolidation = relationship("Consolidation", back_populates="items")


# 10 Order Statuses per specification:
# 1. permintaan_diterima
# 2. negosiasi
# 3. menunggu_persetujuan
# 4. pesanan_dikonfirmasi
# 5. pengumpulan_barang
# 6. pemeriksaan_barang
# 7. siap_dikirim
# 8. dalam_pengiriman
# 9. diterima_buyer
# 10. selesai

class Order(Base):
    __tablename__ = "orders"

    id = Column(Integer, primary_key=True, index=True)
    order_code = Column(String(50), unique=True, index=True, nullable=False)  # ORD-2026-001
    rfq_id = Column(Integer, ForeignKey("rfqs.id"), nullable=True)
    auction_id = Column(Integer, ForeignKey("auctions.id"), nullable=True)
    buyer_id = Column(Integer, ForeignKey("users.id"), nullable=True, index=True)
    buyer_name = Column(String(150), nullable=False)
    buyer_company = Column(String(200), nullable=True)

    product_name = Column(String(200), nullable=False)
    grade = Column(String(50), nullable=False)
    quantity_tons = Column(Float, nullable=False)
    agreed_price_idr_per_kg = Column(Float, nullable=False)
    total_value_idr = Column(Float, nullable=False)
    logistics_cost_idr = Column(Float, default=0.0, nullable=False)
    supply_source_summary = Column(Text, nullable=True)

    origin_port = Column(String(150), nullable=True)
    destination_port = Column(String(150), nullable=True)
    container_number = Column(String(100), nullable=True)

    # unpaid, dp_paid, paid, verified
    payment_status = Column(String(40), default="unpaid", nullable=False)
    payment_proof_url = Column(String(500), nullable=True)
    document_url = Column(String(500), nullable=True)

    status = Column(String(40), default="permintaan_diterima", nullable=False, index=True)
    notes = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
    updated_at = Column(DateTime, default=utcnow, onupdate=utcnow, nullable=False)


class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    user_id = Column(Integer, ForeignKey("users.id"), nullable=True)
    user_name = Column(String(150), nullable=False)
    action = Column(String(100), nullable=False, index=True)
    entity_type = Column(String(100), nullable=False, index=True)
    entity_id = Column(String(100), nullable=True)
    details = Column(Text, nullable=True)
    created_at = Column(DateTime, default=utcnow, nullable=False)
