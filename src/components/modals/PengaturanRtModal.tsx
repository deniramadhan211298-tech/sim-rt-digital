"use client";

import React, { useState } from "react";
import { ImagePlus, RotateCcw, Settings2, ShieldCheck, X } from "lucide-react";
import { updatePengaturanAction } from "@/app/actions/pengaturan";
import type { PengaturanLingkunganDTO } from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { BendaharaSealSvg } from "@/components/ui/BendaharaSealSvg";
import { RtStampSvg } from "@/components/ui/RtStampSvg";

interface PengaturanRtModalProps {
  open: boolean;
  pengaturan: PengaturanLingkunganDTO;
  onClose: () => void;
  onSaved: (updated: PengaturanLingkunganDTO) => void;
}

async function compressLogoFile(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Gagal membaca file logo."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Format gambar logo tidak valid."));
      img.onload = () => {
        const maxDim = 180;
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
        ctx.clearRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);
        // Gunakan PNG agar latar belakang transparan logo RT tetap terjaga
        resolve(canvas.toDataURL("image/png"));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

export function PengaturanRtModal({
  open,
  pengaturan,
  onClose,
  onSaved,
}: PengaturanRtModalProps) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  const [namaRtRw, setNamaRtRw] = useState(pengaturan.namaRtRw);
  const [namaKampungKelurahan, setNamaKampungKelurahan] = useState(
    pengaturan.namaKampungKelurahan
  );
  const [namaKecamatan, setNamaKecamatan] = useState(pengaturan.namaKecamatan);
  const [namaKabupatenKota, setNamaKabupatenKota] = useState(
    pengaturan.namaKabupatenKota
  );
  const [tempatTandaTangan, setTempatTandaTangan] = useState(
    pengaturan.tempatTandaTangan
  );
  const [alamatSekretariat, setAlamatSekretariat] = useState(
    pengaturan.alamatSekretariat
  );
  const [namaKetuaRt, setNamaKetuaRt] = useState(pengaturan.namaKetuaRt);
  const [namaBendahara, setNamaBendahara] = useState(pengaturan.namaBendahara);
  const [logoDataUrl, setLogoDataUrl] = useState<string | null>(
    pengaturan.logoDataUrl
  );
  const [stempelAtas, setStempelAtas] = useState(pengaturan.stempelAtas);
  const [stempelBawah, setStempelBawah] = useState(pengaturan.stempelBawah);
  const [stempelBendaharaAtas, setStempelBendaharaAtas] = useState(
    pengaturan.stempelBendaharaAtas
  );
  const [stempelBendaharaTengah, setStempelBendaharaTengah] = useState(
    pengaturan.stempelBendaharaTengah
  );
  const [stempelBendaharaBawah, setStempelBendaharaBawah] = useState(
    pengaturan.stempelBendaharaBawah
  );

  if (!open) return null;

  async function handleUploadLogo(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const compressed = await compressLogoFile(file);
      setLogoDataUrl(compressed);
      showToast("Logo RT Siap", "info", "Klik Simpan Pengaturan untuk menerapkan.");
    } catch (err) {
      showToast(
        "Gagal Memuat Logo",
        "error",
        err instanceof Error ? err.message : "Format gambar tidak valid."
      );
    }
  }

  function handleSyncStampText() {
    setStempelAtas(`PENGURUS ${namaRtRw.toUpperCase()}`);
    setStempelBawah(namaKampungKelurahan.toUpperCase());
    setStempelBendaharaAtas(`BENDAHARA • ${namaRtRw.toUpperCase()}`);
  }

  function handleSyncTempatFromKecamatan() {
    const cleaned = namaKecamatan.replace(/^kecamatan\s+/i, "").trim();
    if (cleaned) {
      setTempatTandaTangan(cleaned);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updatePengaturanAction({
        namaRtRw,
        namaKampungKelurahan,
        namaKecamatan,
        namaKabupatenKota,
        tempatTandaTangan,
        alamatSekretariat,
        namaKetuaRt,
        namaBendahara,
        logoDataUrl,
        stempelAtas,
        stempelBawah,
        stempelBendaharaAtas,
        stempelBendaharaTengah,
        stempelBendaharaBawah,
      });

      if (!res.ok) {
        showToast("Gagal Menyimpan Pengaturan", "error", res.error);
        return;
      }

      showToast("Pengaturan RT Disimpan", "success", res.message);
      onSaved(res.data);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-[75] flex items-start justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="pengaturan-rt-title"
    >
      <div className="my-auto w-full max-w-2xl rounded-2xl border border-emerald-500/25 bg-[#0c1d16] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-emerald-500/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Settings2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="pengaturan-rt-title"
                className="font-heading text-lg font-bold text-slate-50"
              >
                Pengaturan Identitas, Logo & Stempel RT
              </h2>
              <p className="text-xs text-slate-400">
                Khusus Ketua RT • Berlaku untuk Navbar, Kop Surat, Laporan Kas, dan Stempel TTE
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup pengaturan"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          {/* Logo & Stempel Preview */}
          <div className="grid grid-cols-1 gap-4 rounded-xl border border-emerald-500/20 bg-[#07110d] p-4 sm:grid-cols-2">
            <div>
              <p className="text-xs font-bold text-slate-200">
                Logo Pojok Kiri Atas & Kop Surat
              </p>
              <div className="mt-2.5 flex items-center gap-3">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-400">
                  {logoDataUrl ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={logoDataUrl}
                      alt="Pratinjau Logo RT"
                      className="h-full w-full object-contain p-1"
                    />
                  ) : (
                    <ShieldCheck className="h-7 w-7" aria-hidden="true" />
                  )}
                </div>

                <div className="flex flex-wrap gap-2">
                  <label className="inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-3 text-xs font-bold text-emerald-300 hover:bg-emerald-500/25">
                    <ImagePlus className="h-3.5 w-3.5" aria-hidden="true" />
                    Ganti Logo
                    <input
                      type="file"
                      accept="image/*"
                      onChange={handleUploadLogo}
                      className="hidden"
                    />
                  </label>
                  {logoDataUrl && (
                    <button
                      type="button"
                      onClick={() => setLogoDataUrl(null)}
                      className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-500/30 bg-white/5 px-2.5 text-xs font-semibold text-slate-300 hover:bg-white/10 cursor-pointer"
                    >
                      <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                      Default Perisai
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 border-t border-emerald-500/15 pt-3 sm:border-l sm:border-t-0 sm:pl-4 sm:pt-0">
              <div>
                <p className="text-xs font-bold text-slate-200">
                  Pratinjau Stempel TTE
                </p>
                <p className="mt-1 text-[11px] text-slate-400">
                  Otomatis tampil di surat terbit &amp; laporan kas.
                </p>
              </div>
              <div className="shrink-0 rounded-lg bg-white p-1.5">
                <RtStampSvg
                  topText={stempelAtas}
                  bottomText={stempelBawah}
                  className="h-20 w-20"
                />
              </div>
            </div>
          </div>

          {/* Identitas Daerah */}
          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Nama RT / RW
              </label>
              <input
                type="text"
                required
                value={namaRtRw}
                onChange={(e) => setNamaRtRw(e.target.value)}
                placeholder="Contoh: RT 05 / RW 02"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Desa / Kelurahan / Kampung
              </label>
              <input
                type="text"
                required
                value={namaKampungKelurahan}
                onChange={(e) => setNamaKampungKelurahan(e.target.value)}
                placeholder="Contoh: Kelurahan Pabuaran"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Kecamatan
              </label>
              <input
                type="text"
                required
                value={namaKecamatan}
                onChange={(e) => setNamaKecamatan(e.target.value)}
                placeholder="Contoh: Kecamatan Cibinong"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Kabupaten / Kota
              </label>
              <input
                type="text"
                required
                value={namaKabupatenKota}
                onChange={(e) => setNamaKabupatenKota(e.target.value)}
                placeholder="Contoh: Kabupaten Bogor"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between gap-2">
                <label className="block text-xs font-semibold text-slate-300">
                  Tempat / Kota Tanggal Surat
                </label>
                <button
                  type="button"
                  onClick={handleSyncTempatFromKecamatan}
                  className="text-[11px] font-semibold text-emerald-300 hover:underline cursor-pointer"
                >
                  Ambil dari Kecamatan
                </button>
              </div>
              <input
                type="text"
                required
                value={tempatTandaTangan}
                onChange={(e) => setTempatTandaTangan(e.target.value)}
                placeholder="Contoh: Cibinong"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Alamat Sekretariat (Info Internal)
              </label>
              <input
                type="text"
                required
                value={alamatSekretariat}
                onChange={(e) => setAlamatSekretariat(e.target.value)}
                placeholder="Contoh: Jl. Melati Blok C No. 10"
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          <div className="hidden" />

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Nama Ketua RT Resmi
              </label>
              <input
                type="text"
                required
                value={namaKetuaRt}
                onChange={(e) => setNamaKetuaRt(e.target.value)}
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-300">
                Nama Bendahara Resmi
              </label>
              <input
                type="text"
                required
                value={namaBendahara}
                onChange={(e) => setNamaBendahara(e.target.value)}
                className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
              />
            </div>
          </div>

          {/* Kustomisasi Teks Stempel */}
          <div className="space-y-2.5 rounded-xl border border-emerald-500/15 bg-[#07110d]/70 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs font-bold text-slate-200">
                Kustomisasi Teks Stempel Melingkar
              </p>
              <button
                type="button"
                onClick={handleSyncStampText}
                className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
              >
                Samakan dengan RT/RW &amp; Daerah di Atas
              </button>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Teks Stempel Atas
                </label>
                <input
                  type="text"
                  required
                  maxLength={45}
                  value={stempelAtas}
                  onChange={(e) => setStempelAtas(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#0b1913] px-3 py-2 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300">
                  Teks Stempel Bawah
                </label>
                <input
                  type="text"
                  required
                  maxLength={45}
                  value={stempelBawah}
                  onChange={(e) => setStempelBawah(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#0b1913] px-3 py-2 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                />
              </div>
            </div>

            {/* Kustomisasi Teks Stempel Bendahara */}
            <div className="mt-3 border-t border-emerald-500/15 pt-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold text-slate-200">
                  Kustomisasi Teks Stempel Bendahara (Laporan Kas)
                </p>
                <div className="rounded-md bg-white px-2 py-1">
                  <BendaharaSealSvg
                    topText={stempelBendaharaAtas}
                    middleText={stempelBendaharaTengah}
                    bottomText={stempelBendaharaBawah}
                    namaRtRw={namaRtRw}
                    className="h-10"
                  />
                </div>
              </div>

              <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Baris Atas
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={45}
                    value={stempelBendaharaAtas}
                    onChange={(e) => setStempelBendaharaAtas(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#0b1913] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Baris Tengah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={30}
                    value={stempelBendaharaTengah}
                    onChange={(e) => setStempelBendaharaTengah(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#0b1913] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-semibold text-slate-300">
                    Baris Bawah
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={45}
                    value={stempelBendaharaBawah}
                    onChange={(e) => setStempelBendaharaBawah(e.target.value)}
                    className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#0b1913] px-2.5 py-2 text-xs text-slate-100 focus:border-emerald-400 focus:outline-none"
                  />
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 border-t border-emerald-500/15 pt-4">
            <button
              type="button"
              onClick={onClose}
              disabled={saving}
              className="min-h-[42px] rounded-lg border border-emerald-500/20 bg-white/5 px-4 text-xs font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={saving}
              className="min-h-[42px] rounded-lg bg-emerald-500 px-5 text-xs font-bold text-slate-950 hover:bg-emerald-400 disabled:opacity-50 cursor-pointer"
            >
              {saving ? "Menyimpan..." : "Simpan Pengaturan RT"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
