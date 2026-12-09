"use client";

import React, { useCallback, useState } from "react";
import {
  CalendarClock,
  Megaphone,
  PlusCircle,
  RefreshCw,
  Shield,
  Trash2,
} from "lucide-react";
import {
  createInfoRondaAction,
  deleteInfoRondaAction,
  fetchInfoRondaAction,
} from "@/app/actions/info";
import type { SessionUser } from "@/lib/auth";
import type { InfoRondaDTO, PaginatedResult } from "@/types/sim";
import type { TipeInfo } from "@/generated/prisma/enums";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SkeletonList } from "@/components/ui/Skeleton";

interface RondaMadingModuleProps {
  currentUser: SessionUser | null;
  initialData: PaginatedResult<InfoRondaDTO>;
}

export function RondaMadingModule({
  currentUser,
  initialData,
}: RondaMadingModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<InfoRondaDTO>>(initialData);
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);

  const [tipeInfo, setTipeInfo] = useState<TipeInfo>("PENGUMUMAN");
  const [judulHari, setJudulHari] = useState("");
  const [isiPetugas, setIsiPetugas] = useState("");
  const [deleteTarget, setDeleteTarget] = useState<InfoRondaDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const canManageInfo =
    currentUser?.role === "SEKRETARIS" || currentUser?.role === "KETUA_RT";

  const loadInfo = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchInfoRondaAction({ page: 1, pageSize: 20 });
      if (!res.ok) {
        showToast("Gagal Memuat Informasi", "error", res.error);
        return;
      }
      setData(res.data);
    } finally {
      setLoading(false);
    }
  }, [showToast]);

  async function handlePublish(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await createInfoRondaAction({
        tipeInfo,
        judulHari,
        isiPetugas,
      });
      if (!res.ok) {
        showToast("Gagal Publikasi", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        total: prev.total + 1,
        items: [res.data, ...prev.items],
      }));
      setJudulHari("");
      setIsiPetugas("");
      showToast("Berhasil Dipublikasikan", "success", res.message);
    } finally {
      setSaving(false);
    }
  }

  async function confirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteInfoRondaAction(deleteTarget.id);
      if (!res.ok) {
        showToast("Gagal Menghapus", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        items: prev.items.filter((i) => i.id !== deleteTarget.id),
      }));
      showToast("Informasi Dihapus", "success", res.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  const jadwalRonda = data.items.filter((i) => i.tipeInfo === "JADWAL_RONDA");
  const pengumuman = data.items.filter((i) => i.tipeInfo === "PENGUMUMAN");

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <CalendarClock className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-50">
                Jadwal Siskamling / Ronda & Mading Digital
              </h2>
              <p className="text-xs text-slate-400">
                Informasi piket ronda malam regu blok dan pengumuman resmi pengurus RT 03/RW 08
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={loadInfo}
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
      </div>

      {canManageInfo && (
        <div className="glass-card rounded-2xl p-5">
          <div className="flex items-center gap-2">
            <PlusCircle className="h-5 w-5 text-emerald-400" aria-hidden="true" />
            <h3 className="font-heading text-lg font-bold text-slate-50">
              Panel CMS Sekretaris & Ketua RT
            </h3>
          </div>

          <form
            onSubmit={handlePublish}
            className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-4"
          >
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Kategori Info
              </label>
              <select
                value={tipeInfo}
                onChange={(e) => setTipeInfo(e.target.value as TipeInfo)}
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100"
              >
                <option value="PENGUMUMAN">Pengumuman Mading</option>
                <option value="JADWAL_RONDA">Jadwal Ronda Malam</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                {tipeInfo === "PENGUMUMAN" ? "Judul Pengumuman" : "Hari & Regu"}
              </label>
              <input
                type="text"
                required
                value={judulHari}
                onChange={(e) => setJudulHari(e.target.value)}
                placeholder={
                  tipeInfo === "PENGUMUMAN"
                    ? "Contoh: Kerja Bakti Minggu..."
                    : "Contoh: Kamis Malam — Regu A"
                }
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100"
              />
            </div>

            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-300">
                {tipeInfo === "PENGUMUMAN"
                  ? "Isi Pengumuman"
                  : "Daftar Petugas & Jam Patroli"}
              </label>
              <div className="mt-1 flex gap-2">
                <input
                  type="text"
                  required
                  value={isiPetugas}
                  onChange={(e) => setIsiPetugas(e.target.value)}
                  placeholder="Tulis rincian informasi atau nama petugas ronda..."
                  className="flex-1 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100"
                />
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[42px] shrink-0 rounded-lg bg-emerald-500 px-4 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
                >
                  {saving ? "Menyimpan..." : "Publikasikan"}
                </button>
              </div>
            </div>
          </form>
        </div>
      )}

      {loading && data.items.length === 0 ? (
        <SkeletonList rows={3} />
      ) : (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
          {/* Kolom Mading Digital */}
          <section className="glass-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Megaphone className="h-5 w-5 text-emerald-400" aria-hidden="true" />
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Papan Mading Digital ({pengumuman.length})
              </h3>
            </div>

            {pengumuman.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada pengumuman aktif.</p>
            ) : (
              pengumuman.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-emerald-500/20 bg-[#0b1913] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading text-sm font-bold text-emerald-300">
                      {item.judulHari}
                    </h4>
                    {canManageInfo && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Hapus ${item.judulHari}`}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {item.isiPetugas}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Diperbarui: {item.tanggalUpdateLabel}
                  </p>
                </article>
              ))
            )}
          </section>

          {/* Kolom Jadwal Siskamling / Ronda */}
          <section className="glass-card rounded-2xl p-5 space-y-3.5">
            <div className="flex items-center gap-2">
              <Shield className="h-5 w-5 text-amber-400" aria-hidden="true" />
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Jadwal Siskamling & Ronda Malam ({jadwalRonda.length})
              </h3>
            </div>

            {jadwalRonda.length === 0 ? (
              <p className="text-sm text-slate-400">Belum ada jadwal ronda.</p>
            ) : (
              jadwalRonda.map((item) => (
                <article
                  key={item.id}
                  className="rounded-xl border border-emerald-500/20 bg-[#0b1913] p-4"
                >
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-heading text-sm font-bold text-amber-300">
                      {item.judulHari}
                    </h4>
                    {canManageInfo && (
                      <button
                        type="button"
                        onClick={() => setDeleteTarget(item)}
                        aria-label={`Hapus ${item.judulHari}`}
                        className="rounded-lg p-1.5 text-rose-400 hover:bg-rose-500/15 cursor-pointer"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-200">
                    {item.isiPetugas}
                  </p>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Diperbarui: {item.tanggalUpdateLabel}
                  </p>
                </article>
              ))
            )}
          </section>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Hapus Informasi Ini?"
        message={`Anda yakin ingin menghapus "${deleteTarget?.judulHari ?? ""}" dari papan mading/ronda?`}
        confirmLabel="Ya, Hapus"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
