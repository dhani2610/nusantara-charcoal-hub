"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Clock,
  FileText,
  Gavel,
  Package,
  Send,
  Truck,
  Upload,
} from "lucide-react";
import { apiFetch, formatIDR, resolveMediaUrl, uploadFile } from "@/lib/api";
import { useApp } from "@/context/AppContext";

export default function BuyerPortalPage() {
  const { user, loadingAuth } = useApp();
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [msgText, setMsgText] = useState<Record<number, string>>({});
  const [msgPrice, setMsgPrice] = useState<Record<number, string>>({});
  const [uploadingOrderId, setUploadingOrderId] = useState<number | null>(null);
  const [notice, setNotice] = useState("");

  const loadData = async () => {
    const [r, o] = await Promise.all([
      apiFetch<any[]>("/api/rfqs").catch(() => []),
      apiFetch<any[]>("/api/orders").catch(() => []),
    ]);
    setRfqs(r || []);
    setOrders(o || []);
  };

  useEffect(() => {
    if (user) loadData();
  }, [user]);

  const sendMessage = async (rfqId: number) => {
    const text = (msgText[rfqId] || "").trim();
    if (!text) return;
    await apiFetch(`/api/rfqs/${rfqId}/messages`, {
      method: "POST",
      body: JSON.stringify({
        message: text,
        offered_price_idr: msgPrice[rfqId] ? Number(msgPrice[rfqId]) : null,
      }),
    });
    setMsgText((p) => ({ ...p, [rfqId]: "" }));
    setMsgPrice((p) => ({ ...p, [rfqId]: "" }));
    await loadData();
  };

  const handleUploadProof = async (orderId: number, file: File) => {
    setUploadingOrderId(orderId);
    setNotice("");
    try {
      const uploaded = await uploadFile(file, "document", "payments");
      await apiFetch(`/api/orders/${orderId}`, {
        method: "PATCH",
        body: JSON.stringify({ payment_proof_url: uploaded.url }),
      });
      setNotice("Bukti pembayaran berhasil diunggah dan menunggu verifikasi Admin.");
      await loadData();
    } catch (err: any) {
      setNotice(`Gagal upload: ${err.message}`);
    } finally {
      setUploadingOrderId(null);
    }
  };

  if (loadingAuth) {
    return <div className="max-w-6xl mx-auto p-10 text-sm text-slate-500">Memuat Portal Buyer...</div>;
  }

  if (!user) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-2xl font-bold text-slate-900">Portal Buyer</h1>
        <p className="text-sm text-slate-600">Silakan masuk terlebih dahulu untuk melihat permintaan pembelian, negosiasi, dan status pesanan Anda.</p>
        <Link href="/login" className="btn-brand inline-block px-6 py-3 rounded-xl text-sm font-semibold">
          Masuk ke Akun
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-brand-softer border border-brand-soft rounded-2xl p-6">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand">
            Portal Buyer Resmi
          </span>
          <h1 className="text-2xl font-extrabold text-slate-900 mt-0.5">
            {user.company_name || user.full_name}
          </h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs">
            <span className="text-slate-600">{user.email}</span>
            <span>•</span>
            {user.verification_status === "verified" ? (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-semibold">
                <CheckCircle2 className="h-3.5 w-3.5" /> Akun Terverifikasi (Bisa Ikut Lelang)
              </span>
            ) : (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-semibold">
                <Clock className="h-3.5 w-3.5" /> Menunggu Verifikasi Admin
              </span>
            )}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/rfq" className="btn-brand px-4 py-2.5 rounded-xl text-xs font-semibold">
            + Buat RFQ Baru
          </Link>
          <Link href="/auctions" className="btn-brand-outline px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5">
            <Gavel className="h-3.5 w-3.5" /> Lelang Aktif
          </Link>
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs font-medium text-emerald-800">
          {notice}
        </div>
      )}

      {/* Orders & Tracking */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <Truck className="h-5 w-5 text-brand" /> Pesanan & Pengiriman Saya ({orders.length})
        </h2>
        {orders.length === 0 ? (
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
            Belum ada pesanan aktif. Ajukan RFQ atau menangkan lot lelang untuk memulai transaksi.
          </div>
        ) : (
          <div className="grid md:grid-cols-2 gap-5">
            {orders.map((o) => (
              <div key={o.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-3">
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-bold text-brand bg-brand-soft px-2.5 py-1 rounded-lg">
                    {o.order_code}
                  </span>
                  <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-slate-100 text-slate-800">
                    {o.status.replaceAll("_", " ")}
                  </span>
                </div>
                <h3 className="font-bold text-slate-900">{o.product_name}</h3>
                <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 bg-slate-50 p-3 rounded-xl">
                  <div>
                    <span className="text-slate-400 block">Volume & Harga</span>
                    <strong>{o.quantity_tons} Ton @ {formatIDR(o.agreed_price_idr_per_kg)}/kg</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Total Nilai</span>
                    <strong className="text-brand">{formatIDR(o.total_value_idr)}</strong>
                  </div>
                  <div>
                    <span className="text-slate-400 block">Rute Pelabuhan</span>
                    <span>{o.origin_port || "-"} → {o.destination_port || "-"}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">No. Kontainer</span>
                    <span className="font-mono">{o.container_number || "Menunggu Stuffing"}</span>
                  </div>
                </div>
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs">
                  <div>
                    Pembayaran:{" "}
                    <span className="font-bold uppercase text-brand">{o.payment_status}</span>
                    {o.payment_proof_url && (
                      <a
                        href={resolveMediaUrl(o.payment_proof_url)}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="ml-2 underline text-slate-600"
                      >
                        Lihat Bukti
                      </a>
                    )}
                  </div>
                  <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 hover:border-brand cursor-pointer font-semibold text-slate-700">
                    <Upload className="h-3.5 w-3.5" />
                    {uploadingOrderId === o.id ? "Mengunggah..." : "Upload Bukti Bayar"}
                    <input
                      type="file"
                      accept=".jpg,.jpeg,.png,.webp,.pdf"
                      className="hidden"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) handleUploadProof(o.id, f);
                      }}
                    />
                  </label>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* RFQs & Negotiation Thread */}
      <section className="space-y-4">
        <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
          <FileText className="h-5 w-5 text-brand" /> Riwayat RFQ & Negosiasi Admin ({rfqs.length})
        </h2>
        {rfqs.length === 0 ? (
          <div className="p-6 rounded-2xl border border-slate-200 bg-slate-50 text-sm text-slate-500">
            Belum ada permintaan pembelian (RFQ).
          </div>
        ) : (
          <div className="space-y-4">
            {rfqs.map((r) => (
              <div key={r.id} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand">{r.rfq_code}</span>
                    <h3 className="font-bold text-slate-900">
                      {r.quantity_tons} Ton {r.charcoal_type} ({r.grade}) → {r.destination_port}
                    </h3>
                  </div>
                  <div className="text-right text-xs">
                    <span className="px-2.5 py-1 rounded-full bg-brand-soft text-brand font-semibold">
                      {r.status}
                    </span>
                    {r.admin_quoted_price_idr && (
                      <div className="mt-1 font-bold text-slate-800">
                        Penawaran Admin: {formatIDR(r.admin_quoted_price_idr)}/kg
                      </div>
                    )}
                  </div>
                </div>

                {/* Messages */}
                <div className="bg-slate-50 rounded-xl p-3 space-y-2 max-h-48 overflow-y-auto">
                  {r.messages.length === 0 ? (
                    <p className="text-xs text-slate-400">Belum ada pesan negosiasi.</p>
                  ) : (
                    r.messages.map((m: any) => (
                      <div
                        key={m.id}
                        className={`p-2.5 rounded-xl text-xs ${
                          m.sender_role === "buyer"
                            ? "bg-white border border-slate-200 ml-6"
                            : "bg-brand-soft border border-brand-soft mr-6"
                        }`}
                      >
                        <div className="flex justify-between font-semibold text-slate-700 mb-0.5">
                          <span>{m.sender_name}</span>
                          {m.offered_price_idr && (
                            <span className="text-brand">{formatIDR(m.offered_price_idr)}/kg</span>
                          )}
                        </div>
                        <p className="text-slate-700">{m.message}</p>
                      </div>
                    ))
                  )}
                </div>

                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    type="text"
                    value={msgText[r.id] || ""}
                    onChange={(e) => setMsgText((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder="Tulis pesan negosiasi ke Admin..."
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <input
                    type="number"
                    value={msgPrice[r.id] || ""}
                    onChange={(e) => setMsgPrice((p) => ({ ...p, [r.id]: e.target.value }))}
                    placeholder="Tawaran Rp/kg (opsional)"
                    className="w-full sm:w-44 px-3 py-2 rounded-xl border border-slate-300 text-xs"
                  />
                  <button
                    type="button"
                    onClick={() => sendMessage(r.id)}
                    className="btn-brand px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1"
                  >
                    <Send className="h-3.5 w-3.5" /> Kirim
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
