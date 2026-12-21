"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BarChart3,
  Boxes,
  FileText,
  Gavel,
  Layers,
  Package,
  Settings,
  ShieldCheck,
  Truck,
  UserCog,
  Users,
  Warehouse,
} from "lucide-react";
import { useApp } from "@/context/AppContext";

const ADMIN_ROUTES = [
  { href: "/admin", label: "Dashboard & Rekapan", icon: BarChart3, exact: true },
  { href: "/admin/pengaturan", label: "Konten, SEO, Logo & WA", icon: Settings, superOnly: true },
  { href: "/admin/produk", label: "Katalog Produk", icon: Package },
  { href: "/admin/petani", label: "Petani / Pengrajin", icon: Users },
  { href: "/admin/supplier", label: "Supplier Lokal", icon: Warehouse },
  { href: "/admin/stok", label: "Stok & Inventaris", icon: Boxes },
  { href: "/admin/konsolidasi", label: "Konsolidasi Pasokan", icon: Layers },
  { href: "/admin/rfq", label: "Negosiasi & RFQ", icon: FileText },
  { href: "/admin/lelang", label: "Sistem Lelang", icon: Gavel },
  { href: "/admin/pesanan", label: "Pesanan & Pengiriman", icon: Truck },
  { href: "/admin/pengguna", label: "Buyer, Admin & Audit", icon: ShieldCheck },
  { href: "/admin/profil", label: "Profil & Akun Saya", icon: UserCog },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const { user, loadingAuth } = useApp();
  const pathname = usePathname();

  const isAdmin =
    user &&
    ["super_admin", "admin_operasional", "admin_perdagangan"].includes(user.role);

  if (loadingAuth) {
    return (
      <div className="max-w-7xl mx-auto p-10 text-sm text-slate-500">
        Memuat Dashboard Admin...
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="max-w-lg mx-auto px-4 py-16 text-center space-y-4">
        <ShieldCheck className="h-12 w-12 text-brand mx-auto" />
        <h1 className="text-2xl font-bold text-slate-900">
          Akses Khusus Pengelola (Admin)
        </h1>
        <p className="text-sm text-slate-600">
          Silakan login menggunakan akun Super Admin, Admin Operasional, atau Admin Perdagangan.
        </p>
        <Link
          href="/login"
          className="btn-brand inline-block px-6 py-3 rounded-xl text-sm font-semibold"
        >
          Login Admin
        </Link>
      </div>
    );
  }

  const visibleRoutes = ADMIN_ROUTES.filter(
    (r) => !r.superOnly || user.role === "super_admin"
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
      <div className="flex flex-col lg:flex-row gap-6">
        <aside className="lg:w-64 shrink-0 no-print">
          <div className="bg-white rounded-2xl border border-slate-200 p-4 space-y-4 sticky top-24">
            <div className="pb-3 border-b border-slate-100">
              <span className="text-[10px] font-bold uppercase tracking-wider text-brand">
                {user.role.replaceAll("_", " ")}
              </span>
              <div className="font-bold text-sm text-slate-900 truncate">
                {user.full_name}
              </div>
            </div>
            <nav className="flex lg:flex-col gap-1 overflow-x-auto pb-1 lg:pb-0">
              {visibleRoutes.map((r) => {
                const active = r.exact
                  ? pathname === r.href
                  : pathname?.startsWith(r.href);
                return (
                  <Link
                    key={r.href}
                    href={r.href}
                    className={`flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-colors ${
                      active
                        ? "bg-brand text-white shadow-xs"
                        : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                    }`}
                  >
                    <r.icon className="h-4 w-4 shrink-0" />
                    {r.label}
                  </Link>
                );
              })}
            </nav>
          </div>
        </aside>

        <div className="flex-1 min-w-0">{children}</div>
      </div>
    </div>
  );
}
