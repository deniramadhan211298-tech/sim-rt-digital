"use client";

import React, { useCallback, useState } from "react";
import {
  MessageCircle,
  PackageCheck,
  PlusCircle,
  RefreshCw,
  Search,
  Store,
  Trash2,
  Wrench,
  X,
} from "lucide-react";
import {
  createUmkmInventarisAction,
  deleteUmkmInventarisAction,
  fetchUmkmInventarisAction,
  kembalikanInventarisAction,
  pinjamInventarisAction,
} from "@/app/actions/umkm-inventaris";
import { formatWhatsAppUrl } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import type {
  PaginatedResult,
  PengaturanLingkunganDTO,
  UmkmInventarisDTO,
} from "@/types/sim";
import type { TipeUmkmInventaris } from "@/generated/prisma/enums";
import { useToast } from "@/components/ui/ToastProvider";
import { ConfirmModal } from "@/components/ui/ConfirmModal";
import { SkeletonList } from "@/components/ui/Skeleton";

interface UmkmInventarisModuleProps {
  currentUser: SessionUser | null;
  initialData: PaginatedResult<UmkmInventarisDTO>;
  pengaturan: PengaturanLingkunganDTO;
  onOpenAuth: () => void;
}

export function UmkmInventarisModule({
  currentUser,
  initialData,
  pengaturan,
  onOpenAuth,
}: UmkmInventarisModuleProps) {
  const { showToast } = useToast();
  const [data, setData] = useState<PaginatedResult<UmkmInventarisDTO>>(initialData);
  const [loading, setLoading] = useState(false);

  const [tipeFilter, setTipeFilter] = useState<TipeUmkmInventaris | "ALL">("ALL");
  const [search, setSearch] = useState("");

  // Modal Tambah
  const [addOpen, setAddOpen] = useState(false);
  const [addTipe, setAddTipe] = useState<TipeUmkmInventaris>("UMKM");
  const [addNama, setAddNama] = useState("");
  const [addKategori, setAddKategori] = useState("");
  const [addDeskripsi, setAddDeskripsi] = useState("");
  const [addWa, setAddWa] = useState("");
  const [addStok, setAddStok] = useState("1");
  const [savingAdd, setSavingAdd] = useState(false);

  // Modal Pinjam
  const [pinjamTarget, setPinjamTarget] = useState<UmkmInventarisDTO | null>(null);
  const [jumlahPinjam, setJumlahPinjam] = useState("1");
  const [keperluanPinjam, setKeperluanPinjam] = useState("");
  const [savingPinjam, setSavingPinjam] = useState(false);

  // Modal Hapus (Ketua RT & Sekretaris)
  const [deleteTarget, setDeleteTarget] = useState<UmkmInventarisDTO | null>(null);
  const [deleting, setDeleting] = useState(false);

  const isPengurusInventaris =
    currentUser?.role === "SEKRETARIS" || currentUser?.role === "KETUA_RT";
  const isVerified = currentUser?.statusVerifikasi === "TERVERIFIKASI";

  const loadItems = useCallback(
    async (
      page = 1,
      append = false,
      tipe = tipeFilter,
      q = search
    ) => {
      setLoading(true);
      try {
        const res = await fetchUmkmInventarisAction({
          page,
          pageSize: 9,
          tipeData: tipe,
          search: q,
        });
        if (!res.ok) {
          showToast("Gagal Memuat Katalog", "error", res.error);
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
    [tipeFilter, search, showToast]
  );

  async function handleAddSubmit(e: React.FormEvent) {
    e.preventDefault();
    const stokNum = Math.max(0, Number.parseInt(addStok || "1", 10));
    setSavingAdd(true);
    try {
      const res = await createUmkmInventarisAction({
        tipeData: addTipe,
        namaItem: addNama,
        kategoriPemilik: addKategori,
        deskripsi: addDeskripsi,
        kontakWa: addWa,
        stokTotal: stokNum,
        stokTersedia: stokNum,
      });
      if (!res.ok) {
        showToast("Gagal Menambah Item", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        total: prev.total + 1,
        items: [res.data, ...prev.items],
      }));
      setAddOpen(false);
      setAddNama("");
      setAddKategori("");
      setAddDeskripsi("");
      setAddWa("");
      setAddStok("1");
      showToast("Berhasil Ditambahkan", "success", res.message);
    } finally {
      setSavingAdd(false);
    }
  }

  async function handlePinjamSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!pinjamTarget) return;
    const qty = Number.parseInt(jumlahPinjam, 10);
    if (!Number.isFinite(qty) || qty < 1) {
      showToast("Jumlah Tidak Valid", "error", "Minimal pinjam 1 unit.");
      return;
    }

    setSavingPinjam(true);
    try {
      const res = await pinjamInventarisAction({
        itemId: pinjamTarget.id,
        jumlahPinjam: qty,
        keperluan: keperluanPinjam,
      });
      if (!res.ok) {
        showToast("Peminjaman Gagal", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        items: prev.items.map((item) =>
          item.id === pinjamTarget.id ? res.data : item
        ),
      }));
      showToast("Peminjaman Tercatat", "success", res.message);
      setPinjamTarget(null);
      setJumlahPinjam("1");
      setKeperluanPinjam("");
    } finally {
      setSavingPinjam(false);
    }
  }

  async function handleReturnOne(item: UmkmInventarisDTO) {
    const res = await kembalikanInventarisAction({
      itemId: item.id,
      jumlahKembali: 1,
    });
    if (!res.ok) {
      showToast("Gagal Update Stok", "error", res.error);
      return;
    }
    setData((prev) => ({
      ...prev,
      items: prev.items.map((x) => (x.id === item.id ? res.data : x)),
    }));
    showToast("Pengembalian Dicatat", "success", res.message);
  }

  async function confirmDeleteItem() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await deleteUmkmInventarisAction({ itemId: deleteTarget.id });
      if (!res.ok) {
        showToast("Gagal Menghapus Item", "error", res.error);
        return;
      }
      setData((prev) => ({
        ...prev,
        total: Math.max(0, prev.total - 1),
        items: prev.items.filter((x) => x.id !== deleteTarget.id),
      }));
      showToast("Data Dihapus", "success", res.message);
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="glass-card rounded-2xl p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Store className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-heading text-xl font-bold text-slate-50">
                Direktori UMKM Warga & Inventaris RT/RW
              </h2>
              <p className="text-xs text-slate-400">
                Pesan produk usaha warga via WhatsApp atau ajukan pinjam aset tenda/kursi RT
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => loadItems(1, false)}
              disabled={loading}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/25 bg-white/5 px-3 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              <RefreshCw
                className={`h-3.5 w-3.5 ${loading ? "animate-spin" : ""}`}
                aria-hidden="true"
              />
              Refresh
            </button>
            {isVerified && (
              <button
                type="button"
                onClick={() => {
                  setAddTipe(isPengurusInventaris ? "INVENTARIS" : "UMKM");
                  setAddWa(currentUser?.noWa ?? "");
                  setAddOpen(true);
                }}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-500 px-3.5 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" aria-hidden="true" />
                {isPengurusInventaris ? "Tambah UMKM / Aset" : "Daftarkan UMKM Saya"}
              </button>
            )}
          </div>
        </div>

        {/* Filter Tabs + Search */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            loadItems(1, false, tipeFilter, search);
          }}
          className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
        >
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                { id: "ALL", label: "Semua" },
                { id: "UMKM", label: "UMKM Warga" },
                { id: "INVENTARIS", label: "Inventaris RT/RW" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => {
                  setTipeFilter(t.id);
                  loadItems(1, false, t.id, search);
                }}
                className={`min-h-[38px] rounded-lg px-3.5 text-xs font-bold transition-colors cursor-pointer ${
                  tipeFilter === t.id
                    ? "bg-emerald-500 text-slate-950"
                    : "border border-emerald-500/20 bg-[#0b1913] text-slate-300 hover:bg-white/5"
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>

          <div className="relative w-full sm:max-w-xs">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari usaha, tenda, kursi..."
              className="min-h-[40px] w-full rounded-lg border border-emerald-500/20 bg-[#07110d] pl-9 pr-3 text-xs text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>
        </form>
      </div>

      {loading && data.items.length === 0 ? (
        <SkeletonList rows={3} />
      ) : data.items.length === 0 ? (
        <div className="glass-card rounded-2xl p-8 text-center text-sm text-slate-400">
          Belum ada item UMKM atau Inventaris yang cocok dengan pencarian Anda.
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {data.items.map((item) => {
            const isUmkm = item.tipeData === "UMKM";
            return (
              <article
                key={item.id}
                className="glass-card glass-card-interactive flex flex-col justify-between rounded-2xl p-5"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                        isUmkm
                          ? "border-sky-400/35 bg-sky-500/15 text-sky-300"
                          : "border-emerald-400/35 bg-emerald-500/15 text-emerald-300"
                      }`}
                    >
                      {isUmkm ? (
                        <Store className="h-3 w-3" aria-hidden="true" />
                      ) : (
                        <Wrench className="h-3 w-3" aria-hidden="true" />
                      )}
                      {isUmkm ? "UMKM Warga" : "Inventaris RT"}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {!isUmkm && (
                        <span
                          className={`rounded-md px-2 py-0.5 font-mono text-[11px] font-bold tabular-nums ${
                            item.stokTersedia > 0
                              ? "bg-emerald-500/15 text-emerald-300"
                              : "bg-rose-500/15 text-rose-300"
                          }`}
                        >
                          Tersedia: {item.stokTersedia}/{item.stokTotal}
                        </span>
                      )}

                      {isPengurusInventaris && (
                        <button
                          type="button"
                          onClick={() => setDeleteTarget(item)}
                          aria-label={`Hapus ${item.namaItem}`}
                          title="Hapus dari katalog"
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-rose-500/25 bg-rose-500/10 text-rose-300 transition-colors hover:bg-rose-500/20 cursor-pointer"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </div>

                  <h3 className="mt-3 font-heading text-base font-bold text-slate-50">
                    {item.namaItem}
                  </h3>
                  <p className="mt-0.5 text-xs font-medium text-emerald-300/90">
                    {item.kategoriPemilik}
                  </p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-300">
                    {item.deskripsi}
                  </p>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-emerald-500/15 pt-3.5">
                  <a
                    href={formatWhatsAppUrl(
                      item.kontakWa,
                      `Halo, saya warga ${pengaturan.namaRtRw} ingin bertanya terkait ${item.namaItem}.`
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-emerald-400/30 bg-emerald-500/10 px-3 py-2 text-xs font-bold text-emerald-300 hover:bg-emerald-500/20"
                  >
                    <MessageCircle className="h-4 w-4" aria-hidden="true" />
                    Hubungi WA
                  </a>

                  {!isUmkm && (
                    <button
                      type="button"
                      disabled={item.stokTersedia <= 0}
                      onClick={() => {
                        if (!currentUser) {
                          onOpenAuth();
                          return;
                        }
                        if (!isVerified) {
                          showToast(
                            "Akun Belum Terverifikasi",
                            "error",
                            "Tunggu verifikasi pengurus untuk meminjam inventaris."
                          );
                          return;
                        }
                        setPinjamTarget(item);
                      }}
                      className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-500 px-3 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-40 cursor-pointer"
                    >
                      <PackageCheck className="h-4 w-4" aria-hidden="true" />
                      Ajukan Pinjam
                    </button>
                  )}

                  {!isUmkm &&
                    isPengurusInventaris &&
                    item.stokTersedia < item.stokTotal && (
                      <button
                        type="button"
                        onClick={() => handleReturnOne(item)}
                        className="min-h-[38px] w-full rounded-lg border border-emerald-500/20 bg-white/5 px-3 text-[11px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                      >
                        + Catat Kembali 1 Unit
                      </button>
                    )}
                </div>
              </article>
            );
          })}
        </div>
      )}

      {data.hasMore && (
        <div className="text-center">
          <button
            type="button"
            disabled={loading}
            onClick={() => loadItems(data.page + 1, true)}
            className="min-h-[42px] rounded-lg border border-emerald-500/25 bg-white/5 px-5 py-2 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
          >
            {loading ? "Memuat..." : "Muat Item Lainnya"}
          </button>
        </div>
      )}

      {/* Modal Tambah UMKM / Inventaris */}
      {addOpen && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/25 bg-[#0c1d16] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Tambah Data Katalog
              </h3>
              <button
                type="button"
                onClick={() => setAddOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <form onSubmit={handleAddSubmit} className="mt-4 space-y-3">
              {isPengurusInventaris && (
                <div>
                  <label className="block text-xs font-semibold text-slate-300">
                    Tipe Katalog
                  </label>
                  <select
                    value={addTipe}
                    onChange={(e) => setAddTipe(e.target.value as TipeUmkmInventaris)}
                    className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                  >
                    <option value="UMKM">UMKM Warga</option>
                    <option value="INVENTARIS">Inventaris RT/RW</option>
                  </select>
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Nama Usaha / Aset
                </label>
                <input
                  type="text"
                  required
                  value={addNama}
                  onChange={(e) => setAddNama(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Kategori & Pemilik / Lokasi
                </label>
                <input
                  type="text"
                  required
                  value={addKategori}
                  onChange={(e) => setAddKategori(e.target.value)}
                  placeholder="Contoh: Kuliner • Ibu Ani (Blok A1/09)"
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Deskripsi Layanan / Spesifikasi
                </label>
                <textarea
                  rows={3}
                  required
                  value={addDeskripsi}
                  onChange={(e) => setAddDeskripsi(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Kontak WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={addWa}
                    onChange={(e) => setAddWa(e.target.value)}
                    placeholder="081234567890"
                    className="mt-1 box-border min-h-[42px] w-full min-w-0 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                  />
                </div>
                <div className="min-w-0">
                  <label className="block text-xs font-semibold text-slate-300">
                    Jumlah Stok
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={addStok}
                    onChange={(e) => setAddStok(e.target.value)}
                    className="mt-1 box-border min-h-[42px] w-full min-w-0 rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={savingAdd}
                className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                {savingAdd ? "Menyimpan..." : "Simpan ke Katalog"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Modal Ajukan Pinjam Inventaris */}
      {pinjamTarget && (
        <div
          className="fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
          role="dialog"
          aria-modal="true"
        >
          <div className="w-full max-w-md rounded-2xl border border-emerald-500/25 bg-[#0c1d16] p-6 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-lg font-bold text-slate-50">
                Ajukan Pinjam Inventaris
              </h3>
              <button
                type="button"
                onClick={() => setPinjamTarget(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-1 text-xs text-emerald-300">
              {pinjamTarget.namaItem} (Tersedia: {pinjamTarget.stokTersedia} unit)
            </p>

            <form onSubmit={handlePinjamSubmit} className="mt-4 space-y-3">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Jumlah Unit Dipinjam
                </label>
                <input
                  type="number"
                  min={1}
                  max={pinjamTarget.stokTersedia}
                  required
                  value={jumlahPinjam}
                  onChange={(e) => setJumlahPinjam(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Keperluan & Tanggal Pemakaian
                </label>
                <textarea
                  rows={3}
                  required
                  value={keperluanPinjam}
                  onChange={(e) => setKeperluanPinjam(e.target.value)}
                  placeholder="Contoh: Acara pengajian keluarga hari Minggu..."
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2 text-sm text-slate-100"
                />
              </div>

              <button
                type="submit"
                disabled={savingPinjam}
                className="min-h-[44px] w-full rounded-lg bg-emerald-500 px-4 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
              >
                {savingPinjam ? "Memproses..." : "Konfirmasi Pinjam Aset"}
              </button>
            </form>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title={`Hapus ${deleteTarget?.tipeData === "UMKM" ? "UMKM" : "Inventaris"} Ini?`}
        message={`Anda yakin ingin menghapus "${deleteTarget?.namaItem ?? ""}" dari daftar katalog lingkungan? Tindakan ini tidak dapat dibatalkan.`}
        confirmLabel="Ya, Hapus Permanen"
        variant="danger"
        loading={deleting}
        onConfirm={confirmDeleteItem}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
}
