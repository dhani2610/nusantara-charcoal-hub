"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, Pencil, Plus, Send, Trash2 } from "lucide-react";
import { apiFetch, formatIDR, resolveMediaUrl } from "@/lib/api";
import { DataTable } from "@/components/DataTable";
import { SearchableSelect } from "@/components/SearchableSelect";
import { ConfirmDeleteModal, Modal } from "@/components/Modal";

const ORDER_STATUSES = [
  "permintaan_diterima",
  "negosiasi",
  "menunggu_persetujuan",
  "pesanan_dikonfirmasi",
  "pengumpulan_barang",
  "pemeriksaan_barang",
  "siap_dikirim",
  "dalam_pengiriman",
  "diterima_buyer",
  "selesai",
];

export function AdminTradeTab({
  section,
}: {
  section: "rfqs" | "consolidations" | "auctions" | "orders" | "users";
}) {
  const [rfqs, setRfqs] = useState<any[]>([]);
  const [consolidations, setConsolidations] = useState<any[]>([]);
  const [auctions, setAuctions] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string; endpoint: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [rfqReply, setRfqReply] = useState<Record<number, string>>({});
  const [rfqQuote, setRfqQuote] = useState<Record<number, string>>({});

  const [consForm, setConsForm] = useState({ title: "", target_tonnage: "20", qc_notes: "" });
  const [itemForms, setItemForms] = useState<Record<number, { source_name: string; allocated_tons: string }>>({});

  const [aucForm, setAucForm] = useState({
    title: "",
    volume_tons: "15",
    kabupaten: "Halmahera Selatan",
    opening_price_idr: "8500",
    reserve_price_idr: "8800",
    specs: "Kadar air <7%, karung 50kg",
    days_open: "5",
  });

  const [adminUserForm, setAdminUserForm] = useState({
    full_name: "",
    email: "",
    password: "",
    role: "admin_operasional",
  });

  const loadAll = async () => {
    const [r, c, a, o, u, s, logs] = await Promise.all([
      apiFetch<any[]>("/api/rfqs").catch(() => []),
      apiFetch<any[]>("/api/consolidations").catch(() => []),
      apiFetch<any[]>("/api/auctions").catch(() => []),
      apiFetch<any[]>("/api/orders").catch(() => []),
      apiFetch<any[]>("/api/auth/users").catch(() => []),
      apiFetch<any[]>("/api/suppliers").catch(() => []),
      apiFetch<any[]>("/api/audit-logs").catch(() => []),
    ]);
    setRfqs(r || []);
    setConsolidations(c || []);
    setAuctions(a || []);
    setOrders(o || []);
    setUsers(u || []);
    setSuppliers(s || []);
    setAuditLogs(logs || []);
  };

  useEffect(() => {
    loadAll();
  }, [section]);

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiFetch(deleteTarget.endpoint, { method: "DELETE" });
      setMsg(`${deleteTarget.name} berhasil dihapus.`);
      setDeleteTarget(null);
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal hapus: ${err.message}`);
    } finally {
      setDeleting(false);
    }
  };

  const replyRfq = async (rfqId: number) => {
    if (!(rfqReply[rfqId] || "").trim()) return;
    await apiFetch(`/api/rfqs/${rfqId}/messages`, {
      method: "POST",
      body: JSON.stringify({
        message: rfqReply[rfqId],
        offered_price_idr: rfqQuote[rfqId] ? Number(rfqQuote[rfqId]) : null,
      }),
    });
    setRfqReply((p) => ({ ...p, [rfqId]: "" }));
    setMsg("Balasan negosiasi terkirim!");
    await loadAll();
  };

  const convertRfq = async (rfqId: number) => {
    const res = await apiFetch<any>(`/api/rfqs/${rfqId}/convert-to-order`, { method: "POST" });
    setMsg(`RFQ berhasil dikonversi menjadi Pesanan ${res.order_code}!`);
    await loadAll();
  };

  const saveConsolidation = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = { ...consForm, grade: "", target_port_name: "", target_tonnage: Number(consForm.target_tonnage) };
    if (editingId) {
      await apiFetch(`/api/consolidations/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      setMsg("Lot konsolidasi diperbarui!");
    } else {
      await apiFetch("/api/consolidations", { method: "POST", body: JSON.stringify(payload) });
      setMsg("Lot konsolidasi pasokan dibuat!");
    }
    setModalOpen(false);
    await loadAll();
  };

  const addConsItem = async (consId: number) => {
    const f = itemForms[consId];
    if (!f?.source_name || !f?.allocated_tons) return;
    await apiFetch(`/api/consolidations/${consId}/items`, {
      method: "POST",
      body: JSON.stringify({
        source_type: "supplier",
        source_name: f.source_name,
        allocated_tons: Number(f.allocated_tons),
      }),
    });
    setItemForms((p) => ({ ...p, [consId]: { source_name: "", allocated_tons: "" } }));
    setMsg("Pasokan berhasil ditambahkan ke lot konsolidasi!");
    await loadAll();
  };

  const saveAuction = async (e: React.FormEvent) => {
    e.preventDefault();
    const end = new Date(Date.now() + Number(aucForm.days_open || 5) * 86400 * 1000).toISOString();
    const payload = {
      title: aucForm.title,
      grade: "",
      port_name: "",
      volume_tons: Number(aucForm.volume_tons),
      kabupaten: aucForm.kabupaten,
      opening_price_idr: Number(aucForm.opening_price_idr),
      reserve_price_idr: Number(aucForm.reserve_price_idr || 0) || null,
      specs: aucForm.specs,
      end_time: end,
    };
    if (editingId) {
      await apiFetch(`/api/auctions/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
      setMsg("Lot lelang berhasil diperbarui!");
    } else {
      await apiFetch("/api/auctions", { method: "POST", body: JSON.stringify(payload) });
      setMsg("Lot lelang baru dibuka!");
    }
    setModalOpen(false);
    await loadAll();
  };

  const awardAuction = async (aucId: number, winnerBuyerId?: number) => {
    await apiFetch(`/api/auctions/${aucId}/status`, {
      method: "PATCH",
      body: JSON.stringify({
        status: winnerBuyerId ? "awarded" : "closed",
        winner_buyer_id: winnerBuyerId || null,
      }),
    });
    setMsg("Status lelang diperbarui!");
    await loadAll();
  };

  const updateOrder = async (orderId: number, patch: any) => {
    await apiFetch(`/api/orders/${orderId}`, { method: "PATCH", body: JSON.stringify(patch) });
    setMsg("Pesanan diperbarui!");
    await loadAll();
  };

  const verifyBuyer = async (buyerId: number, status: string) => {
    await apiFetch(`/api/auth/buyers/${buyerId}/verify`, {
      method: "PATCH",
      body: JSON.stringify({ verification_status: status }),
    });
    setMsg(`Status verifikasi buyer diubah menjadi ${status}!`);
    await loadAll();
  };

  const createAdminUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/api/auth/admin-users", { method: "POST", body: JSON.stringify(adminUserForm) });
      setAdminUserForm({ full_name: "", email: "", password: "", role: "admin_operasional" });
      setModalOpen(false);
      setMsg("Akun admin baru berhasil dibuat!");
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

  const headers: Record<string, { title: string; btn?: string }> = {
    rfqs: { title: "Manajemen RFQ & Negosiasi" },
    consolidations: { title: "Konsolidasi Pasokan", btn: "Buat Lot Konsolidasi" },
    auctions: { title: "Sistem Lelang Komoditas", btn: "Buka Lot Lelang" },
    orders: { title: "Manajemen Pesanan & Pengiriman" },
    users: { title: "Database Buyer, Admin & Audit Log", btn: "Buat Akun Admin" },
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{headers[section].title}</h1>
          <p className="text-xs text-slate-500">Kelola transaksi dan data melalui popup modal & DataTable.</p>
        </div>
        {headers[section].btn && (
          <button
            type="button"
            onClick={() => {
              setEditingId(null);
              setConsForm({ title: "", target_tonnage: "20", qc_notes: "" });
              setAucForm({ title: "", volume_tons: "15", kabupaten: "Halmahera Selatan", opening_price_idr: "8500", reserve_price_idr: "8800", specs: "Kadar air <7%, karung 50kg", days_open: "5" });
              setModalOpen(true);
            }}
            className="btn-brand px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="h-4 w-4" /> {headers[section].btn}
          </button>
        )}
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-brand-soft border border-brand-soft text-xs font-semibold text-brand">
          {msg}
        </div>
      )}

      {/* RFQS */}
      {section === "rfqs" && (
        <div className="space-y-4">
          {rfqs.map((r) => (
            <div key={r.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-mono text-xs font-bold text-brand">{r.rfq_code}</span>
                  <h3 className="font-bold text-slate-900">
                    {r.buyer_company || r.buyer_name} — {r.quantity_tons} Ton {r.charcoal_type}
                  </h3>
                  <p className="text-xs text-slate-500">
                    {r.buyer_email} • {r.buyer_phone || "-"} • Target: {formatIDR(r.target_price_idr)}/kg
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-1 rounded-full bg-brand-soft text-brand text-xs font-semibold">{r.status}</span>
                  {r.status !== "converted_to_order" && (
                    <button type="button" onClick={() => convertRfq(r.id)} className="btn-brand px-3 py-1.5 rounded-xl text-xs font-semibold">
                      Konversi ke Pesanan
                    </button>
                  )}
                  <button type="button" onClick={() => setDeleteTarget({ id: r.id, name: r.rfq_code, endpoint: `/api/rfqs/${r.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-500 hover:text-red-600" title="Hapus RFQ">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>

              <div className="bg-slate-50 p-3 rounded-xl space-y-1.5 max-h-40 overflow-y-auto text-xs">
                {r.messages.map((m: any) => (
                  <div key={m.id} className="p-2 rounded-lg bg-white border border-slate-200">
                    <span className="font-bold text-slate-800">{m.sender_name}</span>
                    {m.offered_price_idr && <span className="ml-2 text-brand font-bold">{formatIDR(m.offered_price_idr)}/kg</span>}
                    <p className="text-slate-600 mt-0.5">{m.message}</p>
                  </div>
                ))}
              </div>

              <div className="grid sm:grid-cols-12 gap-2 items-end">
                <div className="sm:col-span-7">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Pesan Balasan Negosiasi</label>
                  <input placeholder="Tulis balasan untuk buyer..." value={rfqReply[r.id] || ""} onChange={(e) => setRfqReply((p) => ({ ...p, [r.id]: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div className="sm:col-span-3">
                  <label className="block text-[11px] font-semibold text-slate-600 mb-1">Penawaran Harga (Rp/kg)</label>
                  <input type="number" placeholder="8800" value={rfqQuote[r.id] || ""} onChange={(e) => setRfqQuote((p) => ({ ...p, [r.id]: e.target.value }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <button type="button" onClick={() => replyRfq(r.id)} className="sm:col-span-2 btn-brand px-4 py-2 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1 h-[34px]">
                  <Send className="h-3.5 w-3.5" /> Balas
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* CONSOLIDATIONS */}
      {section === "consolidations" && (
        <>
          <div className="space-y-4">
            {consolidations.map((c) => (
              <div key={c.id} className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="font-mono text-xs font-bold text-brand">{c.consolidation_code}</span>
                    <h3 className="font-bold text-slate-900">{c.title}</h3>
                    <p className="text-xs text-slate-500">
                      Terkumpul: <strong>{c.collected_tonnage} Ton</strong> / Target: <strong>{c.target_tonnage} Ton</strong> • Kekurangan:{" "}
                      <strong className={c.shortage_tonnage > 0 ? "text-amber-600" : "text-emerald-600"}>{c.shortage_tonnage} Ton</strong>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="px-3 py-1 rounded-full bg-brand-soft text-brand text-xs font-semibold">{c.fulfillment_percent}% Terpenuhi</span>
                    <button type="button" onClick={() => { setEditingId(c.id); setConsForm({ title: c.title, target_tonnage: String(c.target_tonnage), qc_notes: c.qc_notes || "" }); setModalOpen(true); }} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: c.id, name: c.consolidation_code, endpoint: `/api/consolidations/${c.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div className="h-full bg-brand rounded-full transition-all" style={{ width: `${c.fulfillment_percent}%` }} />
                </div>

                <div className="grid sm:grid-cols-2 gap-2 text-xs">
                  {c.items.map((i: any) => (
                    <div key={i.id} className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 flex justify-between">
                      <span className="font-medium text-slate-800">{i.source_name}</span>
                      <span className="font-bold text-brand">{i.allocated_tons} Ton</span>
                    </div>
                  ))}
                </div>

                <div className="grid sm:grid-cols-12 gap-2 pt-2 border-t border-slate-100 items-end">
                  <div className="sm:col-span-7">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Sumber Pasokan (Supplier / Petani)</label>
                    <SearchableSelect
                      compact
                      value={itemForms[c.id]?.source_name || ""}
                      onChange={(v) => setItemForms((p) => ({ ...p, [c.id]: { ...(p[c.id] || { allocated_tons: "" }), source_name: v } }))}
                      options={suppliers.map((s) => ({ value: s.name, label: s.name, sublabel: `${s.kecamatan}, ${s.kabupaten}` }))}
                      placeholder="Pilih Supplier sumber..."
                      searchPlaceholder="Cari supplier..."
                    />
                  </div>
                  <div className="sm:col-span-3">
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Tonase (Ton)</label>
                    <input type="number" step="0.5" placeholder="5" value={itemForms[c.id]?.allocated_tons || ""} onChange={(e) => setItemForms((p) => ({ ...p, [c.id]: { ...(p[c.id] || { source_name: "" }), allocated_tons: e.target.value } }))} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                  </div>
                  <button type="button" onClick={() => addConsItem(c.id)} className="sm:col-span-2 btn-brand px-3 py-2 rounded-xl text-xs font-semibold h-[34px]">
                    + Tambah
                  </button>
                </div>
              </div>
            ))}
          </div>

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Lot Konsolidasi" : "Buat Lot Konsolidasi Pasokan"}>
            <form onSubmit={saveConsolidation} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Lot Konsolidasi *</label>
                <input required value={consForm.title} onChange={(e) => setConsForm({ ...consForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Target Tonase (Ton) *</label>
                <input type="number" step="0.5" required value={consForm.target_tonnage} onChange={(e) => setConsForm({ ...consForm, target_tonnage: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Catatan QC / Pemeriksaan</label>
                <textarea rows={2} value={consForm.qc_notes} onChange={(e) => setConsForm({ ...consForm, qc_notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">Simpan</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* AUCTIONS */}
      {section === "auctions" && (
        <>
          <DataTable
            title="Daftar Lot Lelang"
            data={auctions}
            rowKey={(a) => a.id}
            searchPlaceholder="Cari kode lot, judul, kabupaten..."
            columns={[
              { key: "lot_code", header: "Kode Lot", render: (a) => <span className="font-mono font-bold text-brand">{a.lot_code}</span> },
              { key: "title", header: "Judul Lot", render: (a) => <span className="font-semibold text-slate-900">{a.title}</span> },
              { key: "volume_tons", header: "Volume", sortValue: (a) => a.volume_tons, render: (a) => `${a.volume_tons} Ton` },
              { key: "opening_price_idr", header: "Buka / Tertinggi", render: (a) => `${formatIDR(a.opening_price_idr)} / ${formatIDR(a.current_highest_bid_idr)}` },
              { key: "status", header: "Status", render: (a) => <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold">{a.status}</span> },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (a) => (
                  <div className="flex items-center gap-1.5">
                    {a.status === "open" && a.bids[0] && (
                      <button type="button" onClick={() => awardAuction(a.id, a.bids[0].buyer_id)} className="btn-brand px-2.5 py-1 rounded-lg text-[11px] font-semibold">
                        Tetapkan Pemenang
                      </button>
                    )}
                    <button type="button" onClick={() => { setEditingId(a.id); setAucForm({ title: a.title, volume_tons: String(a.volume_tons), kabupaten: a.kabupaten, opening_price_idr: String(a.opening_price_idr), reserve_price_idr: String(a.reserve_price_idr || ""), specs: a.specs || "", days_open: "5" }); setModalOpen(true); }} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: a.id, name: a.lot_code, endpoint: `/api/auctions/${a.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Lot Lelang" : "Buka Lot Lelang Baru"}>
            <form onSubmit={saveAuction} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Lot Lelang *</label>
                <input required value={aucForm.title} onChange={(e) => setAucForm({ ...aucForm, title: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Volume (Ton) *</label>
                  <input type="number" step="0.5" required value={aucForm.volume_tons} onChange={(e) => setAucForm({ ...aucForm, volume_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Pembukaan (Rp/kg) *</label>
                  <input type="number" required value={aucForm.opening_price_idr} onChange={(e) => setAucForm({ ...aucForm, opening_price_idr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kabupaten Asal *</label>
                  <input required value={aucForm.kabupaten} onChange={(e) => setAucForm({ ...aucForm, kabupaten: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Spesifikasi Lot</label>
                <textarea rows={3} value={aucForm.specs} onChange={(e) => setAucForm({ ...aucForm, specs: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">Simpan Lelang</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* ORDERS */}
      {section === "orders" && (
        <DataTable
          title="Manajemen Pesanan & Pengiriman (10 Tahap)"
          data={orders}
          rowKey={(o) => o.id}
          searchPlaceholder="Cari kode pesanan, buyer, kontainer, status..."
          columns={[
            {
              key: "order_code",
              header: "Pesanan",
              searchValue: (o) => `${o.order_code} ${o.container_number || ""}`,
              render: (o) => (
                <div>
                  <div className="font-mono font-bold text-brand">{o.order_code}</div>
                  <div className="text-[11px] text-slate-400">{o.container_number || "Belum ada kontainer"}</div>
                </div>
              ),
            },
            { key: "buyer_name", header: "Buyer", searchValue: (o) => `${o.buyer_company || ""} ${o.buyer_name}`, render: (o) => <span className="font-semibold">{o.buyer_company || o.buyer_name}</span> },
            {
              key: "total_value_idr",
              header: "Volume & Nilai",
              sortValue: (o) => o.total_value_idr,
              render: (o) => (
                <div>
                  <div>{o.quantity_tons} Ton</div>
                  <div className="font-bold text-slate-900">{formatIDR(o.total_value_idr)}</div>
                </div>
              ),
            },
            {
              key: "payment_status",
              header: "Pembayaran",
              render: (o) => (
                <div className="space-y-1">
                  <select value={o.payment_status} onChange={(e) => updateOrder(o.id, { payment_status: e.target.value })} className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs">
                    <option value="unpaid">Unpaid</option>
                    <option value="dp_paid">DP Paid</option>
                    <option value="paid">Paid</option>
                    <option value="verified">Verified</option>
                  </select>
                  {o.payment_proof_url && (
                    <div>
                      <a href={resolveMediaUrl(o.payment_proof_url)} target="_blank" rel="noopener noreferrer" className="text-brand underline">Lihat Bukti</a>
                    </div>
                  )}
                </div>
              ),
            },
            {
              key: "status",
              header: "Status Pesanan",
              render: (o) => (
                <select value={o.status} onChange={(e) => updateOrder(o.id, { status: e.target.value })} className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs">
                  {ORDER_STATUSES.map((st) => (
                    <option key={st} value={st}>{st.replaceAll("_", " ")}</option>
                  ))}
                </select>
              ),
            },
            {
              key: "actions",
              header: "Hapus",
              sortable: false,
              render: (o) => (
                <button type="button" onClick={() => setDeleteTarget({ id: o.id, name: o.order_code, endpoint: `/api/orders/${o.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              ),
            },
          ]}
        />
      )}

      {/* BUYERS, ADMINS & AUDIT LOGS */}
      {section === "users" && (
        <>
          <DataTable
            title="Database Buyer & Akun Admin"
            data={users}
            rowKey={(u) => u.id}
            searchPlaceholder="Cari nama, perusahaan, email, role..."
            columns={[
              {
                key: "full_name",
                header: "Nama & Perusahaan",
                searchValue: (u) => `${u.full_name} ${u.company_name || ""}`,
                render: (u) => (
                  <div>
                    <div className="font-semibold text-slate-900">{u.full_name}</div>
                    <div className="text-[11px] text-slate-400">{u.company_name || "-"}</div>
                  </div>
                ),
              },
              { key: "email", header: "Email", render: (u) => u.email },
              { key: "role", header: "Role", render: (u) => <span className="px-2 py-0.5 rounded-full bg-slate-100 font-semibold">{u.role}</span> },
              { key: "verification_status", header: "Verifikasi", render: (u) => <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand font-semibold">{u.verification_status}</span> },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (u) => (
                  <div className="flex items-center gap-1.5">
                    {u.role === "buyer" && u.verification_status !== "verified" && (
                      <button type="button" onClick={() => verifyBuyer(u.id, "verified")} className="btn-brand px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1">
                        <CheckCircle2 className="h-3 w-3" /> Verifikasi
                      </button>
                    )}
                    <button type="button" onClick={() => setDeleteTarget({ id: u.id, name: u.email, endpoint: `/api/auth/users/${u.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          {auditLogs.length > 0 && (
            <DataTable
              title="Riwayat Aktivitas Sistem (Audit Log)"
              data={auditLogs}
              rowKey={(l) => l.id}
              defaultPageSize={10}
              searchPlaceholder="Cari aksi, entitas, detail, pengguna..."
              columns={[
                { key: "action", header: "Aksi", render: (l) => <span className="font-bold text-brand">{l.action}</span> },
                { key: "entity_type", header: "Entitas", render: (l) => `${l.entity_type} ${l.entity_id || ""}` },
                { key: "details", header: "Detail", render: (l) => l.details || "-" },
                { key: "user_name", header: "Pengguna", render: (l) => <span className="text-slate-500">{l.user_name}</span> },
              ]}
            />
          )}

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title="Buat Akun Admin Baru" size="md">
            <form onSubmit={createAdminUser} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap *</label>
                <input required value={adminUserForm.full_name} onChange={(e) => setAdminUserForm({ ...adminUserForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Email *</label>
                <input required type="email" value={adminUserForm.email} onChange={(e) => setAdminUserForm({ ...adminUserForm, email: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Kata Sandi (Min. 6 Karakter) *</label>
                <input required type="password" minLength={6} value={adminUserForm.password} onChange={(e) => setAdminUserForm({ ...adminUserForm, password: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Role Hak Akses *</label>
                <SearchableSelect
                  compact
                  clearable={false}
                  value={adminUserForm.role}
                  onChange={(v) => setAdminUserForm({ ...adminUserForm, role: v })}
                  options={[
                    { value: "admin_operasional", label: "Admin Operasional" },
                    { value: "admin_perdagangan", label: "Admin Perdagangan" },
                    { value: "super_admin", label: "Super Admin" },
                  ]}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">Buat Akun</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      <ConfirmDeleteModal
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={confirmDelete}
        itemName={deleteTarget?.name || ""}
        loading={deleting}
      />
    </div>
  );
}
