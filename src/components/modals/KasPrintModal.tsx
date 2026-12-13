"use client";

import React from "react";
import { Printer, X } from "lucide-react";
import { BendaharaSealSvg } from "@/components/ui/BendaharaSealSvg";
import { RtStampSvg } from "@/components/ui/RtStampSvg";
import { formatRupiah, formatWibDate } from "@/lib/format";
import type {
  KasDTO,
  KasSummaryDTO,
  PengaturanLingkunganDTO,
} from "@/types/sim";

interface KasPrintModalProps {
  open: boolean;
  summary: KasSummaryDTO;
  transactions: KasDTO[];
  pengaturan: PengaturanLingkunganDTO;
  onClose: () => void;
}

const JENIS_LABEL: Record<KasDTO["jenisTransaksi"], string> = {
  IURAN_WARGA: "Iuran Warga",
  PEMASUKAN_LAIN: "Pemasukan Lain",
  PENGELUARAN: "Pengeluaran",
  BANK_SAMPAH: "Bank Sampah",
};

export function KasPrintModal({
  open,
  summary,
  transactions,
  pengaturan,
  onClose,
}: KasPrintModalProps) {
  if (!open) return null;

  const todayLabel = formatWibDate(new Date());

  return (
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:p-6 backdrop-blur-sm print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Laporan Kas Bulanan"
    >
      <div className="w-full max-w-4xl space-y-3 print:max-w-full print:space-y-0">
        {/* Toolbar non-print */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-[#0e2019] px-4 py-3 text-slate-100 shadow-lg">
          <div>
            <p className="text-sm font-bold">
              Pratinjau Laporan Kas Bulanan ({summary.periodeLabel})
            </p>
            <p className="text-xs text-slate-400">
              Format laporan resmi {pengaturan.namaRtRw} siap cetak atau simpan ke PDF.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400 cursor-pointer"
            >
              <Printer className="h-4 w-4" aria-hidden="true" />
              Cetak / Simpan PDF
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label="Tutup pratinjau laporan kas"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Kertas Dokumen Putih Bersih */}
        <article className="print-only-sheet rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-10">
          <header className="flex items-center justify-center gap-4 border-b-[3px] border-double border-slate-900 pb-4 text-center">
            {pengaturan.logoDataUrl && (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={pengaturan.logoDataUrl}
                alt={`Logo ${pengaturan.namaRtRw}`}
                className="h-14 w-14 shrink-0 object-contain"
              />
            )}
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-slate-700">
                LAPORAN PERTANGGUNGJAWABAN KEUANGAN LINGKUNGAN
              </p>
              <h1 className="mt-1 text-lg font-extrabold uppercase text-slate-950 sm:text-xl">
                PENGURUS {pengaturan.namaRtRw} • {pengaturan.namaKampungKelurahan}
              </h1>
              <p className="mt-0.5 text-xs font-bold uppercase tracking-wide text-slate-800">
                {pengaturan.namaKecamatan} • {pengaturan.namaKabupatenKota}
              </p>
              <p className="mt-1 text-xs font-semibold text-slate-600">
                Periode: {summary.periodeLabel} • Dicetak {todayLabel}
              </p>
            </div>
          </header>

          {/* Ringkasan Saldo */}
          <section className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Saldo Awal Periode
              </p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums text-slate-950">
                {formatRupiah(summary.saldoAwal)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Total Pemasukan
              </p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums text-emerald-700">
                + {formatRupiah(summary.totalPemasukan)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-300 bg-slate-50 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-600">
                Total Pengeluaran
              </p>
              <p className="mt-1 font-mono text-sm font-bold tabular-nums text-rose-700">
                - {formatRupiah(summary.totalPengeluaran)}
              </p>
            </div>
            <div className="rounded-lg border border-slate-900 bg-slate-100 p-3">
              <p className="text-[11px] font-semibold uppercase text-slate-700">
                Saldo Akhir Berjalan
              </p>
              <p className="mt-1 font-mono text-sm font-extrabold tabular-nums text-slate-950">
                {formatRupiah(summary.saldoAkhir)}
              </p>
            </div>
          </section>

          {/* Rincian Transaksi */}
          <section className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">
              A. Rincian Arus Kas & Bank Sampah
            </h2>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-left text-slate-900">
                    <th className="border border-slate-300 px-2.5 py-2">No. Transaksi</th>
                    <th className="border border-slate-300 px-2.5 py-2">Tanggal</th>
                    <th className="border border-slate-300 px-2.5 py-2">Jenis</th>
                    <th className="border border-slate-300 px-2.5 py-2">Keterangan</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-right">Nominal</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.length === 0 ? (
                    <tr>
                      <td
                        colSpan={6}
                        className="border border-slate-300 px-3 py-4 text-center text-slate-500"
                      >
                        Tidak ada transaksi pada filter periode ini.
                      </td>
                    </tr>
                  ) : (
                    transactions.map((t) => (
                      <tr key={t.id}>
                        <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                          {t.nomorTransaksi}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          {t.tanggalShort}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          {JENIS_LABEL[t.jenisTransaksi]}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5">
                          {t.namaKeterangan}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono font-semibold tabular-nums">
                          {t.jenisTransaksi === "PENGELUARAN" ? "- " : "+ "}
                          {formatRupiah(t.nominal)}
                        </td>
                        <td className="border border-slate-300 px-2.5 py-1.5 text-center font-bold">
                          {t.statusBayar}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Kepatuhan Iuran per KK */}
          <section className="mt-6">
            <h2 className="text-sm font-bold uppercase tracking-wide text-slate-900">
              B. Daftar Kepatuhan Iuran Kepala Keluarga ({summary.periodeLabel})
            </h2>
            <div className="mt-2 overflow-x-auto">
              <table className="w-full border-collapse border border-slate-300 text-xs">
                <thead>
                  <tr className="bg-slate-100 text-left text-slate-900">
                    <th className="border border-slate-300 px-2.5 py-2">No. KK</th>
                    <th className="border border-slate-300 px-2.5 py-2">Kepala Keluarga</th>
                    <th className="border border-slate-300 px-2.5 py-2">Blok / Alamat</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-right">Nominal</th>
                    <th className="border border-slate-300 px-2.5 py-2 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {summary.kepatuhanKk.map((kk) => (
                    <tr key={kk.noKk}>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-mono">
                        {kk.noKk}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 font-semibold">
                        {kk.kepalaKeluarga}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5">
                        {kk.blokAlamat}
                      </td>
                      <td className="border border-slate-300 px-2.5 py-1.5 text-right font-mono tabular-nums">
                        {formatRupiah(kk.nominal)}
                      </td>
                      <td
                        className={`border border-slate-300 px-2.5 py-1.5 text-center font-bold ${
                          kk.statusIuran === "LUNAS"
                            ? "text-emerald-700"
                            : "text-rose-700"
                        }`}
                      >
                        {kk.statusIuran}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* Kolom Tanda Tangan Resmi & Stempel TTE */}
          <footer className="mt-10 grid grid-cols-2 gap-8 text-center text-xs text-slate-900">
            <div className="flex flex-col items-center">
              <p>Mengetahui,</p>
              <p className="font-bold">Ketua {pengaturan.namaRtRw}</p>
              <div className="my-2 flex flex-col items-center">
                <div className="flex h-20 items-center justify-center">
                  <RtStampSvg
                    topText={pengaturan.stempelAtas}
                    bottomText={pengaturan.stempelBawah}
                    className="-rotate-6 h-20 w-20"
                    label="SAH • TTE"
                  />
                </div>
                <p className="mt-1.5 text-[10px] font-semibold italic text-slate-600">
                  Disetujui secara elektronik (TTE)
                </p>
              </div>
              <p className="font-bold underline underline-offset-4">
                {pengaturan.namaKetuaRt}
              </p>
            </div>
            <div className="flex flex-col items-center">
              <p className="whitespace-nowrap">
                {pengaturan.tempatTandaTangan}, {todayLabel}
              </p>
              <p className="font-bold">Bendahara {pengaturan.namaRtRw}</p>
              <div className="my-2 flex flex-col items-center">
                <div className="flex h-20 items-center justify-center">
                  <BendaharaSealSvg
                    topText={pengaturan.stempelBendaharaAtas}
                    middleText={pengaturan.stempelBendaharaTengah}
                    bottomText={pengaturan.stempelBendaharaBawah}
                    namaRtRw={pengaturan.namaRtRw}
                    className="-rotate-3"
                  />
                </div>
                <p className="mt-1.5 text-[10px] font-semibold italic text-slate-600">
                  Dicatat &amp; diverifikasi secara elektronik
                </p>
              </div>
              <p className="font-bold underline underline-offset-4">
                {pengaturan.namaBendahara}
              </p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
