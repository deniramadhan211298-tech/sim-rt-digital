"use client";

import React, { useEffect, useState } from "react";
import {
  FileCheck2,
  Home,
  Megaphone,
  Pause,
  Play,
  TrendingUp,
  Users,
  Wallet,
  ArrowUpRight,
  AlertCircle,
  Vote,
  Store,
} from "lucide-react";
import { formatPeriodeLabel, formatRupiah } from "@/lib/format";
import type {
  DashboardOverviewDTO,
  PengaturanLingkunganDTO,
} from "@/types/sim";
import type { SessionUser } from "@/lib/auth";

export type NavTabId =
  | "beranda"
  | "surat"
  | "aduan"
  | "kas"
  | "voting"
  | "umkm"
  | "ronda"
  | "warga";

interface OverviewModuleProps {
  overview: DashboardOverviewDTO;
  pengaturan: PengaturanLingkunganDTO;
  currentUser: SessionUser | null;
  onNavigate: (tab: NavTabId) => void;
  onOpenAuth: () => void;
}

export function OverviewModule({
  overview,
  pengaturan,
  currentUser,
  onNavigate,
  onOpenAuth,
}: OverviewModuleProps) {
  const [tickerIndex, setTickerIndex] = useState(0);
  const [tickerPaused, setTickerPaused] = useState(false);

  const announcements = overview.tickerPengumuman;

  useEffect(() => {
    if (tickerPaused || announcements.length <= 1) return;
    if (
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches
    ) {
      return;
    }
    const timer = window.setInterval(() => {
      setTickerIndex((prev) => (prev + 1) % announcements.length);
    }, 5000);
    return () => window.clearInterval(timer);
  }, [tickerPaused, announcements.length]);

  const activeTicker = announcements[tickerIndex] ?? null;

  const maxCashflowVal = Math.max(
    1,
    ...overview.monthlyCashflow.flatMap((m) => [m.pemasukan, m.pengeluaran])
  );

  return (
    <div className="space-y-6">
      {/* Ticker Pengumuman Berjalan */}
      <section
        aria-label="Pengumuman Lingkungan Terbaru"
        className="glass-card rounded-2xl p-3.5 sm:px-5"
      >
        <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="flex items-center justify-between gap-2 sm:shrink-0">
            <span className="inline-flex shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-2.5 py-1 text-xs font-bold uppercase tracking-wide text-emerald-300">
              <Megaphone className="h-3.5 w-3.5" aria-hidden="true" />
              Mading RT
            </span>

            {/* Kontrol mobile di baris atas agar tidak menabrak teks */}
            <div className="flex items-center gap-1.5 sm:hidden">
              {announcements.length > 1 && (
                <button
                  type="button"
                  onClick={() => setTickerPaused((p) => !p)}
                  aria-label={
                    tickerPaused
                      ? "Putar rotasi pengumuman"
                      : "Jeda rotasi pengumuman"
                  }
                  className="inline-flex min-h-[34px] items-center justify-center rounded-lg border border-emerald-500/20 bg-white/5 px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
                >
                  {tickerPaused ? (
                    <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                </button>
              )}
              <button
                type="button"
                onClick={() => onNavigate("ronda")}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                Lihat Semua
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="min-w-0 flex-1">
            {activeTicker ? (
              <div>
                <p className="text-sm font-semibold leading-snug text-slate-100">
                  {activeTicker.judulHari}
                </p>
                <p className="mt-0.5 text-xs leading-relaxed text-slate-300 line-clamp-2 sm:line-clamp-1">
                  {activeTicker.isiPetugas}
                </p>
              </div>
            ) : (
              <p className="text-xs text-slate-400">
                Belum ada pengumuman aktif saat ini.
              </p>
            )}
          </div>

          {/* Kontrol desktop */}
          <div className="hidden shrink-0 items-center gap-2 sm:flex">
            {announcements.length > 1 && (
              <button
                type="button"
                onClick={() => setTickerPaused((p) => !p)}
                aria-label={
                  tickerPaused
                    ? "Putar rotasi pengumuman"
                    : "Jeda rotasi pengumuman"
                }
                className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-500/20 bg-white/5 px-2.5 text-xs font-medium text-slate-300 hover:bg-white/10 cursor-pointer"
              >
                {tickerPaused ? (
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{tickerPaused ? "Putar" : "Jeda"}</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("ronda")}
              className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              Lihat Semua
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>

      {/* Hero Status & CTA */}
      <section className="glass-card rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3 py-1 text-xs font-semibold text-emerald-300">
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              Lingkungan {pengaturan.namaRtRw} • {pengaturan.namaKampungKelurahan}
            </div>
            <h1 className="font-heading text-2xl font-extrabold tracking-tight text-slate-50 sm:text-3xl">
              Portal Manajemen & Transparansi Warga Digital
            </h1>
            <p className="max-w-2xl text-sm leading-relaxed text-slate-300">
              Ajukan surat pengantar ber-QR Code 24/7, pantau laporan kas & iuran KK secara real-time, laporkan kendala lingkungan dengan GPS, dan ikuti musyawarah E-Voting 1 KK = 1 Suara.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {!currentUser ? (
              <button
                type="button"
                onClick={onOpenAuth}
                className="min-h-[44px] rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 cursor-pointer"
              >
                Masuk / Demo 4 Role
              </button>
            ) : (
              <button
                type="button"
                onClick={() => onNavigate("surat")}
                className="min-h-[44px] rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-emerald-500/20 transition-all hover:bg-emerald-400 cursor-pointer"
              >
                Ajukan Surat Pengantar
              </button>
            )}
            <button
              type="button"
              onClick={() => onNavigate("kas")}
              className="min-h-[44px] rounded-lg border border-emerald-500/30 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10 cursor-pointer"
            >
              Transparansi Kas
            </button>
          </div>
        </div>
      </section>

      {/* Grid 4 KPI Real-Time (2x2 di HP, 4-col di Desktop) */}
      <section aria-label="Statistik Real-Time Lingkungan">
        <div className="grid grid-cols-2 gap-3.5 lg:grid-cols-4">
          <div className="glass-card glass-card-interactive rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Total KK Terdaftar
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Users className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-slate-50 sm:text-3xl">
              {overview.totalKkTerdaftar}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {overview.pendingWargaCount > 0
                ? `${overview.pendingWargaCount} akun menunggu verifikasi`
                : "Seluruh warga terverifikasi"}
            </p>
          </div>

          <div className="glass-card glass-card-interactive rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Total Surat Terbit
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <FileCheck2 className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-slate-50 sm:text-3xl">
              {overview.totalSuratTerbit}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              {overview.pendingSuratCount > 0
                ? `${overview.pendingSuratCount} pengajuan menunggu`
                : "Semua surat telah terbit"}
            </p>
          </div>

          <div className="glass-card glass-card-interactive rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Saldo Kas RT
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <Wallet className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 font-heading text-lg font-extrabold tabular-nums text-emerald-300 sm:text-2xl">
              {formatRupiah(overview.saldoKasBerjalan)}
            </p>
            <p className="mt-1 text-xs text-slate-400">
              Saldo berjalan terverifikasi
            </p>
          </div>

          <div className="glass-card glass-card-interactive rounded-xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-slate-400">
                Kepatuhan Iuran
              </span>
              <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400">
                <TrendingUp className="h-4 w-4" aria-hidden="true" />
              </div>
            </div>
            <p className="mt-2 font-heading text-2xl font-extrabold tabular-nums text-slate-50 sm:text-3xl">
              {overview.kepatuhanIuranPersen}%
            </p>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-green-400 transition-all duration-500"
                style={{ width: `${overview.kepatuhanIuranPersen}%` }}
              />
            </div>
            <p className="mt-1 text-[11px] text-slate-400">
              {overview.kkSudahLunasBulanIni}/{overview.totalKkTerdaftar} KK lunas (
              {formatPeriodeLabel(overview.periodeAktif)})
            </p>
          </div>
        </div>
      </section>

      {/* Grafik Arus Kas Bulanan & Akses Cepat */}
      <section className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-50">
                Grafik Arus Kas Pemasukan vs Pengeluaran
              </h2>
              <p className="text-xs text-slate-400">
                Rekapitulasi transaksi berstatus LUNAS dari database Neon PostgreSQL
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-emerald-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400" />
                Pemasukan
              </span>
              <span className="inline-flex items-center gap-1.5 text-rose-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-rose-400" />
                Pengeluaran
              </span>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {overview.monthlyCashflow.length === 0 ? (
              <p className="py-8 text-center text-sm text-slate-400">
                Belum ada riwayat transaksi kas bulanan.
              </p>
            ) : (
              overview.monthlyCashflow.map((m) => {
                const inPct = Math.round((m.pemasukan / maxCashflowVal) * 100);
                const outPct = Math.round((m.pengeluaran / maxCashflowVal) * 100);
                return (
                  <div key={m.periodeBulan} className="space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-200">{m.label}</span>
                      <div className="flex items-center gap-4 tabular-nums">
                        <span className="text-emerald-300">
                          + {formatRupiah(m.pemasukan)}
                        </span>
                        <span className="text-rose-300">
                          - {formatRupiah(m.pengeluaran)}
                        </span>
                      </div>
                    </div>
                    <div className="space-y-1">
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                        <div
                          className="h-full rounded-full bg-emerald-400 transition-all duration-500"
                          style={{ width: `${Math.max(inPct, m.pemasukan > 0 ? 3 : 0)}%` }}
                        />
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-800/80">
                        <div
                          className="h-full rounded-full bg-rose-400/90 transition-all duration-500"
                          style={{ width: `${Math.max(outPct, m.pengeluaran > 0 ? 3 : 0)}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Menu Pintasan Layanan */}
        <div className="glass-card rounded-2xl p-5">
          <h2 className="font-heading text-lg font-bold text-slate-50">
            Layanan Cepat Warga
          </h2>
          <p className="mt-1 text-xs text-slate-400">
            Akses langsung modul utama lingkungan RT 03/RW 08
          </p>

          <div className="mt-4 grid grid-cols-1 gap-2.5">
            <button
              type="button"
              onClick={() => onNavigate("aduan")}
              className="flex min-h-[52px] items-center justify-between rounded-xl border border-emerald-500/20 bg-[#0b1913] px-4 py-3 text-left transition-all hover:border-emerald-400/50 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <AlertCircle className="h-5 w-5 text-amber-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Lapor Aduan GPS
                  </p>
                  <p className="text-xs text-slate-400">
                    {overview.aduanBaruCount} laporan sedang ditangani
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("voting")}
              className="flex min-h-[52px] items-center justify-between rounded-xl border border-emerald-500/20 bg-[#0b1913] px-4 py-3 text-left transition-all hover:border-emerald-400/50 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Vote className="h-5 w-5 text-emerald-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    Musyawarah & E-Voting
                  </p>
                  <p className="text-xs text-slate-400">
                    1 Nomor KK = 1 Hak Suara
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => onNavigate("umkm")}
              className="flex min-h-[52px] items-center justify-between rounded-xl border border-emerald-500/20 bg-[#0b1913] px-4 py-3 text-left transition-all hover:border-emerald-400/50 cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <Store className="h-5 w-5 text-sky-400" aria-hidden="true" />
                <div>
                  <p className="text-sm font-semibold text-slate-100">
                    UMKM & Inventaris RT
                  </p>
                  <p className="text-xs text-slate-400">
                    Dukung usaha warga & pinjam tenda/kursi
                  </p>
                </div>
              </div>
              <ArrowUpRight className="h-4 w-4 text-slate-400" aria-hidden="true" />
            </button>
          </div>
        </div>
      </section>
    </div>
  );
}
