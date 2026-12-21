"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  Flame,
  Menu,
  X,
  Palette,
  Globe,
  LogOut,
  ShieldCheck,
  User as UserIcon,
  RotateCcw,
  ChevronRight,
} from "lucide-react";
import { useApp } from "@/context/AppContext";
import { resolveMediaUrl } from "@/lib/api";
import { THEME_PRESETS } from "@/lib/theme";

export function Navbar() {
  const { settings, user, logout, lang, setLang, previewTheme } = useApp();
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [customColor, setCustomColor] = useState(settings.theme_primary_color);
  const themeRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (themeRef.current && !themeRef.current.contains(e.target as Node)) {
        setThemeOpen(false);
      }
    };
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, []);

  const isAdmin =
    user &&
    ["super_admin", "admin_operasional", "admin_perdagangan"].includes(user.role);

  const navLinks = [
    { href: "/", label: lang === "id" ? "Beranda" : "Home" },
    { href: "/catalog", label: lang === "id" ? "Katalog Produk" : "Catalog" },
    { href: "/auctions", label: lang === "id" ? "Lelang" : "Auctions" },
    { href: "/regions", label: lang === "id" ? "Wilayah Produksi" : "Regions" },
    { href: "/rfq", label: lang === "id" ? "Ajukan RFQ" : "Request Quote" },
  ];

  const handleSelectPreset = (p: (typeof THEME_PRESETS)[number]) => {
    previewTheme(p.primary, p.secondary, p.accent);
    setCustomColor(p.primary);
    localStorage.setItem(
      "nch_custom_theme",
      JSON.stringify({ primary: p.primary, secondary: p.secondary, accent: p.accent })
    );
  };

  const handleCustomColor = (hex: string) => {
    setCustomColor(hex);
    previewTheme(hex, hex, hex);
    localStorage.setItem(
      "nch_custom_theme",
      JSON.stringify({ primary: hex, secondary: hex, accent: hex })
    );
  };

  const handleResetTheme = () => {
    localStorage.removeItem("nch_custom_theme");
    previewTheme(
      settings.theme_primary_color,
      settings.theme_secondary_color,
      settings.theme_accent_color
    );
    setCustomColor(settings.theme_primary_color);
  };

  return (
    <header
      className={`sticky top-0 z-40 transition-all duration-200 no-print ${
        scrolled
          ? "bg-white/95 backdrop-blur-xl shadow-sm border-b border-slate-200/80"
          : "bg-white/90 backdrop-blur-md border-b border-slate-100"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-[72px] gap-4">
          {/* Brand Logo + Dynamic Site Name */}
          <Link href="/" className="flex items-center gap-3 shrink-0 group">
            {settings.logo_url ? (
              <img
                src={resolveMediaUrl(settings.logo_url)}
                alt={settings.site_name}
                className="h-10 w-auto max-w-[140px] rounded-lg object-contain border border-slate-200/80 bg-[#0b2b3c] p-1 shadow-2xs transition-transform group-hover:scale-105"
              />
            ) : (
              <div className="h-10 w-10 rounded-xl bg-brand text-white flex items-center justify-center shadow-sm transition-transform group-hover:scale-105">
                <Flame className="h-5 w-5" />
              </div>
            )}
            <div className="leading-tight">
              <div className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight group-hover:text-brand transition-colors">
                {settings.site_name}
              </div>
              <div className="text-[11px] text-slate-500 hidden xl:block max-w-[210px] truncate">
                {settings.site_tagline}
              </div>
            </div>
          </Link>

          {/* Desktop Navigation — Sleek Modern Underline Active Indicator */}
          <nav className="hidden lg:flex items-stretch h-full gap-1 xl:gap-2">
            {navLinks.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname?.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`relative group inline-flex items-center px-3 text-[13.5px] tracking-tight transition-colors ${
                    active
                      ? "text-brand font-semibold"
                      : "text-slate-600 font-medium hover:text-slate-900"
                  }`}
                >
                  <span>{item.label}</span>
                  {/* Sleek bottom underline indicator */}
                  <span
                    className={`absolute left-2.5 right-2.5 bottom-0 h-[2.5px] rounded-t-full transition-all duration-200 ${
                      active
                        ? "bg-brand opacity-100 scale-x-100"
                        : "bg-brand/60 opacity-0 scale-x-0 group-hover:opacity-100 group-hover:scale-x-100"
                    }`}
                  />
                </Link>
              );
            })}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Minimal Utility Icons: Theme + Language */}
            <div className="relative" ref={themeRef}>
              <button
                type="button"
                onClick={() => setThemeOpen(!themeOpen)}
                title="Ubah Warna Tema"
                className={`p-2 rounded-full transition-colors flex items-center gap-1.5 text-xs font-medium ${
                  themeOpen
                    ? "bg-brand-soft text-brand"
                    : "text-slate-500 hover:text-brand hover:bg-slate-100"
                }`}
              >
                <Palette className="h-4 w-4 text-brand" />
                <span className="hidden xl:inline text-slate-700">Tema</span>
              </button>

              {themeOpen && (
                <div className="absolute right-0 mt-3 w-72 rounded-2xl bg-white shadow-2xl border border-slate-200/90 p-4 z-50">
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                      Ubah Warna Tema
                    </span>
                    <button
                      type="button"
                      onClick={handleResetTheme}
                      className="text-xs text-slate-500 hover:text-brand flex items-center gap-1"
                    >
                      <RotateCcw className="h-3 w-3" /> Default
                    </button>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    {THEME_PRESETS.map((p) => (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => handleSelectPreset(p)}
                        className="flex items-center gap-2 p-2 rounded-xl border border-slate-200 hover:border-brand text-left transition-all"
                      >
                        <span
                          className="h-5 w-5 rounded-full shrink-0 border border-black/10"
                          style={{ backgroundColor: p.primary }}
                        />
                        <span className="text-xs font-medium text-slate-700 truncate">
                          {p.name.split(" ")[0]}
                        </span>
                      </button>
                    ))}
                  </div>
                  <div className="pt-2.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <label className="text-xs text-slate-600 font-medium">
                      Warna Kustom:
                    </label>
                    <input
                      type="color"
                      value={customColor}
                      onChange={(e) => handleCustomColor(e.target.value)}
                      className="h-7 w-12 rounded cursor-pointer border border-slate-200"
                    />
                  </div>
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => setLang(lang === "id" ? "en" : "id")}
              className="px-2.5 py-1.5 rounded-full text-xs font-semibold text-slate-600 hover:text-brand hover:bg-slate-100 transition-colors flex items-center gap-1"
              title="Switch Language"
            >
              <Globe className="h-3.5 w-3.5" />
              {lang.toUpperCase()}
            </button>

            <span className="hidden sm:block h-5 w-px bg-slate-200 mx-1" />

            {/* Auth Controls */}
            {user ? (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href={isAdmin ? "/admin" : "/buyer"}
                  className="btn-brand px-4 py-2 rounded-full text-xs font-semibold flex items-center gap-1.5 shadow-xs"
                >
                  {isAdmin ? (
                    <ShieldCheck className="h-4 w-4" />
                  ) : (
                    <UserIcon className="h-4 w-4" />
                  )}
                  {isAdmin ? "Admin Panel" : "Portal Buyer"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    router.push("/");
                  }}
                  title="Logout"
                  className="p-2 rounded-full text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                >
                  <LogOut className="h-4 w-4" />
                </button>
              </div>
            ) : (
              <div className="hidden sm:flex items-center gap-2">
                <Link
                  href="/login"
                  className="px-3.5 py-2 rounded-full text-xs font-semibold text-slate-700 hover:text-brand hover:bg-slate-100/80 transition-colors"
                >
                  {lang === "id" ? "Masuk" : "Sign In"}
                </Link>
                <Link
                  href="/register"
                  className="btn-brand px-4 py-2 rounded-full text-xs font-semibold shadow-xs"
                >
                  {lang === "id" ? "Daftar Buyer" : "Register Buyer"}
                </Link>
              </div>
            )}

            {/* Mobile Hamburger Button */}
            <button
              type="button"
              onClick={() => setMobileOpen(!mobileOpen)}
              className="lg:hidden p-2 rounded-xl text-slate-700 hover:bg-slate-100 transition-colors"
              aria-label="Toggle Menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {mobileOpen && (
        <div className="lg:hidden border-t border-slate-200/80 bg-white/98 backdrop-blur-xl px-4 py-4 space-y-1.5 shadow-xl">
          {navLinks.map((item) => {
            const active =
              item.href === "/"
                ? pathname === "/"
                : pathname?.startsWith(item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMobileOpen(false)}
                className={`flex items-center justify-between px-3.5 py-3 rounded-xl text-sm transition-colors ${
                  active
                    ? "text-brand font-bold border-l-[3px] border-brand bg-brand-softer rounded-l-none"
                    : "text-slate-700 font-medium hover:bg-slate-50"
                }`}
              >
                <span>{item.label}</span>
                <ChevronRight
                  className={`h-4 w-4 ${active ? "text-brand" : "text-slate-300"}`}
                />
              </Link>
            );
          })}

          <div className="pt-3 mt-2 border-t border-slate-100 flex flex-col gap-2">
            {user ? (
              <>
                <Link
                  href={isAdmin ? "/admin" : "/buyer"}
                  onClick={() => setMobileOpen(false)}
                  className="btn-brand px-4 py-3 rounded-xl text-sm font-semibold text-center"
                >
                  {isAdmin ? "Buka Admin Panel" : "Buka Portal Buyer"}
                </Link>
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                    router.push("/");
                  }}
                  className="px-4 py-2.5 rounded-xl text-sm font-medium text-red-600 border border-red-200"
                >
                  Keluar ({user.full_name})
                </button>
              </>
            ) : (
              <div className="grid grid-cols-2 gap-2.5">
                <Link
                  href="/login"
                  onClick={() => setMobileOpen(false)}
                  className="px-4 py-2.5 rounded-xl text-sm font-semibold text-center border border-slate-200 text-slate-700"
                >
                  Masuk
                </Link>
                <Link
                  href="/register"
                  onClick={() => setMobileOpen(false)}
                  className="btn-brand px-4 py-2.5 rounded-xl text-sm font-semibold text-center"
                >
                  Daftar Buyer
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
