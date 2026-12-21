"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Send, ShieldCheck } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/context/AppContext";

export default function RFQPage() {
  const { user } = useApp();
  const [form, setForm] = useState({
    buyer_name: "",
    buyer_company: "",
    buyer_email: "",
    buyer_phone: "",
    charcoal_type: "Arang Batok Kelapa",
    grade: "",
    quantity_tons: "20",
    destination_port: "",
    target_price_idr: "",
    needed_by_date: "",
    notes: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [successCode, setSuccessCode] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (user) {
      setForm((prev) => ({
        ...prev,
        buyer_name: prev.buyer_name || user.full_name || "",
        buyer_company: prev.buyer_company || user.company_name || "",
        buyer_email: prev.buyer_email || user.email || "",
        buyer_phone: prev.buyer_phone || user.phone || "",
      }));
    }
  }, [user]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setError("");
    setSuccessCode("");
    try {
      const res = await apiFetch("/api/rfqs", {
        method: "POST",
        body: JSON.stringify({
          ...form,
          quantity_tons: Number(form.quantity_tons),
          target_price_idr: form.target_price_idr
            ? Number(form.target_price_idr)
            : null,
        }),
      });
      setSuccessCode(res.rfq_code);
    } catch (err: any) {
      setError(err.message || "Gagal mengirim permintaan pembelian.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <span className="text-xs font-bold uppercase tracking-wider text-brand">
          Request for Quotation (RFQ)
        </span>
        <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
          Ajukan Permintaan Pembelian Arang
        </h1>
        <p className="text-sm text-slate-600 mt-2">
          Kirimkan kebutuhan volume, spesifikasi grade, dan pelabuhan tujuan Anda.
          Admin Perdagangan kami akan memeriksa stok aktual, mengkonsolidasikan
          pasokan, dan mengirimkan penawaran resmi.
        </p>
      </div>

      {successCode ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center space-y-3">
          <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
          <h2 className="text-xl font-bold text-slate-900">
            Permintaan RFQ Berhasil Dikirim!
          </h2>
          <p className="text-sm text-slate-700">
            Nomor Referensi Anda:{" "}
            <span className="font-mono font-bold text-brand">{successCode}</span>
          </p>
          <p className="text-xs text-slate-600 max-w-md mx-auto">
            Tim Admin Perdagangan akan segera menghubungi Anda atau membalas
            melalui Portal Buyer untuk proses negosiasi harga.
          </p>
          <button
            type="button"
            onClick={() => setSuccessCode("")}
            className="btn-brand px-5 py-2.5 rounded-xl text-sm font-semibold mt-2"
          >
            Buat Permintaan Baru
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="bg-white rounded-2xl border border-slate-200 p-6 sm:p-8 shadow-xs space-y-5"
        >
          {error && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
              {error}
            </div>
          )}

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Lengkap / PIC *
              </label>
              <input
                required
                type="text"
                value={form.buyer_name}
                onChange={(e) => setForm({ ...form, buyer_name: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nama Perusahaan
              </label>
              <input
                type="text"
                value={form.buyer_company}
                onChange={(e) => setForm({ ...form, buyer_company: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Email *
              </label>
              <input
                required
                type="email"
                value={form.buyer_email}
                onChange={(e) => setForm({ ...form, buyer_email: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Nomor WhatsApp / Telepon
              </label>
              <input
                type="text"
                value={form.buyer_phone}
                onChange={(e) => setForm({ ...form, buyer_phone: e.target.value })}
                placeholder="62812..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jenis Arang *
              </label>
              <select
                value={form.charcoal_type}
                onChange={(e) => setForm({ ...form, charcoal_type: e.target.value })}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-sm bg-white"
              >
                <option value="Arang Batok Kelapa">Arang Batok Kelapa</option>
                <option value="Granular Charcoal">Granular Charcoal</option>
                <option value="Briket Shisha">Briket Shisha</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Volume Kebutuhan (Ton) *
              </label>
              <input
                required
                type="number"
                min="1"
                step="0.5"
                value={form.quantity_tons}
                onChange={(e) => setForm({ ...form, quantity_tons: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div className="sm:col-span-1">
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Kota / Tujuan Pengiriman *
              </label>
              <input
                required
                type="text"
                value={form.destination_port}
                onChange={(e) => setForm({ ...form, destination_port: e.target.value })}
                placeholder="Surabaya / Jakarta / Ekspor"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Target Harga (Rp/kg, Opsional)
              </label>
              <input
                type="number"
                min="0"
                value={form.target_price_idr}
                onChange={(e) => setForm({ ...form, target_price_idr: e.target.value })}
                placeholder="8500"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                Jadwal Kebutuhan
              </label>
              <input
                type="date"
                value={form.needed_by_date}
                onChange={(e) => setForm({ ...form, needed_by_date: e.target.value })}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Spesifikasi Tambahan / Catatan
            </label>
            <textarea
              rows={3}
              value={form.notes}
              onChange={(e) => setForm({ ...form, notes: e.target.value })}
              placeholder="Misal: Kadar air maks 8%, kemasan karung PP 50kg, butuh COA..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>

          <div className="flex items-center justify-between gap-4 pt-2">
            <span className="text-xs text-slate-500 flex items-center gap-1.5">
              <ShieldCheck className="h-4 w-4 text-brand" /> Input disanitasi &
              diproses langsung oleh Admin resmi.
            </span>
            <button
              type="submit"
              disabled={submitting}
              className="btn-brand px-6 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              {submitting ? "Mengirim..." : "Kirim Permintaan RFQ"}
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
