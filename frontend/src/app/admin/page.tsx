"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Download, Printer, Users, Warehouse } from "lucide-react";
import { API_BASE, apiFetch, formatIDR, getStoredToken } from "@/lib/api";
import { DataTable } from "@/components/DataTable";

export default function AdminDashboardHomePage() {
  const [stats, setStats] = useState<any>(null);

  useEffect(() => {
    apiFetch("/api/analytics/dashboard").then(setStats).catch(() => {});
  }, []);

  const handleExportExcel = async () => {
    const token = getStoredToken();
    const res = await fetch(`${API_BASE}/api/analytics/export/excel`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "laporan-nusantara-charcoal-hub.xlsx";
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Dashboard & Rekapan Binaan
          </h1>
          <p className="text-xs text-slate-500">
            Ringkasan jumlah petani dibina, supplier lokal, stok terverifikasi, dan nilai perdagangan.
          </p>
        </div>
        <div className="flex gap-2 no-print">
          <button
            type="button"
            onClick={handleExportExcel}
            className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Download className="h-3.5 w-3.5" /> Export Excel (.xlsx)
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700 inline-flex items-center gap-1.5 hover:border-brand"
          >
            <Printer className="h-3.5 w-3.5" /> Cetak / PDF
          </button>
        </div>
      </div>

      {stats && (
        <>
          {/* KPI Summary Cards */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              {
                label: "Petani / Pengrajin Dibina",
                val: `${stats.members.active_artisans} Aktif (${stats.members.total_artisans} Total)`,
                href: "/admin/petani",
              },
              {
                label: "Supplier Lokal",
                val: `${stats.members.active_suppliers} Aktif (${stats.members.total_suppliers} Total)`,
                href: "/admin/supplier",
              },
              {
                label: "Stok Terverifikasi",
                val: `${stats.inventory.verified_stock_tons} Ton`,
                href: "/admin/stok",
              },
              {
                label: "Nilai Transaksi",
                val: formatIDR(stats.trade.total_transaction_value_idr),
                href: "/admin/pesanan",
              },
            ].map((k) => (
              <Link
                key={k.label}
                href={k.href}
                className="bg-white rounded-2xl border border-slate-200 p-4 hover:border-brand transition-colors"
              >
                <span className="text-xs text-slate-500">{k.label}</span>
                <div className="text-lg sm:text-xl font-extrabold text-brand mt-1">
                  {k.val}
                </div>
              </Link>
            ))}
          </div>

          {/* Stok per Kabupaten Breakdown */}
          <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-2.5">
            <h2 className="font-bold text-sm text-slate-900">
              Rekapan Stok Terverifikasi per Kabupaten
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {stats.inventory.stock_by_kabupaten.map((k: any) => (
                <div
                  key={k.kabupaten}
                  className="flex justify-between items-center text-xs p-3 rounded-xl bg-slate-50 border border-slate-100"
                >
                  <span className="text-slate-700 font-medium">{k.kabupaten}</span>
                  <span className="font-extrabold text-brand">{k.tons} Ton</span>
                </div>
              ))}
            </div>
          </div>

          {/* Rekapan List Petani Binaan */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Users className="h-4 w-4 text-brand" /> Rekapan Daftar Petani / Pengrajin Dibina ({stats.members.artisans_list?.length || 0})
              </h2>
              <Link href="/admin/petani" className="text-xs font-semibold text-brand hover:underline">
                Kelola Petani →
              </Link>
            </div>
            <DataTable
              data={stats.members.artisans_list || []}
              rowKey={(a: any) => a.id}
              defaultPageSize={5}
              searchPlaceholder="Cari nama petani, kode, wilayah, supplier..."
              columns={[
                { key: "member_code", header: "ID Anggota", render: (a: any) => <span className="font-mono font-bold text-brand">{a.member_code}</span> },
                { key: "full_name", header: "Nama Petani / Pengrajin", render: (a: any) => <span className="font-semibold text-slate-900">{a.full_name}</span> },
                { key: "kabupaten", header: "Wilayah", searchValue: (a: any) => `${a.desa} ${a.kecamatan} ${a.kabupaten}`, render: (a: any) => `${a.desa}, ${a.kecamatan}, ${a.kabupaten}` },
                { key: "supplier_name", header: "Supplier Pembina", render: (a: any) => a.supplier_name },
                { key: "monthly_capacity_tons", header: "Kapasitas/Bln", sortValue: (a: any) => a.monthly_capacity_tons, render: (a: any) => `${a.monthly_capacity_tons} Ton` },
              ]}
            />
          </div>

          {/* Rekapan List Supplier Lokal */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Warehouse className="h-4 w-4 text-brand" /> Rekapan Daftar Supplier Lokal ({stats.members.suppliers_list?.length || 0})
              </h2>
              <Link href="/admin/supplier" className="text-xs font-semibold text-brand hover:underline">
                Kelola Supplier →
              </Link>
            </div>
            <DataTable
              data={stats.members.suppliers_list || []}
              rowKey={(s: any) => s.id}
              defaultPageSize={5}
              searchPlaceholder="Cari nama supplier, PIC, kabupaten..."
              columns={[
                { key: "supplier_code", header: "Kode", render: (s: any) => <span className="font-mono font-bold text-brand">{s.supplier_code}</span> },
                { key: "name", header: "Nama Supplier", render: (s: any) => <span className="font-semibold text-slate-900">{s.name}</span> },
                { key: "pic_name", header: "Penanggung Jawab", render: (s: any) => s.pic_name },
                { key: "kabupaten", header: "Wilayah", render: (s: any) => `${s.kecamatan}, ${s.kabupaten}` },
                { key: "artisan_count", header: "Petani Binaan", sortValue: (s: any) => s.artisan_count, render: (s: any) => <span className="font-bold text-brand">{s.artisan_count} Petani</span> },
              ]}
            />
          </div>
        </>
      )}
    </div>
  );
}
