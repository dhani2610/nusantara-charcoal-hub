# Nusantara Charcoal Hub

Platform digital terintegrasi untuk **Marketplace, Database Pengrajin & Supplier Lokal, Manajemen Stok (Anti Double-Counting), Konsolidasi Pasokan, Lelang Komoditas, dan Manajemen Perdagangan Arang Batok Kelapa** (Maluku Utara, Indonesia).

## Arsitektur Teknologi
- **Frontend:** Next.js (App Router, TypeScript, Tailwind CSS, PWA-ready, Dynamic Server-Side SEO)
- **Backend:** Python FastAPI + SQLAlchemy (SQLite default, siap PostgreSQL via `DATABASE_URL`)
- **Keamanan:** JWT Auth, RBAC (4 role), PBKDF2-HMAC-SHA256 password hashing, Sanitasi Input Anti-XSS/HTML Injection, Validasi Upload File Aman (*magic bytes* + Pillow re-encoding + batas ukuran + nama UUID acak + security headers).

## Fitur Utama
1. **Tema Hijau Putih & Warna Dinamis:** Default Hijau Nusantara (`#059669`) & Putih bersih, dapat diubah warnanya kapan saja melalui preset tema maupun *custom color picker* di Navbar dan Pengaturan Admin.
2. **SEO Dinamis yang Bekerja Penuh:** `generateMetadata` server-side dari database Admin Settings (Meta Title, Meta Description, Meta Keywords, OpenGraph, Twitter Card, Canonical URL, Google Search Console Verification, `robots.txt`, `sitemap.xml`, dan JSON-LD `Organization` & `Product`).
3. **Pengaturan Admin:** Nama website, tagline, upload logo aman, warna tema, nomor WhatsApp Admin + pesan default, link Social Media (Instagram, Facebook, LinkedIn, YouTube, TikTok), dan konfigurasi SEO dengan *live Google preview*.
4. **Floating WhatsApp Overlay:** Tombol mengambang di kanan bawah seluruh halaman publik untuk langsung menghubungi Admin resmi.
5. **Seluruh Modul Perdagangan:** Beranda, Katalog & Detail Produk, Lelang Komoditas, RFQ & Negosiasi, Wilayah & Pelabuhan Maluku Utara, Database Pengrajin (`NCH-xxxx`), Supplier Lokal (`SUP-xxx`), Manajemen Stok 10 Status + Riwayat Audit + Anti Double-Counting, Konsolidasi Pasokan, Pesanan & Pengiriman 10 Status, Portal Buyer, dan Ekspor Laporan Excel (`.xlsx`) & Cetak/PDF.

## Cara Menjalankan

### 1. Backend Python (Port 8000)
```powershell
cd backend
.\venv\Scripts\python -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload
```
API Docs Swagger tersedia di: `http://localhost:8000/docs`

### 2. Frontend Next.js (Port 3000)
```powershell
cd frontend
npm run dev
```
Buka di browser: `http://localhost:3000`

## Akun Demo Awal
| Role | Email | Password |
| :--- | :--- | :--- |
| **Super Admin** | `admin@nusantaracharcoal.id` | `Admin123!` |
| **Admin Operasional** | `ops@nusantaracharcoal.id` | `Ops123!` |
| **Admin Perdagangan** | `trade@nusantaracharcoal.id` | `Trade123!` |
| **Verified Buyer** | `buyer@globalcharcoal.com` | `Buyer123!` |
