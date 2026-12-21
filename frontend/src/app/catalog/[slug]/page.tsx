import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  CheckCircle2,
  Droplets,
  MapPin,
  MessageCircle,
  Package,
  Scale,
  ShieldCheck,
  Truck,
  UserCheck,
} from "lucide-react";
import {
  API_BASE,
  buildWhatsAppUrl,
  DEFAULT_SETTINGS,
  formatIDR,
  Product,
  resolveMediaUrl,
  SiteSettings,
} from "@/lib/api";

async function getProduct(slug: string): Promise<Product | null> {
  try {
    const res = await fetch(`${API_BASE}/api/products/${encodeURIComponent(slug)}`, {
      cache: "no-store",
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function getSettings(): Promise<SiteSettings> {
  try {
    const res = await fetch(`${API_BASE}/api/settings`, { cache: "no-store" });
    if (!res.ok) return DEFAULT_SETTINGS;
    return await res.json();
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const product = await getProduct(slug);
  if (!product) return { title: "Produk Tidak Ditemukan" };
  const title = `${product.name} - ${product.kabupaten}`;
  const description =
    product.description ||
    `Pasokan ${product.name}, stok ${product.stock_tons} ton dari ${product.kecamatan}, ${product.kabupaten}.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: product.image_url ? [resolveMediaUrl(product.image_url)] : [],
    },
  };
}

export default async function ProductDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const [product, settings] = await Promise.all([getProduct(slug), getSettings()]);

  if (!product) notFound();

  const adminName = product.managed_by_admin_name || "Admin Resmi";
  const adminWa = product.managed_by_admin_whatsapp || settings.whatsapp_number;
  const waMessage = `Halo ${adminName} (${settings.site_name}), saya tertarik dengan produk "${product.name}" (stok ${product.stock_tons} ton) asal ${product.kecamatan}, ${product.kabupaten}. Mohon info penawaran resmi.`;

  const productJsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    description: product.description,
    category: product.charcoal_type,
    image: product.image_url ? resolveMediaUrl(product.image_url) : undefined,
    offers: {
      "@type": "Offer",
      priceCurrency: "IDR",
      price: product.indicative_price_idr || 0,
      availability:
        product.stock_tons > 0
          ? "https://schema.org/InStock"
          : "https://schema.org/OutOfStock",
    },
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(productJsonLd) }}
      />

      <Link
        href="/catalog"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-brand mb-6"
      >
        <ArrowLeft className="h-4 w-4" /> Kembali ke Katalog
      </Link>

      <div className="grid lg:grid-cols-12 gap-8">
        {/* Left: Media */}
        <div className="lg:col-span-6 space-y-4">
          <div className="rounded-3xl border border-slate-200 bg-brand-soft h-80 sm:h-96 flex items-center justify-center overflow-hidden">
            {product.image_url ? (
              <img
                src={resolveMediaUrl(product.image_url)}
                alt={product.name}
                className="w-full h-full object-cover"
              />
            ) : (
              <div className="text-center text-brand/70">
                <Package className="h-16 w-16 mx-auto mb-2" />
                <p className="text-sm font-semibold">{product.charcoal_type}</p>
              </div>
            )}
          </div>

          {product.video_url && (
            <div className="rounded-2xl border border-slate-200 overflow-hidden bg-black">
              <video src={resolveMediaUrl(product.video_url)} controls className="w-full max-h-72" />
            </div>
          )}
        </div>

        {/* Right: Info & Specs */}
        <div className="lg:col-span-6 space-y-6">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-3">
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-slate-100 text-slate-700">
                {product.charcoal_type}
              </span>
              {product.is_verified && (
                <span className="px-3 py-1 rounded-full text-xs font-semibold bg-brand text-white inline-flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi Admin
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
              {product.name}
            </h1>

            <div className="mt-4 flex items-baseline gap-2">
              <span className="text-3xl font-extrabold text-brand">
                {product.indicative_price_idr
                  ? `${formatIDR(product.indicative_price_idr)}`
                  : "Harga Negosiasi"}
              </span>
              {product.indicative_price_idr && (
                <span className="text-sm text-slate-500">
                  / kg {product.price_negotiable ? "(Indikatif / Nego)" : ""}
                </span>
              )}
            </div>
          </div>

          <p className="text-sm text-slate-600 leading-relaxed">{product.description}</p>

          {/* Specification Grid (No Grade, No Port) */}
          <div className="grid grid-cols-2 gap-3 bg-slate-50 rounded-2xl p-4 border border-slate-200 text-xs">
            <div className="flex items-start gap-2">
              <MapPin className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block">Wilayah Asal</span>
                <span className="font-semibold text-slate-900">
                  {product.kecamatan}, {product.kabupaten}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Scale className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block">Stok & Kemasan</span>
                <span className="font-semibold text-slate-900">
                  {product.stock_tons} Ton ({product.bag_count} karung @ {product.weight_per_bag_kg} kg)
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Droplets className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block">Kekeringan / Kadar Air</span>
                <span className="font-semibold text-slate-900">
                  {product.dryness_level || "-"}{" "}
                  {product.moisture_percent ? `(${product.moisture_percent}%)` : ""}
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Package className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block">Kapasitas Produksi</span>
                <span className="font-semibold text-slate-900">
                  {product.monthly_production_capacity_tons} Ton / Bulan
                </span>
              </div>
            </div>
            <div className="flex items-start gap-2 col-span-2">
              <Truck className="h-4 w-4 text-brand shrink-0 mt-0.5" />
              <div>
                <span className="text-slate-400 block">Kesiapan Pengiriman</span>
                <span className="font-semibold text-slate-900">{product.shipping_readiness}</span>
              </div>
            </div>
          </div>

          {/* Dynamic Specifications Textarea Display */}
          {product.physical_specs && (
            <div className="p-4 rounded-2xl border border-slate-200 bg-white">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-1.5">
                Spesifikasi Produk
              </h2>
              <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
                {product.physical_specs}
              </p>
            </div>
          )}

          {/* Managing Admin Card */}
          <div className="p-4 rounded-2xl border border-brand-soft bg-brand-softer flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand text-white flex items-center justify-center shrink-0">
                <UserCheck className="h-5 w-5" />
              </div>
              <div>
                <span className="text-[11px] font-semibold text-slate-500 block">
                  Admin Pengelola Produk Ini
                </span>
                <span className="font-bold text-slate-900 text-sm">{adminName}</span>
                {adminWa && (
                  <span className="text-xs text-slate-500 block">WA: +{adminWa}</span>
                )}
              </div>
            </div>
            <a
              href={buildWhatsAppUrl(adminWa, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="px-4 py-2 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white text-xs font-semibold inline-flex items-center gap-1.5 shrink-0"
            >
              <MessageCircle className="h-4 w-4" />
              Hubungi {adminName.split(" ")[0]}
            </a>
          </div>

          {/* Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <Link
              href={`/rfq?product=${product.id}`}
              className="btn-brand flex-1 py-3.5 px-5 rounded-xl text-sm font-semibold text-center"
            >
              Ajukan Permintaan Pembelian (RFQ)
            </Link>
            <a
              href={buildWhatsAppUrl(adminWa, waMessage)}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 py-3.5 px-5 rounded-xl text-sm font-semibold text-center bg-[#16a34a] hover:bg-[#15803d] text-white inline-flex items-center justify-center gap-2 transition-colors"
            >
              <MessageCircle className="h-4 w-4" />
              Chat WhatsApp {adminName}
            </a>
          </div>

          <div className="flex items-center gap-2 text-xs text-slate-500 bg-slate-50 p-3 rounded-xl border border-slate-200">
            <ShieldCheck className="h-4 w-4 text-brand shrink-0" />
            Seluruh transaksi, verifikasi kualitas, dan konsolidasi pasokan dikelola secara aman oleh Admin resmi {settings.site_name}.
          </div>
        </div>
      </div>
    </div>
  );
}
