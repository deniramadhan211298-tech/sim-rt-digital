"use client";

import React, { useCallback, useState } from "react";
import {
  CheckCircle2,
  Clock,
  FileText,
  Printer,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
} from "lucide-react";
import {
  approveSuratAction,
  createSuratAction,
  fetchSuratAction,
} from "@/app/actions/surat";
import type { SessionUser } from "@/lib/auth";
import type {
  PaginatedResult,
  PengaturanLingkunganDTO,
  SuratDTO,
} from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SkeletonList } from "@/components/ui/Skeleton";
import { SuratPrintModal } from "@/components/modals/SuratPrintModal";

const JENIS_SURAT_OPTIONS = [
  "Surat Keterangan Domisili",
  "Surat Pengantar SKCK",
  "Surat Keterangan Usaha",
  "Surat Keterangan Tidak Mampu",
  "Surat Pengantar Nikah",
  "Surat Pengantar Pindah",
  "Surat Keterangan Kelahiran/Kematian",
] as const;

interface SuratModuleProps {
  currentUser: SessionUser | null;
  initialData: PaginatedResult<SuratDTO>;
  pengaturan: PengaturanLingkunganDTO;
  onOpenAuth: () => void;
}

export function SuratModule({
  currentUser,
  initialData,
  pengaturan,
  onOpenAuth,
}: SuratModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<SuratDTO>>(initialData);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<"ALL" | "TERBIT" | "MENUNGGU">("ALL");

  const [jenisSurat, setJenisSurat] = useState<string>(JENIS_SURAT_OPTIONS[0]);
  const [keperluan, setKeperluan] = useState("");

  const [previewSurat, setPreviewSurat] = useState<SuratDTO | null>(null);
  const [approveTarget, setApproveTarget] = useState<SuratDTO | null>(null);
  const [approving, setApproving] = useState(false);

  const isKetuaRt = currentUser?.role === "KETUA_RT";
  const isVerified = currentUser?.statusVerifikasi === "TERVERIFIKASI";

  const loadSurat = useCallback(
    async (page: number, append = false, query = search, status = statusFilter) => {
      setLoading(true);
      try {
        const res = await fetchSuratAction({
          page,
          pageSize: 8,
          search: query,
          status,
        });
        if (!res.ok) {
          showToast("Gagal Memuat Surat", "error", res.error);
          return;
        }
        setData((prev) =>
          append
            ? {
                ...res.data,
                items: [...prev.items, ...res.data.items],
              }
            : res.data
        );
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, showToast]
  );

  async function handleCreateSurat(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }

    setSubmitting(true);
    const optimisticId = `opt-${Date.now()}`;
    const optimisticRow: SuratDTO = {
      id: optimisticId,
      nomorSuratResmi: "SRT-MEMPROSES...",
      tanggalPengajuanIso: new Date().toISOString(),
      tanggalPengajuanLabel: "Baru saja (Menyimpan...)",
      tanggalPengajuanShort: "Hari ini",
      nikPemohon: currentUser.nik,
      namaPemohon: currentUser.namaLengkap,
      jenisSurat,
      keperluan,
      statusSurat: "MENUNGGU",
      disetujuiOleh: null,
      hashQr: "pending",
      blokAlamat: currentUser.blokAlamat,
    };

    setData((prev) => ({
      ...prev,
      total: prev.total + 1,
      items: [optimisticRow, ...prev.items],
    }));

    try {
      const res = await createSuratAction({ jenisSurat, keperluan });
      if (!res.ok) {
        setData((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          items: prev.items.filter((i) => i.id !== optimisticId),
        }));
        showToast("Pengajuan Ditolak", "error", res.error);
        return;
      }

      setData((prev) => ({
        ...prev,
        items: prev.items.map((i) => (i.id === optimisticId ? res.data : i)),
      }));
      setKeperluan("");
      showToast("Pengajuan Terkirim", "success", res.message);
    } catch {
      setData((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        items: prev.items.filter((i) => i.id !== optimisticId),
      }));
      showToast("Kesalahan Koneksi", "error", "Gagal mengirim pengajuan surat.");
    } finally {
      setSubmitting(false);
    }
  }

  async function confirmApprove() {
    if (!approveTarget) return;
    setApproving(true);
    try {
      const res = await approveSuratAction(approveTarget.id);
      if (!res.ok) {
        showToast("Approval Gagal", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === approveTarget.id ? res.data : item
        ),
      }));
      showToast("Surat Diterbitkan", "success", res.message);
      setApproveTarget(null);
    } finally {
      setApproving(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Form Pengajuan */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
        <div className="glass-card rounded-2xl p-5 lg:col-span-1">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <FileText className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-50">
                Ajukan Surat Pengantar
              </h2>
              <p className="text-xs text-slate-400">
                Layanan 24/7 dengan nomor surat & QR Code otomatis
              </p>
            </div>
          </div>

          {!currentUser ? (
            <div className="mt-5 rounded-xl border border-emerald-500/20 bg-[#0b1913] p-4 text-center">
              <p className="text-xs text-slate-300">
                Silakan masuk menggunakan NIK & PIN untuk mengajukan surat pengantar digital.
              </p>
              <button
                type="button"
                onClick={onOpenAuth}
                className="mt-3 min-h-[42px] w-full rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                Masuk / Daftar Sekarang
              </button>
            </div>
          ) : !isVerified ? (
            <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200">
              <div className="flex items-center gap-2 font-bold">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                Akun Menunggu Verifikasi
              </div>
              <p className="mt-1.5 leading-relaxed">
                Akun Anda ({currentUser.namaLengkap}) masih berstatus PENDING. Hubungi Ketua RT atau Sekretaris untuk verifikasi data warga.
              </p>
            </div>
          ) : (
            <form onSubmit={handleCreateSurat} className="mt-5 space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Jenis Surat Pengantar
                </label>
                <select
                  value={jenisSurat}
                  onChange={(e) => setJenisSurat(e.target.value)}
                  className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                >
                  {JENIS_SURAT_OPTIONS.map((opt) => (
                    <option key={opt} value={opt}>
                      {opt}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Keperluan / Keterangan Tambahan
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  value={keperluan}
                  onChange={(e) => setKeperluan(e.target.value)}
                  placeholder="Contoh: Persyaratan melamar kerja / pembuatan SKCK di Polsek..."
                  className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/40"
                />
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Mengirim Pengajuan..." : "Kirim Pengajuan Surat"}
              </button>
            </form>
          )}
        </div>

        {/* Daftar Surat dengan Backend Search, Filter & Pagination */}
        <div className="glass-card rounded-2xl p-5 lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-heading text-lg font-bold text-slate-50">
                Arsip & Status Surat Pengantar
              </h2>
              <p className="text-xs text-slate-400">
                Total {data.total} surat tercatat •{" "}
                {currentUser?.role === "KETUA_RT" ||
                currentUser?.role === "SEKRETARIS"
                  ? "Menampilkan seluruh warga"
                  : "Menampilkan riwayat pengajuan Anda"}
              </p>
            </div>
            <button
              type="button"
              onClick={() => loadSurat(1, false)}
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

          {/* Search & Status Filter */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              loadSurat(1, false, search, statusFilter);
            }}
            className="mt-4 flex flex-col gap-2.5 sm:flex-row"
          >
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nomor surat, nama pemohon, atau jenis..."
                className="min-h-[42px] w-full rounded-lg border border-emerald-500/20 bg-[#07110d] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => {
                const next = e.target.value as "ALL" | "TERBIT" | "MENUNGGU";
                setStatusFilter(next);
                loadSurat(1, false, search, next);
              }}
              className="min-h-[42px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            >
              <option value="ALL">Semua Status</option>
              <option value="TERBIT">Sudah Terbit</option>
              <option value="MENUNGGU">Menunggu Approval</option>
            </select>
            <button
              type="submit"
              className="min-h-[42px] rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
            >
              Cari
            </button>
          </form>

          <div className="mt-4 space-y-3">
            {loading && data.items.length === 0 ? (
              <SkeletonList rows={3} />
            ) : !currentUser ? (
              <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-6 text-center text-sm text-slate-400">
                Masuk terlebih dahulu untuk melihat daftar dan mencetak surat pengantar Anda.
              </div>
            ) : data.items.length === 0 ? (
              <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-6 text-center text-sm text-slate-400">
                Belum ada pengajuan surat yang sesuai filter.
              </div>
            ) : (
              data.items.map((item) => {
                const terbit = item.statusSurat === "TERBIT";
                return (
                  <div
                    key={item.id}
                    className="rounded-xl border border-emerald-500/20 bg-[#0b1913]/90 p-4 transition-all hover:border-emerald-400/40"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <p className="font-mono text-xs font-bold text-emerald-300">
                          {item.nomorSuratResmi}
                        </p>
                        <h3 className="mt-0.5 text-sm font-bold text-slate-50">
                          {item.jenisSurat}
                        </h3>
                        <p className="text-xs text-slate-400">
                          Pemohon: <span className="text-slate-200">{item.namaPemohon}</span> •{" "}
                          {item.tanggalPengajuanLabel}
                        </p>
                      </div>

                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${
                          terbit
                            ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                            : "border-amber-400/40 bg-amber-500/15 text-amber-300"
                        }`}
                      >
                        {terbit ? (
                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        {item.statusSurat}
                      </span>
                    </div>

                    <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                      Keperluan: {item.keperluan}
                    </p>

                    <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-emerald-500/10 pt-3">
                      <span className="text-[11px] text-slate-400">
                        {item.disetujuiOleh
                          ? `Disetujui oleh: ${item.disetujuiOleh}`
                          : "Menunggu tanda tangan digital Ketua RT"}
                      </span>

                      <div className="flex flex-wrap items-center gap-2">
                        {isKetuaRt && !terbit && item.hashQr !== "pending" && (
                          <button
                            type="button"
                            onClick={() => setApproveTarget(item)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                            Setujui & Terbitkan
                          </button>
                        )}
                        {item.hashQr !== "pending" && (
                          <button
                            type="button"
                            onClick={() => setPreviewSurat(item)}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-1.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
                          >
                            <Printer className="h-3.5 w-3.5" aria-hidden="true" />
                            Pratinjau & Cetak QR
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {data.hasMore && (
              <div className="pt-2 text-center">
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => loadSurat(data.page + 1, true)}
                  className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 disabled:opacity-50 cursor-pointer"
                >
                  {loading ? "Memuat..." : "Muat Surat Lainnya"}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      <SuratPrintModal
        surat={previewSurat}
        pengaturan={pengaturan}
        onClose={() => setPreviewSurat(null)}
      />

      <ConfirmModal
        open={Boolean(approveTarget)}
        title="Terbitkan Surat Pengantar Resmi?"
        message={`Anda akan menyetujui dan membubuhkan tanda tangan digital untuk ${approveTarget?.nomorSuratResmi ?? ""} atas nama ${approveTarget?.namaPemohon ?? ""}. QR Code verifikasi publik akan langsung aktif.`}
        confirmLabel="Ya, Terbitkan Surat"
        loading={approving}
        onConfirm={confirmApprove}
        onCancel={() => setApproveTarget(null)}
      />
    </div>
  );
}
