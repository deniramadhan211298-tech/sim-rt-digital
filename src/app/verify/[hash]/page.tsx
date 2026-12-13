import { Suspense } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Clock,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { prisma } from "@/lib/db";
import { getPengaturanLingkungan } from "@/lib/queries";
import { formatAlamatWarga, formatWibDateTime } from "@/lib/format";

async function VerifyContent({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = await params;

  const [surat, pengaturan] = await Promise.all([
    prisma.pengajuanSurat.findUnique({
      where: { hashQr: hash },
    }),
    getPengaturanLingkungan(),
  ]);

  if (!surat) {
    return (
      <div className="glass-card mx-auto max-w-xl rounded-2xl p-6 text-center sm:p-8">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-rose-400/30 bg-rose-500/15 text-rose-400">
          <ShieldAlert className="h-7 w-7" aria-hidden="true" />
        </div>
        <h1 className="mt-4 font-heading text-xl font-bold text-slate-50">
          Dokumen Tidak Ditemukan
        </h1>
        <p className="mt-2 text-sm text-slate-300">
          Kode QR <code className="rounded bg-white/10 px-1.5 py-0.5 text-rose-300">{hash}</code> tidak terdaftar dalam basis data resmi {pengaturan.namaRtRw}, {pengaturan.namaKampungKelurahan}, {pengaturan.namaKecamatan}, {pengaturan.namaKabupatenKota}.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex min-h-[44px] items-center gap-2 rounded-lg bg-emerald-500 px-5 py-2.5 text-sm font-bold text-slate-950 hover:bg-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Kembali ke Portal SIM-RTRW
        </Link>
      </div>
    );
  }

  const warga = await prisma.masterWarga.findUnique({
    where: { nik: surat.nikPemohon },
    select: { blokAlamat: true },
  });

  const isTerbit = surat.statusSurat === "TERBIT";

  return (
    <div className="glass-card mx-auto max-w-2xl rounded-2xl p-6 sm:p-8">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-emerald-500/20 pb-5">
        <div className="flex items-center gap-3">
          <div
            className={`flex h-12 w-12 items-center justify-center rounded-xl border ${
              isTerbit
                ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-400"
                : "border-amber-400/40 bg-amber-500/15 text-amber-400"
            }`}
          >
            {isTerbit ? (
              <ShieldCheck className="h-6 w-6" aria-hidden="true" />
            ) : (
              <Clock className="h-6 w-6" aria-hidden="true" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Verifikasi Keaslian Surat Digital
            </p>
            <h1 className="font-heading text-xl font-extrabold text-slate-50">
              {isTerbit ? "DOKUMEN RESMI TERVERIFIKASI" : "MENUNGGU PERSETUJUAN"}
            </h1>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-bold ${
            isTerbit
              ? "border-emerald-400/40 bg-emerald-500/15 text-emerald-300"
              : "border-amber-400/40 bg-amber-500/15 text-amber-300"
          }`}
        >
          {isTerbit ? (
            <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {surat.statusSurat}
        </span>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
          <dt className="text-xs text-slate-400">Nomor Surat Resmi</dt>
          <dd className="mt-1 font-mono font-bold text-emerald-300">
            {surat.nomorSuratResmi}
          </dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
          <dt className="text-xs text-slate-400">Tanggal Pengajuan</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {formatWibDateTime(surat.tanggalPengajuan)}
          </dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
          <dt className="text-xs text-slate-400">Jenis Surat</dt>
          <dd className="mt-1 font-semibold text-slate-100">{surat.jenisSurat}</dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5">
          <dt className="text-xs text-slate-400">Nama Pemohon</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {surat.namaPemohon} (
            {formatAlamatWarga(warga?.blokAlamat ?? "", pengaturan.namaRtRw)})
          </dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5 sm:col-span-2">
          <dt className="text-xs text-slate-400">Keperluan</dt>
          <dd className="mt-1 text-slate-200">{surat.keperluan}</dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5 sm:col-span-2">
          <dt className="text-xs text-slate-400">Wilayah Penerbit Resmi</dt>
          <dd className="mt-1 font-semibold text-slate-100">
            {pengaturan.namaRtRw}, {pengaturan.namaKampungKelurahan},{" "}
            {pengaturan.namaKecamatan}, {pengaturan.namaKabupatenKota}
          </dd>
        </div>
        <div className="rounded-xl border border-emerald-500/15 bg-[#0b1913] p-3.5 sm:col-span-2">
          <dt className="text-xs text-slate-400">Penandatangan Digital</dt>
          <dd className="mt-1 font-semibold text-emerald-300">
            {surat.disetujuiOleh
              ? surat.disetujuiOleh.replace(/\s*\(Ketua.*?\)\s*$/i, "").trim()
              : "Belum ditandatangani Ketua RT"}
          </dd>
        </div>
      </dl>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <p className="font-mono text-[11px] text-slate-400">Hash: {surat.hashQr}</p>
        <Link
          href="/"
          className="inline-flex min-h-[42px] items-center gap-2 rounded-lg bg-emerald-500 px-4 py-2 text-xs font-bold text-slate-950 hover:bg-emerald-400"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Buka Portal SIM-RTRW
        </Link>
      </div>
    </div>
  );
}

export default function VerifyPage({
  params,
}: {
  params: Promise<{ hash: string }>;
}) {
  return (
    <main className="min-h-screen px-4 py-12 sm:px-6">
      <Suspense
        fallback={
          <div className="mx-auto max-w-2xl rounded-2xl p-8 skeleton-shimmer h-80" />
        }
      >
        <VerifyContent params={params} />
      </Suspense>
    </main>
  );
}
