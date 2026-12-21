"use client";

import React from "react";
import { AdminSettingsTab } from "@/components/admin/AdminSettingsTab";

export default function AdminSettingsPage() {
  return (
    <div className="space-y-4">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Pengaturan Website, Konten Halaman Depan, SEO, Logo & WhatsApp
        </h1>
        <p className="text-xs text-slate-500">
          Ubah teks landing page, logo, warna tema, nomor WhatsApp Admin, link social media, dan konfigurasi SEO secara dinamis.
        </p>
      </div>
      <AdminSettingsTab />
    </div>
  );
}
