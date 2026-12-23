import json
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from .models import (
    Artisan,
    Auction,
    AuctionBid,
    AuditLog,
    Consolidation,
    ConsolidationItem,
    LocalSupplier,
    Order,
    Port,
    Product,
    Region,
    RFQ,
    RFQMessage,
    SiteSetting,
    StockBatch,
    StockHistory,
    User,
)
from .security import hash_password


def seed_database(db: Session):
    # 1. Site Settings (Hijau Putih Default + Customizable Theme + SEO + WhatsApp)
    if not db.query(SiteSetting).first():
        db.add(
            SiteSetting(
                id=1,
                site_name="Nusantara Charcoal Hub",
                site_tagline="Pusat Perdagangan & Konsolidasi Arang Batok Kelapa Maluku Utara",
                logo_url="/uploads/branding/logo-sps.png",
                hero_title="Pasokan Arang Batok Kelapa Terverifikasi dari Maluku Utara",
                hero_subtitle="Infrastruktur perdagangan digital yang menghubungkan jaringan pengrajin, supplier lokal, dan buyer nasional maupun internasional dengan pasokan terkonsolidasi dan terverifikasi.",
                theme_preset="emerald",
                theme_primary_color="#059669",
                theme_secondary_color="#047857",
                theme_accent_color="#10b981",
                whatsapp_number="628218983364",
                whatsapp_default_message="Halo Admin Nusantara Charcoal Hub, saya ingin menanyakan ketersediaan stok arang batok kelapa.",
                contact_email="admin@nusantaracharcoal.id",
                contact_address="Jl. Pahlawan Revolusi No. 18, Ternate, Maluku Utara, Indonesia",
                social_instagram="https://instagram.com/nusantaracharcoal",
                social_facebook="https://facebook.com/nusantaracharcoal",
                social_linkedin="https://linkedin.com/company/nusantaracharcoal",
                social_youtube="https://youtube.com/@nusantaracharcoal",
                social_tiktok="",
                seo_meta_title="Nusantara Charcoal Hub | Marketplace & Supplier Arang Batok Kelapa Maluku Utara",
                seo_meta_description="Platform perdagangan, konsolidasi pasokan, dan lelang arang batok kelapa kualitas ekspor langsung dari jaringan pengrajin dan supplier lokal Maluku Utara.",
                seo_meta_keywords="arang batok kelapa, coconut shell charcoal, supplier arang maluku utara, ekspor arang batok, marketplace arang, halmahera selatan, briket arang kelapa",
                seo_og_image="/uploads/branding/logo-sps.png",
                seo_canonical_url="https://arangmalukuutara.my.id",
                seo_robots_index=True,
            )
        )
        db.commit()

    # 2. Users (Super Admin, Admin Operasional, Admin Perdagangan, Verified Buyer)
    if not db.query(User).first():
        users = [
            User(
                email="admin@nusantaracharcoal.id",
                password_hash=hash_password("Admin123!"),
                full_name="Hendra Wijaya (Super Admin)",
                phone="6281234567890",
                role="super_admin",
                verification_status="verified",
            ),
            User(
                email="ops@nusantaracharcoal.id",
                password_hash=hash_password("Ops123!"),
                full_name="Rahmat Hidayat (Admin Operasional)",
                phone="6281234567891",
                role="admin_operasional",
                verification_status="verified",
            ),
            User(
                email="trade@nusantaracharcoal.id",
                password_hash=hash_password("Trade123!"),
                full_name="Siti Nurhaliza (Admin Perdagangan)",
                phone="6281234567892",
                role="admin_perdagangan",
                verification_status="verified",
            ),
            User(
                email="buyer@globalcharcoal.com",
                password_hash=hash_password("Buyer123!"),
                full_name="Budi Santoso",
                phone="628119876543",
                role="buyer",
                company_name="PT Global Coco Carbon Indonesia",
                country="Indonesia",
                address="Jl. Raya Pelabuhan Tanjung Perak, Surabaya",
                business_type="Eksportir & Pabrik Briket",
                product_needs="Arang Batok Kelapa Grade A & Super Ekspor",
                monthly_purchase_capacity_tons=120.0,
                verification_status="verified",
            ),
            User(
                email="procurement@almanar-trading.ae",
                password_hash=hash_password("Buyer123!"),
                full_name="Tariq Al-Mansoor",
                phone="971501234567",
                role="buyer",
                company_name="Al-Manar Commodity Trading LLC",
                country="United Arab Emirates",
                address="Jebel Ali Free Zone, Dubai, UAE",
                business_type="International Commodity Importer",
                product_needs="Export Grade Coconut Shell Charcoal (Moisture < 8%)",
                monthly_purchase_capacity_tons=200.0,
                verification_status="verified",
            ),
        ]
        db.add_all(users)
        db.commit()

    # 3. Regions (Maluku Utara)
    if not db.query(Region).first():
        regions_data = [
            ("Maluku Utara", "Halmahera Selatan", "Bacan", "Labuha", -0.6317, 127.4783),
            ("Maluku Utara", "Halmahera Selatan", "Bacan Timur", "Babang", -0.6167, 127.5964),
            ("Maluku Utara", "Halmahera Selatan", "Gane Barat", "Saketa", -0.3510, 127.8480),
            ("Maluku Utara", "Halmahera Utara", "Tobelo", "Gamsungi", 1.7283, 128.0094),
            ("Maluku Utara", "Halmahera Utara", "Galela", "Soasio", 1.8322, 127.8425),
            ("Maluku Utara", "Halmahera Barat", "Jailolo", "Gufasa", 1.0764, 127.4706),
            ("Maluku Utara", "Halmahera Timur", "Maba", "Buli", 0.8758, 128.2825),
            ("Maluku Utara", "Halmahera Tengah", "Weda", "Fidi Jaya", 0.3358, 127.8825),
            ("Maluku Utara", "Kota Ternate", "Ternate Tengah", "Gamalama", 0.7893, 127.3872),
            ("Maluku Utara", "Kota Tidore Kepulauan", "Oba Utara", "Sofifi", 0.7372, 127.5588),
            ("Maluku Utara", "Kepulauan Sula", "Sanana", "Fagudu", -2.0544, 125.9772),
            ("Maluku Utara", "Pulau Morotai", "Morotai Selatan", "Daruba", 2.0439, 128.2964),
        ]
        for prov, kab, kec, desa, lat, lng in regions_data:
            db.add(
                Region(
                    province=prov,
                    kabupaten=kab,
                    kecamatan=kec,
                    desa=desa,
                    latitude=lat,
                    longitude=lng,
                )
            )
        db.commit()

    # 4. Ports (Pelabuhan Maluku Utara)
    if not db.query(Port).first():
        ports = [
            Port(
                name="Pelabuhan Babang",
                kabupaten="Halmahera Selatan",
                location="Kec. Bacan Timur, Halmahera Selatan",
                service_type="Kontainer & Curah (Domestik / Feeder Ekspor)",
                served_regions="Bacan, Bacan Timur, Gane Barat, Obi, Makian",
                logistics_notes="Akses langsung kapal kontainer menuju Surabaya (Tanjung Perak) & Makassar.",
                latitude=-0.6167,
                longitude=127.5964,
            ),
            Port(
                name="Pelabuhan Ahmad Yani Ternate",
                kabupaten="Kota Ternate",
                location="Ternate Tengah, Kota Ternate",
                service_type="Kontainer Utama & Logistik Regional",
                served_regions="Ternate, Tidore, Jailolo, Halmahera Barat",
                logistics_notes="Pelabuhan utama Maluku Utara dengan jadwal pelayaran reguler nasional.",
                latitude=0.7833,
                longitude=127.3889,
            ),
            Port(
                name="Pelabuhan Tobelo",
                kabupaten="Halmahera Utara",
                location="Kec. Tobelo, Halmahera Utara",
                service_type="Kontainer & Kargo Umum",
                served_regions="Tobelo, Galela, Kao, Morotai",
                logistics_notes="Sentra pengiriman hasil perkebunan kelapa wilayah utara Halmahera.",
                latitude=1.7306,
                longitude=128.0125,
            ),
            Port(
                name="Pelabuhan Sofifi",
                kabupaten="Kota Tidore Kepulauan",
                location="Oba Utara, Tidore Kepulauan",
                service_type="Feri & Kargo Regional",
                served_regions="Sofifi, Oba, Weda, Maba",
                logistics_notes="Penghubung daratan Halmahera dengan Ternate.",
                latitude=0.7372,
                longitude=127.5588,
            ),
            Port(
                name="Pelabuhan Sanana",
                kabupaten="Kepulauan Sula",
                location="Kec. Sanana, Kepulauan Sula",
                service_type="Kargo & Kontainer Feeder",
                served_regions="Sanana, Mangoli, Taliabu",
                logistics_notes="Melayani konsolidasi kopra dan arang batok Kepulauan Sula.",
                latitude=-2.0544,
                longitude=125.9772,
            ),
        ]
        db.add_all(ports)
        db.commit()

    ports_map = {p.name: p for p in db.query(Port).all()}

    # 5. Local Suppliers
    if not db.query(LocalSupplier).first():
        suppliers = [
            LocalSupplier(
                supplier_code="SUP-HALSEL-001",
                name="Koperasi Arang Bacan Sejahtera",
                pic_name="Haji Ridwan Umar",
                phone="6281340011001",
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan Timur",
                service_area="Bacan Timur, Babang, Labuha, Mandioli",
                collection_capacity_tons=65.0,
                nearest_port_id=ports_map["Pelabuhan Babang"].id,
                is_active=True,
                notes="Gudang konsolidasi berkapasitas 80 ton dekat Pelabuhan Babang.",
            ),
            LocalSupplier(
                supplier_code="SUP-HALUT-002",
                name="CV Tobelo Coco Nusantara",
                pic_name="Yohanis Tetelepta",
                phone="6281340011002",
                kabupaten="Halmahera Utara",
                kecamatan="Tobelo",
                service_area="Tobelo, Galela, Kao Utara",
                collection_capacity_tons=50.0,
                nearest_port_id=ports_map["Pelabuhan Tobelo"].id,
                is_active=True,
                notes="Fokus arang batok kering oven kadar air rendah.",
            ),
            LocalSupplier(
                supplier_code="SUP-HALBAR-003",
                name="Kelompok Tani Jailolo Mandiri",
                pic_name="Abdul Karim",
                phone="6281340011003",
                kabupaten="Halmahera Barat",
                kecamatan="Jailolo",
                service_area="Jailolo, Sahu, Ibu",
                collection_capacity_tons=35.0,
                nearest_port_id=ports_map["Pelabuhan Ahmad Yani Ternate"].id,
                is_active=True,
                notes="Pengumpul jaringan petani kelapa pesisir Halmahera Barat.",
            ),
        ]
        db.add_all(suppliers)
        db.commit()

    suppliers_list = db.query(LocalSupplier).all()

    # 6. Artisans / Farmers
    if not db.query(Artisan).first():
        artisans = [
            Artisan(
                member_code="NCH-0001",
                full_name="La Ode Hasan",
                internal_id_number="ID-MLU-820401",
                phone="6282199000101",
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan Timur",
                desa="Babang",
                monthly_capacity_tons=6.5,
                charcoal_type="Arang Batok Kelapa",
                supplier_id=suppliers_list[0].id,
                membership_status="aktif",
            ),
            Artisan(
                member_code="NCH-0002",
                full_name="M. Yusuf Hi. Ali",
                internal_id_number="ID-MLU-820402",
                phone="6282199000102",
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan",
                desa="Labuha",
                monthly_capacity_tons=5.0,
                charcoal_type="Arang Batok Kelapa",
                supplier_id=suppliers_list[0].id,
                membership_status="aktif",
            ),
            Artisan(
                member_code="NCH-0003",
                full_name="Petrus Namotemo",
                internal_id_number="ID-MLU-820301",
                phone="6282199000103",
                kabupaten="Halmahera Utara",
                kecamatan="Tobelo",
                desa="Gamsungi",
                monthly_capacity_tons=8.0,
                charcoal_type="Arang Batok Kelapa Super",
                supplier_id=suppliers_list[1].id,
                membership_status="aktif",
            ),
            Artisan(
                member_code="NCH-0004",
                full_name="Salim Abdurrahman",
                internal_id_number="ID-MLU-820302",
                phone="6282199000104",
                kabupaten="Halmahera Utara",
                kecamatan="Galela",
                desa="Soasio",
                monthly_capacity_tons=4.5,
                charcoal_type="Arang Batok Kelapa",
                supplier_id=suppliers_list[1].id,
                membership_status="aktif",
            ),
            Artisan(
                member_code="NCH-0005",
                full_name="Ibrahim Djamal",
                internal_id_number="ID-MLU-820101",
                phone="6282199000105",
                kabupaten="Halmahera Barat",
                kecamatan="Jailolo",
                desa="Gufasa",
                monthly_capacity_tons=5.5,
                charcoal_type="Arang Batok Kelapa",
                supplier_id=suppliers_list[2].id,
                membership_status="aktif",
            ),
        ]
        db.add_all(artisans)
        db.commit()

    artisans_list = db.query(Artisan).all()

    # 7. Products (Public Marketplace Catalog)
    if not db.query(Product).first():
        products = [
            Product(
                slug="arang-batok-kelapa-halmahera-selatan",
                name="Arang Batok Kelapa — Bacan",
                charcoal_type="Arang Batok Kelapa",
                grade="",
                description="Arang batok kelapa tua pilihan asal Halmahera Selatan, dibakar dengan metode kiln terkontrol sehingga menghasilkan fixed carbon tinggi (>75%), kadar abu rendah (<2.5%), dan bebas kontaminan tanah/batu.",
                image_url="/uploads/products/arang-bacan.jpg",
                gallery_urls=json.dumps([]),
                province="Maluku Utara",
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan Timur",
                managed_by_admin_name="Abdurrahman",
                managed_by_admin_whatsapp="628218983364",
                stock_tons=42.5,
                bag_count=850,
                weight_per_bag_kg=50.0,
                dryness_level="Kering Sempurna (Kadar Air di bawah 15%)",
                moisture_percent=None,
                physical_specs="Fixed Carbon >75%\nAsh <2.5%\nVolatile Matter <14%\nUkuran Mesh 4x8 & Natural Broken",
                monthly_production_capacity_tons=65.0,
                shipping_readiness="Siap Kirim (Stuffing 2-3 Hari)",
                indicative_price_idr=8800,
                price_negotiable=True,
                is_verified=True,
                is_featured=True,
                publication_status="published",
            ),
            Product(
                slug="arang-batok-kelapa-super-ekspor-tobelo",
                name="Arang Batok Kelapa Super Ekspor — Tobelo",
                charcoal_type="Arang Batok Kelapa",
                grade="",
                description="Bahan baku utama pabrik briket shisha kualitas premium dari kelapa tua Tobelo, Halmahera Utara. Telah melalui penyaringan mekanis (ayakan) sehingga minim debu dan kotoran.",
                image_url="/uploads/products/arang-tobelo.jpg",
                gallery_urls=json.dumps([]),
                province="Maluku Utara",
                kabupaten="Halmahera Utara",
                kecamatan="Tobelo",
                managed_by_admin_name="Abdurrahman",
                managed_by_admin_whatsapp="628218983364",
                stock_tons=34.0,
                bag_count=680,
                weight_per_bag_kg=50.0,
                dryness_level="Kering Sempurna (Kadar Air di bawah 15%)",
                moisture_percent=None,
                physical_specs="Fixed Carbon >78%\nAsh <2.0%\nBebas Kayu & Sabut\nDiayak Bersih",
                monthly_production_capacity_tons=50.0,
                shipping_readiness="Siap Kirim",
                indicative_price_idr=9400,
                price_negotiable=True,
                is_verified=True,
                is_featured=True,
                publication_status="published",
            ),
            Product(
                slug="arang-batok-kelapa-jailolo",
                name="Arang Batok Kelapa Industri — Jailolo",
                charcoal_type="Arang Batok Kelapa",
                grade="",
                description="Arang batok kelapa standar industri karbon aktif dan pembakaran komersial dari petani binaan Jailolo, Halmahera Barat.",
                image_url="/uploads/products/arang-jailolo.jpg",
                gallery_urls=json.dumps([]),
                province="Maluku Utara",
                kabupaten="Halmahera Barat",
                kecamatan="Jailolo",
                managed_by_admin_name="Abdurrahman",
                managed_by_admin_whatsapp="628218983364",
                stock_tons=26.0,
                bag_count=520,
                weight_per_bag_kg=50.0,
                dryness_level="Kering Sempurna (Kadar Air di bawah 15%)",
                moisture_percent=None,
                physical_specs="Fixed Carbon >70%\nAsh <3.5%\nUkuran Natural Broken",
                monthly_production_capacity_tons=35.0,
                shipping_readiness="Siap Kirim",
                indicative_price_idr=7600,
                price_negotiable=True,
                is_verified=True,
                is_featured=True,
                publication_status="published",
            ),
            Product(
                slug="granul-arang-batok-kelapa-mesh-4x8-babang",
                name="Granul Arang Batok Kelapa Mesh 4x8 — Babang",
                charcoal_type="Granular Charcoal",
                grade="",
                description="Arang batok kelapa yang telah di-crushing dan diayak ukuran mesh 4x8, siap masuk proses aktivasi karbon (activated carbon) untuk industri pengolahan air dan tambang.",
                image_url="/uploads/products/granul-babang.jpg",
                gallery_urls=json.dumps([]),
                province="Maluku Utara",
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan",
                managed_by_admin_name="Abdurrahman",
                managed_by_admin_whatsapp="628218983364",
                stock_tons=18.5,
                bag_count=370,
                weight_per_bag_kg=50.0,
                dryness_level="Kering Sempurna (Kadar Air di bawah 15%)",
                moisture_percent=None,
                physical_specs="Mesh 4x8 (95% Uniform)\nHardness >96%\nAsh <2.5%",
                monthly_production_capacity_tons=25.0,
                shipping_readiness="Pre-Order 5 Hari",
                indicative_price_idr=10500,
                price_negotiable=True,
                is_verified=True,
                is_featured=False,
                publication_status="published",
            ),
        ]
        db.add_all(products)
        db.commit()

    products_list = db.query(Product).all()
    admin_user = db.query(User).filter(User.role == "super_admin").first()
    buyer_user = db.query(User).filter(User.role == "buyer").first()

    # 8. Stock Batches & Stock History (Anti-double-counting demonstration)
    if not db.query(StockBatch).first() and len(products_list) >= 3 and len(suppliers_list) >= 2 and len(artisans_list) >= 5:
        batches = [
            StockBatch(
                batch_code="STK-2026-001",
                product_id=products_list[0].id,
                charcoal_type="Arang Batok Kelapa",
                grade="Grade A",
                owner_type="supplier",
                supplier_id=suppliers_list[0].id,
                source_artisan_id=artisans_list[0].id,
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan Timur",
                desa="Babang",
                storage_location="Gudang Koperasi Bacan Sejahtera",
                target_port_id=ports_map["Pelabuhan Babang"].id,
                quantity_tons=25.0,
                bag_count=500,
                status="siap_dijual",
                notes="Konsolidasi dari pengrajin Babang (sudah dipindahkan ke stok supplier, tidak dihitung ganda).",
            ),
            StockBatch(
                batch_code="STK-2026-002",
                product_id=products_list[1].id,
                charcoal_type="Arang Batok Kelapa",
                grade="Grade Super Ekspor",
                owner_type="supplier",
                supplier_id=suppliers_list[1].id,
                source_artisan_id=artisans_list[2].id,
                kabupaten="Halmahera Utara",
                kecamatan="Tobelo",
                desa="Gamsungi",
                storage_location="Gudang CV Tobelo Coco",
                target_port_id=ports_map["Pelabuhan Tobelo"].id,
                quantity_tons=34.0,
                bag_count=680,
                status="siap_dijual",
                notes="Sudah lolos uji kadar air 6.2%.",
            ),
            StockBatch(
                batch_code="STK-2026-003",
                product_id=products_list[2].id,
                charcoal_type="Arang Batok Kelapa",
                grade="Grade B",
                owner_type="artisan",
                artisan_id=artisans_list[4].id,
                kabupaten="Halmahera Barat",
                kecamatan="Jailolo",
                desa="Gufasa",
                storage_location="Gudang Petani Gufasa",
                target_port_id=ports_map["Pelabuhan Ahmad Yani Ternate"].id,
                quantity_tons=12.0,
                bag_count=240,
                status="stok_terverifikasi",
                notes="Siap ditarik ke gudang supplier Jailolo.",
            ),
            StockBatch(
                batch_code="STK-2026-004",
                product_id=products_list[0].id,
                charcoal_type="Arang Batok Kelapa",
                grade="Grade A",
                owner_type="supplier",
                supplier_id=suppliers_list[0].id,
                kabupaten="Halmahera Selatan",
                kecamatan="Bacan",
                desa="Labuha",
                storage_location="Gudang Koperasi Bacan Sejahtera",
                target_port_id=ports_map["Pelabuhan Babang"].id,
                quantity_tons=17.5,
                bag_count=350,
                status="stok_terverifikasi",
                notes="Batch baru hasil pengumpulan minggu ini.",
            ),
        ]
        db.add_all(batches)
        db.commit()

        for b in batches:
            db.add(
                StockHistory(
                    batch_id=b.id,
                    quantity_before=0.0,
                    quantity_after=b.quantity_tons,
                    status_before=None,
                    status_after=b.status,
                    change_source="initial_stock",
                    changed_by_id=admin_user.id if admin_user else None,
                    changed_by_name=admin_user.full_name if admin_user else "System",
                    reason="Pencatatan stok awal terverifikasi.",
                )
            )
        db.commit()

    # 9. Active Auctions (Sistem Lelang)
    if not db.query(Auction).first():
        now = datetime.now(timezone.utc)
        auc1 = Auction(
            lot_code="NCH-AUC-001",
            title="Lot Ekspor 20 Ton Arang Batok Grade A — Halmahera Selatan",
            product_id=products_list[0].id,
            charcoal_type="Arang Batok Kelapa",
            grade="Grade A",
            volume_tons=20.0,
            specs="Kadar air <7%, kadar abu <2.5%, kemasan karung PP 50kg, FOB Pelabuhan Babang.",
            kabupaten="Halmahera Selatan",
            port_name="Pelabuhan Babang",
            opening_price_idr=8500,
            reserve_price_idr=8700,
            current_highest_bid_idr=8850,
            start_time=now - timedelta(days=1),
            end_time=now + timedelta(days=5),
            status="open",
        )
        auc2 = Auction(
            lot_code="NCH-AUC-002",
            title="Lot Premium 15 Ton Arang Super Ekspor — Tobelo",
            product_id=products_list[1].id,
            charcoal_type="Arang Batok Kelapa",
            grade="Grade Super Ekspor",
            volume_tons=15.0,
            specs="Diayak bersih, Fixed Carbon >78%, siap stuffing kontainer 20ft di Pelabuhan Tobelo.",
            kabupaten="Halmahera Utara",
            port_name="Pelabuhan Tobelo",
            opening_price_idr=9200,
            reserve_price_idr=9500,
            current_highest_bid_idr=9350,
            start_time=now - timedelta(hours=12),
            end_time=now + timedelta(days=7),
            status="open",
        )
        db.add_all([auc1, auc2])
        db.commit()

        if buyer_user:
            db.add(
                AuctionBid(
                    auction_id=auc1.id,
                    buyer_id=buyer_user.id,
                    bid_price_idr=8850,
                    notes="Siap DP 30% setelah inspeksi COA.",
                )
            )
            db.add(
                AuctionBid(
                    auction_id=auc2.id,
                    buyer_id=buyer_user.id,
                    bid_price_idr=9350,
                    notes="Pengiriman tujuan Tanjung Perak Surabaya.",
                )
            )
            db.commit()

    # 10. Sample RFQ & Negotiation Messages
    if not db.query(RFQ).first():
        rfq1 = RFQ(
            rfq_code="RFQ-2026-001",
            buyer_id=buyer_user.id if buyer_user else None,
            buyer_name=buyer_user.full_name if buyer_user else "Budi Santoso",
            buyer_company="PT Global Coco Carbon Indonesia",
            buyer_email="buyer@globalcharcoal.com",
            buyer_phone="628119876543",
            product_id=products_list[0].id,
            charcoal_type="Arang Batok Kelapa",
            grade="Grade A",
            quantity_tons=50.0,
            destination_port="Pelabuhan Tanjung Perak, Surabaya",
            target_price_idr=8600,
            needed_by_date="2027-01-15",
            notes="Membutuhkan kontrak pasokan rutin 50 ton/bulan dengan kadar air maksimal 8%.",
            admin_quoted_price_idr=8800,
            status="negotiating",
        )
        db.add(rfq1)
        db.commit()

        db.add_all(
            [
                RFQMessage(
                    rfq_id=rfq1.id,
                    sender_id=buyer_user.id if buyer_user else None,
                    sender_name="Budi Santoso",
                    sender_role="buyer",
                    message="Halo Admin, apakah untuk volume 50 ton bisa di harga Rp 8.600/kg FOB Babang?",
                    offered_price_idr=8600,
                ),
                RFQMessage(
                    rfq_id=rfq1.id,
                    sender_id=admin_user.id if admin_user else None,
                    sender_name="Siti Nurhaliza (Admin Perdagangan)",
                    sender_role="admin_perdagangan",
                    message="Terima kasih Pak Budi. Setelah koordinasi dengan Koperasi Bacan Sejahtera dan CV Tobelo Coco, kami dapat menawarkan Rp 8.800/kg FOB Babang termasuk sortir & karung 50kg.",
                    offered_price_idr=8800,
                ),
            ]
        )
        db.commit()

    # 11. Sample Order & Supply Consolidation
    if not db.query(Order).first():
        ord1 = Order(
            order_code="ORD-2026-001",
            buyer_id=buyer_user.id if buyer_user else None,
            buyer_name="Budi Santoso",
            buyer_company="PT Global Coco Carbon Indonesia",
            product_name="Arang Batok Kelapa Grade A Ekspor — Bacan",
            grade="Grade A",
            quantity_tons=20.0,
            agreed_price_idr_per_kg=8800,
            total_value_idr=176_000_000,
            logistics_cost_idr=14_500_000,
            supply_source_summary="Koperasi Arang Bacan Sejahtera (12 ton) + CV Tobelo Coco Nusantara (8 ton)",
            origin_port="Pelabuhan Babang",
            destination_port="Pelabuhan Tanjung Perak, Surabaya",
            container_number="MRKU-492817-0",
            payment_status="dp_paid",
            status="pengumpulan_barang",
            notes="Kontainer 20ft dijadwalkan masuk kapal minggu depan.",
        )
        db.add(ord1)
        db.commit()

        kons1 = Consolidation(
            consolidation_code="KONS-2026-001",
            title="Konsolidasi Pengiriman 20 Ton — PT Global Coco Carbon",
            target_tonnage=20.0,
            collected_tonnage=16.0,
            grade="Grade A",
            target_port_name="Pelabuhan Babang",
            status="collecting",
            qc_notes="12 ton dari Bacan sudah lulus uji kadar air 6.5%. Menunggu 4 ton tambahan.",
            order_id=ord1.id,
        )
        db.add(kons1)
        db.commit()

        db.add_all(
            [
                ConsolidationItem(
                    consolidation_id=kons1.id,
                    source_type="supplier",
                    supplier_id=suppliers_list[0].id,
                    source_name="Koperasi Arang Bacan Sejahtera",
                    allocated_tons=12.0,
                    qc_status="passed",
                ),
                ConsolidationItem(
                    consolidation_id=kons1.id,
                    source_type="artisan",
                    artisan_id=artisans_list[1].id,
                    source_name="M. Yusuf Hi. Ali (NCH-0002)",
                    allocated_tons=4.0,
                    qc_status="pending",
                ),
            ]
        )
        db.commit()

    if not db.query(AuditLog).first():
        db.add(
            AuditLog(
                user_id=admin_user.id if admin_user else None,
                user_name="System",
                action="INIT_SEED",
                entity_type="system",
                entity_id="1",
                details="Inisialisasi database awal Nusantara Charcoal Hub Maluku Utara.",
            )
        )
        db.commit()
