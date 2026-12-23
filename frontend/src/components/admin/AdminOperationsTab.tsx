"use client";

import React, { useEffect, useState } from "react";
import { Plus, Upload, ArrowRightLeft, Pencil, Trash2, Filter } from "lucide-react";
import { apiFetch, formatIDR, resolveMediaUrl, uploadFile } from "@/lib/api";
import { IndonesiaLocationSelect } from "@/components/IndonesiaLocationSelect";
import { DataTable } from "@/components/DataTable";
import { SearchableSelect } from "@/components/SearchableSelect";
import { ConfirmDeleteModal, Modal } from "@/components/Modal";

const STOCK_STATUS_OPTIONS = [
  "stok_dilaporkan",
  "menunggu_verifikasi",
  "stok_terverifikasi",
  "siap_dijual",
  "dialokasikan",
  "dalam_pengumpulan",
  "siap_dikirim",
  "sudah_dikirim",
  "terjual",
  "dibatalkan",
];

const EMPTY_PROD = {
  name: "",
  charcoal_type: "Arang Batok Kelapa",
  description: "",
  image_url: "",
  video_url: "",
  source_artisan_id: "",
  source_supplier_id: "",
  province: "Maluku Utara",
  kabupaten: "Halmahera Selatan",
  kecamatan: "Bacan Timur",
  managed_by_admin_name: "Abdurrahman",
  managed_by_admin_whatsapp: "628218983364",
  stock_tons: "10",
  bag_count: "200",
  weight_per_bag_kg: "50",
  dryness_level: "Kering Sempurna (Kadar Air di bawah 15%)",
  moisture_percent: "",
  physical_specs: "Fixed Carbon >75%\nKadar Abu <2.5%\nBebas kontaminan tanah/batu",
  monthly_production_capacity_tons: "0",
  shipping_readiness: "Siap Kirim",
  indicative_price_idr: "8800",
  is_featured: true,
  publication_status: "published",
};

const EMPTY_ART = {
  full_name: "",
  internal_id_number: "",
  phone: "",
  province: "Maluku Utara",
  kabupaten: "Halmahera Selatan",
  kecamatan: "Bacan Timur",
  desa: "",
  monthly_capacity_tons: "5",
  charcoal_type: "Arang Batok Kelapa",
  supplier_id: "",
  membership_status: "aktif",
};

const EMPTY_SUP = {
  name: "",
  pic_name: "",
  phone: "",
  province: "Maluku Utara",
  kabupaten: "Halmahera Selatan",
  kecamatan: "Bacan Timur",
  service_area: "",
  collection_capacity_tons: "40",
  is_active: true,
};

const EMPTY_BATCH = {
  charcoal_type: "Arang Batok Kelapa",
  owner_type: "artisan",
  artisan_id: "",
  supplier_id: "",
  province: "Maluku Utara",
  kabupaten: "Halmahera Selatan",
  kecamatan: "Bacan Timur",
  storage_location: "",
  quantity_tons: "5",
  status: "stok_dilaporkan",
  notes: "",
  reason: "Pembaruan data stok oleh admin",
};

export function AdminOperationsTab({
  section,
}: {
  section: "products" | "artisans" | "suppliers" | "inventory";
}) {
  const [products, setProducts] = useState<any[]>([]);
  const [artisans, setArtisans] = useState<any[]>([]);
  const [suppliers, setSuppliers] = useState<any[]>([]);
  const [batches, setBatches] = useState<any[]>([]);
  const [history, setHistory] = useState<any[]>([]);
  const [msg, setMsg] = useState("");

  // Inventory Filters (Requirement #10: Filter by Petani)
  const [filterArtisanId, setFilterArtisanId] = useState("");
  const [filterStatus, setFilterStatus] = useState("");

  // Modal states
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<{ id: number; name: string; endpoint: string } | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [prodForm, setProdForm] = useState(EMPTY_PROD);
  const [artForm, setArtForm] = useState(EMPTY_ART);
  const [supForm, setSupForm] = useState(EMPTY_SUP);
  const [batchForm, setBatchForm] = useState(EMPTY_BATCH);

  const loadAll = async () => {
    const batchParams = new URLSearchParams();
    if (filterArtisanId) batchParams.set("artisan_id", filterArtisanId);
    if (filterStatus) batchParams.set("status", filterStatus);

    const [p, a, s, b, h] = await Promise.all([
      apiFetch<any[]>("/api/products?include_all=true").catch(() => []),
      apiFetch<any[]>("/api/artisans").catch(() => []),
      apiFetch<any[]>("/api/suppliers").catch(() => []),
      apiFetch<any[]>(`/api/inventory/batches?${batchParams.toString()}`).catch(() => []),
      apiFetch<any[]>("/api/inventory/history").catch(() => []),
    ]);
    setProducts(p || []);
    setArtisans(a || []);
    setSuppliers(s || []);
    setBatches(b || []);
    setHistory(h || []);
  };

  useEffect(() => {
    loadAll();
  }, [section, filterArtisanId, filterStatus]); // eslint-disable-line react-hooks/exhaustive-deps

  const supplierOptions = suppliers.map((s) => ({
    value: String(s.id),
    label: `${s.supplier_code} - ${s.name}`,
    sublabel: `${s.kecamatan}, ${s.kabupaten}`,
  }));
  const artisanOptions = artisans.map((a) => ({
    value: String(a.id),
    label: `${a.member_code} - ${a.full_name}`,
    sublabel: `${a.kecamatan}, ${a.kabupaten}`,
  }));

  const handleUploadMedia = async (field: "image_url" | "video_url", file: File) => {
    setMsg("Mengunggah & memvalidasi file...");
    try {
      const cat = field === "video_url" ? "video" : "image";
      const res = await uploadFile(file, cat, "products");
      setProdForm((prev) => ({ ...prev, [field]: res.url }));
      setMsg("File berhasil diunggah aman!");
    } catch (err: any) {
      setMsg(`Error upload: ${err.message}`);
    }
  };

  const openAddModal = () => {
    setEditingId(null);
    setProdForm(EMPTY_PROD);
    setArtForm(EMPTY_ART);
    setSupForm(EMPTY_SUP);
    setBatchForm(EMPTY_BATCH);
    setModalOpen(true);
  };

  const openEditProduct = (p: any) => {
    setEditingId(p.id);
    setProdForm({
      name: p.name || "",
      charcoal_type: p.charcoal_type || "Arang Batok Kelapa",
      description: p.description || "",
      image_url: p.image_url || "",
      video_url: p.video_url || "",
      source_artisan_id: p.source_artisan_id ? String(p.source_artisan_id) : "",
      source_supplier_id: p.source_supplier_id ? String(p.source_supplier_id) : "",
      province: p.province || "Maluku Utara",
      kabupaten: p.kabupaten || "",
      kecamatan: p.kecamatan || "",
      managed_by_admin_name: p.managed_by_admin_name || "Abdurrahman",
      managed_by_admin_whatsapp: p.managed_by_admin_whatsapp || "628218983364",
      stock_tons: String(p.stock_tons ?? 0),
      bag_count: String(p.bag_count ?? 0),
      weight_per_bag_kg: String(p.weight_per_bag_kg ?? 50),
      dryness_level: p.dryness_level || "",
      moisture_percent: String(p.moisture_percent ?? ""),
      physical_specs: p.physical_specs || "",
      monthly_production_capacity_tons: String(p.monthly_production_capacity_tons ?? 0),
      shipping_readiness: p.shipping_readiness || "Siap Kirim",
      indicative_price_idr: p.indicative_price_idr ? String(p.indicative_price_idr) : "",
      is_featured: Boolean(p.is_featured),
      publication_status: p.publication_status || "published",
    });
    setModalOpen(true);
  };

  const openEditArtisan = (a: any) => {
    setEditingId(a.id);
    setArtForm({
      full_name: a.full_name || "",
      internal_id_number: a.internal_id_number || "",
      phone: a.phone || "",
      province: a.province || "Maluku Utara",
      kabupaten: a.kabupaten || "",
      kecamatan: a.kecamatan || "",
      desa: a.desa || "",
      monthly_capacity_tons: String(a.monthly_capacity_tons ?? 0),
      charcoal_type: a.charcoal_type || "Arang Batok Kelapa",
      supplier_id: a.supplier_id ? String(a.supplier_id) : "",
      membership_status: a.membership_status || "aktif",
    });
    setModalOpen(true);
  };

  const openEditSupplier = (s: any) => {
    setEditingId(s.id);
    setSupForm({
      name: s.name || "",
      pic_name: s.pic_name || "",
      phone: s.phone || "",
      province: s.province || "Maluku Utara",
      kabupaten: s.kabupaten || "",
      kecamatan: s.kecamatan || "",
      service_area: s.service_area || "",
      collection_capacity_tons: String(s.collection_capacity_tons ?? 0),
      is_active: Boolean(s.is_active),
    });
    setModalOpen(true);
  };

  const openEditBatch = (b: any) => {
    setEditingId(b.id);
    setBatchForm({
      charcoal_type: b.charcoal_type || "Arang Batok Kelapa",
      owner_type: b.owner_type || "artisan",
      artisan_id: b.artisan_id ? String(b.artisan_id) : "",
      supplier_id: b.supplier_id ? String(b.supplier_id) : "",
      province: b.province || "Maluku Utara",
      kabupaten: b.kabupaten || "",
      kecamatan: b.kecamatan || "",
      storage_location: b.storage_location || "",
      quantity_tons: String(b.quantity_tons ?? 0),
      status: b.status || "stok_dilaporkan",
      notes: b.notes || "",
      reason: "Pembaruan stok oleh admin",
    });
    setModalOpen(true);
  };

  const saveProduct = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...prodForm,
        grade: "",
        source_artisan_id: prodForm.source_artisan_id ? Number(prodForm.source_artisan_id) : null,
        source_supplier_id: prodForm.source_supplier_id ? Number(prodForm.source_supplier_id) : null,
        stock_tons: Number(prodForm.stock_tons || 0),
        bag_count: Number(prodForm.bag_count || 0),
        weight_per_bag_kg: Number(prodForm.weight_per_bag_kg || 50),
        moisture_percent: prodForm.moisture_percent ? Number(prodForm.moisture_percent) : null,
        monthly_production_capacity_tons: Number(prodForm.monthly_production_capacity_tons || 0),
        indicative_price_idr: prodForm.indicative_price_idr ? Number(prodForm.indicative_price_idr) : null,
      };
      if (editingId) {
        await apiFetch(`/api/products/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        setMsg("Produk berhasil diperbarui!");
      } else {
        await apiFetch("/api/products", { method: "POST", body: JSON.stringify(payload) });
        setMsg("Produk berhasil ditambahkan!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

  const saveArtisan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...artForm,
        monthly_capacity_tons: Number(artForm.monthly_capacity_tons || 0),
        supplier_id: artForm.supplier_id ? Number(artForm.supplier_id) : null,
      };
      if (editingId) {
        await apiFetch(`/api/artisans/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        setMsg("Data petani/pengrajin berhasil diperbarui!");
      } else {
        await apiFetch("/api/artisans", { method: "POST", body: JSON.stringify(payload) });
        setMsg("Petani/pengrajin berhasil ditambahkan!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

  const saveSupplier = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...supForm,
        collection_capacity_tons: Number(supForm.collection_capacity_tons || 0),
      };
      if (editingId) {
        await apiFetch(`/api/suppliers/${editingId}`, { method: "PUT", body: JSON.stringify(payload) });
        setMsg("Data supplier lokal berhasil diperbarui!");
      } else {
        await apiFetch("/api/suppliers", { method: "POST", body: JSON.stringify(payload) });
        setMsg("Supplier lokal berhasil ditambahkan!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

  const saveBatch = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingId) {
        await apiFetch(`/api/inventory/batches/${editingId}`, {
          method: "PATCH",
          body: JSON.stringify({
            quantity_tons: Number(batchForm.quantity_tons || 0),
            status: batchForm.status,
            storage_location: batchForm.storage_location,
            reason: batchForm.reason || "Pembaruan stok oleh admin",
          }),
        });
        setMsg("Batch stok berhasil diperbarui & tercatat di audit trail!");
      } else {
        await apiFetch("/api/inventory/batches", {
          method: "POST",
          body: JSON.stringify({
            ...batchForm,
            grade: "",
            artisan_id: batchForm.artisan_id ? Number(batchForm.artisan_id) : null,
            supplier_id: batchForm.supplier_id ? Number(batchForm.supplier_id) : null,
            quantity_tons: Number(batchForm.quantity_tons || 0),
          }),
        });
        setMsg("Batch stok baru berhasil dicatat!");
      }
      setModalOpen(false);
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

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

  const transferToSupplier = async (batchId: number, supplierId: number) => {
    if (!supplierId) return;
    try {
      await apiFetch(`/api/inventory/batches/${batchId}`, {
        method: "PATCH",
        body: JSON.stringify({
          transfer_to_supplier_id: supplierId,
          status: "stok_terverifikasi",
          reason: "Pemindahan stok dari petani ke supplier lokal (anti double-counting).",
        }),
      });
      setMsg("Stok dipindahkan ke Supplier Lokal tanpa penghitungan ganda!");
      await loadAll();
    } catch (err: any) {
      setMsg(`Gagal: ${err.message}`);
    }
  };

  const sectionHeader = {
    products: { title: "Manajemen Katalog Produk", btn: "Tambah Produk" },
    artisans: { title: "Database Petani / Pengrajin", btn: "Tambah Petani" },
    suppliers: { title: "Database Supplier Lokal", btn: "Tambah Supplier" },
    inventory: { title: "Manajemen Stok & Inventaris", btn: "Catat Batch Stok" },
  }[section];

  return (
    <div className="space-y-5">
      {/* Page Header + Add Popup Trigger */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-extrabold text-slate-900">{sectionHeader.title}</h1>
          <p className="text-xs text-slate-500">Gunakan tombol Tambah, Edit, atau Hapus melalui popup modal.</p>
        </div>
        <button
          type="button"
          onClick={openAddModal}
          className="btn-brand px-4 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 shadow-xs"
        >
          <Plus className="h-4 w-4" /> {sectionHeader.btn}
        </button>
      </div>

      {msg && (
        <div className="p-3 rounded-xl bg-brand-soft border border-brand-soft text-xs font-semibold text-brand">
          {msg}
        </div>
      )}

      {/* PRODUCTS TABLE + MODAL */}
      {section === "products" && (
        <>
          <DataTable
            title="Daftar Produk Katalog"
            data={products}
            rowKey={(p) => p.id}
            searchPlaceholder="Cari nama produk, lokasi, admin pengelola..."
            columns={[
              { key: "name", header: "Produk", render: (p) => <span className="font-semibold text-slate-900">{p.name}</span> },
              { key: "kabupaten", header: "Wilayah", searchValue: (p) => `${p.kecamatan} ${p.kabupaten}`, render: (p) => `${p.kecamatan}, ${p.kabupaten}` },
              {
                key: "managed_by_admin_name",
                header: "Admin Pengelola",
                render: (p) => (
                  <div>
                    <div className="font-semibold text-slate-800">{p.managed_by_admin_name || "-"}</div>
                    <div className="text-[11px] text-slate-400">{p.managed_by_admin_whatsapp || "-"}</div>
                  </div>
                ),
              },
              { key: "stock_tons", header: "Stok (Ton)", sortValue: (p) => p.stock_tons, render: (p) => <span className="font-bold">{p.stock_tons} Ton</span> },
              { key: "indicative_price_idr", header: "Harga", sortValue: (p) => p.indicative_price_idr || 0, render: (p) => `${formatIDR(p.indicative_price_idr)}/kg` },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (p) => (
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => openEditProduct(p)} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: p.id, name: p.name, endpoint: `/api/products/${p.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Produk Katalog" : "Tambah Produk Katalog Baru"} size="xl">
            <form onSubmit={saveProduct} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Produk *</label>
                  <input required value={prodForm.name} onChange={(e) => setProdForm({ ...prodForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jenis Arang *</label>
                  <input required value={prodForm.charcoal_type} onChange={(e) => setProdForm({ ...prodForm, charcoal_type: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Admin Pengelola Produk *</label>
                  <input required value={prodForm.managed_by_admin_name} onChange={(e) => setProdForm({ ...prodForm, managed_by_admin_name: e.target.value })} placeholder="Contoh: Abdurrahman" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor WhatsApp Admin Pengelola *</label>
                  <input required value={prodForm.managed_by_admin_whatsapp} onChange={(e) => setProdForm({ ...prodForm, managed_by_admin_whatsapp: e.target.value })} placeholder="628218983364" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono" />
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-brand-softer border border-brand-soft space-y-3">
                <div className="text-xs font-bold text-brand">
                  Sumber Pasokan (Pilih dari Data Petani / Supplier yang sudah ada)
                </div>
                <div className="grid sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Petani / Pengrajin Sumber (Opsional)</label>
                    <SearchableSelect
                      compact
                      value={prodForm.source_artisan_id}
                      onChange={(val) => {
                        const found = artisans.find((a) => String(a.id) === val);
                        setProdForm((prev) => ({
                          ...prev,
                          source_artisan_id: val,
                          province: found?.province || prev.province,
                          kabupaten: found?.kabupaten || prev.kabupaten,
                          kecamatan: found?.kecamatan || prev.kecamatan,
                        }));
                      }}
                      options={artisanOptions}
                      placeholder="Pilih Petani / Pengrajin..."
                      searchPlaceholder="Cari nama petani..."
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier Lokal Sumber (Opsional)</label>
                    <SearchableSelect
                      compact
                      value={prodForm.source_supplier_id}
                      onChange={(val) => {
                        const found = suppliers.find((s) => String(s.id) === val);
                        setProdForm((prev) => ({
                          ...prev,
                          source_supplier_id: val,
                          province: found?.province || prev.province,
                          kabupaten: found?.kabupaten || prev.kabupaten,
                          kecamatan: found?.kecamatan || prev.kecamatan,
                        }));
                      }}
                      options={supplierOptions}
                      placeholder="Pilih Supplier Lokal..."
                      searchPlaceholder="Cari supplier..."
                    />
                  </div>
                </div>
                <p className="text-[11px] text-slate-500">
                  Saat memilih Petani atau Supplier, lokasi Provinsi/Kabupaten/Kecamatan akan terisi otomatis.
                </p>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Produksi (Provinsi → Kabupaten/Kota → Kecamatan)</label>
                <div className="grid sm:grid-cols-3 gap-3">
                  <IndonesiaLocationSelect
                    compact
                    province={prodForm.province}
                    kabupaten={prodForm.kabupaten}
                    kecamatan={prodForm.kecamatan}
                    onChange={(loc) => setProdForm({ ...prodForm, province: loc.province, kabupaten: loc.kabupaten, kecamatan: loc.kecamatan })}
                  />
                </div>
              </div>

              <div className="grid sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Stok Tersedia (Ton) *</label>
                  <input type="number" step="0.5" required value={prodForm.stock_tons} onChange={(e) => setProdForm({ ...prodForm, stock_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas/Bulan (Ton)</label>
                  <input type="number" step="0.5" value={prodForm.monthly_production_capacity_tons} onChange={(e) => setProdForm({ ...prodForm, monthly_production_capacity_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Harga Indikatif (Rp/kg)</label>
                  <input type="number" value={prodForm.indicative_price_idr} onChange={(e) => setProdForm({ ...prodForm, indicative_price_idr: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kadar Air (%)</label>
                  <input type="number" step="0.1" value={prodForm.moisture_percent} onChange={(e) => setProdForm({ ...prodForm, moisture_percent: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Produk</label>
                <textarea rows={2} value={prodForm.description} onChange={(e) => setProdForm({ ...prodForm, description: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Spesifikasi Produk (Dinamis — bisa beberapa baris)</label>
                <textarea rows={4} value={prodForm.physical_specs} onChange={(e) => setProdForm({ ...prodForm, physical_specs: e.target.value })} placeholder="Contoh:&#10;- Fixed Carbon: >75%&#10;- Kadar Abu: <2.5%&#10;- Ukuran: Natural Broken / Mesh 4x8" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>

              <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100">
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer hover:border-brand">
                  <Upload className="h-3.5 w-3.5 text-brand" /> Upload Foto Produk
                  <input type="file" accept=".jpg,.jpeg,.png,.webp" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadMedia("image_url", e.target.files[0])} />
                </label>
                <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-slate-300 text-xs font-semibold cursor-pointer hover:border-brand">
                  <Upload className="h-3.5 w-3.5 text-brand" /> Upload Video (MP4/WebM)
                  <input type="file" accept=".mp4,.webm" className="hidden" onChange={(e) => e.target.files?.[0] && handleUploadMedia("video_url", e.target.files[0])} />
                </label>
                {prodForm.image_url && <img src={resolveMediaUrl(prodForm.image_url)} alt="Preview" className="h-9 w-9 rounded-lg object-cover border" />}
                <div className="ml-auto flex gap-2">
                  <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                  <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">{editingId ? "Simpan Perubahan" : "Simpan Produk"}</button>
                </div>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* ARTISANS TABLE + MODAL */}
      {section === "artisans" && (
        <>
          <DataTable
            title="Database Petani / Pengrajin"
            data={artisans}
            rowKey={(a) => a.id}
            searchPlaceholder="Cari ID anggota, nama, desa, kabupaten..."
            columns={[
              { key: "member_code", header: "ID Anggota", render: (a) => <span className="font-mono font-bold text-brand">{a.member_code}</span> },
              {
                key: "full_name",
                header: "Nama & Kontak",
                searchValue: (a) => `${a.full_name} ${a.phone || ""}`,
                render: (a) => (
                  <div>
                    <div className="font-semibold text-slate-900">{a.full_name}</div>
                    <div className="text-[11px] text-slate-400">{a.phone || "-"}</div>
                  </div>
                ),
              },
              { key: "kabupaten", header: "Wilayah", searchValue: (a) => `${a.desa || ""} ${a.kecamatan} ${a.kabupaten}`, render: (a) => `${a.desa ? `${a.desa}, ` : ""}${a.kecamatan}, ${a.kabupaten}` },
              { key: "supplier_name", header: "Supplier Pembina", render: (a) => a.supplier_name || "-" },
              { key: "monthly_capacity_tons", header: "Kapasitas/Bln", sortValue: (a) => a.monthly_capacity_tons, render: (a) => `${a.monthly_capacity_tons} Ton` },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (a) => (
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => openEditArtisan(a)} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: a.id, name: a.full_name, endpoint: `/api/artisans/${a.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Petani / Pengrajin" : "Tambah Petani / Pengrajin Baru"}>
            <form onSubmit={saveArtisan} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Lengkap Petani *</label>
                  <input required value={artForm.full_name} onChange={(e) => setArtForm({ ...artForm, full_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Telepon (Privat)</label>
                  <input value={artForm.phone} onChange={(e) => setArtForm({ ...artForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi (Provinsi → Kabupaten/Kota → Kecamatan)</label>
                <div className="grid sm:grid-cols-3 gap-3">
                  <IndonesiaLocationSelect
                    compact
                    province={artForm.province}
                    kabupaten={artForm.kabupaten}
                    kecamatan={artForm.kecamatan}
                    onChange={(loc) => setArtForm({ ...artForm, province: loc.province, kabupaten: loc.kabupaten, kecamatan: loc.kecamatan })}
                  />
                </div>
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Desa</label>
                  <input value={artForm.desa} onChange={(e) => setArtForm({ ...artForm, desa: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas Produksi/Bln (Ton)</label>
                  <input type="number" step="0.5" value={artForm.monthly_capacity_tons} onChange={(e) => setArtForm({ ...artForm, monthly_capacity_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Supplier Pembina</label>
                  <SearchableSelect compact value={artForm.supplier_id} onChange={(v) => setArtForm({ ...artForm, supplier_id: v })} options={supplierOptions} placeholder="Pilih Supplier..." searchPlaceholder="Cari supplier..." />
                </div>
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">{editingId ? "Simpan Perubahan" : "Simpan Petani"}</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* SUPPLIERS TABLE + MODAL */}
      {section === "suppliers" && (
        <>
          <DataTable
            title="Database Supplier Lokal"
            data={suppliers}
            rowKey={(s) => s.id}
            searchPlaceholder="Cari kode, nama supplier, PIC, wilayah..."
            columns={[
              { key: "supplier_code", header: "Kode", render: (s) => <span className="font-mono font-bold text-brand">{s.supplier_code}</span> },
              {
                key: "name",
                header: "Nama Supplier & PIC",
                searchValue: (s) => `${s.name} ${s.pic_name}`,
                render: (s) => (
                  <div>
                    <div className="font-semibold text-slate-900">{s.name}</div>
                    <div className="text-[11px] text-slate-400">PIC: {s.pic_name}</div>
                  </div>
                ),
              },
              { key: "kabupaten", header: "Wilayah", searchValue: (s) => `${s.kecamatan} ${s.kabupaten}`, render: (s) => `${s.kecamatan}, ${s.kabupaten}` },
              { key: "artisan_count", header: "Petani Binaan", sortValue: (s) => s.artisan_count, render: (s) => `${s.artisan_count} petani` },
              { key: "managed_stock_tons", header: "Stok Dikelola", sortValue: (s) => s.managed_stock_tons, render: (s) => <span className="font-bold">{s.managed_stock_tons} Ton</span> },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (s) => (
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => openEditSupplier(s)} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: s.id, name: s.name, endpoint: `/api/suppliers/${s.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Supplier Lokal" : "Tambah Supplier Lokal Baru"}>
            <form onSubmit={saveSupplier} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Supplier / Koperasi *</label>
                  <input required value={supForm.name} onChange={(e) => setSupForm({ ...supForm, name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nama Penanggung Jawab (PIC) *</label>
                  <input required value={supForm.pic_name} onChange={(e) => setSupForm({ ...supForm, pic_name: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nomor Telepon</label>
                  <input value={supForm.phone} onChange={(e) => setSupForm({ ...supForm, phone: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kapasitas Pengumpulan (Ton)</label>
                  <input type="number" step="0.5" value={supForm.collection_capacity_tons} onChange={(e) => setSupForm({ ...supForm, collection_capacity_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Operasional (Provinsi → Kabupaten/Kota → Kecamatan)</label>
                <div className="grid sm:grid-cols-3 gap-3">
                  <IndonesiaLocationSelect
                    compact
                    province={supForm.province}
                    kabupaten={supForm.kabupaten}
                    kecamatan={supForm.kecamatan}
                    onChange={(loc) => setSupForm({ ...supForm, province: loc.province, kabupaten: loc.kabupaten, kecamatan: loc.kecamatan })}
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Wilayah Pelayanan</label>
                <input value={supForm.service_area} onChange={(e) => setSupForm({ ...supForm, service_area: e.target.value })} placeholder="Contoh: Bacan Timur, Babang, Labuha" className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>
              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">{editingId ? "Simpan Perubahan" : "Simpan Supplier"}</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* INVENTORY + PETANI FILTER + MODAL */}
      {section === "inventory" && (
        <>
          {/* Filter Bar by Petani & Status (Requirement #10) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 grid sm:grid-cols-3 gap-3 items-end">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1 flex items-center gap-1">
                <Filter className="h-3.5 w-3.5 text-brand" /> Filter Berdasarkan Petani / Pengrajin
              </label>
              <SearchableSelect
                compact
                value={filterArtisanId}
                onChange={setFilterArtisanId}
                options={artisanOptions}
                placeholder="Semua Petani / Pengrajin"
                searchPlaceholder="Cari nama petani..."
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Filter Status Stok</label>
              <SearchableSelect
                compact
                value={filterStatus}
                onChange={setFilterStatus}
                options={STOCK_STATUS_OPTIONS.map((st) => ({ value: st, label: st.replaceAll("_", " ") }))}
                placeholder="Semua Status Stok"
                searchPlaceholder="Cari status..."
              />
            </div>
            {(filterArtisanId || filterStatus) && (
              <button
                type="button"
                onClick={() => {
                  setFilterArtisanId("");
                  setFilterStatus("");
                }}
                className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-600 hover:border-brand hover:text-brand"
              >
                Reset Filter
              </button>
            )}
          </div>

          <DataTable
            title="Manajemen Batch Stok (Anti Double-Counting)"
            data={batches}
            rowKey={(b) => b.id}
            searchPlaceholder="Cari kode batch, pemilik, wilayah..."
            columns={[
              { key: "batch_code", header: "Batch", render: (b) => <span className="font-mono font-bold text-brand">{b.batch_code}</span> },
              {
                key: "owner_type",
                header: "Pemilik Saat Ini",
                searchValue: (b) => `${b.owner_type} ${b.supplier_name || ""} ${b.artisan_name || ""}`,
                render: (b) => (
                  <div>
                    <span className="uppercase text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 mr-1">{b.owner_type}</span>
                    {b.owner_type === "supplier" ? b.supplier_name : b.artisan_name}
                  </div>
                ),
              },
              { key: "kabupaten", header: "Wilayah", searchValue: (b) => `${b.kecamatan} ${b.kabupaten}`, render: (b) => `${b.kecamatan}, ${b.kabupaten}` },
              { key: "quantity_tons", header: "Tonase", sortValue: (b) => b.quantity_tons, render: (b) => <span className="font-bold">{b.quantity_tons} Ton</span> },
              { key: "status", header: "Status", render: (b) => <span className="px-2 py-0.5 rounded-full bg-brand-soft text-brand font-semibold">{b.status.replaceAll("_", " ")}</span> },
              {
                key: "transfer",
                header: "Transfer ke Supplier",
                sortable: false,
                render: (b) =>
                  b.owner_type === "artisan" ? (
                    <div className="flex items-center gap-1 min-w-[150px]">
                      <ArrowRightLeft className="h-3.5 w-3.5 text-brand shrink-0" />
                      <select defaultValue="" onChange={(e) => transferToSupplier(b.id, Number(e.target.value))} className="px-2 py-1 rounded-lg border border-slate-300 bg-white text-xs w-full">
                        <option value="" disabled>Pindah ke Supplier...</option>
                        {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                      </select>
                    </div>
                  ) : (
                    <span className="text-slate-400">Sudah di Supplier</span>
                  ),
              },
              {
                key: "actions",
                header: "Aksi",
                sortable: false,
                render: (b) => (
                  <div className="flex items-center gap-1.5">
                    <button type="button" onClick={() => openEditBatch(b)} className="p-1.5 rounded-lg border border-slate-200 hover:border-brand text-slate-600 hover:text-brand" title="Edit">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button type="button" onClick={() => setDeleteTarget({ id: b.id, name: b.batch_code, endpoint: `/api/inventory/batches/${b.id}` })} className="p-1.5 rounded-lg border border-slate-200 hover:border-red-400 text-slate-600 hover:text-red-600" title="Hapus">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ),
              },
            ]}
          />

          <DataTable
            title="Riwayat Perubahan Stok (Audit Trail)"
            data={history}
            rowKey={(h) => h.id}
            defaultPageSize={5}
            searchPlaceholder="Cari batch, alasan, admin..."
            columns={[
              { key: "batch_id", header: "Batch", render: (h) => <span className="font-mono font-bold text-brand">#{h.batch_id}</span> },
              { key: "change_source", header: "Sumber", render: (h) => <span className="px-2 py-0.5 rounded bg-slate-100 font-medium">{h.change_source}</span> },
              { key: "quantity_after", header: "Perubahan Tonase", render: (h) => `${h.quantity_before}t → ${h.quantity_after}t` },
              { key: "status_after", header: "Perubahan Status", render: (h) => `${h.status_before || "-"} → ${h.status_after}` },
              { key: "reason", header: "Alasan", render: (h) => h.reason },
              { key: "changed_by_name", header: "Pengguna", render: (h) => <span className="text-slate-500">{h.changed_by_name}</span> },
            ]}
          />

          <Modal open={modalOpen} onClose={() => setModalOpen(false)} title={editingId ? "Edit Batch Stok" : "Catat Batch Stok Baru"}>
            <form onSubmit={saveBatch} className="space-y-4">
              {!editingId && (
                <div className="grid sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">Tipe Pemilik Stok *</label>
                    <SearchableSelect
                      compact
                      clearable={false}
                      value={batchForm.owner_type}
                      onChange={(v) => setBatchForm({ ...batchForm, owner_type: v })}
                      options={[
                        { value: "artisan", label: "Petani / Pengrajin" },
                        { value: "supplier", label: "Supplier Lokal" },
                      ]}
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1">
                      {batchForm.owner_type === "artisan" ? "Pilih Petani / Pengrajin *" : "Pilih Supplier Lokal *"}
                    </label>
                    {batchForm.owner_type === "artisan" ? (
                      <SearchableSelect compact value={batchForm.artisan_id} onChange={(v) => setBatchForm({ ...batchForm, artisan_id: v })} options={artisanOptions} placeholder="Pilih Petani..." searchPlaceholder="Cari petani..." />
                    ) : (
                      <SearchableSelect compact value={batchForm.supplier_id} onChange={(v) => setBatchForm({ ...batchForm, supplier_id: v })} options={supplierOptions} placeholder="Pilih Supplier..." searchPlaceholder="Cari supplier..." />
                    )}
                  </div>
                </div>
              )}

              {!editingId && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Stok (Provinsi → Kabupaten/Kota → Kecamatan)</label>
                  <div className="grid sm:grid-cols-3 gap-3">
                    <IndonesiaLocationSelect
                      compact
                      province={batchForm.province}
                      kabupaten={batchForm.kabupaten}
                      kecamatan={batchForm.kecamatan}
                      onChange={(loc) => setBatchForm({ ...batchForm, province: loc.province, kabupaten: loc.kabupaten, kecamatan: loc.kecamatan })}
                    />
                  </div>
                </div>
              )}

              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Jumlah Tonase (Ton) *</label>
                  <input type="number" step="0.5" required value={batchForm.quantity_tons} onChange={(e) => setBatchForm({ ...batchForm, quantity_tons: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Status Stok *</label>
                  <SearchableSelect
                    compact
                    clearable={false}
                    value={batchForm.status}
                    onChange={(v) => setBatchForm({ ...batchForm, status: v })}
                    options={STOCK_STATUS_OPTIONS.map((st) => ({ value: st, label: st.replaceAll("_", " ") }))}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lokasi Gudang / Penyimpanan</label>
                <input value={batchForm.storage_location} onChange={(e) => setBatchForm({ ...batchForm, storage_location: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">{editingId ? "Alasan Perubahan Stok *" : "Catatan"}</label>
                <input required={Boolean(editingId)} value={editingId ? batchForm.reason : batchForm.notes} onChange={(e) => setBatchForm(editingId ? { ...batchForm, reason: e.target.value } : { ...batchForm, notes: e.target.value })} className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs" />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                <button type="button" onClick={() => setModalOpen(false)} className="px-4 py-2 rounded-xl border border-slate-300 text-xs font-semibold text-slate-700">Batal</button>
                <button type="submit" className="btn-brand px-5 py-2 rounded-xl text-xs font-semibold">{editingId ? "Simpan Perubahan" : "Simpan Batch"}</button>
              </div>
            </form>
          </Modal>
        </>
      )}

      {/* Global Delete Confirmation Modal */}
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
