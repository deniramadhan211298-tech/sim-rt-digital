"use client";

import React, { useCallback, useState } from "react";
import {
  CheckCircle2,
  PlusCircle,
  Printer,
  Recycle,
  RefreshCw,
  Search,
  Wallet,
} from "lucide-react";
import {
  createKasAction,
  fetchKasAction,
  updateStatusKasAction,
} from "@/app/actions/kas";
import { formatRupiah, getCurrentPeriodeBulan } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import type {
  KasDTO,
  KasSummaryDTO,
  PaginatedResult,
  PengaturanLingkunganDTO,
} from "@/types/sim";
import type { JenisTransaksi, StatusBayar } from "@/generated/prisma/enums";
import { useToast } from "@/components/ui/ToastProvider";
import { SkeletonList } from "@/components/ui/Skeleton";
import { KasPrintModal } from "@/components/modals/KasPrintModal";

interface KasModuleProps {
  currentUser: SessionUser | null;
  initialPagination: PaginatedResult<KasDTO>;
  initialSummary: KasSummaryDTO;
  pengaturan: PengaturanLingkunganDTO;
}

const JENIS_BADGE: Record<
  JenisTransaksi,
  { label: string; className: string }
> = {
  IURAN_WARGA: {
    label: "Iuran Warga",
    className: "border-emerald-400/35 bg-emerald-500/15 text-emerald-300",
  },
  PEMASUKAN_LAIN: {
    label: "Pemasukan Lain",
    className: "border-sky-400/35 bg-sky-500/15 text-sky-300",
  },
  PENGELUARAN: {
    label: "Pengeluaran",
    className: "border-rose-400/35 bg-rose-500/15 text-rose-300",
  },
  BANK_SAMPAH: {
    label: "Bank Sampah",
    className: "border-lime-400/35 bg-lime-500/15 text-lime-300",
  },
};

export function KasModule({
  currentUser,
  initialPagination,
  initialSummary,
  pengaturan,
}: KasModuleProps) {
  const { showToast } = useToast();
  const [pagination, setPagination] =
    useState<PaginatedResult<KasDTO>>(initialPagination);
  const [summary, setSummary] = useState<KasSummaryDTO>(initialSummary);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [printOpen, setPrintOpen] = useState(false);

  const [search, setSearch] = useState("");
  const [periodeBulan, setPeriodeBulan] = useState(
    initialSummary.periodeBulan || getCurrentPeriodeBulan()
  );
  const [jenisFilter, setJenisFilter] = useState<JenisTransaksi | "ALL">("ALL");
  const [statusFilter, setStatusFilter] = useState<StatusBayar | "ALL">("ALL");

  // Form states
  const [formPeriode, setFormPeriode] = useState(getCurrentPeriodeBulan());
  const [formJenis, setFormJenis] = useState<JenisTransaksi>("IURAN_WARGA");
  const [formNoKk, setFormNoKk] = useState("");
  const [formKeterangan, setFormKeterangan] = useState("");
  const [formNominal, setFormNominal] = useState("");
  const [formStatus, setFormStatus] = useState<StatusBayar>("LUNAS");

  const canManageKas =
    currentUser?.role === "BENDAHARA" || currentUser?.role === "KETUA_RT";

  const loadKas = useCallback(
    async (
      page: number,
      append = false,
      q = search,
      per = periodeBulan,
      jenis = jenisFilter,
      st = statusFilter
    ) => {
      setLoading(true);
      try {
        const res = await fetchKasAction({
          page,
          pageSize: 10,
          search: q,
          periodeBulan: per,
          jenisTransaksi: jenis,
          statusBayar: st,
        });
        if (!res.ok) {
          showToast("Gagal Memuat Kas", "error", res.error);
          return;
        }
        setSummary(res.data.summary);
        setPagination((prev) =>
          append
            ? {
                ...res.data.pagination,
                items: [...prev.items, ...res.data.pagination.items],
              }
            : res.data.pagination
        );
      } finally {
        setLoading(false);
      }
    },
    [search, periodeBulan, jenisFilter, statusFilter, showToast]
  );

  async function handleCreateKas(e: React.FormEvent) {
    e.preventDefault();
    const nominalNum = Number.parseInt(formNominal.replace(/\D/g, ""), 10);
    if (!Number.isFinite(nominalNum) || nominalNum <= 0) {
      showToast("Nominal Tidak Valid", "error", "Masukkan angka nominal lebih dari 0.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await createKasAction({
        periodeBulan: formPeriode,
        jenisTransaksi: formJenis,
        noKkTerkait: formNoKk.trim() || null,
        namaKeterangan: formKeterangan,
        nominal: nominalNum,
        statusBayar: formStatus,
      });

      if (!res.ok) {
        showToast("Gagal Mencatat Transaksi", "error", res.error);
        return;
      }

      showToast("Transaksi Tersimpan", "success", res.message);
      setFormKeterangan("");
      setFormNominal("");
      setFormNoKk("");
      await loadKas(1, false);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleToggleStatus(row: KasDTO) {
    const nextStatus: StatusBayar = row.statusBayar === "LUNAS" ? "BELUM" : "LUNAS";
    const res = await updateStatusKasAction({
      kasId: row.id,
      statusBayar: nextStatus,
    });
    if (!res.ok) {
      showToast("Gagal Update Status", "error", res.error);
      return;
    }
    showToast("Status Kas Diperbarui", "success", res.message);
    await loadKas(1, false);
  }

  return (
    <div className="space-y-6">
      {/* Header & Ringkasan Periode */}
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Wallet className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-50">
                Kas RT, Iuran KK & Bank Sampah ({summary.periodeLabel})
              </h2>
              <p className="text-xs text-slate-400">
                Transparansi arus kas warga real-time dengan cetak laporan resmi bulanan
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setPrintOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 shadow-lg shadow-emerald-500/20 hover:bg-emerald-400 cursor-pointer"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            Cetak / Export Laporan Kas
          </button>
        </div>

        <div className="mt-5 grid grid-cols-2 gap-3 lg:grid-cols-5">
          <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
            <p className="text-[11px] font-medium text-slate-400">Saldo Awal</p>
            <p className="mt-1 font-heading text-base font-bold tabular-nums text-slate-100">
              {formatRupiah(summary.saldoAwal)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
            <p className="text-[11px] font-medium text-slate-400">Total Pemasukan</p>
            <p className="mt-1 font-heading text-base font-bold tabular-nums text-emerald-300">
              + {formatRupiah(summary.totalPemasukan)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
            <p className="text-[11px] font-medium text-slate-400">Total Pengeluaran</p>
            <p className="mt-1 font-heading text-base font-bold tabular-nums text-rose-300">
              - {formatRupiah(summary.totalPengeluaran)}
            </p>
          </div>
          <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
            <p className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-400">
              <Recycle className="h-3.5 w-3.5 text-lime-400" aria-hidden="true" />
              Bank Sampah
            </p>
            <p className="mt-1 font-heading text-base font-bold tabular-nums text-lime-300">
              {formatRupiah(summary.totalBankSampah)}
            </p>
          </div>
          <div className="col-span-2 rounded-xl border border-emerald-400/35 bg-emerald-500/10 p-3.5 lg:col-span-1">
            <p className="text-[11px] font-semibold text-emerald-200">Saldo Akhir</p>
            <p className="mt-1 font-heading text-lg font-extrabold tabular-nums text-emerald-300">
              {formatRupiah(summary.saldoAkhir)}
            </p>
          </div>
        </div>
      </div>

      {/* Form Input Bendahara/Ketua RT + Tabel Transaksi */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        {canManageKas && (
          <div className="glass-card rounded-2xl p-5 lg:col-span-1">
            <div className="flex items-center gap-2">
              <PlusCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Catat Transaksi Kas
              </h3>
            </div>
            <p className="mt-1 text-xs text-slate-400">
              Pengeluaran &ge; Rp 1.000.000 oleh Bendahara memerlukan approval Ketua RT.
            </p>

            <form onSubmit={handleCreateKas} className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Periode Bulan
                  </label>
                  <div className="mt-1 w-full min-w-0 overflow-hidden rounded-lg border border-emerald-500/25 bg-[#07110d] focus-within:border-emerald-400">
                    <input
                      type="month"
                      required
                      value={formPeriode}
                      onChange={(e) => setFormPeriode(e.target.value)}
                      className="min-h-[42px] w-full min-w-0 max-w-full appearance-none border-0 bg-transparent px-3 py-2 text-sm text-slate-100 focus:outline-none sm:text-xs"
                    />
                  </div>
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Jenis Transaksi
                  </label>
                  <select
                    value={formJenis}
                    onChange={(e) => setFormJenis(e.target.value as JenisTransaksi)}
                    className="mt-1 box-border min-h-[42px] w-full min-w-0 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none sm:text-xs"
                  >
                    <option value="IURAN_WARGA">Iuran Warga</option>
                    <option value="BANK_SAMPAH">Bank Sampah</option>
                    <option value="PEMASUKAN_LAIN">Pemasukan Lain</option>
                    <option value="PENGELUARAN">Pengeluaran</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  No. KK Terkait (16 Digit — Opsional / untuk Iuran KK)
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={16}
                  value={formNoKk}
                  onChange={(e) => setFormNoKk(e.target.value)}
                  placeholder="Contoh: 3273010101100005"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Keterangan Transaksi
                </label>
                <input
                  type="text"
                  required
                  minLength={3}
                  value={formKeterangan}
                  onChange={(e) => setFormKeterangan(e.target.value)}
                  placeholder="Contoh: Iuran Des 2026 - KK Dewi Lestari"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Nominal (Rp)
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formNominal}
                    onChange={(e) => setFormNominal(e.target.value)}
                    placeholder="100000"
                    className="mt-1 box-border min-h-[42px] w-full min-w-0 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm tabular-nums text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Status Bayar
                  </label>
                  <select
                    value={formStatus}
                    onChange={(e) => setFormStatus(e.target.value as StatusBayar)}
                    className="mt-1 box-border min-h-[42px] w-full min-w-0 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
                  >
                    <option value="LUNAS">LUNAS</option>
                    <option value="BELUM">BELUM</option>
                  </select>
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                {submitting ? "Menyimpan..." : "Simpan Transaksi Kas"}
              </button>
            </form>
          </div>
        )}

        <div
          className={`glass-card rounded-2xl p-5 ${
            canManageKas ? "lg:col-span-2" : "lg:col-span-3"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-heading text-lg font-bold text-slate-50">
              Buku Kas & Mutasi Transaksi ({pagination.total})
            </h3>
            <button
              type="button"
              onClick={() => loadKas(1, false)}
              disabled={loading}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadKas(1, false, search, periodeBulan, jenisFilter, statusFilter);
            }}
            className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-5"
          >
            <div className="relative sm:col-span-2">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari keterangan, No. KAS, No. KK..."
                className="min-h-[40px] w-full rounded-lg border border-emerald-500/20 bg-[#07110d] pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div className="w-full min-w-0 overflow-hidden rounded-lg border border-emerald-500/20 bg-[#07110d] focus-within:border-emerald-400">
              <input
                type="month"
                value={periodeBulan === "ALL" ? "" : periodeBulan}
                onChange={(e) => {
                  const next = e.target.value || "ALL";
                  setPeriodeBulan(next);
                  loadKas(1, false, search, next, jenisFilter, statusFilter);
                }}
                className="min-h-[40px] w-full min-w-0 max-w-full appearance-none border-0 bg-transparent px-3 text-xs text-slate-100 focus:outline-none"
              />
            </div>

            <select
              value={jenisFilter}
              onChange={(e) => {
                const next = e.target.value as JenisTransaksi | "ALL";
                setJenisFilter(next);
                loadKas(1, false, search, periodeBulan, next, statusFilter);
              }}
              className="min-h-[40px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-2.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
            >
              <option value="ALL">Semua Jenis</option>
              <option value="IURAN_WARGA">Iuran Warga</option>
              <option value="BANK_SAMPAH">Bank Sampah</option>
              <option value="PEMASUKAN_LAIN">Pemasukan Lain</option>
              <option value="PENGELUARAN">Pengeluaran</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value as StatusBayar | "ALL";
                setStatusFilter(next);
                loadKas(1, false, search, periodeBulan, jenisFilter, next);
              }}
              className="min-h-[40px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-2.5 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="LUNAS">LUNAS</option>
              <option value="BELUM">BELUM</option>
            </select>
          </form>

          <div className="mt-4 space-y-2.5">
            {loading && pagination.items.length === 0 ? (
              <SkeletonList rows={4} />
            ) : pagination.items.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-6 text-center text-sm text-slate-400">
                Tidak ada transaksi kas pada periode/filter ini.
              </div>
            ) : (
              pagination.items.map((row) => {
                const badge = JENIS_BADGE[row.jenisTransaksi];
                const isOut = row.jenisTransaksi === "PENGELUARAN";
                return (
                  <div
                    key={row.id}
                    className="rounded-xl border border-emerald-500/20 bg-[#0b1913]/90 p-3.5"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-bold text-emerald-300">
                            {row.nomorTransaksi}
                          </span>
                          <span
                            className={`rounded-full border px-2 py-0.5 text-[10px] font-bold ${badge.className}`}
                          >
                            {badge.label}
                          </span>
                        </div>
                        <p className="text-sm font-semibold text-slate-100">
                          {row.namaKeterangan}
                        </p>
                        <p className="text-[11px] text-slate-400">
                          {row.tanggalLabel} • Dicatat: {row.dicatatOleh}
                          {row.noKkTerkait ? ` • KK: ${row.noKkTerkait}` : ""}
                        </p>
                      </div>

                      <div className="text-right">
                        <p
                          className={`font-heading text-base font-extrabold tabular-nums ${
                            isOut ? "text-rose-300" : "text-emerald-300"
                          }`}
                        >
                          {isOut ? "- " : "+ "}
                          {formatRupiah(row.nominal)}
                        </p>
                        <div className="mt-1 flex items-center justify-end gap-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                              row.statusBayar === "LUNAS"
                                ? "bg-emerald-500/20 text-emerald-300"
                                : "bg-rose-500/20 text-rose-300"
                            }`}
                          >
                            {row.statusBayar}
                          </span>
                          {canManageKas && (
                            <button
                              type="button"
                              onClick={() => handleToggleStatus(row)}
                              className="inline-flex items-center gap-1 rounded-md border border-emerald-500/25 bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                            >
                              <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                              Ubah Status
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {pagination.hasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => loadKas(pagination.page + 1, true)}
                  className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                >
                  {loading ? "Memuat..." : "Muat Transaksi Lainnya"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Rekap Kepatuhan Iuran per KK */}
      <div className="glass-card rounded-2xl p-5">
        <h3 className="font-heading text-lg font-bold text-slate-50">
          Rekap Kepatuhan Iuran per Kepala Keluarga ({summary.periodeLabel})
        </h3>
        <p className="mt-1 text-xs text-slate-400">
          Transparansi status pembayaran iuran kebersihan & keamanan bulanan seluruh KK terverifikasi.
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs sm:text-sm">
            <thead>
              <tr className="border-b border-emerald-500/20 text-slate-400">
                <th className="py-2.5 pr-3 font-semibold">Nomor KK</th>
                <th className="py-2.5 pr-3 font-semibold">Kepala Keluarga</th>
                <th className="py-2.5 pr-3 font-semibold">Blok / Alamat</th>
                <th className="py-2.5 pr-3 text-right font-semibold">Nominal</th>
                <th className="py-2.5 text-center font-semibold">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-emerald-500/10">
              {summary.kepatuhanKk.map((kk) => (
                <tr key={kk.noKk} className="hover:bg-white/[0.02]">
                  <td className="py-3 pr-3 font-mono text-xs text-slate-300">
                    {kk.noKk}
                  </td>
                  <td className="py-3 pr-3 font-semibold text-slate-100">
                    {kk.kepalaKeluarga}
                  </td>
                  <td className="py-3 pr-3 text-slate-300">{kk.blokAlamat}</td>
                  <td className="py-3 pr-3 text-right font-mono tabular-nums text-slate-200">
                    {formatRupiah(kk.nominal)}
                  </td>
                  <td className="py-3 text-center">
                    <span
                      className={`inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        kk.statusIuran === "LUNAS"
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : "border-rose-400/40 bg-rose-500/15 text-rose-300"
                      }`}
                    >
                      {kk.statusIuran === "LUNAS" ? "LUNAS" : "TUNGGAKAN / BELUM"}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <KasPrintModal
        open={printOpen}
        summary={summary}
        transactions={pagination.items}
        pengaturan={pengaturan}
        onClose={() => setPrintOpen(false)}
      />
    </div>
  );
}
