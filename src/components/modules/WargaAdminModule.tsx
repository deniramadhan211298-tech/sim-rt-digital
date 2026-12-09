"use client";

import React, { useCallback, useState } from "react";
import {
  CheckCircle2,
  Clock,
  RefreshCw,
  Search,
  UserCheck,
} from "lucide-react";
import { fetchWargaAction, verifyWargaAction } from "@/app/actions/warga";
import type { SessionUser } from "@/lib/auth";
import type { PaginatedResult, WargaDTO } from "@/types/sim";
import type { RoleWarga, StatusVerifikasi } from "@/generated/prisma/enums";
import { useToast } from "@/components/ui/ToastProvider";
import { SkeletonList } from "@/components/ui/Skeleton";

interface WargaAdminModuleProps {
  currentUser: SessionUser;
  initialData: PaginatedResult<WargaDTO>;
}

export function WargaAdminModule({
  currentUser,
  initialData,
}: WargaAdminModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<WargaDTO>>(initialData);
  const [loading, setLoading] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<StatusVerifikasi | "ALL">("ALL");

  const isKetuaRt = currentUser.role === "KETUA_RT";

  const loadWarga = useCallback(
    async (
      page = 1,
      append = false,
      q = search,
      st = statusFilter
    ) => {
      setLoading(true);
      try {
        const res = await fetchWargaAction({
          page,
          pageSize: 10,
          search: q,
          statusVerifikasi: st,
        });
        if (!res.ok) {
          showToast("Gagal Memuat Data Warga", "error", res.error);
          return;
        }
        setData((prev) =>
          append
            ? { ...res.data, items: [...prev.items, ...res.data.items] }
            : res.data
        );
      } finally {
        setLoading(false);
      }
    },
    [search, statusFilter, showToast]
  );

  async function handleUpdateWarga(
    warga: WargaDTO,
    nextStatus: StatusVerifikasi,
    nextRole?: RoleWarga
  ) {
    const res = await verifyWargaAction({
      wargaId: warga.id,
      statusVerifikasi: nextStatus,
      ...(nextRole ? { role: nextRole } : {}),
    });
    if (!res.ok) {
      showToast("Gagal Memperbarui Warga", "error", res.error);
      return;
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((item) => (item.id === warga.id ? res.data : item)),
    }));
    showToast("Data Warga Diperbarui", "success", res.message);
  }

  return (
    <div className="space-y-5">
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <UserCheck className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-50">
                Verifikasi Warga & Manajemen Role RBAC
              </h2>
              <p className="text-xs text-slate-400">
                Total {data.total} warga terdaftar •{" "}
                {isKetuaRt
                  ? "Ketua RT berwenang memverifikasi akun & menetapkan role pengurus"
                  : "Sekretaris berwenang memverifikasi akun warga baru"}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadWarga(1, false)}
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
            loadWarga(1, false, search, statusFilter);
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
              placeholder="Cari nama warga, NIK, No. KK, atau blok..."
              className="min-h-[42px] w-full rounded-lg border border-emerald-500/20 bg-[#07110d] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value as StatusVerifikasi | "ALL";
              setStatusFilter(next);
              loadWarga(1, false, search, next);
            }}
            className="min-h-[42px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-3 text-sm text-slate-100"
          >
            <option value="ALL">Semua Status</option>
            <option value="PENDING">Menunggu Verifikasi (PENDING)</option>
            <option value="TERVERIFIKASI">Terverifikasi</option>
          </select>
          <button
            type="submit"
            className="min-h-[42px] rounded-lg border border-emerald-400/30 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
          >
            Cari
          </button>
        </form>
      </div>

      <div className="glass-card rounded-2xl p-5 space-y-3">
        {loading && data.items.length === 0 ? (
          <SkeletonList rows={4} />
        ) : data.items.length === 0 ? (
          <p className="py-6 text-center text-sm text-slate-400">
            Tidak ada data warga yang cocok.
          </p>
        ) : (
          data.items.map((w) => {
            const verified = w.statusVerifikasi === "TERVERIFIKASI";
            return (
              <div
                key={w.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-emerald-500/20 bg-[#0b1913] p-4 sm:flex-row sm:items-center"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="text-sm font-bold text-slate-100">
                      {w.namaLengkap}
                    </h3>
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-bold ${
                        verified
                          ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                          : "border-amber-400/40 bg-amber-500/15 text-amber-300"
                      }`}
                    >
                      {verified ? (
                        <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3 w-3" aria-hidden="true" />
                      )}
                      {w.statusVerifikasi}
                    </span>
                    <span className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-bold text-slate-300">
                      {w.role}
                    </span>
                  </div>
                  <p className="font-mono text-xs text-slate-300">
                    NIK: {w.nik} • KK: {w.noKk}
                  </p>
                  <p className="text-xs text-slate-400">
                    {w.blokAlamat} • WA: {w.noWa} • Daftar: {w.tanggalDaftarLabel}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {isKetuaRt && (
                    <select
                      aria-label={`Ubah role ${w.namaLengkap}`}
                      value={w.role}
                      onChange={(e) =>
                        handleUpdateWarga(
                          w,
                          w.statusVerifikasi,
                          e.target.value as RoleWarga
                        )
                      }
                      className="min-h-[38px] rounded-lg border border-emerald-500/25 bg-[#07110d] px-2.5 text-xs font-semibold text-slate-100"
                    >
                      <option value="WARGA">WARGA</option>
                      <option value="BENDAHARA">BENDAHARA</option>
                      <option value="SEKRETARIS">SEKRETARIS</option>
                      <option value="KETUA_RT">KETUA_RT</option>
                    </select>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      handleUpdateWarga(
                        w,
                        verified ? "PENDING" : "TERVERIFIKASI"
                      )
                    }
                    className={`min-h-[38px] rounded-lg px-3 py-1.5 text-xs font-bold transition-colors cursor-pointer ${
                      verified
                        ? "border border-amber-400/30 bg-amber-500/10 text-amber-300 hover:bg-amber-500/20"
                        : "bg-emerald-500 text-slate-950 hover:bg-emerald-400"
                    }`}
                  >
                    {verified ? "Set Pending" : "Verifikasi Warga"}
                  </button>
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
              onClick={() => loadWarga(data.page + 1, true)}
              className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              {loading ? "Memuat..." : "Muat Warga Lainnya"}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
