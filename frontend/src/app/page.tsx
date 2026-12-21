"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowRight,
  CheckCircle2,
  Gavel,
  Layers,
  MapPin,
  Package,
  ShieldCheck,
  TrendingUp,
  Users,
  Flame,
  UserCheck,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { apiFetch, formatIDR, Product, resolveMediaUrl } from "@/lib/api";
import { IndonesiaLocationSelect } from "@/components/IndonesiaLocationSelect";

interface PublicSummary {
  active_artisans: number;
  active_suppliers: number;
  published_products: number;
  total_ready_stock_tons: number;
  total_monthly_capacity_tons: number;
  open_auctions: number;
}

interface RegionalStockRow {
  province: string;
  kabupaten: string;
  kecamatan: string;
  total_stock_tons: number;
  monthly_capacity_tons: number;
  product_count: number;
}

interface AuctionItem {
  id: number;
  lot_code: string;
  title: string;
  volume_tons: number;
  kabupaten: string;
  opening_price_idr: number;
  current_highest_bid_idr?: number;
  bid_count: number;
  end_time: string;
  status: string;
}

export default function HomePage() {
  const { settings, lang } = useApp();
  const [summary, setSummary] = useState<PublicSummary | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [auctions, setAuctions] = useState<AuctionItem[]>([]);
  const [regionalStock, setRegionalStock] = useState<RegionalStockRow[]>([]);
  const [regionFilter, setRegionFilter] = useState({
    province: "",
    kabupaten: "",
    kecamatan: "",
  });

  useEffect(() => {
    Promise.all([
      apiFetch<PublicSummary>("/api/analytics/public-summary").catch(() => null),
      apiFetch<Product[]>("/api/products?featured_only=true").catch(() => []),
      apiFetch<AuctionItem[]>("/api/auctions?status=open").catch(() => []),
    ]).then(([sum, prods, aucs]) => {
      if (sum) setSummary(sum);
      setProducts(prods || []);
      setAuctions(aucs || []);
    });
  }, []);

  useEffect(() => {
    const params = new URLSearchParams();
    if (regionFilter.province) params.set("province", regionFilter.province);
    if (regionFilter.kabupaten) params.set("kabupaten", regionFilter.kabupaten);
    if (regionFilter.kecamatan) params.set("kecamatan", regionFilter.kecamatan);
    apiFetch<RegionalStockRow[]>(`/api/analytics/regional-stock?${params.toString()}`)
      .then((rows) => setRegionalStock(rows || []))
      .catch(() => setRegionalStock([]));
  }, [regionFilter]);

  const totalFilteredStock = regionalStock.reduce((acc, r) => acc + r.total_stock_tons, 0);

  return (
    <div className="bg-white">
      {/* HERO SECTION */}
      <section className="relative overflow-hidden border-b border-slate-100">
        <div className="absolute inset-0 bg-brand-softer pointer-events-none" />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-20 relative">
          <div className="grid lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white border border-brand-soft text-brand text-xs font-semibold shadow-xs">
                <ShieldCheck className="h-4 w-4" />
                {settings.hero_badge_text || "Platform Resmi Komunitas Arang Batok Kelapa • Indonesia"}
              </div>

              <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-slate-900 leading-tight">
                {settings.hero_title}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl">
                {settings.hero_subtitle}
              </p>

              <div className="flex flex-wrap gap-3 pt-2">
                <Link
                  href="/catalog"
                  className="btn-brand px-6 py-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2 shadow-md"
                >
                  {lang === "id" ? "Jelajahi Katalog Produk" : "Explore Product Catalog"}
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href="/rfq"
                  className="btn-brand-outline px-6 py-3.5 rounded-xl text-sm font-semibold inline-flex items-center gap-2"
                >
                  {lang === "id" ? "Ajukan Permintaan (RFQ)" : "Submit RFQ"}
                </Link>
                <Link
                  href="/register"
                  className="px-5 py-3.5 rounded-xl text-sm font-semibold text-slate-700 bg-white border border-slate-200 hover:border-slate-300 transition-colors"
                >
                  {lang === "id" ? "Daftar Buyer" : "Register as Buyer"}
                </Link>
              </div>
            </div>

            {/* Hero Right Live Supply Card */}
            <div className="lg:col-span-5">
              <div className="rounded-3xl hero-brand-gradient text-white p-6 sm:p-8 shadow-xl space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wider text-white/80 font-semibold">
                      Ringkasan Pasokan Aktual
                    </p>
                    <h2 className="text-xl font-bold mt-0.5">{settings.site_name}</h2>
                  </div>
                  <div className="h-11 w-11 rounded-2xl bg-white/15 flex items-center justify-center">
                    <Flame className="h-6 w-6 text-white" />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-white/12 backdrop-blur-xs rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-extrabold">
                      {summary?.total_ready_stock_tons ?? 0} <span className="text-sm font-medium">Ton</span>
                    </div>
                    <div className="text-xs text-white/80 mt-1">Stok Siap Jual</div>
                  </div>
                  <div className="bg-white/12 backdrop-blur-xs rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-extrabold">
                      {summary?.total_monthly_capacity_tons ?? 0} <span className="text-sm font-medium">Ton</span>
                    </div>
                    <div className="text-xs text-white/80 mt-1">Kapasitas / Bulan</div>
                  </div>
                  <div className="bg-white/12 backdrop-blur-xs rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-extrabold">
                      {summary?.active_artisans ?? 0}
                    </div>
                    <div className="text-xs text-white/80 mt-1">Petani / Pengrajin</div>
                  </div>
                  <div className="bg-white/12 backdrop-blur-xs rounded-2xl p-4">
                    <div className="text-2xl sm:text-3xl font-extrabold">
                      {summary?.active_suppliers ?? 0}
                    </div>
                    <div className="text-xs text-white/80 mt-1">Supplier Lokal</div>
                  </div>
                </div>

                <div className="pt-2 border-t border-white/20 flex items-center justify-between text-xs text-white/90">
                  <span>Verifikasi & Konsolidasi oleh Admin</span>
                  <Link href="/auctions" className="underline font-semibold">
                    {summary?.open_auctions ?? 0} Lelang Aktif →
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* AKTUAL STOK BERDASARKAN KABUPATEN & KECAMATAN (ALL INDONESIA FILTER — ONLY SHOWS REGIONS WITH DATA) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 border-b border-slate-100">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Data Stok Aktual Nasional
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {settings.section_supply_title || "Stok Aktual Berdasarkan Wilayah"}
            </h2>
            <p className="text-sm text-slate-600 mt-1 max-w-2xl">
              {settings.section_supply_subtitle}
            </p>
          </div>
          <div className="px-4 py-2.5 rounded-2xl bg-brand-soft border border-brand-soft text-right shrink-0">
            <span className="text-[11px] font-semibold text-slate-500 block">
              Total Stok Wilayah Terfilter
            </span>
            <span className="text-xl font-extrabold text-brand">
              {totalFilteredStock.toFixed(1)} Ton
            </span>
          </div>
        </div>

        {/* All-Indonesia Filter Bar */}
        <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-6 grid sm:grid-cols-3 gap-3">
          <IndonesiaLocationSelect
            province={regionFilter.province}
            kabupaten={regionFilter.kabupaten}
            kecamatan={regionFilter.kecamatan}
            allowAll
            onChange={setRegionFilter}
          />
        </div>

        {/* Informative Regional Stock Cards (ONLY regions that have stock > 0) */}
        {regionalStock.length === 0 ? (
          <div className="text-center py-10 rounded-2xl border border-slate-200 bg-slate-50/60 text-sm text-slate-500">
            Belum ada stok aktif tercatat untuk wilayah yang dipilih.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {regionalStock.map((row) => (
              <Link
                key={`${row.province}-${row.kabupaten}-${row.kecamatan}`}
                href={`/catalog?kabupaten=${encodeURIComponent(row.kabupaten)}&kecamatan=${encodeURIComponent(row.kecamatan)}`}
                className="group rounded-2xl border border-slate-200 bg-white p-5 hover:border-brand hover:shadow-md transition-all flex flex-col justify-between gap-3"
              >
                <div>
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-brand bg-brand-soft px-2.5 py-0.5 rounded-full">
                    <MapPin className="h-3 w-3" /> {row.province}
                  </span>
                  <h3 className="font-bold text-slate-900 mt-2 group-hover:text-brand transition-colors">
                    {row.kabupaten}
                  </h3>
                  <p className="text-xs text-slate-500">Kec. {row.kecamatan}</p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-end justify-between">
                  <div>
                    <span className="text-[11px] text-slate-400 block">Stok Aktual</span>
                    <span className="text-xl font-extrabold text-brand">
                      {row.total_stock_tons} <span className="text-xs font-semibold">Ton</span>
                    </span>
                  </div>
                  <div className="text-right text-[11px] text-slate-500">
                    <div>{row.product_count} produk</div>
                    <div>Kap. {row.monthly_capacity_tons}t/bln</div>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* FEATURED PRODUCTS */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <span className="text-xs font-bold uppercase tracking-wider text-brand">
              Katalog Unggulan
            </span>
            <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
              {settings.section_catalog_title || "Pasokan Arang Batok Kelapa Terverifikasi"}
            </h2>
            {settings.section_catalog_subtitle && (
              <p className="text-sm text-slate-600 mt-1">{settings.section_catalog_subtitle}</p>
            )}
          </div>
          <Link
            href="/catalog"
            className="text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1"
          >
            Lihat Semua Produk <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {products.map((p) => (
            <Link
              key={p.id}
              href={`/catalog/${p.slug}`}
              className="group rounded-2xl border border-slate-200 bg-white overflow-hidden hover:border-brand hover:shadow-lg transition-all flex flex-col"
            >
              <div className="relative h-48 bg-brand-soft flex items-center justify-center overflow-hidden">
                {p.image_url ? (
                  <img
                    src={resolveMediaUrl(p.image_url)}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                ) : (
                  <div className="flex flex-col items-center text-brand/70">
                    <Package className="h-12 w-12 mb-2" />
                    <span className="text-xs font-semibold">{p.charcoal_type}</span>
                  </div>
                )}
                {p.is_verified && (
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand text-white flex items-center gap-1 shadow-xs">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h3 className="font-bold text-slate-900 group-hover:text-brand transition-colors line-clamp-2">
                  {p.name}
                </h3>
                <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                  <MapPin className="h-3.5 w-3.5 text-brand shrink-0" />
                  <span>
                    {p.kecamatan}, {p.kabupaten}
                  </span>
                </div>
                {p.managed_by_admin_name && (
                  <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                    <UserCheck className="h-3.5 w-3.5 text-brand shrink-0" />
                    <span>Admin: {p.managed_by_admin_name}</span>
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Stok Tersedia</span>
                    <span className="font-bold text-slate-900 text-sm">
                      {p.stock_tons} Ton
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Harga Indikatif</span>
                    <span className="font-bold text-brand text-sm">
                      {p.indicative_price_idr
                        ? `${formatIDR(p.indicative_price_idr)}/kg`
                        : "Negosiasi"}
                    </span>
                  </div>
                </div>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ACTIVE AUCTIONS */}
      {auctions.length > 0 && (
        <section className="bg-slate-50 border-y border-slate-200/80 py-16">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
                  <Gavel className="h-4 w-4" /> Lelang Komoditas Aktif
                </span>
                <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
                  {settings.section_auction_title || "Penawaran Lot Arang Batok Kelapa"}
                </h2>
                {settings.section_auction_subtitle && (
                  <p className="text-sm text-slate-600 mt-1">{settings.section_auction_subtitle}</p>
                )}
              </div>
              <Link
                href="/auctions"
                className="text-sm font-semibold text-brand hover:underline inline-flex items-center gap-1"
              >
                Semua Lot Lelang <ArrowRight className="h-4 w-4" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {auctions.slice(0, 2).map((a) => (
                <div
                  key={a.id}
                  className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-3">
                      <span className="px-2.5 py-1 rounded-lg bg-brand-soft text-brand text-xs font-bold">
                        {a.lot_code}
                      </span>
                      <span className="px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-xs font-semibold">
                        Lelang Dibuka • {a.bid_count} Penawaran
                      </span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-900">{a.title}</h3>
                    <div className="mt-3 flex flex-wrap gap-3 text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <Package className="h-3.5 w-3.5 text-brand" /> {a.volume_tons} Ton
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="h-3.5 w-3.5 text-brand" /> {a.kabupaten}
                      </span>
                    </div>
                  </div>

                  <div className="mt-5 pt-4 border-t border-slate-100 flex items-center justify-between gap-4">
                    <div>
                      <span className="text-xs text-slate-400 block">
                        {a.current_highest_bid_idr
                          ? "Penawaran Tertinggi Saat Ini"
                          : "Harga Pembukaan"}
                      </span>
                      <span className="text-xl font-extrabold text-brand">
                        {formatIDR(a.current_highest_bid_idr || a.opening_price_idr)}
                        <span className="text-xs font-normal text-slate-500">/kg</span>
                      </span>
                    </div>
                    <Link
                      href="/auctions"
                      className="btn-brand px-4 py-2.5 rounded-xl text-xs font-semibold"
                    >
                      Ajukan Penawaran
                    </Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* GOVERNANCE PILLARS (EDITABLE FROM ADMIN PANEL) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="text-center max-w-2xl mx-auto mb-10">
          <span className="text-xs font-bold uppercase tracking-wider text-brand">
            Keunggulan Platform
          </span>
          <h2 className="text-2xl sm:text-3xl font-bold text-slate-900 mt-1">
            {settings.section_about_title || "Tata Kelola Perdagangan Terpadu"}
          </h2>
          <p className="text-sm text-slate-600 mt-2">
            {settings.section_about_subtitle}
          </p>
        </div>

        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[
            { icon: ShieldCheck, title: settings.pillar_1_title || "Kendali Penuh Admin", desc: settings.pillar_1_desc },
            { icon: Layers, title: settings.pillar_2_title || "Konsolidasi Pasokan", desc: settings.pillar_2_desc },
            { icon: TrendingUp, title: settings.pillar_3_title || "Anti Double-Counting", desc: settings.pillar_3_desc },
            { icon: Users, title: settings.pillar_4_title || "Pemberdayaan Pengrajin", desc: settings.pillar_4_desc },
          ].map((item, idx) => (
            <div
              key={idx}
              className="p-5 rounded-2xl border border-slate-200 bg-brand-softer space-y-2.5"
            >
              <div className="h-10 w-10 rounded-xl bg-brand text-white flex items-center justify-center">
                <item.icon className="h-5 w-5" />
              </div>
              <h3 className="font-bold text-slate-900 text-sm">{item.title}</h3>
              <p className="text-xs text-slate-600 leading-relaxed">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
