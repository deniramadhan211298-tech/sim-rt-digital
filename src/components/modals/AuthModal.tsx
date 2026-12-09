"use client";

import React, { useState } from "react";
import { KeyRound, ShieldCheck, UserPlus, X } from "lucide-react";
import {
  demoQuickLoginAction,
  loginAction,
  registerAction,
} from "@/app/actions/auth";
import type { SessionUser } from "@/lib/auth";
import type { RoleWarga } from "@/generated/prisma/enums";
import { useToast } from "@/components/ui/ToastProvider";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
  onAuthenticated: (user: SessionUser) => void;
}

const DEMO_ACCOUNTS: Array<{
  role: RoleWarga;
  label: string;
  nama: string;
  nik: string;
  badgeClass: string;
}> = [
  {
    role: "KETUA_RT",
    label: "Ketua RT (Super Admin)",
    nama: "H. Ahmad Fauzi",
    nik: "3273011001800001",
    badgeClass: "border-emerald-400/40 bg-emerald-500/15 text-emerald-300",
  },
  {
    role: "BENDAHARA",
    label: "Bendahara Kas & Iuran",
    nama: "Siti Rahmawati, S.E.",
    nik: "3273011505850002",
    badgeClass: "border-amber-400/40 bg-amber-500/15 text-amber-300",
  },
  {
    role: "SEKRETARIS",
    label: "Sekretaris & Mading",
    nama: "Budi Santoso",
    nik: "3273012008880003",
    badgeClass: "border-sky-400/40 bg-sky-500/15 text-sky-300",
  },
  {
    role: "WARGA",
    label: "Warga Terverifikasi",
    nama: "Andi Pratama",
    nik: "3273011203920004",
    badgeClass: "border-slate-400/40 bg-slate-500/15 text-slate-200",
  },
];

export function AuthModal({ open, onClose, onAuthenticated }: AuthModalProps) {
  const { showToast } = useToast();
  const [tab, setTab] = useState<"login" | "register" | "demo">("login");
  const [busy, setBusy] = useState(false);

  // Login state
  const [nik, setNik] = useState("");
  const [pin, setPin] = useState("");

  // Register state
  const [regNik, setRegNik] = useState("");
  const [regNoKk, setRegNoKk] = useState("");
  const [regNama, setRegNama] = useState("");
  const [regAlamat, setRegAlamat] = useState("");
  const [regNoWa, setRegNoWa] = useState("");
  const [regPin, setRegPin] = useState("");

  if (!open) return null;

  async function handleLogin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await loginAction({ nik, pin });
      if (!res.ok) {
        showToast("Gagal Masuk", "error", res.error);
        return;
      }
      showToast("Login Berhasil", "success", res.message);
      onAuthenticated(res.data);
      onClose();
    } catch {
      showToast("Terjadi Kesalahan", "error", "Tidak dapat terhubung ke server.");
    } finally {
      setBusy(false);
    }
  }

  async function handleRegister(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      const res = await registerAction({
        nik: regNik,
        noKk: regNoKk,
        namaLengkap: regNama,
        blokAlamat: regAlamat,
        noWa: regNoWa,
        pin: regPin,
      });
      if (!res.ok) {
        showToast("Pendaftaran Gagal", "error", res.error);
        return;
      }
      showToast("Akun Terdaftar", "success", res.message);
      onAuthenticated(res.data);
      onClose();
    } catch {
      showToast("Terjadi Kesalahan", "error", "Gagal mendaftarkan akun.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDemoLogin(role: RoleWarga) {
    setBusy(true);
    try {
      const res = await demoQuickLoginAction(role);
      if (!res.ok) {
        showToast("Gagal Masuk Demo", "error", res.error);
        return;
      }
      showToast("Mode Demo Aktif", "success", res.message);
      onAuthenticated(res.data);
      onClose();
    } catch {
      showToast("Terjadi Kesalahan", "error", "Gagal memuat akun demo.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-[70] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
    >
      <div className="my-auto w-full max-w-lg rounded-2xl border border-emerald-500/25 bg-[#0c1d16] p-6 shadow-2xl shadow-black/70">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="auth-modal-title"
              className="font-heading text-xl font-bold text-slate-50"
            >
              Akses Portal Warga & Pengurus
            </h2>
            <p className="mt-1 text-xs text-slate-400">
              Sistem keamanan RBAC berbasis NIK & PIN terenkripsi (HTTP-only Cookie).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal masuk"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-3 gap-1.5 rounded-xl border border-emerald-500/20 bg-[#07110d] p-1">
          <button
            type="button"
            onClick={() => setTab("login")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === "login"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            <KeyRound className="h-3.5 w-3.5" aria-hidden="true" />
            Masuk
          </button>
          <button
            type="button"
            onClick={() => setTab("register")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === "register"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
            Daftar Warga
          </button>
          <button
            type="button"
            onClick={() => setTab("demo")}
            className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
              tab === "demo"
                ? "bg-emerald-500 text-slate-950"
                : "text-slate-300 hover:bg-white/5"
            }`}
          >
            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
            Demo 4 Role
          </button>
        </div>

        {tab === "login" && (
          <form onSubmit={handleLogin} className="mt-5 space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Nomor Induk Kependudukan (NIK - 16 Digit)
              </label>
              <input
                type="text"
                inputMode="numeric"
                maxLength={16}
                required
                value={nik}
                onChange={(e) => setNik(e.target.value)}
                placeholder="Contoh: 3273011203920004"
                className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                PIN / Password
              </label>
              <input
                type="password"
                required
                value={pin}
                onChange={(e) => setPin(e.target.value)}
                placeholder="Masukkan PIN (akun demo: 123456)"
                className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Memverifikasi..." : "Masuk ke Portal"}
            </button>
          </form>
        )}

        {tab === "register" && (
          <form onSubmit={handleRegister} className="mt-5 space-y-3">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  NIK (16 Digit)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  required
                  value={regNik}
                  onChange={(e) => setRegNik(e.target.value)}
                  placeholder="327301xxxxxxxxxx"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Nomor KK (16 Digit)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  required
                  value={regNoKk}
                  onChange={(e) => setRegNoKk(e.target.value)}
                  placeholder="327301xxxxxxxxxx"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Nama Lengkap (Sesuai KTP)
              </label>
              <input
                type="text"
                required
                value={regNama}
                onChange={(e) => setRegNama(e.target.value)}
                placeholder="Nama lengkap Anda"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Blok / Nomor Rumah
                </label>
                <input
                  type="text"
                  required
                  value={regAlamat}
                  onChange={(e) => setRegAlamat(e.target.value)}
                  placeholder="Blok B2 No. 09"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Nomor WhatsApp
                </label>
                <input
                  type="tel"
                  required
                  value={regNoWa}
                  onChange={(e) => setRegNoWa(e.target.value)}
                  placeholder="081234567890"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Buat PIN / Password (Minimal 6 karakter)
              </label>
              <input
                type="password"
                minLength={6}
                required
                value={regPin}
                onChange={(e) => setRegPin(e.target.value)}
                placeholder="Minimal 6 karakter"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
              />
            </div>

            <p className="rounded-lg border border-amber-400/25 bg-amber-500/10 px-3 py-2 text-xs text-amber-200">
              Akun baru berstatus <strong>PENDING</strong> dan perlu diverifikasi oleh Ketua RT atau Sekretaris sebelum dapat mengajukan surat/e-voting.
            </p>

            <button
              type="submit"
              disabled={busy}
              className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {busy ? "Mendaftarkan..." : "Daftar Akun Warga"}
            </button>
          </form>
        )}

        {tab === "demo" && (
          <div className="mt-5 space-y-2.5">
            <p className="text-xs text-slate-300">
              Pilih peran di bawah untuk masuk langsung menggunakan akun demo resmi RT 03/RW 08 (PIN default: <code className="rounded bg-white/10 px-1.5 py-0.5 text-emerald-300">123456</code>):
            </p>
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.role}
                type="button"
                disabled={busy}
                onClick={() => handleDemoLogin(acc.role)}
                className="flex w-full items-center justify-between gap-3 rounded-xl border border-emerald-500/20 bg-[#081611] p-3 text-left transition-all hover:border-emerald-400/50 hover:bg-[#0f241b] disabled:opacity-50 cursor-pointer"
              >
                <div>
                  <p className="text-sm font-semibold text-slate-100">{acc.nama}</p>
                  <p className="text-xs text-slate-400">NIK: {acc.nik}</p>
                </div>
                <span
                  className={`rounded-full border px-2.5 py-1 text-[11px] font-bold ${acc.badgeClass}`}
                >
                  {acc.label}
                </span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
