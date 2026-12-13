"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import { generateDailySequence } from "@/lib/sequence";
import { getPengaturanLingkungan, queryAduan } from "@/lib/queries";
import { createAduanSchema, updateStatusAduanSchema } from "@/lib/validators";
import { formatAlamatWarga, formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { AduanDTO, PaginatedResult } from "@/types/sim";
import type { StatusAduan } from "@/generated/prisma/enums";

export async function fetchAduanAction(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  kategori?: string;
  status?: StatusAduan | "ALL";
}): Promise<ActionResult<PaginatedResult<AduanDTO>>> {
  try {
    const data = await queryAduan(params);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat daftar aduan.",
    };
  }
}

export async function createAduanAction(
  input: unknown
): Promise<ActionResult<AduanDTO>> {
  try {
    const user = await requireVerifiedUser();
    const parsed = createAduanSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data aduan tidak valid.",
      };
    }

    const pengaturan = await getPengaturanLingkungan();
    const created = await prisma.$transaction(async (tx) => {
      const nomorAduan = await generateDailySequence(tx, "ADU");
      const pelaporLabel = parsed.data.anonim
        ? `Anonim (Warga ${pengaturan.namaRtRw})`
        : `${user.namaLengkap} (${formatAlamatWarga(user.blokAlamat, pengaturan.namaRtRw)})`;

      return tx.laporAduan.create({
        data: {
          nomorAduan,
          kategori: parsed.data.kategori,
          deskripsi: parsed.data.deskripsi,
          patokanAlamat: parsed.data.patokanAlamat,
          koordinatGps: parsed.data.koordinatGps || null,
          urlBuktiFoto: parsed.data.urlBuktiFoto || null,
          pelapor: pelaporLabel,
          statusAduan: "BARU",
        },
      });
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `Laporan ${created.nomorAduan} berhasil dicatat dan diteruskan ke pengurus.`,
      data: {
        id: created.id,
        nomorAduan: created.nomorAduan,
        tanggalLaporLabel: formatWibDateTime(created.tanggalLapor),
        kategori: created.kategori,
        deskripsi: created.deskripsi,
        patokanAlamat: created.patokanAlamat,
        koordinatGps: created.koordinatGps,
        urlBuktiFoto: created.urlBuktiFoto,
        pelapor: created.pelapor,
        statusAduan: created.statusAduan,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengirim laporan aduan.",
    };
  }
}

export async function updateStatusAduanAction(
  input: unknown
): Promise<ActionResult<AduanDTO>> {
  try {
    await requireVerifiedUser(["KETUA_RT", "SEKRETARIS", "BENDAHARA"]);
    const parsed = updateStatusAduanSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data status aduan tidak valid.",
      };
    }

    const updated = await prisma.laporAduan.update({
      where: { id: parsed.data.aduanId },
      data: { statusAduan: parsed.data.statusAduan },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `Status laporan ${updated.nomorAduan} diubah menjadi ${updated.statusAduan}.`,
      data: {
        id: updated.id,
        nomorAduan: updated.nomorAduan,
        tanggalLaporLabel: formatWibDateTime(updated.tanggalLapor),
        kategori: updated.kategori,
        deskripsi: updated.deskripsi,
        patokanAlamat: updated.patokanAlamat,
        koordinatGps: updated.koordinatGps,
        urlBuktiFoto: updated.urlBuktiFoto,
        pelapor: updated.pelapor,
        statusAduan: updated.statusAduan,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui status aduan.",
    };
  }
}
