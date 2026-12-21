"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowRight, Globe, MapPin } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { IndonesiaLocationSelect } from "@/components/IndonesiaLocationSelect";

export default function RegionsPage() {
  const [regionalStock, setRegionalStock] = useState<any[]>([]);
  const [selectedLoc, setSelectedLoc] = useState({
    province: "",
    kabupaten: "",
    kecamatan: "",
  });

  useEffect(() => {
    const params = new URLSearchParams();
    if (selectedLoc.province) params.set("province", selectedLoc.province);
    if (selectedLoc.kabupaten) params.set("kabupaten", selectedLoc.kabupaten);
    if (selectedLoc.kecamatan) params.set("kecamatan", selectedLoc.kecamatan);
    apiFetch<any[]>(`/api/analytics/regional-stock?${params.toString()}`)
      .then((rows) => setRegionalStock(rows || []))
      .catch(() => setRegionalStock([]));
  }, [selectedLoc]);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-wider text-brand">
          Persebaran Sentra Produksi
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Wilayah Produksi & Stok Aktual Indonesia
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Filter wilayah produksi di seluruh Indonesia (Provinsi → Kabupaten/Kota → Kecamatan). Hanya wilayah yang memiliki stok aktif yang ditampilkan.
        </p>
      </div>

      {/* Interactive All-Indonesia Region Filter */}
      <section className="rounded-2xl border border-brand-soft bg-brand-softer p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Globe className="h-5 w-5 text-brand" />
          <h2 className="text-base font-bold text-slate-900">
            Filter Wilayah Seluruh Indonesia
          </h2>
        </div>
        <div className="grid sm:grid-cols-3 gap-3">
          <IndonesiaLocationSelect
            province={selectedLoc.province}
            kabupaten={selectedLoc.kabupaten}
            kecamatan={selectedLoc.kecamatan}
            allowAll
            onChange={setSelectedLoc}
          />
        </div>
      </section>

      {/* Regional Stock Results (Only regions with data) */}
      <section className="space-y-4">
        <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="h-5 w-5 text-brand" /> Wilayah dengan Stok Tersedia ({regionalStock.length})
        </h2>
        {regionalStock.length === 0 ? (
          <div className="p-10 text-center rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
            Belum ada stok aktif di wilayah yang dipilih.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-5">
            {regionalStock.map((row) => (
              <div
                key={`${row.province}-${row.kabupaten}-${row.kecamatan}`}
                className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3 shadow-2xs"
              >
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-brand-soft text-brand">
                    {row.province}
                  </span>
                  <span className="text-xs text-slate-500">{row.product_count} produk</span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-lg">{row.kabupaten}</h3>
                  <p className="text-xs text-slate-500">Kecamatan {row.kecamatan}</p>
                </div>
                <div className="grid grid-cols-2 gap-2 pt-3 border-t border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 block">Stok Aktual</span>
                    <strong className="text-lg text-brand">{row.total_stock_tons} Ton</strong>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Kapasitas/Bln</span>
                    <strong className="text-slate-800">{row.monthly_capacity_tons} Ton</strong>
                  </div>
                </div>
                <Link
                  href="/catalog"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand hover:underline pt-1"
                >
                  Lihat Produk Wilayah Ini <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
