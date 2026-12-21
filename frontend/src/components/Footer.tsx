"use client";

import React from "react";
import Link from "next/link";
import { Flame, Mail, MapPin, Phone, ExternalLink } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { buildWhatsAppUrl, resolveMediaUrl } from "@/lib/api";

export function Footer() {
  const { settings } = useApp();

  const socials = [
    { label: "Instagram", url: settings.social_instagram },
    { label: "Facebook", url: settings.social_facebook },
    { label: "LinkedIn", url: settings.social_linkedin },
    { label: "YouTube", url: settings.social_youtube },
    { label: "TikTok", url: settings.social_tiktok },
  ].filter((s) => s.url && s.url.trim().length > 0);

  return (
    <footer className="bg-slate-50 border-t border-slate-200 mt-16 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {/* Brand */}
          <div className="space-y-3">
            <div className="flex items-center gap-2.5">
              {settings.logo_url ? (
                <img
                  src={resolveMediaUrl(settings.logo_url)}
                  alt={settings.site_name}
                  className="h-10 w-auto max-w-[140px] rounded-lg object-contain border border-slate-200 bg-[#0b2b3c] p-1"
                />
              ) : (
                <div className="h-9 w-9 rounded-xl bg-brand text-white flex items-center justify-center">
                  <Flame className="h-5 w-5" />
                </div>
              )}
              <span className="font-bold text-slate-900 text-base">
                {settings.site_name}
              </span>
            </div>
            <p className="text-sm text-slate-600 leading-relaxed">
              {settings.site_tagline}
            </p>
            {socials.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {socials.map((s) => (
                  <a
                    key={s.label}
                    href={s.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium bg-white border border-slate-200 text-slate-700 hover:border-brand hover:text-brand transition-colors"
                  >
                    {s.label}
                    <ExternalLink className="h-3 w-3" />
                  </a>
                ))}
              </div>
            )}
          </div>

          {/* Navigation */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Navigasi Platform
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/catalog" className="hover:text-brand">
                  Katalog Arang Batok Kelapa
                </Link>
              </li>
              <li>
                <Link href="/auctions" className="hover:text-brand">
                  Lelang Komoditas Aktif
                </Link>
              </li>
              <li>
                <Link href="/regions" className="hover:text-brand">
                  Sentra Wilayah Produksi
                </Link>
              </li>
              <li>
                <Link href="/rfq" className="hover:text-brand">
                  Ajukan Permintaan Pembelian (RFQ)
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Akses Pengguna
            </h3>
            <ul className="space-y-2 text-sm text-slate-600">
              <li>
                <Link href="/register" className="hover:text-brand">
                  Registrasi Buyer Baru
                </Link>
              </li>
              <li>
                <Link href="/login" className="hover:text-brand">
                  Login Buyer / Admin
                </Link>
              </li>
              <li>
                <Link href="/buyer" className="hover:text-brand">
                  Portal Buyer
                </Link>
              </li>
              <li>
                <Link href="/admin" className="hover:text-brand">
                  Dashboard Pengelola (Admin)
                </Link>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-bold text-slate-900 mb-3">
              Kontak Admin Resmi
            </h3>
            <ul className="space-y-2.5 text-sm text-slate-600">
              <li className="flex items-start gap-2">
                <MapPin className="h-4 w-4 text-brand shrink-0 mt-0.5" />
                <span>{settings.contact_address}</span>
              </li>
              <li className="flex items-center gap-2">
                <Mail className="h-4 w-4 text-brand shrink-0" />
                <a
                  href={`mailto:${settings.contact_email}`}
                  className="hover:text-brand"
                >
                  {settings.contact_email}
                </a>
              </li>
              <li className="flex items-center gap-2">
                <Phone className="h-4 w-4 text-brand shrink-0" />
                <a
                  href={buildWhatsAppUrl(
                    settings.whatsapp_number,
                    settings.whatsapp_default_message
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hover:text-brand font-medium"
                >
                  WhatsApp: +{settings.whatsapp_number}
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-slate-200 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500">
          <p>
            © {new Date().getFullYear()} {settings.site_name}. Seluruh hak cipta
            dilindungi.
          </p>
          <p>
            Infrastruktur Perdagangan Digital Arang Batok Kelapa — Maluku Utara,
            Indonesia
          </p>
        </div>
      </div>
    </footer>
  );
}
