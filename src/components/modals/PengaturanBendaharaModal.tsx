"use client";

import React, { useState } from "react";
import { Stamp, X } from "lucide-react";
import { updateStempelBendaharaAction } from "@/app/actions/pengaturan";
import type { PengaturanLingkunganDTO } from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { BendaharaSealSvg } from "@/components/ui/BendaharaSealSvg";

interface PengaturanBendaharaModalProps {
  open: boolean;
  pengaturan: PengaturanLingkunganDTO;
  onClose: () => void;
  onSaved: (updated: PengaturanLingkunganDTO) => void;
}

export function PengaturanBendaharaModal({
  open,
  pengaturan,
  onClose,
  onSaved,
}: PengaturanBendaharaModalProps) {
  const { showToast } = useToast();
  const [saving, setSaving] = useState(false);

  const [stempelAtas, setStempelAtas] = useState(pengaturan.stempelBendaharaAtas);
  const [stempelTengah, setStempelTengah] = useState(
    pengaturan.stempelBendaharaTengah
  );
  const [stempelBawah, setStempelBawah] = useState(
    pengaturan.stempelBendaharaBawah
  );

  if (!open) return null;

  function handleResetDefault() {
    setStempelAtas(`BENDAHARA • ${pengaturan.namaRtRw}`.toUpperCase());
    setStempelTengah("SAH • TTE KAS");
    setStempelBawah("TERVERIFIKASI SISTEM");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateStempelBendaharaAction({
        stempelBendaharaAtas: stempelAtas,
        stempelBendaharaTengah: stempelTengah,
        stempelBendaharaBawah: stempelBawah,
      });

      if (!res.ok) {
        showToast("Gagal Menyimpan Stempel", "error", res.error);
        return;
      }

      showToast("Stempel Bendahara Disimpan", "success", res.message);
      onSaved(res.data);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-[75] flex items-center justify-center overflow-y-auto bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="stempel-bendahara-title"
    >
      <div className="my-auto w-full max-w-lg rounded-2xl border border-amber-400/30 bg-[#0c1d16] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-emerald-500/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-300">
              <Stamp className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="stempel-bendahara-title"
                className="font-heading text-lg font-bold text-slate-50"
              >
                Kustomisasi Stempel TTE Bendahara
              </h2>
              <p className="text-xs text-slate-400">
                Tampil di kolom pengesahan Laporan Kas Bulanan ({pengaturan.namaRtRw})
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal stempel Bendahara"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          {/* Pratinjau Stempel di Atas Kertas Putih */}
          <div className="flex flex-col items-center justify-center rounded-xl border border-emerald-500/20 bg-white p-4">
            <BendaharaSealSvg
              topText={stempelAtas}
              middleText={stempelTengah}
              bottomText={stempelBawah}
              namaRtRw={pengaturan.namaRtRw}
              className="-rotate-2"
            />
            <p className="mt-2 text-[11px] font-medium text-slate-500">
              Pratinjau Segel TTE Bendahara pada Laporan Kas
            </p>
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              onClick={handleResetDefault}
              className="rounded-md border border-emerald-400/30 bg-emerald-500/10 px-2.5 py-1 text-[11px] font-semibold text-emerald-300 hover:bg-emerald-500/20 cursor-pointer"
            >
              Samakan dengan {pengaturan.namaRtRw}
            </button>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">
              Teks Baris Atas (Jabatan &amp; RT/RW)
            </label>
            <input
              type="text"
              required
              maxLength={45}
              value={stempelAtas}
              onChange={(e) => setStempelAtas(e.target.value)}
              placeholder={`BENDAHARA • ${pengaturan.namaRtRw}`}
              className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">
              Teks Baris Tengah (Judul Utama Segel)
            </label>
            <input
              type="text"
              required
              maxLength={30}
              value={stempelTengah}
              onChange={(e) => setStempelTengah(e.target.value)}
              placeholder="SAH • TTE KAS"
              className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300">
              Teks Baris Bawah
            </label>
            <input
              type="text"
              required
              maxLength={45}
              value={stempelBawah}
              onChange={(e) => setStempelBawah(e.target.value)}
              placeholder="TERVERIFIKASI SISTEM"
              className="mt-1 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3 py-2.5 text-sm text-slate-100 focus:border-emerald-400 focus:outline-none"
            />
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
              {saving ? "Menyimpan..." : "Simpan Stempel Bendahara"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
