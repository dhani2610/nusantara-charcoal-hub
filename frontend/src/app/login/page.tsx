"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Lock, ShieldCheck } from "lucide-react";
import { apiFetch, User } from "@/lib/api";
import { useApp } from "@/context/AppContext";

export default function LoginPage() {
  const { setAuthSession, settings } = useApp();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await apiFetch<{ access_token: string; user: User }>(
        "/api/auth/login",
        {
          method: "POST",
          body: JSON.stringify({ email, password }),
        }
      );
      setAuthSession(res.access_token, res.user);
      if (res.user.role === "buyer") {
        router.push("/buyer");
      } else {
        router.push("/admin");
      }
    } catch (err: any) {
      setError(err.message || "Email atau kata sandi salah.");
    } finally {
      setLoading(false);
    }
  };

  const quickFill = (em: string, pw: string) => {
    setEmail(em);
    setPassword(pw);
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="bg-white rounded-3xl border border-slate-200 p-7 sm:p-8 shadow-sm space-y-6">
        <div className="text-center space-y-2">
          <div className="h-12 w-12 rounded-2xl bg-brand text-white flex items-center justify-center mx-auto">
            <Lock className="h-6 w-6" />
          </div>
          <h1 className="text-2xl font-extrabold text-slate-900">
            Masuk ke {settings.site_name}
          </h1>
          <p className="text-xs text-slate-500">
            Portal Buyer & Dashboard Pengelola (Admin)
          </p>
        </div>

        {error && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Email
            </label>
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="nama@email.com"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 ring-brand"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              Kata Sandi
            </label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 ring-brand"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="btn-brand w-full py-3 rounded-xl text-sm font-semibold disabled:opacity-60"
          >
            {loading ? "Memverifikasi..." : "Masuk"}
          </button>
        </form>

        {/* Demo Quick Login Buttons */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
            <ShieldCheck className="h-3.5 w-3.5 text-brand" /> Akun Demo Cepat
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => quickFill("admin@nusantaracharcoal.id", "Admin123!")}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:border-brand hover:text-brand"
            >
              Super Admin
            </button>
            <button
              type="button"
              onClick={() => quickFill("buyer@globalcharcoal.com", "Buyer123!")}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-medium text-slate-700 hover:border-brand hover:text-brand"
            >
              Verified Buyer
            </button>
          </div>
        </div>

        <p className="text-center text-xs text-slate-500">
          Belum punya akun Buyer?{" "}
          <Link href="/register" className="text-brand font-bold hover:underline">
            Daftar Sekarang
          </Link>
        </p>
      </div>
    </div>
  );
}
