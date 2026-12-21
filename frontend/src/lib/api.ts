export const SERVER_API_BASE =
  process.env.BACKEND_ORIGIN ||
  process.env.NEXT_PUBLIC_API_URL ||
  "http://127.0.0.1:8000";

// In the browser, use same-origin relative URLs (/api/... proxied by Next.js rewrites)
// so both localhost and Cloudflare Tunnel work seamlessly with zero CORS issues!
export const API_BASE =
  typeof window === "undefined" ? SERVER_API_BASE : "";

export interface SiteSettings {
  id: number;
  site_name: string;
  site_tagline: string;
  logo_url: string;
  favicon_url: string;
  hero_title: string;
  hero_subtitle: string;
  hero_badge_text?: string;
  section_supply_title?: string;
  section_supply_subtitle?: string;
  section_catalog_title?: string;
  section_catalog_subtitle?: string;
  section_auction_title?: string;
  section_auction_subtitle?: string;
  section_about_title?: string;
  section_about_subtitle?: string;
  pillar_1_title?: string;
  pillar_1_desc?: string;
  pillar_2_title?: string;
  pillar_2_desc?: string;
  pillar_3_title?: string;
  pillar_3_desc?: string;
  pillar_4_title?: string;
  pillar_4_desc?: string;
  theme_preset: string;
  theme_primary_color: string;
  theme_secondary_color: string;
  theme_accent_color: string;
  whatsapp_number: string;
  whatsapp_default_message: string;
  contact_email: string;
  contact_address: string;
  social_instagram: string;
  social_facebook: string;
  social_linkedin: string;
  social_youtube: string;
  social_tiktok: string;
  seo_meta_title: string;
  seo_meta_description: string;
  seo_meta_keywords: string;
  seo_og_image: string;
  seo_canonical_url: string;
  seo_google_verification: string;
  seo_robots_index: boolean;
}

export const DEFAULT_SETTINGS: SiteSettings = {
  id: 1,
  site_name: "Nusantara Charcoal Hub",
  site_tagline: "Pusat Perdagangan & Konsolidasi Arang Batok Kelapa Maluku Utara",
  logo_url: "",
  favicon_url: "",
  hero_title: "Pasokan Arang Batok Kelapa Terverifikasi dari Maluku Utara",
  hero_subtitle:
    "Infrastruktur perdagangan digital yang menghubungkan jaringan pengrajin, supplier lokal, dan buyer nasional maupun internasional.",
  hero_badge_text: "Platform Resmi Komunitas Arang Batok Kelapa • Indonesia",
  section_supply_title: "Stok Aktual Berdasarkan Wilayah",
  section_supply_subtitle:
    "Pantau ketersediaan stok arang batok kelapa terverifikasi per kabupaten dan kecamatan di seluruh Indonesia.",
  section_catalog_title: "Pasokan Arang Batok Kelapa Terverifikasi",
  section_catalog_subtitle:
    "Produk pilihan langsung dari jaringan pengrajin dan supplier lokal.",
  section_auction_title: "Penawaran Lot Arang Batok Kelapa",
  section_auction_subtitle:
    "Ikuti lelang komoditas transparan dengan verifikasi langsung oleh Admin.",
  section_about_title: "Tata Kelola Perdagangan Terpadu",
  section_about_subtitle:
    "Seluruh proses konsolidasi, kualitas, dan transaksi dikelola secara profesional.",
  pillar_1_title: "Kendali Penuh Admin",
  pillar_1_desc:
    "Seluruh verifikasi stok, kualitas, negosiasi, dan transaksi dikelola transparan melalui admin resmi.",
  pillar_2_title: "Konsolidasi Pasokan",
  pillar_2_desc:
    "Menggabungkan stok dari banyak pengrajin & supplier lokal untuk memenuhi pesanan volume besar.",
  pillar_3_title: "Anti Double-Counting",
  pillar_3_desc:
    "Setiap batch stok memiliki riwayat kepemilikan & alokasi ketat sehingga volume selalu akurat.",
  pillar_4_title: "Pemberdayaan Pengrajin",
  pillar_4_desc:
    "Pengrajin desa cukup fokus pada kualitas produksi; pemasaran & perdagangan ditangani terpusat.",
  theme_preset: "emerald",
  theme_primary_color: "#059669",
  theme_secondary_color: "#047857",
  theme_accent_color: "#10b981",
  whatsapp_number: "6281234567890",
  whatsapp_default_message:
    "Halo Admin Nusantara Charcoal Hub, saya tertarik dengan pasokan arang batok kelapa.",
  contact_email: "admin@nusantaracharcoal.id",
  contact_address: "Jl. Pahlawan Revolusi No. 18, Ternate, Maluku Utara",
  social_instagram: "https://instagram.com/nusantaracharcoal",
  social_facebook: "https://facebook.com/nusantaracharcoal",
  social_linkedin: "https://linkedin.com/company/nusantaracharcoal",
  social_youtube: "",
  social_tiktok: "",
  seo_meta_title:
    "Nusantara Charcoal Hub | Marketplace & Supplier Arang Batok Kelapa Maluku Utara",
  seo_meta_description:
    "Platform perdagangan, konsolidasi pasokan, dan lelang arang batok kelapa kualitas ekspor langsung dari Maluku Utara.",
  seo_meta_keywords:
    "arang batok kelapa, coconut shell charcoal, supplier arang maluku utara, ekspor arang batok",
  seo_og_image: "",
  seo_canonical_url: "http://localhost:3000",
  seo_google_verification: "",
  seo_robots_index: true,
};

export interface User {
  id: number;
  email: string;
  full_name: string;
  phone?: string;
  role: "super_admin" | "admin_operasional" | "admin_perdagangan" | "buyer";
  is_active: boolean;
  company_name?: string;
  country?: string;
  address?: string;
  business_type?: string;
  product_needs?: string;
  monthly_purchase_capacity_tons?: number;
  verification_status: "pending" | "verified" | "rejected";
  created_at: string;
}

export interface Product {
  id: number;
  slug: string;
  name: string;
  charcoal_type: string;
  grade: string;
  description?: string;
  image_url: string;
  gallery_urls: string[];
  video_url: string;
  province?: string;
  kabupaten: string;
  kecamatan: string;
  managed_by_admin_name?: string;
  managed_by_admin_whatsapp?: string;
  stock_tons: number;
  bag_count: number;
  weight_per_bag_kg: number;
  total_kg: number;
  dryness_level?: string;
  moisture_percent?: number;
  physical_specs?: string;
  monthly_production_capacity_tons: number;
  shipping_readiness: string;
  indicative_price_idr?: number;
  price_negotiable: boolean;
  is_verified: boolean;
  is_featured: boolean;
  publication_status: string;
  created_at?: string;
}

export function resolveMediaUrl(url?: string | null): string {
  if (!url) return "";
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  // Always keep /uploads/... relative so Next.js rewrites proxy it seamlessly
  // on both localhost:3000 and Cloudflare Tunnel (no 127.0.0.1 leak in SSR HTML!)
  if (url.startsWith("/uploads/")) {
    return url;
  }
  return url;
}

export function getStoredToken(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("nch_token");
}

export function setStoredToken(token: string | null) {
  if (typeof window === "undefined") return;
  if (token) localStorage.setItem("nch_token", token);
  else localStorage.removeItem("nch_token");
}

export async function apiFetch<T = any>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getStoredToken();
  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }
  if (token && !headers["Authorization"]) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
    cache: "no-store",
  });

  if (!res.ok) {
    let errMsg = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      errMsg = data.detail || data.message || errMsg;
    } catch {}
    throw new Error(errMsg);
  }

  const contentType = res.headers.get("content-type") || "";
  if (contentType.includes("application/json")) {
    return res.json();
  }
  return res as unknown as T;
}

export async function uploadFile(
  file: File,
  category: "image" | "video" | "document" = "image",
  subdir: string = "general"
): Promise<{ url: string; category: string }> {
  const form = new FormData();
  form.append("file", file);
  form.append("category", category);
  form.append("subdir", subdir);
  return apiFetch("/api/upload", {
    method: "POST",
    body: form,
  });
}

export function formatIDR(amount?: number | null): string {
  if (amount === undefined || amount === null) return "Negosiasi";
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function buildWhatsAppUrl(phone: string, message: string): string {
  const cleanPhone = (phone || "6281234567890").replace(/[^\d]/g, "");
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}
