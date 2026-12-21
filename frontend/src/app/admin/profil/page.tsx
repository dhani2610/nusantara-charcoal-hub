"use client";

import React, { useEffect, useState } from "react";
import { CheckCircle2, KeyRound, Save, UserCog } from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useApp } from "@/context/AppContext";

export default function AdminProfilePage() {
  const { user, refreshUser } = useApp();
  const [profile, setProfile] = useState({
    full_name: "",
    email: "",
    phone: "",
  });
  const [passwords, setPasswords] = useState({
    current_password: "",
    new_password: "",
    confirm_password: "",
  });
  const [savingProfile, setSavingProfile] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);
  const [notice, setNotice] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (user) {
      setProfile({
        full_name: user.full_name || "",
        email: user.email || "",
        phone: user.phone || "",
      });
    }
  }, [user]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingProfile(true);
    setNotice(null);
    try {
      await apiFetch("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify(profile),
      });
      await refreshUser();
      setNotice({ type: "ok", text: "Profil dan email login berhasil diperbarui!" });
    } catch (err: any) {
      setNotice({ type: "err", text: err.message || "Gagal memperbarui profil." });
    } finally {
      setSavingProfile(false);
    }
  };

  const handleSavePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setNotice(null);
    if (passwords.new_password !== passwords.confirm_password) {
      setNotice({ type: "err", text: "Konfirmasi kata sandi baru tidak cocok." });
      return;
    }
    setSavingPassword(true);
    try {
      await apiFetch("/api/auth/me", {
        method: "PUT",
        body: JSON.stringify({
          current_password: passwords.current_password,
          new_password: passwords.new_password,
        }),
      });
      setPasswords({ current_password: "", new_password: "", confirm_password: "" });
      setNotice({ type: "ok", text: "Kata sandi login berhasil diganti!" });
    } catch (err: any) {
      setNotice({ type: "err", text: err.message || "Gagal mengganti kata sandi." });
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <div className="space-y-6 max-w-2xl">
      <div>
        <h1 className="text-2xl font-extrabold text-slate-900">
          Profil & Pengaturan Akun Login
        </h1>
        <p className="text-xs text-slate-500">
          Ubah nama tampilan, email login, nomor WhatsApp, dan kata sandi akun Anda.
        </p>
      </div>

      {notice && (
        <div
          className={`p-3.5 rounded-xl text-xs font-semibold flex items-center gap-2 ${
            notice.type === "ok"
              ? "bg-emerald-50 border border-emerald-200 text-emerald-800"
              : "bg-red-50 border border-red-200 text-red-700"
          }`}
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {notice.text}
        </div>
      )}

      {/* Profile Info Form */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <UserCog className="h-4 w-4 text-brand" /> Informasi Profil & Email Login
        </h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Nama Lengkap *
          </label>
          <input
            required
            type="text"
            value={profile.full_name}
            onChange={(e) => setProfile({ ...profile, full_name: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Email Login *
          </label>
          <input
            required
            type="email"
            value={profile.email}
            onChange={(e) => setProfile({ ...profile, email: e.target.value })}
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Nomor Telepon / WhatsApp
          </label>
          <input
            type="text"
            value={profile.phone}
            onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
            placeholder="62821..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm font-mono"
          />
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={savingProfile}
            className="btn-brand px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            {savingProfile ? "Menyimpan..." : "Simpan Profil"}
          </button>
        </div>
      </form>

      {/* Change Password Form */}
      <form
        onSubmit={handleSavePassword}
        className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4"
      >
        <h2 className="font-bold text-slate-900 text-sm flex items-center gap-2">
          <KeyRound className="h-4 w-4 text-brand" /> Ganti Kata Sandi Login
        </h2>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1">
            Kata Sandi Saat Ini *
          </label>
          <input
            required
            type="password"
            value={passwords.current_password}
            onChange={(e) =>
              setPasswords({ ...passwords, current_password: e.target.value })
            }
            className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Kata Sandi Baru (Min. 6 Karakter) *
            </label>
            <input
              required
              minLength={6}
              type="password"
              value={passwords.new_password}
              onChange={(e) =>
                setPasswords({ ...passwords, new_password: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Konfirmasi Kata Sandi Baru *
            </label>
            <input
              required
              minLength={6}
              type="password"
              value={passwords.confirm_password}
              onChange={(e) =>
                setPasswords({ ...passwords, confirm_password: e.target.value })
              }
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-300 text-sm"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            disabled={savingPassword}
            className="btn-brand px-5 py-2.5 rounded-xl text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <KeyRound className="h-4 w-4" />
            {savingPassword ? "Memperbarui..." : "Ganti Kata Sandi"}
          </button>
        </div>
      </form>
    </div>
  );
}
