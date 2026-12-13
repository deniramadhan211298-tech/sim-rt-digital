"use client";

import React, { useState } from "react";
import { Home, X } from "lucide-react";
import { updateMyAlamatAction } from "@/app/actions/warga";
import { stripRtSuffix } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import { useToast } from "@/components/ui/ToastProvider";

interface EditAlamatModalProps {
  open: boolean;
  currentUser: SessionUser;
  namaRtRw: string;
  onClose: () => void;
  onUpdated: (user: SessionUser) => void;
}

export function EditAlamatModal({
  open,
  currentUser,
  namaRtRw,
  onClose,
  onUpdated,
}: EditAlamatModalProps) {
  const { showToast } = useToast();
  const [blokAlamat, setBlokAlamat] = useState(() =>
    stripRtSuffix(currentUser.blokAlamat)
  );
  const [saving, setSaving] = useState(false);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await updateMyAlamatAction({ blokAlamat });
      if (!res.ok) {
        showToast("Gagal Memperbarui Alamat", "error", res.error);
        return;
      }
      showToast("Alamat Diperbarui", "success", res.message);
      onUpdated(res.data);
      onClose();
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="no-print fixed inset-0 z-[75] flex items-center justify-center bg-black/80 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-labelledby="edit-alamat-title"
    >
      <div className="w-full max-w-md rounded-2xl border border-emerald-500/25 bg-[#0c1d16] p-5 shadow-2xl sm:p-6">
        <div className="flex items-start justify-between gap-3 border-b border-emerald-500/15 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-400">
              <Home className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="edit-alamat-title"
                className="font-heading text-lg font-bold text-slate-50"
              >
                Ubah Nomor Rumah / Blok
              </h2>
              <p className="text-xs text-slate-400">
                Otomatis digabungkan dengan {namaRtRw} di profil Anda
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup modal ubah alamat"
            className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-slate-100 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-300">
              Blok / Nomor Rumah ({currentUser.namaLengkap})
            </label>
            <input
              type="text"
              required
              minLength={2}
              maxLength={120}
              value={blokAlamat}
              onChange={(e) => setBlokAlamat(e.target.value)}
              placeholder="Contoh: Blok A1 No. 01"
              className="mt-1.5 w-full rounded-lg border border-emerald-500/25 bg-[#07110d] px-3.5 py-2.5 text-sm text-slate-100 placeholder:text-slate-500 focus:border-emerald-400 focus:outline-none"
            />
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-[#07110d] p-3 text-xs text-slate-300">
            Tampilan di Laptop &amp; HP:{" "}
            <span className="font-semibold text-emerald-300">
              {(stripRtSuffix(blokAlamat) || "Blok/No. Rumah")}, {namaRtRw}
            </span>
          </div>

          <div className="flex items-center justify-end gap-2.5">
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
              {saving ? "Menyimpan..." : "Simpan Alamat"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
