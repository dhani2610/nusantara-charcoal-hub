"use client";

import React, { useEffect, useState } from "react";
import {
  CheckCircle2,
  Globe,
  MessageCircle,
  Palette,
  Save,
  Search,
  Share2,
  Upload,
} from "lucide-react";
import {
  apiFetch,
  resolveMediaUrl,
  SiteSettings,
  uploadFile,
} from "@/lib/api";
import { useApp } from "@/context/AppContext";
import { THEME_PRESETS } from "@/lib/theme";

export function AdminSettingsTab() {
  const { settings, refreshSettings, previewTheme } = useApp();
  const [form, setForm] = useState<SiteSettings>(settings);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState("");
  const [statusMsg, setStatusMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    setForm(settings);
  }, [settings]);

  const handleUpload = async (field: "logo_url" | "seo_og_image", file: File) => {
    setUploading(field);
    setStatusMsg(null);
    try {
      const res = await uploadFile(file, "image", "branding");
      setForm((prev) => ({ ...prev, [field]: res.url }));
      setStatusMsg({ type: "ok", text: "Gambar berhasil diunggah dan divalidasi aman!" });
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err.message || "Gagal mengunggah gambar." });
    } finally {
      setUploading("");
    }
  };

  const applyPreset = (p: (typeof THEME_PRESETS)[number]) => {
    setForm((prev) => ({
      ...prev,
      theme_preset: p.id,
      theme_primary_color: p.primary,
      theme_secondary_color: p.secondary,
      theme_accent_color: p.accent,
    }));
    previewTheme(p.primary, p.secondary, p.accent);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setStatusMsg(null);
    try {
      await apiFetch("/api/settings", {
        method: "PUT",
        body: JSON.stringify(form),
      });
      localStorage.removeItem("nch_custom_theme");
      await refreshSettings();
      setStatusMsg({
        type: "ok",
        text: "Seluruh pengaturan Website, Logo, Tema, WhatsApp, Social Media & SEO berhasil disimpan!",
      });
    } catch (err: any) {
      setStatusMsg({ type: "err", text: err.message || "Gagal menyimpan pengaturan." });
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      {statusMsg && (
        <div
          className={`p-4 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            statusMsg.type === "ok"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg.text}
        </div>
      )}

      {/* 1. Identitas Website & Logo */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Globe className="h-4 w-4 text-brand" /> Identitas Website & Logo
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nama Website
            </label>
            <input
              type="text"
              value={form.site_name}
              onChange={(e) => setForm({ ...form, site_name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Tagline Website
            </label>
            <input
              type="text"
              value={form.site_tagline}
              onChange={(e) => setForm({ ...form, site_tagline: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Judul Banner Beranda (Hero Title)
            </label>
            <input
              type="text"
              value={form.hero_title}
              onChange={(e) => setForm({ ...form, hero_title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Upload Logo Website (PNG/JPG/WEBP, Maks 5MB)
            </label>
            <div className="flex items-center gap-3">
              {form.logo_url && (
                <img
                  src={resolveMediaUrl(form.logo_url)}
                  alt="Logo Preview"
                  className="h-11 w-11 rounded-xl object-contain border border-slate-200 p-1 bg-white"
                />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-slate-300 hover:border-brand cursor-pointer text-xs font-semibold text-slate-700">
                <Upload className="h-4 w-4 text-brand" />
                {uploading === "logo_url" ? "Mengunggah..." : "Pilih Logo"}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload("logo_url", f);
                  }}
                />
              </label>
              {form.logo_url && (
                <button
                  type="button"
                  onClick={() => setForm({ ...form, logo_url: "" })}
                  className="text-xs text-red-600 hover:underline"
                >
                  Hapus
                </button>
              )}
            </div>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Subjudul Banner Beranda
          </label>
          <textarea
            rows={2}
            value={form.hero_subtitle}
            onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Teks Badge Atas Hero (Landing Page)
          </label>
          <input
            type="text"
            value={form.hero_badge_text || ""}
            onChange={(e) => setForm({ ...form, hero_badge_text: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* 1B. Konten Teks Bagian Halaman Depan (Landing Page Editable Texts) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Globe className="h-4 w-4 text-brand" /> Pengaturan Teks Konten Halaman Depan (Landing Page)
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Seksi Stok Aktual Wilayah</label>
            <input type="text" value={form.section_supply_title || ""} onChange={(e) => setForm({ ...form, section_supply_title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subjudul Seksi Stok Aktual Wilayah</label>
            <input type="text" value={form.section_supply_subtitle || ""} onChange={(e) => setForm({ ...form, section_supply_subtitle: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Seksi Katalog Produk</label>
            <input type="text" value={form.section_catalog_title || ""} onChange={(e) => setForm({ ...form, section_catalog_title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subjudul Seksi Katalog Produk</label>
            <input type="text" value={form.section_catalog_subtitle || ""} onChange={(e) => setForm({ ...form, section_catalog_subtitle: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Seksi Lelang Aktif</label>
            <input type="text" value={form.section_auction_title || ""} onChange={(e) => setForm({ ...form, section_auction_title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subjudul Seksi Lelang Aktif</label>
            <input type="text" value={form.section_auction_subtitle || ""} onChange={(e) => setForm({ ...form, section_auction_subtitle: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Seksi Keunggulan Platform</label>
            <input type="text" value={form.section_about_title || ""} onChange={(e) => setForm({ ...form, section_about_title: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Subjudul Seksi Keunggulan Platform</label>
            <input type="text" value={form.section_about_subtitle || ""} onChange={(e) => setForm({ ...form, section_about_subtitle: e.target.value })} className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm" />
          </div>
        </div>
        <div className="grid md:grid-cols-2 gap-4 pt-2 border-t border-slate-100">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="p-3 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Judul Pilar {n}</label>
                <input
                  type="text"
                  value={(form as any)[`pillar_${n}_title`] || ""}
                  onChange={(e) => setForm({ ...form, [`pillar_${n}_title`]: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Deskripsi Pilar {n}</label>
                <textarea
                  rows={2}
                  value={(form as any)[`pillar_${n}_desc`] || ""}
                  onChange={(e) => setForm({ ...form, [`pillar_${n}_desc`]: e.target.value })}
                  className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs"
                />
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* 2. Pengaturan Warna Tema Dinamis */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Palette className="h-4 w-4 text-brand" /> Tema & Warna Website (Bisa Diubah Kapan Saja)
        </h3>
        <div className="grid sm:grid-cols-3 gap-3">
          {THEME_PRESETS.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => applyPreset(p)}
              className={`p-3 rounded-xl border text-left transition-all flex items-center gap-3 ${
                form.theme_preset === p.id
                  ? "border-brand bg-brand-soft"
                  : "border-slate-200 hover:border-slate-300"
              }`}
            >
              <span
                className="h-8 w-8 rounded-full shrink-0 border border-black/10"
                style={{ backgroundColor: p.primary }}
              />
              <div>
                <div className="text-xs font-bold text-slate-900">{p.name}</div>
                <div className="text-[11px] text-slate-500">{p.description}</div>
              </div>
            </button>
          ))}
        </div>

        <div className="grid sm:grid-cols-3 gap-4 pt-2">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Utama (Primary)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.theme_primary_color}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm({ ...form, theme_preset: "custom", theme_primary_color: v });
                  previewTheme(v, form.theme_secondary_color, form.theme_accent_color);
                }}
                className="h-10 w-14 rounded-lg cursor-pointer border border-slate-300"
              />
              <input
                type="text"
                value={form.theme_primary_color}
                onChange={(e) => setForm({ ...form, theme_primary_color: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Gelap / Hover (Secondary)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.theme_secondary_color}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm({ ...form, theme_preset: "custom", theme_secondary_color: v });
                  previewTheme(form.theme_primary_color, v, form.theme_accent_color);
                }}
                className="h-10 w-14 rounded-lg cursor-pointer border border-slate-300"
              />
              <input
                type="text"
                value={form.theme_secondary_color}
                onChange={(e) => setForm({ ...form, theme_secondary_color: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Warna Aksen (Accent)
            </label>
            <div className="flex items-center gap-2">
              <input
                type="color"
                value={form.theme_accent_color}
                onChange={(e) => {
                  const v = e.target.value;
                  setForm({ ...form, theme_preset: "custom", theme_accent_color: v });
                  previewTheme(form.theme_primary_color, form.theme_secondary_color, v);
                }}
                className="h-10 w-14 rounded-lg cursor-pointer border border-slate-300"
              />
              <input
                type="text"
                value={form.theme_accent_color}
                onChange={(e) => setForm({ ...form, theme_accent_color: e.target.value })}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono"
              />
            </div>
          </div>
        </div>
      </div>

      {/* 3. WhatsApp Admin Overlay & Kontak */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <MessageCircle className="h-4 w-4 text-brand" /> Pengaturan WhatsApp Admin & Kontak
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Nomor WhatsApp Admin (Format Internasional, mis. 6281234567890)
            </label>
            <input
              type="text"
              value={form.whatsapp_number}
              onChange={(e) => setForm({ ...form, whatsapp_number: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Email Kontak Resmi
            </label>
            <input
              type="email"
              value={form.contact_email}
              onChange={(e) => setForm({ ...form, contact_email: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Pesan Default WhatsApp Overlay
          </label>
          <input
            type="text"
            value={form.whatsapp_default_message}
            onChange={(e) =>
              setForm({ ...form, whatsapp_default_message: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Alamat Kantor / Sekretariat
          </label>
          <input
            type="text"
            value={form.contact_address}
            onChange={(e) => setForm({ ...form, contact_address: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>
      </div>

      {/* 4. Social Media */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Share2 className="h-4 w-4 text-brand" /> Pengaturan Social Media
        </h3>
        <div className="grid md:grid-cols-2 gap-4">
          {[
            { key: "social_instagram", label: "Instagram URL" },
            { key: "social_facebook", label: "Facebook URL" },
            { key: "social_linkedin", label: "LinkedIn URL" },
            { key: "social_youtube", label: "YouTube URL" },
            { key: "social_tiktok", label: "TikTok URL" },
          ].map((s) => (
            <div key={s.key}>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                {s.label}
              </label>
              <input
                type="url"
                value={(form as any)[s.key] || ""}
                onChange={(e) => setForm({ ...form, [s.key]: e.target.value })}
                placeholder="https://..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
              />
            </div>
          ))}
        </div>
      </div>

      {/* 5. Pengaturan SEO (Meta Tags, OpenGraph, Sitemap, Robots, Google Verification) */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <h3 className="font-bold text-slate-900 flex items-center gap-2">
          <Search className="h-4 w-4 text-brand" /> Pengaturan SEO (Search Engine Optimization)
        </h3>

        {/* Live Google Search Snippet Preview */}
        <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
          <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
            Preview Tampilan di Google Search
          </span>
          <div className="text-xs text-slate-500 truncate">
            {form.seo_canonical_url || "https://nusantaracharcoal.id"}
          </div>
          <div className="text-base font-semibold text-[#1a0dab] hover:underline">
            {form.seo_meta_title || form.site_name}
          </div>
          <p className="text-xs text-slate-600 line-clamp-2">
            {form.seo_meta_description}
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              SEO Meta Title
            </label>
            <input
              type="text"
              value={form.seo_meta_title}
              onChange={(e) => setForm({ ...form, seo_meta_title: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Canonical Base URL (untuk Sitemap & OG)
            </label>
            <input
              type="url"
              value={form.seo_canonical_url}
              onChange={(e) => setForm({ ...form, seo_canonical_url: e.target.value })}
              placeholder="https://nusantaracharcoal.id"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            SEO Meta Description
          </label>
          <textarea
            rows={2}
            value={form.seo_meta_description}
            onChange={(e) =>
              setForm({ ...form, seo_meta_description: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            SEO Meta Keywords (pisahkan dengan koma)
          </label>
          <input
            type="text"
            value={form.seo_meta_keywords}
            onChange={(e) => setForm({ ...form, seo_meta_keywords: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Google Search Console Verification Code
            </label>
            <input
              type="text"
              value={form.seo_google_verification}
              onChange={(e) =>
                setForm({ ...form, seo_google_verification: e.target.value })
              }
              placeholder="Kode verifikasi meta google-site-verification"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              OpenGraph Social Share Image
            </label>
            <div className="flex items-center gap-3">
              {form.seo_og_image && (
                <img
                  src={resolveMediaUrl(form.seo_og_image)}
                  alt="OG Preview"
                  className="h-10 w-16 rounded-lg object-cover border border-slate-200"
                />
              )}
              <label className="inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-300 hover:border-brand cursor-pointer text-xs font-semibold text-slate-700">
                <Upload className="h-4 w-4 text-brand" />
                {uploading === "seo_og_image" ? "Mengunggah..." : "Upload OG Image"}
                <input
                  type="file"
                  accept=".png,.jpg,.jpeg,.webp"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleUpload("seo_og_image", f);
                  }}
                />
              </label>
            </div>
          </div>
        </div>

        <label className="flex items-center gap-2.5 text-xs font-medium text-slate-700 pt-1">
          <input
            type="checkbox"
            checked={form.seo_robots_index}
            onChange={(e) => setForm({ ...form, seo_robots_index: e.target.checked })}
            className="h-4 w-4 rounded accent-emerald-600"
          />
          Izinkan Mesin Pencari (Google/Bing) Mengindeks Website Ini (robots.txt & meta robots index, follow)
        </label>
      </div>

      <div className="flex justify-end">
        <button
          type="submit"
          disabled={saving}
          className="btn-brand px-7 py-3 rounded-xl text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-60 shadow-md"
        >
          <Save className="h-4 w-4" />
          {saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}
        </button>
      </div>
    </form>
  );
}
