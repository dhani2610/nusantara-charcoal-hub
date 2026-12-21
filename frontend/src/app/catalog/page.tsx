"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Filter,
  MapPin,
  Package,
  Search,
  UserCheck,
} from "lucide-react";
import { apiFetch, formatIDR, Product, resolveMediaUrl } from "@/lib/api";
import { IndonesiaLocationSelect } from "@/components/IndonesiaLocationSelect";

export default function CatalogPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState("");
  const [province, setProvince] = useState("");
  const [kabupaten, setKabupaten] = useState("");
  const [kecamatan, setKecamatan] = useState("");

  const fetchCatalog = async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (search.trim()) params.set("search", search.trim());
      if (province) params.set("province", province);
      if (kabupaten) params.set("kabupaten", kabupaten);
      if (kecamatan) params.set("kecamatan", kecamatan);
      const data = await apiFetch<Product[]>(`/api/products?${params.toString()}`);
      setProducts(data);
    } catch {
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCatalog();
  }, [province, kabupaten, kecamatan]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand">
          Marketplace Komoditas
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Katalog Arang Batok Kelapa
        </h1>
        <p className="text-sm text-slate-600 mt-2 max-w-2xl">
          Temukan pasokan arang batok kelapa terverifikasi berdasarkan wilayah
          produksi seluruh Indonesia, volume stok, dan spesifikasi.
        </p>
      </div>

      {/* Filter Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          fetchCatalog();
        }}
        className="bg-slate-50 border border-slate-200 rounded-2xl p-4 mb-8 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3"
      >
        <div className="lg:col-span-2 relative">
          <Search className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari produk, kecamatan, spesifikasi..."
            className="w-full pl-9 pr-3 py-2.5 rounded-xl border border-slate-300 bg-white text-sm focus:outline-none focus:ring-2 ring-brand"
          />
        </div>

        <IndonesiaLocationSelect
          province={province}
          kabupaten={kabupaten}
          kecamatan={kecamatan}
          allowAll
          onChange={(loc) => {
            setProvince(loc.province);
            setKabupaten(loc.kabupaten);
            setKecamatan(loc.kecamatan);
          }}
        />

        <button
          type="submit"
          className="btn-brand px-4 py-2.5 rounded-xl text-sm font-semibold inline-flex items-center justify-center gap-1.5"
        >
          <Filter className="h-4 w-4" /> Cari
        </button>
      </form>

      {/* Product Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3].map((n) => (
            <div key={n} className="h-80 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : products.length === 0 ? (
        <div className="text-center py-16 bg-slate-50 rounded-2xl border border-slate-200">
          <Package className="h-10 w-10 text-slate-400 mx-auto mb-3" />
          <p className="font-semibold text-slate-700">
            Tidak ada produk yang cocok dengan filter Anda.
          </p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setProvince("");
              setKabupaten("");
              setKecamatan("");
              setTimeout(fetchCatalog, 50);
            }}
            className="mt-3 text-sm text-brand font-semibold hover:underline"
          >
            Reset Filter
          </button>
        </div>
      ) : (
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
                  <span className="absolute top-3 right-3 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-brand text-white flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Terverifikasi
                  </span>
                )}
              </div>

              <div className="p-5 flex-1 flex flex-col">
                <h2 className="font-bold text-slate-900 group-hover:text-brand line-clamp-2">
                  {p.name}
                </h2>
                <div className="mt-2 space-y-1 text-xs text-slate-500">
                  <div className="flex items-center gap-1.5">
                    <MapPin className="h-3.5 w-3.5 text-brand shrink-0" />
                    <span>
                      {p.kecamatan}, {p.kabupaten}
                    </span>
                  </div>
                  {p.managed_by_admin_name && (
                    <div className="flex items-center gap-1.5">
                      <UserCheck className="h-3.5 w-3.5 text-brand shrink-0" />
                      <span>Admin Pengelola: {p.managed_by_admin_name}</span>
                    </div>
                  )}
                </div>

                <div className="mt-4 pt-3 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="text-slate-400 block">Stok / Kapasitas</span>
                    <span className="font-bold text-slate-900">
                      {p.stock_tons}t / {p.monthly_production_capacity_tons}t bln
                    </span>
                  </div>
                  <div className="text-right">
                    <span className="text-slate-400 block">Harga Indikatif</span>
                    <span className="font-bold text-brand">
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
      )}
    </div>
  );
}
