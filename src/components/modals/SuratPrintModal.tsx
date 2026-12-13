"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import QRCode from "qrcode";
import { ExternalLink, Printer, X } from "lucide-react";
import { RtStampSvg } from "@/components/ui/RtStampSvg";
import type { PengaturanLingkunganDTO, SuratDTO } from "@/types/sim";

interface SuratPrintModalProps {
  surat: SuratDTO | null;
  pengaturan: PengaturanLingkunganDTO;
  onClose: () => void;
}

export function SuratPrintModal({
  surat,
  pengaturan,
  onClose,
}: SuratPrintModalProps) {
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  useEffect(() => {
    if (!surat) return;
    let active = true;
    const origin =
      typeof window !== "undefined" ? window.location.origin : "";
    const verifyUrl = `${origin}/verify/${surat.hashQr}`;

    QRCode.toDataURL(verifyUrl, {
      width: 200,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    })
      .then((url) => {
        if (active) setQrDataUrl(url);
      })
      .catch(() => {
        if (active) setQrDataUrl("");
      });

    return () => {
      active = false;
    };
  }, [surat]);

  if (!surat) return null;

  const isTerbit = surat.statusSurat === "TERBIT";

  return (
    <div
      className="fixed inset-0 z-[75] flex items-start justify-center overflow-y-auto bg-black/80 p-3 sm:p-6 backdrop-blur-sm print:static print:bg-white print:p-0"
      role="dialog"
      aria-modal="true"
      aria-label="Pratinjau Cetak Surat Pengantar"
    >
      <div className="w-full max-w-3xl space-y-3 print:max-w-full print:space-y-0">
        {/* Toolbar non-print */}
        <div className="no-print flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-[#0e2019] px-4 py-3 text-slate-100 shadow-lg">
          <div>
            <p className="text-sm font-bold">
              Pratinjau Dokumen Resmi ({surat.nomorSuratResmi})
            </p>
            <p className="text-xs text-slate-400">
              Siap dicetak atau disimpan ke PDF melalui dialog cetak browser.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href={`/verify/${surat.hashQr}`}
              target="_blank"
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-emerald-500/30 bg-white/5 px-3 py-2 text-xs font-semibold text-emerald-300 hover:bg-white/10"
            >
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              Cek Halaman QR
            </Link>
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
              aria-label="Tutup pratinjau"
              className="rounded-lg p-2 text-slate-400 hover:bg-white/10 hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Kertas Dokumen Putih Bersih (Dual-Theme Print Isolation) */}
        <article className="print-only-sheet rounded-xl border border-slate-200 bg-white p-6 text-slate-900 shadow-2xl sm:p-10">
          {/* Kop Surat */}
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
                PENGURUS {pengaturan.namaRtRw}
              </p>
              <h1 className="mt-1 text-lg font-extrabold uppercase tracking-wide text-slate-950 sm:text-xl">
                {pengaturan.namaKampungKelurahan} • {pengaturan.namaKecamatan}
              </h1>
              <p className="mt-0.5 text-xs font-bold uppercase tracking-wider text-slate-800">
                {pengaturan.namaKabupatenKota}
              </p>
            </div>
          </header>

          {/* Judul Surat */}
          <div className="mt-6 text-center">
            <h2 className="text-base font-extrabold uppercase underline underline-offset-4 text-slate-950">
              {surat.jenisSurat}
            </h2>
            <p className="mt-1 text-sm font-semibold text-slate-800">
              Nomor: {surat.nomorSuratResmi}
            </p>
          </div>

          {!isTerbit && (
            <div className="mt-4 rounded-lg border border-amber-400 bg-amber-50 px-4 py-2 text-center text-xs font-semibold text-amber-800">
              STATUS DRAF: MENUNGGU PERSETUJUAN & TANDA TANGAN DIGITAL KETUA RT
            </div>
          )}

          {/* Isi Surat */}
          <div className="mt-6 space-y-4 text-sm leading-relaxed text-slate-900">
            <p>
              Yang bertanda tangan di bawah ini, Ketua {pengaturan.namaRtRw}{" "}
              {pengaturan.namaKampungKelurahan}, {pengaturan.namaKecamatan},{" "}
              {pengaturan.namaKabupatenKota}, dengan ini menerangkan bahwa:
            </p>

            <table className="w-full border-collapse text-sm">
              <tbody>
                <tr>
                  <td className="w-44 py-1.5 font-semibold text-slate-700">Nama Lengkap</td>
                  <td className="w-4 py-1.5">:</td>
                  <td className="py-1.5 font-bold text-slate-950">{surat.namaPemohon}</td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold text-slate-700">Nomor NIK</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 font-mono text-slate-950">{surat.nikPemohon}</td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold text-slate-700">Alamat Domisili</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 text-slate-950">
                    {surat.blokAlamat ?? "Lingkungan RT 03 / RW 08"}
                  </td>
                </tr>
                <tr>
                  <td className="py-1.5 font-semibold text-slate-700">Tanggal Pengajuan</td>
                  <td className="py-1.5">:</td>
                  <td className="py-1.5 text-slate-950">{surat.tanggalPengajuanLabel}</td>
                </tr>
                <tr>
                  <td className="py-1.5 align-top font-semibold text-slate-700">Keperluan</td>
                  <td className="py-1.5 align-top">:</td>
                  <td className="py-1.5 text-slate-950">{surat.keperluan}</td>
                </tr>
              </tbody>
            </table>

            <p>
              Orang tersebut di atas benar merupakan warga yang berdomisili dan tercatat pada administrasi kependudukan lingkungan {pengaturan.namaRtRw}{" "}
              {pengaturan.namaKampungKelurahan}, {pengaturan.namaKecamatan},{" "}
              {pengaturan.namaKabupatenKota}. Surat pengantar ini diberikan untuk dipergunakan sebagaimana mestinya.
            </p>
          </div>

          {/* Tanda Tangan & QR Verifikasi */}
          <footer className="mt-10 flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
            <div className="flex items-center gap-3 rounded-lg border border-slate-300 bg-slate-50 p-3">
              {qrDataUrl ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={qrDataUrl}
                  alt={`QR Verifikasi ${surat.nomorSuratResmi}`}
                  className="h-24 w-24 shrink-0 border border-slate-200 bg-white p-1"
                />
              ) : (
                <div className="flex h-24 w-24 items-center justify-center border border-slate-300 text-[10px] text-slate-500">
                  Memuat QR
                </div>
              )}
              <div className="text-[11px] leading-snug text-slate-700">
                <p className="font-bold uppercase text-slate-900">Verifikasi Keaslian Digital</p>
                <p className="mt-0.5">Pindai QR Code untuk memvalidasi status surat langsung ke server SIM-RTRW.</p>
                <p className="mt-1 font-mono text-[10px] text-slate-600">
                  ID: {surat.hashQr}
                </p>
              </div>
            </div>

            <div className="min-w-[230px] text-center text-sm text-slate-900">
              <p className="whitespace-nowrap">
                {pengaturan.tempatTandaTangan}, {surat.tanggalPengajuanShort}
              </p>
              <p className="font-semibold">Ketua {pengaturan.namaRtRw}</p>

              {isTerbit ? (
                <div className="my-2 flex flex-col items-center">
                  <RtStampSvg
                    topText={pengaturan.stempelAtas}
                    bottomText={pengaturan.stempelBawah}
                    className="-rotate-6"
                    label="SAH • TTE"
                  />
                  <p className="mt-1 text-[10px] font-semibold italic text-slate-600">
                    Ditandatangani secara elektronik (TTE)
                  </p>
                </div>
              ) : (
                <div className="my-3 inline-flex items-center justify-center rounded-md border-2 border-dashed border-amber-600/60 bg-amber-50 px-3 py-1.5 text-xs font-bold uppercase tracking-wide text-amber-900">
                  MENUNGGU APPROVAL KETUA RT
                </div>
              )}

              <p className="mt-1 font-bold underline underline-offset-4">
                {surat.disetujuiOleh
                  ? surat.disetujuiOleh.replace(/\s*\(Ketua.*?\)\s*$/i, "").trim()
                  : pengaturan.namaKetuaRt}
              </p>
            </div>
          </footer>
        </article>
      </div>
    </div>
  );
}
