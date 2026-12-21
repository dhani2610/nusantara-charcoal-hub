"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { Clock, Gavel, MapPin, Package, Trophy } from "lucide-react";
import { apiFetch, formatIDR } from "@/lib/api";
import { useApp } from "@/context/AppContext";

interface AuctionBid {
  id: number;
  buyer_id: number;
  buyer_label: string;
  bid_price_idr: number;
  notes?: string;
  created_at: string;
}

interface Auction {
  id: number;
  lot_code: string;
  title: string;
  charcoal_type: string;
  grade: string;
  volume_tons: number;
  specs?: string;
  kabupaten: string;
  port_name: string;
  opening_price_idr: number;
  current_highest_bid_idr?: number;
  bid_count: number;
  bids: AuctionBid[];
  end_time: string;
  status: string;
  winner_name?: string;
}

export default function AuctionsPage() {
  const { user } = useApp();
  const [auctions, setAuctions] = useState<Auction[]>([]);
  const [loading, setLoading] = useState(true);
  const [bidPrices, setBidPrices] = useState<Record<number, string>>({});
  const [bidNotes, setBidNotes] = useState<Record<number, string>>({});
  const [feedback, setFeedback] = useState<Record<number, { type: "ok" | "err"; msg: string }>>({});

  const loadAuctions = async () => {
    setLoading(true);
    try {
      const data = await apiFetch<Auction[]>("/api/auctions");
      setAuctions(data);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAuctions();
  }, []);

  const handlePlaceBid = async (auctionId: number) => {
    const raw = bidPrices[auctionId];
    const price = Number(raw);
    if (!price || price <= 0) {
      setFeedback((prev) => ({
        ...prev,
        [auctionId]: { type: "err", msg: "Masukkan harga penawaran yang valid (Rp/kg)." },
      }));
      return;
    }
    try {
      await apiFetch(`/api/auctions/${auctionId}/bids`, {
        method: "POST",
        body: JSON.stringify({
          bid_price_idr: price,
          notes: bidNotes[auctionId] || "",
        }),
      });
      setFeedback((prev) => ({
        ...prev,
        [auctionId]: {
          type: "ok",
          msg: "Penawaran berhasil dicatat! Admin akan memverifikasi pemenang setelah lelang berakhir.",
        },
      }));
      setBidPrices((prev) => ({ ...prev, [auctionId]: "" }));
      setBidNotes((prev) => ({ ...prev, [auctionId]: "" }));
      await loadAuctions();
    } catch (err: any) {
      setFeedback((prev) => ({
        ...prev,
        [auctionId]: { type: "err", msg: err.message || "Gagal mengajukan penawaran." },
      }));
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10">
      <div className="mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-wider text-brand flex items-center gap-1.5">
            <Gavel className="h-4 w-4" /> Sistem Lelang Komoditas
          </span>
          <h1 className="text-3xl font-extrabold text-slate-900 mt-1">
            Lelang Lot Arang Batok Kelapa
          </h1>
          <p className="text-sm text-slate-600 mt-2 max-w-2xl">
            Ajukan penawaran terbaik untuk lot arang batok kelapa volume besar.
            Seluruh pemenang lelang diverifikasi dan dikonfirmasi langsung oleh Admin.
          </p>
        </div>
        {!user && (
          <Link
            href="/register"
            className="btn-brand px-5 py-2.5 rounded-xl text-sm font-semibold shrink-0"
          >
            Daftar Buyer untuk Ikut Lelang
          </Link>
        )}
      </div>

      {loading ? (
        <div className="grid md:grid-cols-2 gap-6">
          {[1, 2].map((n) => (
            <div key={n} className="h-72 rounded-2xl bg-slate-100 animate-pulse" />
          ))}
        </div>
      ) : (
        <div className="grid lg:grid-cols-2 gap-6">
          {auctions.map((a) => {
            const minNext = (a.current_highest_bid_idr || a.opening_price_idr) + 50;
            const fb = feedback[a.id];
            return (
              <div
                key={a.id}
                className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs flex flex-col justify-between space-y-5"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-3 py-1 rounded-lg bg-brand-soft text-brand text-xs font-bold">
                      {a.lot_code}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full text-xs font-semibold ${
                        a.status === "open"
                          ? "bg-emerald-100 text-emerald-800"
                          : a.status === "awarded"
                          ? "bg-blue-100 text-blue-800"
                          : "bg-slate-100 text-slate-600"
                      }`}
                    >
                      {a.status === "open"
                        ? "Lelang Dibuka"
                        : a.status === "awarded"
                        ? "Pemenang Ditetapkan"
                        : a.status === "cancelled"
                        ? "Dibatalkan"
                        : "Ditutup"}
                    </span>
                  </div>

                  <h2 className="text-xl font-bold text-slate-900">{a.title}</h2>
                  {a.specs && (
                    <p className="text-xs text-slate-600 leading-relaxed">
                      {a.specs}
                    </p>
                  )}

                  <div className="grid grid-cols-2 gap-2 text-xs text-slate-600 pt-1">
                    <div className="flex items-center gap-1.5">
                      <Package className="h-3.5 w-3.5 text-brand" />
                      <span>{a.volume_tons} Ton</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <MapPin className="h-3.5 w-3.5 text-brand" />
                      <span>{a.kabupaten}</span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-3 p-4 rounded-xl bg-slate-50 border border-slate-200">
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        Harga Pembukaan
                      </span>
                      <span className="font-bold text-slate-800">
                        {formatIDR(a.opening_price_idr)}/kg
                      </span>
                    </div>
                    <div>
                      <span className="text-[11px] text-slate-500 block">
                        Penawaran Tertinggi ({a.bid_count} bid)
                      </span>
                      <span className="font-extrabold text-brand text-lg">
                        {a.current_highest_bid_idr
                          ? `${formatIDR(a.current_highest_bid_idr)}/kg`
                          : "Belum ada bid"}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs text-slate-500">
                    <Clock className="h-3.5 w-3.5" />
                    <span>
                      Berakhir:{" "}
                      {new Date(a.end_time).toLocaleString("id-ID", {
                        dateStyle: "medium",
                        timeStyle: "short",
                      })}
                    </span>
                  </div>

                  {a.winner_name && (
                    <div className="p-3 rounded-xl bg-blue-50 border border-blue-200 text-xs text-blue-900 flex items-center gap-2">
                      <Trophy className="h-4 w-4 text-blue-600" />
                      Pemenang: <strong>{a.winner_name}</strong>
                    </div>
                  )}
                </div>

                {/* Bid Form for Verified Buyers */}
                {a.status === "open" && (
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    {user?.role === "buyer" ? (
                      <>
                        <div className="grid sm:grid-cols-2 gap-2">
                          <input
                            type="number"
                            min={minNext}
                            step={50}
                            value={bidPrices[a.id] || ""}
                            onChange={(e) =>
                              setBidPrices((prev) => ({ ...prev, [a.id]: e.target.value }))
                            }
                            placeholder={`Min Rp ${minNext.toLocaleString("id-ID")}/kg`}
                            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 ring-brand"
                          />
                          <input
                            type="text"
                            value={bidNotes[a.id] || ""}
                            onChange={(e) =>
                              setBidNotes((prev) => ({ ...prev, [a.id]: e.target.value }))
                            }
                            placeholder="Catatan (opsional, mis. pelabuhan tujuan)"
                            className="px-3 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 ring-brand"
                          />
                        </div>
                        <button
                          type="button"
                          onClick={() => handlePlaceBid(a.id)}
                          className="btn-brand w-full py-2.5 rounded-xl text-sm font-semibold"
                        >
                          Kirim Penawaran Lelang
                        </button>
                        {fb && (
                          <p
                            className={`text-xs font-medium ${
                              fb.type === "ok" ? "text-emerald-700" : "text-red-600"
                            }`}
                          >
                            {fb.msg}
                          </p>
                        )}
                      </>
                    ) : (
                      <div className="text-xs text-slate-500 bg-slate-50 p-3 rounded-xl flex items-center justify-between">
                        <span>Login sebagai Buyer terverifikasi untuk menawar.</span>
                        <Link href="/login" className="text-brand font-bold hover:underline">
                          Login →
                        </Link>
                      </div>
                    )}
                  </div>
                )}

                {/* Bid History */}
                {a.bids.length > 0 && (
                  <div className="pt-3 border-t border-slate-100">
                    <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-2">
                      Riwayat Penawaran Terbaru
                    </p>
                    <div className="space-y-1.5 max-h-32 overflow-y-auto">
                      {a.bids.slice(0, 5).map((b) => (
                        <div
                          key={b.id}
                          className="flex items-center justify-between text-xs py-1 px-2.5 rounded-lg bg-slate-50"
                        >
                          <span className="font-medium text-slate-700 truncate max-w-[55%]">
                            {b.buyer_label}
                          </span>
                          <span className="font-bold text-brand">
                            {formatIDR(b.bid_price_idr)}/kg
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
