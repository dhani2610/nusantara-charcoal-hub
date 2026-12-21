"use client";

import React, { useState } from "react";
import { MessageCircle, X, Send } from "lucide-react";
import { useApp } from "@/context/AppContext";
import { buildWhatsAppUrl } from "@/lib/api";

export function WhatsAppOverlay() {
  const { settings } = useApp();
  const [open, setOpen] = useState(false);
  const [customMsg, setCustomMsg] = useState("");

  if (!settings.whatsapp_number) return null;

  const finalMessage =
    customMsg.trim() || settings.whatsapp_default_message || "Halo Admin, saya ingin bertanya tentang arang batok kelapa.";

  const waUrl = buildWhatsAppUrl(settings.whatsapp_number, finalMessage);

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end gap-3 no-print">
      {open && (
        <div className="w-80 sm:w-88 rounded-2xl bg-white shadow-2xl border border-slate-200 overflow-hidden animate-in fade-in slide-in-from-bottom-4 duration-200">
          <div className="bg-[#16a34a] text-white p-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="h-9 w-9 rounded-full bg-white/20 flex items-center justify-center">
                <MessageCircle className="h-5 w-5" />
              </div>
              <div>
                <div className="font-bold text-sm">{settings.site_name}</div>
                <div className="text-xs text-emerald-100 flex items-center gap-1.5">
                  <span className="h-2 w-2 rounded-full bg-emerald-300 animate-pulse" />
                  Admin Perdagangan Online
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="p-1 rounded-lg hover:bg-white/20 transition-colors"
              aria-label="Tutup WhatsApp"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="p-4 bg-slate-50 space-y-3">
            <div className="bg-white p-3 rounded-xl rounded-tl-none border border-slate-200 text-xs text-slate-700 leading-relaxed shadow-xs">
              Halo! Seluruh negosiasi harga, verifikasi stok, dan jadwal pengiriman
              dikelola langsung oleh Admin resmi kami. Silakan kirim pesan Anda di
              bawah ini.
            </div>
            <textarea
              rows={3}
              value={customMsg}
              onChange={(e) => setCustomMsg(e.target.value)}
              placeholder={settings.whatsapp_default_message}
              className="w-full rounded-xl border border-slate-300 bg-white px-3 py-2 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-emerald-500"
            />
            <a
              href={waUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="w-full inline-flex items-center justify-center gap-2 py-2.5 px-4 rounded-xl bg-[#16a34a] hover:bg-[#15803d] text-white font-semibold text-xs shadow-sm transition-colors"
            >
              <Send className="h-3.5 w-3.5" />
              Mulai Chat WhatsApp Admin
            </a>
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="group flex items-center gap-2.5 bg-[#16a34a] hover:bg-[#15803d] text-white pl-4 pr-5 py-3 rounded-full shadow-lg hover:shadow-xl transition-all cursor-pointer"
        aria-label="Hubungi Admin via WhatsApp"
      >
        <MessageCircle className="h-5 w-5" />
        <span className="text-sm font-semibold hidden sm:inline">
          Hubungi Admin
        </span>
      </button>
    </div>
  );
}
