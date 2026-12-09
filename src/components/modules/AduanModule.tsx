"use client";

import React, { useCallback, useState } from "react";
import {
  Camera,
  CheckCircle2,
  Clock,
  ExternalLink,
  MapPin,
  RefreshCw,
  Search,
  Send,
  ShieldAlert,
  Trash2,
} from "lucide-react";
import {
  createAduanAction,
  fetchAduanAction,
  updateStatusAduanAction,
} from "@/app/actions/aduan";
import type { SessionUser } from "@/lib/auth";
import type { AduanDTO, PaginatedResult } from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { SkeletonList } from "@/components/ui/Skeleton";

const KATEGORI_OPTIONS = [
  "Fasilitas & Lampu Jalan",
  "Kebersihan",
  "Keamanan",
  "Sosial",
] as const;

interface AduanModuleProps {
  currentUser: SessionUser | null;
  initialData: PaginatedResult<AduanDTO>;
  onOpenAuth: () => void;
}

async function compressImageFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file gambar."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar tidak valid."));
      img.onload = () => {
        const maxDim = 960;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas tidak didukung."));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const compressed = canvas.toDataURL("image/jpeg", 0.72);
        resolve(compressed);
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function AduanModule({
  currentUser,
  initialData,
  onOpenAuth,
}: AduanModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<AduanDTO>>(initialData);
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const [kategoriFilter, setKategoriFilter] = useState("ALL");
  const [statusFilter, setStatusFilter] = useState<
    "ALL" | "BARU" | "DIPROSES" | "SELESAI"
  >("ALL");

  // Form states
  const [kategori, setKategori] = useState<string>(KATEGORI_OPTIONS[0]);
  const [deskripsi, setDeskripsi] = useState("");
  const [patokanAlamat, setPatokanAlamat] = useState("");
  const [koordinatGps, setKoordinatGps] = useState("");
  const [fotoDataUrl, setFotoDataUrl] = useState<string | null>(null);
  const [anonim, setAnonim] = useState(false);
  const [gpsLoading, setGpsLoading] = useState(false);

  const isPengurus =
    currentUser?.role === "KETUA_RT" ||
    currentUser?.role === "SEKRETARIS" ||
    currentUser?.role === "BENDAHARA";

  const isVerified = currentUser?.statusVerifikasi === "TERVERIFIKASI";

  const loadAduan = useCallback(
    async (
      page: number,
      append = false,
      q = search,
      kat = kategoriFilter,
      st = statusFilter
    ) => {
      setLoading(true);
      try {
        const res = await fetchAduanAction({
          page,
          pageSize: 6,
          search: q,
          kategori: kat,
          status: st,
        });
        if (!res.ok) {
          showToast("Gagal Memuat Aduan", "error", res.error);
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
    [search, kategoriFilter, statusFilter, showToast]
  );

  function handleDetectGps() {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      showToast("GPS Tidak Tersedia", "error", "Browser Anda tidak mendukung geolokasi.");
      return;
    }
    setGpsLoading(true);
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const lat = pos.coords.latitude.toFixed(6);
        const lng = pos.coords.longitude.toFixed(6);
        setKoordinatGps(`${lat}, ${lng}`);
        setGpsLoading(false);
        showToast("Koordinat GPS Diperoleh", "success", `${lat}, ${lng}`);
      },
      () => {
        setGpsLoading(false);
        showToast(
          "Izin Lokasi Ditolak",
          "error",
          "Anda tetap dapat mengetik koordinat atau patokan alamat secara manual."
        );
      },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  }

  async function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressImageFile(file);
      setFotoDataUrl(compressed);
      showToast("Foto Dikompresi", "info", "Siap dilampirkan ke laporan aduan.");
    } catch (err) {
      showToast(
        "Gagal Memproses Foto",
        "error",
        err instanceof Error ? err.message : "Format gambar tidak didukung."
      );
    }
  }

  async function handleSubmitAduan(e: React.FormEvent) {
    e.preventDefault();
    if (!currentUser) {
      onOpenAuth();
      return;
    }
    setSubmitting(true);

    const optId = `opt-adu-${Date.now()}`;
    const optimisticRow: AduanDTO = {
      id: optId,
      nomorAduan: "ADU-MENGIRIM...",
      tanggalLaporLabel: "Baru saja",
      kategori,
      deskripsi,
      patokanAlamat,
      koordinatGps: koordinatGps || null,
      urlBuktiFoto: fotoDataUrl,
      pelapor: anonim ? "Anonim (Warga RT 03)" : currentUser.namaLengkap,
      statusAduan: "BARU",
    };

    setData((prev) => ({
      ...prev,
      total: prev.total + 1,
      items: [optimisticRow, ...prev.items],
    }));

    try {
      const res = await createAduanAction({
        kategori,
        deskripsi,
        patokanAlamat,
        koordinatGps: koordinatGps || null,
        urlBuktiFoto: fotoDataUrl,
        anonim,
      });

      if (!res.ok) {
        setData((prev) => ({
          ...prev,
          total: Math.max(0, prev.total - 1),
          items: prev.items.filter((i) => i.id !== optId),
        }));
        showToast("Gagal Mengirim Aduan", "error", res.error);
        return;
      }

      setData((prev) => ({
        ...prev,
        items: prev.items.map((i) => (i.id === optId ? res.data : i)),
      }));
      setDeskripsi("");
      setPatokanAlamat("");
      setKoordinatGps("");
      setFotoDataUrl(null);
      setAnonim(false);
      showToast("Aduan Terkirim", "success", res.message);
    } finally {
      setSubmitting(false);
    }
  }

  async function handleUpdateStatus(
    aduanId: string,
    statusAduan: "BARU" | "DIPROSES" | "SELESAI"
  ) {
    const res = await updateStatusAduanAction({ aduanId, statusAduan });
    if (!res.ok) {
      showToast("Gagal Update Status", "error", res.error);
      return;
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((i) => (i.id === aduanId ? res.data : i)),
    }));
    showToast("Status Diperbarui", "success", res.message);
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-3">
      {/* Form Aduan */}
      <div className="glass-card rounded-2xl p-5 lg:col-span-1">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
            <MapPin className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-50">
              Lapor Aduan Lingkungan
            </h2>
            <p className="text-xs text-slate-400">
              Kamera foto terkompresi + deteksi koordinat GPS
            </p>
          </div>
        </div>

        {!currentUser ? (
          <div className="mt-5 rounded-xl border border-emerald-500/20 bg-[#0b1913] p-4 text-center">
            <p className="text-xs text-slate-300">
              Masuk akun warga untuk mengirim laporan kendala fasilitas, kebersihan, atau keamanan.
            </p>
            <button
              type="button"
              onClick={onOpenAuth}
              className="mt-3 min-h-[42px] w-full rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              Masuk / Daftar Warga
            </button>
          </div>
        ) : !isVerified ? (
          <div className="mt-5 rounded-xl border border-amber-400/30 bg-amber-500/10 p-4 text-xs text-amber-200">
            <div className="flex items-center gap-2 font-bold">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              Akun Belum Diverifikasi
            </div>
            <p className="mt-1.5">
              Akun berstatus PENDING. Menunggu aktivasi oleh Ketua RT / Sekretaris.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmitAduan} className="mt-5 space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Kategori Aduan
              </label>
              <select
                value={kategori}
                onChange={(e) => setKategori(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              >
                {KATEGORI_OPTIONS.map((k) => (
                  <option key={k} value={k}>
                    {k}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Patokan Alamat / Lokasi
              </label>
              <input
                type="text"
                required
                minLength={3}
                value={patokanAlamat}
                onChange={(e) => setPatokanAlamat(e.target.value)}
                placeholder="Contoh: Pertigaan Pos Ronda Blok B2"
                className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Pin Koordinat GPS (Opsional)
              </label>
              <div className="mt-1.5 flex gap-2">
                <input
                  type="text"
                  value={koordinatGps}
                  onChange={(e) => setKoordinatGps(e.target.value)}
                  placeholder="-6.917464, 107.619123"
                  className="flex-1 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-xs font-mono text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
                />
                <button
                  type="button"
                  onClick={handleDetectGps}
                  disabled={gpsLoading}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  {gpsLoading ? "Mencari..." : "Deteksi GPS"}
                </button>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Deskripsi Kejadian
              </label>
              <textarea
                rows={3}
                required
                minLength={10}
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
                placeholder="Jelaskan detail kondisi di lapangan..."
                className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Bukti Foto Kamera / Galeri (Otomatis Terkompresi)
              </label>
              <label className="mt-1.5 flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-emerald-500/35 bg-[#07110d] px-3 py-2.5 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/10">
                <Camera className="h-4 w-4" aria-hidden="true" />
                {fotoDataUrl ? "Ganti Foto Bukti" : "Ambil / Pilih Foto Bukti"}
                <input
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>

              {fotoDataUrl && (
                <div className="relative mt-2 overflow-hidden rounded-lg border border-emerald-500/25">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={fotoDataUrl}
                    alt="Pratinjau foto aduan"
                    className="h-36 w-full object-cover"
                  />
                  <button
                    type="button"
                    onClick={() => setFotoDataUrl(null)}
                    aria-label="Hapus foto"
                    className="absolute right-2 top-2 rounded-lg bg-black/70 p-1.5 text-rose-300 hover:bg-black cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              )}
            </div>

            <label className="flex cursor-pointer items-center gap-2.5 rounded-lg border border-emerald-500/15 bg-[#07110d] px-3 py-2.5 text-xs text-slate-200">
              <input
                type="checkbox"
                checked={anonim}
                onChange={(e) => setAnonim(e.target.checked)}
                className="h-4 w-4 accent-emerald-500"
              />
              Sembunyikan identitas saya (Laporkan sebagai Anonim)
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 transition-all hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              <Send className="h-4 w-4" aria-hidden="true" />
              {submitting ? "Mengirim Laporan..." : "Kirim Laporan Aduan"}
            </button>
          </form>
        )}
      </div>

      {/* Daftar Aduan */}
      <div className="glass-card rounded-2xl p-5 lg:col-span-2">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-heading text-lg font-bold text-slate-50">
              Monitoring Aduan Warga
            </h2>
            <p className="text-xs text-slate-400">
              Total {data.total} laporan masuk • Transparan & terpantau oleh warga
            </p>
          </div>
          <button
            type="button"
            onClick={() => loadAduan(1, false)}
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
            loadAduan(1, false, search, kategoriFilter, statusFilter);
          }}
          className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-4"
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
              placeholder="Cari nomor aduan, lokasi, atau deskripsi..."
              className="min-h-[42px] w-full rounded-lg border border-emerald-500/20 bg-[#07110d] pl-9 pr-3 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
          <select
            value={kategoriFilter}
            onChange={(e) => {
              const next = e.target.value;
              setKategoriFilter(next);
              loadAduan(1, false, search, next, statusFilter);
            }}
            className="min-h-[42px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
          >
            <option value="ALL">Semua Kategori</option>
            {KATEGORI_OPTIONS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <select
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value as "ALL" | "BARU" | "DIPROSES" | "SELESAI";
              setStatusFilter(next);
              loadAduan(1, false, search, kategoriFilter, next);
            }}
            className="min-h-[42px] rounded-lg border border-emerald-500/20 bg-[#07110d] px-3 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
          >
            <option value="ALL">Semua Status</option>
            <option value="BARU">Baru</option>
            <option value="DIPROSES">Diproses</option>
            <option value="SELESAI">Selesai</option>
          </select>
        </form>

        <div className="mt-4 space-y-3">
          {loading && data.items.length === 0 ? (
            <SkeletonList rows={3} />
          ) : data.items.length === 0 ? (
            <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-6 text-center text-sm text-slate-400">
              Belum ada aduan lingkungan pada filter ini.
            </div>
          ) : (
            data.items.map((item) => {
              const badgeStyle =
                item.statusAduan === "SELESAI"
                  ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
                  : item.statusAduan === "DIPROSES"
                    ? "border-amber-400/40 bg-amber-500/15 text-amber-300"
                    : "border-rose-400/40 bg-rose-500/15 text-rose-300";

              return (
                <div
                  key={item.id}
                  className="rounded-xl border border-emerald-500/20 bg-[#0b1913]/90 p-4"
                >
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-emerald-300">
                          {item.nomorAduan}
                        </span>
                        <span className="rounded-md bg-white/5 px-2 py-0.5 text-[11px] font-medium text-slate-300">
                          {item.kategori}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-slate-400">
                        Pelapor: <span className="text-slate-200">{item.pelapor}</span> •{" "}
                        {item.tanggalLaporLabel}
                      </p>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-bold ${badgeStyle}`}
                    >
                      {item.statusAduan === "SELESAI" ? (
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                      ) : (
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      )}
                      {item.statusAduan}
                    </span>
                  </div>

                  <p className="mt-2.5 text-sm leading-relaxed text-slate-200">
                    {item.deskripsi}
                  </p>

                  <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 text-slate-300">
                      <MapPin className="h-3.5 w-3.5 text-emerald-400" aria-hidden="true" />
                      {item.patokanAlamat}
                    </span>
                    {item.koordinatGps && (
                      <a
                        href={`https://www.google.com/maps?q=${encodeURIComponent(item.koordinatGps)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-300 hover:underline"
                      >
                        Peta GPS ({item.koordinatGps})
                        <ExternalLink className="h-3 w-3" aria-hidden="true" />
                      </a>
                    )}
                  </div>

                  {item.urlBuktiFoto && (
                    <div className="mt-3 overflow-hidden rounded-lg border border-emerald-500/20">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={item.urlBuktiFoto}
                        alt={`Bukti ${item.nomorAduan}`}
                        className="max-h-56 w-full object-cover"
                      />
                    </div>
                  )}

                  {isPengurus && !item.id.startsWith("opt-") && (
                    <div className="mt-3 flex flex-wrap items-center justify-end gap-2 border-t border-emerald-500/10 pt-3">
                      <span className="mr-auto text-[11px] text-slate-400">
                        Tindak lanjut pengurus:
                      </span>
                      {(["BARU", "DIPROSES", "SELESAI"] as const).map((st) => (
                        <button
                          key={st}
                          type="button"
                          disabled={item.statusAduan === st}
                          onClick={() => handleUpdateStatus(item.id, st)}
                          className={`min-h-[34px] rounded-lg px-2.5 text-[11px] font-bold transition-colors cursor-pointer ${
                            item.statusAduan === st
                              ? "bg-emerald-500 text-slate-950"
                              : "border border-emerald-500/20 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {st}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              );
            })
          )}

          {data.hasMore && (
            <div className="pt-2 text-center">
              <button
                type="button"
                disabled={loading}
                onClick={() => loadAduan(data.page + 1, true)}
                className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
              >
                {loading ? "Memuat..." : "Muat Aduan Lainnya"}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
