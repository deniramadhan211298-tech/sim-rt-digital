"use server";

import crypto from "node:crypto";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireVerifiedUser } from "@/lib/auth";
import { generateDailySequence } from "@/lib/sequence";
import { getPengaturanLingkungan, querySurat } from "@/lib/queries";
import { createSuratSchema } from "@/lib/validators";
import {
  formatAlamatWarga,
  formatWibDate,
  formatWibDateTime,
} from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { PaginatedResult, SuratDTO } from "@/types/sim";
import type { StatusSurat } from "@/generated/prisma/enums";

export async function fetchSuratAction(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: StatusSurat | "ALL";
}): Promise<ActionResult<PaginatedResult<SuratDTO>>> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return {
        ok: true,
        data: { items: [], total: 0, page: 1, pageSize: 8, hasMore: false },
      };
    }

    const isPengurusSurat =
      user.role === "KETUA_RT" || user.role === "SEKRETARIS";

    const data = await querySurat({
      ...params,
      nikOnly: isPengurusSurat ? undefined : user.nik,
    });
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat daftar surat.",
    };
  }
}

export async function createSuratAction(
  input: unknown
): Promise<ActionResult<SuratDTO>> {
  try {
    const user = await requireVerifiedUser();
    const parsed = createSuratSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data surat tidak valid.",
      };
    }

    const [created, pengaturan] = await Promise.all([
      prisma.$transaction(async (tx) => {
        const nomorSuratResmi = await generateDailySequence(tx, "SRT");
        const hashQr = `rt03-${crypto.randomBytes(10).toString("hex")}`;

        return tx.pengajuanSurat.create({
          data: {
            nomorSuratResmi,
            nikPemohon: user.nik,
            namaPemohon: user.namaLengkap,
            jenisSurat: parsed.data.jenisSurat,
            keperluan: parsed.data.keperluan,
            statusSurat: "MENUNGGU",
            disetujuiOleh: null,
            hashQr,
          },
        });
      }),
      getPengaturanLingkungan(),
    ]);

    revalidatePath("/");

    return {
      ok: true,
      message: `Pengajuan surat ${created.nomorSuratResmi} berhasil dikirim.`,
      data: {
        id: created.id,
        nomorSuratResmi: created.nomorSuratResmi,
        tanggalPengajuanIso: created.tanggalPengajuan.toISOString(),
        tanggalPengajuanLabel: formatWibDateTime(created.tanggalPengajuan),
        tanggalPengajuanShort: formatWibDate(created.tanggalPengajuan),
        nikPemohon: created.nikPemohon,
        namaPemohon: created.namaPemohon,
        jenisSurat: created.jenisSurat,
        keperluan: created.keperluan,
        statusSurat: created.statusSurat,
        disetujuiOleh: created.disetujuiOleh,
        hashQr: created.hashQr,
        blokAlamat: formatAlamatWarga(user.blokAlamat, pengaturan.namaRtRw),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengajukan surat.",
    };
  }
}

export async function approveSuratAction(
  suratId: string
): Promise<ActionResult<SuratDTO>> {
  try {
    const ketua = await requireVerifiedUser(["KETUA_RT"]);
    if (!suratId) {
      return { ok: false, error: "ID surat tidak valid." };
    }

    const updated = await prisma.pengajuanSurat.update({
      where: { id: suratId },
      data: {
        statusSurat: "TERBIT",
        disetujuiOleh: ketua.namaLengkap,
      },
    });

    const [warga, pengaturan] = await Promise.all([
      prisma.masterWarga.findUnique({
        where: { nik: updated.nikPemohon },
        select: { blokAlamat: true },
      }),
      getPengaturanLingkungan(),
    ]);

    revalidatePath("/");
    revalidatePath(`/verify/${updated.hashQr}`);

    return {
      ok: true,
      message: `Surat ${updated.nomorSuratResmi} resmi diterbitkan dan QR Code aktif.`,
      data: {
        id: updated.id,
        nomorSuratResmi: updated.nomorSuratResmi,
        tanggalPengajuanIso: updated.tanggalPengajuan.toISOString(),
        tanggalPengajuanLabel: formatWibDateTime(updated.tanggalPengajuan),
        tanggalPengajuanShort: formatWibDate(updated.tanggalPengajuan),
        nikPemohon: updated.nikPemohon,
        namaPemohon: updated.namaPemohon,
        jenisSurat: updated.jenisSurat,
        keperluan: updated.keperluan,
        statusSurat: updated.statusSurat,
        disetujuiOleh: updated.disetujuiOleh,
        hashQr: updated.hashQr,
        blokAlamat: formatAlamatWarga(warga?.blokAlamat ?? "", pengaturan.namaRtRw),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyetujui surat.",
    };
  }
}
