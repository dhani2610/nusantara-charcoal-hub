from sqlalchemy import text
from sqlalchemy.engine import Engine


def run_safe_migrations(engine: Engine):
    """Safely add new columns to existing SQLite/Postgres tables without losing data."""
    new_columns = [
        # SiteSetting: editable landing page texts
        ("site_settings", "hero_badge_text", "VARCHAR(255) DEFAULT 'Platform Resmi Komunitas Arang Batok Kelapa • Indonesia'"),
        ("site_settings", "section_supply_title", "VARCHAR(255) DEFAULT 'Stok Aktual Berdasarkan Wilayah'"),
        ("site_settings", "section_supply_subtitle", "TEXT DEFAULT 'Pantau ketersediaan stok arang batok kelapa terverifikasi per kabupaten dan kecamatan di seluruh Indonesia.'"),
        ("site_settings", "section_catalog_title", "VARCHAR(255) DEFAULT 'Pasokan Arang Batok Kelapa Terverifikasi'"),
        ("site_settings", "section_catalog_subtitle", "TEXT DEFAULT 'Produk pilihan langsung dari jaringan pengrajin dan supplier lokal.'"),
        ("site_settings", "section_auction_title", "VARCHAR(255) DEFAULT 'Penawaran Lot Arang Batok Kelapa'"),
        ("site_settings", "section_auction_subtitle", "TEXT DEFAULT 'Ikuti lelang komoditas transparan dengan verifikasi langsung oleh Admin.'"),
        ("site_settings", "section_about_title", "VARCHAR(255) DEFAULT 'Tata Kelola Perdagangan Terpadu'"),
        ("site_settings", "section_about_subtitle", "TEXT DEFAULT 'Seluruh proses konsolidasi, kualitas, dan transaksi dikelola secara profesional.'"),
        ("site_settings", "pillar_1_title", "VARCHAR(150) DEFAULT 'Kendali Penuh Admin'"),
        ("site_settings", "pillar_1_desc", "TEXT DEFAULT 'Seluruh verifikasi stok, kualitas, negosiasi, dan transaksi dikelola transparan melalui admin resmi.'"),
        ("site_settings", "pillar_2_title", "VARCHAR(150) DEFAULT 'Konsolidasi Pasokan'"),
        ("site_settings", "pillar_2_desc", "TEXT DEFAULT 'Menggabungkan stok dari banyak pengrajin & supplier lokal untuk memenuhi pesanan volume besar.'"),
        ("site_settings", "pillar_3_title", "VARCHAR(150) DEFAULT 'Anti Double-Counting'"),
        ("site_settings", "pillar_3_desc", "TEXT DEFAULT 'Setiap batch stok memiliki riwayat kepemilikan & alokasi ketat sehingga volume selalu akurat.'"),
        ("site_settings", "pillar_4_title", "VARCHAR(150) DEFAULT 'Pemberdayaan Pengrajin'"),
        ("site_settings", "pillar_4_desc", "TEXT DEFAULT 'Pengrajin desa cukup fokus pada kualitas produksi; pemasaran & perdagangan ditangani terpusat.'"),
        # Product: province + managing admin info
        ("products", "province", "VARCHAR(120) DEFAULT 'Maluku Utara'"),
        ("products", "managed_by_admin_name", "VARCHAR(150) DEFAULT 'Hendra Wijaya'"),
        ("products", "managed_by_admin_whatsapp", "VARCHAR(30) DEFAULT '6281234567890'"),
        ("products", "source_artisan_id", "INTEGER"),
        ("products", "source_supplier_id", "INTEGER"),
        # StockBatch: province
        ("stock_batches", "province", "VARCHAR(120) DEFAULT 'Maluku Utara'"),
        # LocalSupplier: province
        ("local_suppliers", "province", "VARCHAR(120) DEFAULT 'Maluku Utara'"),
    ]

    with engine.begin() as conn:
        for table, col, col_def in new_columns:
            existing = [
                row[1]
                for row in conn.execute(text(f"PRAGMA table_info({table})")).fetchall()
            ]
            if col not in existing:
                conn.execute(text(f"ALTER TABLE {table} ADD COLUMN {col} {col_def}"))
