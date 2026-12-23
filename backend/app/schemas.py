from datetime import datetime
from typing import List, Optional
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Auth & Users
# ---------------------------------------------------------------------------

class LoginRequest(BaseModel):
    email: str = Field(..., min_length=3, max_length=180)
    password: str = Field(..., min_length=4, max_length=128)


class BuyerRegisterRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)
    company_name: Optional[str] = Field(None, max_length=200)
    country: Optional[str] = Field("Indonesia", max_length=100)
    address: Optional[str] = Field(None, max_length=500)
    business_type: Optional[str] = Field(None, max_length=120)
    product_needs: Optional[str] = Field(None, max_length=500)
    monthly_purchase_capacity_tons: Optional[float] = Field(None, ge=0)


class AdminCreateUserRequest(BaseModel):
    email: str = Field(..., min_length=5, max_length=180)
    password: str = Field(..., min_length=6, max_length=128)
    full_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)
    role: str = Field(..., pattern="^(super_admin|admin_operasional|admin_perdagangan|buyer)$")


class BuyerVerifyRequest(BaseModel):
    verification_status: str = Field(..., pattern="^(pending|verified|rejected)$")


class UpdateProfileRequest(BaseModel):
    full_name: Optional[str] = Field(None, min_length=2, max_length=150)
    email: Optional[str] = Field(None, min_length=5, max_length=180)
    phone: Optional[str] = Field(None, max_length=30)
    current_password: Optional[str] = Field(None, max_length=128)
    new_password: Optional[str] = Field(None, min_length=6, max_length=128)


class UserOut(BaseModel):
    id: int
    email: str
    full_name: str
    phone: Optional[str] = None
    role: str
    is_active: bool
    company_name: Optional[str] = None
    country: Optional[str] = None
    address: Optional[str] = None
    business_type: Optional[str] = None
    product_needs: Optional[str] = None
    monthly_purchase_capacity_tons: Optional[float] = None
    verification_status: str
    created_at: datetime

    model_config = {"from_attributes": True}


# ---------------------------------------------------------------------------
# Site Settings (SEO, Logo, Site Name, Theme Colors, WhatsApp, Social Media)
# ---------------------------------------------------------------------------

class SiteSettingUpdate(BaseModel):
    site_name: Optional[str] = Field(None, max_length=150)
    site_tagline: Optional[str] = Field(None, max_length=255)
    logo_url: Optional[str] = Field(None, max_length=500)
    favicon_url: Optional[str] = Field(None, max_length=500)
    hero_title: Optional[str] = Field(None, max_length=255)
    hero_subtitle: Optional[str] = Field(None, max_length=1000)
    hero_badge_text: Optional[str] = Field(None, max_length=255)
    section_supply_title: Optional[str] = Field(None, max_length=255)
    section_supply_subtitle: Optional[str] = Field(None, max_length=1000)
    section_catalog_title: Optional[str] = Field(None, max_length=255)
    section_catalog_subtitle: Optional[str] = Field(None, max_length=1000)
    section_auction_title: Optional[str] = Field(None, max_length=255)
    section_auction_subtitle: Optional[str] = Field(None, max_length=1000)
    section_about_title: Optional[str] = Field(None, max_length=255)
    section_about_subtitle: Optional[str] = Field(None, max_length=1000)
    pillar_1_title: Optional[str] = Field(None, max_length=150)
    pillar_1_desc: Optional[str] = Field(None, max_length=600)
    pillar_2_title: Optional[str] = Field(None, max_length=150)
    pillar_2_desc: Optional[str] = Field(None, max_length=600)
    pillar_3_title: Optional[str] = Field(None, max_length=150)
    pillar_3_desc: Optional[str] = Field(None, max_length=600)
    pillar_4_title: Optional[str] = Field(None, max_length=150)
    pillar_4_desc: Optional[str] = Field(None, max_length=600)

    theme_preset: Optional[str] = Field(None, max_length=50)
    theme_primary_color: Optional[str] = Field(None, max_length=20)
    theme_secondary_color: Optional[str] = Field(None, max_length=20)
    theme_accent_color: Optional[str] = Field(None, max_length=20)

    whatsapp_number: Optional[str] = Field(None, max_length=30)
    whatsapp_default_message: Optional[str] = Field(None, max_length=500)
    contact_email: Optional[str] = Field(None, max_length=180)
    contact_address: Optional[str] = Field(None, max_length=300)

    social_instagram: Optional[str] = Field(None, max_length=300)
    social_facebook: Optional[str] = Field(None, max_length=300)
    social_linkedin: Optional[str] = Field(None, max_length=300)
    social_youtube: Optional[str] = Field(None, max_length=300)
    social_tiktok: Optional[str] = Field(None, max_length=300)

    seo_meta_title: Optional[str] = Field(None, max_length=200)
    seo_meta_description: Optional[str] = Field(None, max_length=500)
    seo_meta_keywords: Optional[str] = Field(None, max_length=1000)
    seo_og_image: Optional[str] = Field(None, max_length=500)
    seo_canonical_url: Optional[str] = Field(None, max_length=300)
    seo_google_verification: Optional[str] = Field(None, max_length=200)
    seo_robots_index: Optional[bool] = None


# ---------------------------------------------------------------------------
# Regions & Ports
# ---------------------------------------------------------------------------

class RegionCreate(BaseModel):
    province: str = Field("Maluku Utara", max_length=120)
    kabupaten: str = Field(..., min_length=2, max_length=120)
    kecamatan: str = Field(..., min_length=2, max_length=120)
    desa: Optional[str] = Field(None, max_length=120)
    latitude: Optional[float] = None
    longitude: Optional[float] = None


class PortCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=150)
    kabupaten: str = Field(..., min_length=2, max_length=120)
    location: Optional[str] = Field(None, max_length=255)
    service_type: Optional[str] = Field(None, max_length=120)
    served_regions: Optional[str] = Field(None, max_length=1000)
    logistics_notes: Optional[str] = Field(None, max_length=1000)
    latitude: Optional[float] = None
    longitude: Optional[float] = None


# ---------------------------------------------------------------------------
# Local Suppliers & Artisans
# ---------------------------------------------------------------------------

class SupplierCreate(BaseModel):
    supplier_code: Optional[str] = Field(None, max_length=40)
    name: str = Field(..., min_length=2, max_length=180)
    pic_name: str = Field(..., min_length=2, max_length=150)
    phone: Optional[str] = Field(None, max_length=30)
    province: str = Field("Maluku Utara", max_length=120)
    kabupaten: str = Field(..., min_length=2, max_length=120)
    kecamatan: str = Field(..., min_length=2, max_length=120)
    service_area: Optional[str] = Field(None, max_length=255)
    collection_capacity_tons: float = Field(0.0, ge=0)
    nearest_port_id: Optional[int] = None
    is_active: bool = True
    notes: Optional[str] = Field(None, max_length=1000)


class ArtisanCreate(BaseModel):
    member_code: Optional[str] = Field(None, max_length=40)
    full_name: str = Field(..., min_length=2, max_length=150)
    internal_id_number: Optional[str] = Field(None, max_length=80)
    phone: Optional[str] = Field(None, max_length=30)
    province: str = Field("Maluku Utara", max_length=120)
    kabupaten: str = Field(..., min_length=2, max_length=120)
    kecamatan: str = Field(..., min_length=2, max_length=120)
    desa: Optional[str] = Field(None, max_length=120)
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    monthly_capacity_tons: float = Field(0.0, ge=0)
    charcoal_type: str = Field("Arang Batok Kelapa", max_length=120)
    supplier_id: Optional[int] = None
    membership_status: str = Field("aktif", pattern="^(aktif|nonaktif)$")
    notes: Optional[str] = Field(None, max_length=1000)


# ---------------------------------------------------------------------------
# Products
# ---------------------------------------------------------------------------

class ProductCreate(BaseModel):
    name: str = Field(..., min_length=2, max_length=200)
    charcoal_type: str = Field("Arang Batok Kelapa", max_length=120)
    grade: str = Field("", max_length=50)
    description: Optional[str] = Field(None, max_length=3000)
    image_url: Optional[str] = Field(None, max_length=500)
    gallery_urls: Optional[List[str]] = None
    video_url: Optional[str] = Field(None, max_length=500)
    province: str = Field("Maluku Utara", max_length=120)
    kabupaten: str = Field(..., max_length=120)
    kecamatan: str = Field(..., max_length=120)
    nearest_port_id: Optional[int] = None
    managed_by_admin_name: Optional[str] = Field(None, max_length=150)
    managed_by_admin_whatsapp: Optional[str] = Field(None, max_length=30)
    source_artisan_id: Optional[int] = None
    source_supplier_id: Optional[int] = None
    stock_tons: float = Field(0.0, ge=0)
    bag_count: int = Field(0, ge=0)
    weight_per_bag_kg: float = Field(50.0, gt=0)
    dryness_level: Optional[str] = Field(None, max_length=80)
    moisture_percent: Optional[float] = Field(None, ge=0, le=100)
    physical_specs: Optional[str] = Field(None, max_length=1000)
    monthly_production_capacity_tons: float = Field(0.0, ge=0)
    shipping_readiness: str = Field("Siap Kirim", max_length=80)
    indicative_price_idr: Optional[float] = Field(None, ge=0)
    price_negotiable: bool = True
    is_verified: bool = True
    is_featured: bool = False
    publication_status: str = Field("published", pattern="^(published|draft|archived)$")


# ---------------------------------------------------------------------------
# Stock / Inventory
# ---------------------------------------------------------------------------

STOCK_STATUSES = (
    "stok_dilaporkan",
    "menunggu_verifikasi",
    "stok_terverifikasi",
    "siap_dijual",
    "dialokasikan",
    "dalam_pengumpulan",
    "siap_dikirim",
    "sudah_dikirim",
    "terjual",
    "dibatalkan",
)


class StockBatchCreate(BaseModel):
    product_id: Optional[int] = None
    charcoal_type: str = Field("Arang Batok Kelapa", max_length=120)
    grade: str = Field("", max_length=50)
    owner_type: str = Field("artisan", pattern="^(artisan|supplier)$")
    artisan_id: Optional[int] = None
    supplier_id: Optional[int] = None
    province: str = Field("Maluku Utara", max_length=120)
    kabupaten: str = Field(..., max_length=120)
    kecamatan: str = Field(..., max_length=120)
    desa: Optional[str] = Field(None, max_length=120)
    storage_location: Optional[str] = Field(None, max_length=200)
    target_port_id: Optional[int] = None
    quantity_tons: float = Field(..., gt=0)
    bag_count: int = Field(0, ge=0)
    status: str = Field("stok_dilaporkan")
    notes: Optional[str] = Field(None, max_length=1000)


class StockBatchUpdate(BaseModel):
    quantity_tons: Optional[float] = Field(None, ge=0)
    bag_count: Optional[int] = Field(None, ge=0)
    status: Optional[str] = None
    storage_location: Optional[str] = Field(None, max_length=200)
    target_port_id: Optional[int] = None
    transfer_to_supplier_id: Optional[int] = None
    reason: str = Field(..., min_length=3, max_length=500)


# ---------------------------------------------------------------------------
# Auctions
# ---------------------------------------------------------------------------

class AuctionCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    product_id: Optional[int] = None
    charcoal_type: str = Field("Arang Batok Kelapa", max_length=120)
    grade: str = Field("", max_length=50)
    volume_tons: float = Field(..., gt=0)
    specs: Optional[str] = Field(None, max_length=1000)
    kabupaten: str = Field(..., max_length=120)
    port_name: str = Field("", max_length=150)
    opening_price_idr: float = Field(..., gt=0)
    reserve_price_idr: Optional[float] = Field(None, ge=0)
    end_time: datetime


class AuctionBidCreate(BaseModel):
    bid_price_idr: float = Field(..., gt=0)
    notes: Optional[str] = Field(None, max_length=500)


class AuctionStatusUpdate(BaseModel):
    status: str = Field(..., pattern="^(open|closed|awarded|cancelled)$")
    winner_buyer_id: Optional[int] = None
    cancel_reason: Optional[str] = Field(None, max_length=500)


# ---------------------------------------------------------------------------
# RFQ & Negotiation
# ---------------------------------------------------------------------------

class RFQCreate(BaseModel):
    buyer_name: str = Field(..., min_length=2, max_length=150)
    buyer_company: Optional[str] = Field(None, max_length=200)
    buyer_email: str = Field(..., min_length=5, max_length=180)
    buyer_phone: Optional[str] = Field(None, max_length=30)
    product_id: Optional[int] = None
    charcoal_type: str = Field("Arang Batok Kelapa", max_length=120)
    grade: str = Field("", max_length=50)
    quantity_tons: float = Field(..., gt=0)
    destination_port: str = Field("", max_length=180)
    target_price_idr: Optional[float] = Field(None, ge=0)
    needed_by_date: Optional[str] = Field(None, max_length=60)
    notes: Optional[str] = Field(None, max_length=2000)


class RFQAdminUpdate(BaseModel):
    admin_quoted_price_idr: Optional[float] = Field(None, ge=0)
    status: Optional[str] = Field(
        None,
        pattern="^(submitted|reviewing|quoted|negotiating|agreed|rejected|converted_to_order)$",
    )


class RFQMessageCreate(BaseModel):
    message: str = Field(..., min_length=1, max_length=2000)
    offered_price_idr: Optional[float] = Field(None, ge=0)


# ---------------------------------------------------------------------------
# Supply Consolidation
# ---------------------------------------------------------------------------

class ConsolidationCreate(BaseModel):
    title: str = Field(..., min_length=3, max_length=200)
    target_tonnage: float = Field(..., gt=0)
    grade: str = Field("", max_length=50)
    target_port_name: Optional[str] = Field("", max_length=150)
    order_id: Optional[int] = None
    qc_notes: Optional[str] = Field(None, max_length=1000)


class ConsolidationItemCreate(BaseModel):
    source_type: str = Field(..., pattern="^(supplier|artisan)$")
    supplier_id: Optional[int] = None
    artisan_id: Optional[int] = None
    batch_id: Optional[int] = None
    source_name: str = Field(..., min_length=2, max_length=180)
    allocated_tons: float = Field(..., gt=0)


class ConsolidationStatusUpdate(BaseModel):
    status: str = Field(
        ..., pattern="^(planning|collecting|qc_check|ready_to_ship|shipped|completed)$"
    )
    qc_notes: Optional[str] = Field(None, max_length=1000)


# ---------------------------------------------------------------------------
# Orders & Shipping
# ---------------------------------------------------------------------------

ORDER_STATUSES = (
    "permintaan_diterima",
    "negosiasi",
    "menunggu_persetujuan",
    "pesanan_dikonfirmasi",
    "pengumpulan_barang",
    "pemeriksaan_barang",
    "siap_dikirim",
    "dalam_pengiriman",
    "diterima_buyer",
    "selesai",
)


class OrderCreate(BaseModel):
    rfq_id: Optional[int] = None
    auction_id: Optional[int] = None
    buyer_id: Optional[int] = None
    buyer_name: str = Field(..., min_length=2, max_length=150)
    buyer_company: Optional[str] = Field(None, max_length=200)
    product_name: str = Field(..., min_length=2, max_length=200)
    grade: str = Field("", max_length=50)
    quantity_tons: float = Field(..., gt=0)
    agreed_price_idr_per_kg: float = Field(..., gt=0)
    logistics_cost_idr: float = Field(0.0, ge=0)
    supply_source_summary: Optional[str] = Field(None, max_length=2000)
    origin_port: Optional[str] = Field(None, max_length=150)
    destination_port: Optional[str] = Field(None, max_length=150)
    container_number: Optional[str] = Field(None, max_length=100)
    notes: Optional[str] = Field(None, max_length=1000)


class OrderUpdate(BaseModel):
    status: Optional[str] = None
    payment_status: Optional[str] = Field(None, pattern="^(unpaid|dp_paid|paid|verified)$")
    payment_proof_url: Optional[str] = Field(None, max_length=500)
    document_url: Optional[str] = Field(None, max_length=500)
    container_number: Optional[str] = Field(None, max_length=100)
    logistics_cost_idr: Optional[float] = Field(None, ge=0)
    supply_source_summary: Optional[str] = Field(None, max_length=2000)
    notes: Optional[str] = Field(None, max_length=1000)
