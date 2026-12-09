"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import { generateDailySequence } from "@/lib/sequence";
import { queryKas } from "@/lib/queries";
import { createKasSchema, updateStatusKasSchema } from "@/lib/validators";
import { formatWibDate, formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { KasDTO, KasSummaryDTO, PaginatedResult } from "@/types/sim";
import type { JenisTransaksi, StatusBayar } from "@/generated/prisma/enums";

const LARGE_EXPENSE_THRESHOLD = 1_000_000;

export async function fetchKasAction(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  periodeBulan?: string;
  jenisTransaksi?: JenisTransaksi | "ALL";
  statusBayar?: StatusBayar | "ALL";
}): Promise<
  ActionResult<{ pagination: PaginatedResult<KasDTO>; summary: KasSummaryDTO }>
> {
  try {
    const data = await queryKas(params);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat data kas.",
    };
  }
}

export async function createKasAction(
  input: unknown
): Promise<ActionResult<KasDTO>> {
  try {
    const actor = await requireVerifiedUser(["BENDAHARA", "KETUA_RT"]);
    const parsed = createKasSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data transaksi kas tidak valid.",
      };
    }

    const needsKetuaApproval =
      parsed.data.jenisTransaksi === "PENGELUARAN" &&
      parsed.data.nominal >= LARGE_EXPENSE_THRESHOLD &&
      actor.role !== "KETUA_RT";

    const finalStatusBayar: StatusBayar = needsKetuaApproval
      ? "BELUM"
      : parsed.data.statusBayar;

    const created = await prisma.$transaction(async (tx) => {
      const nomorTransaksi = await generateDailySequence(tx, "KAS");
      return tx.kasIuran.create({
        data: {
          nomorTransaksi,
          periodeBulan: parsed.data.periodeBulan,
          jenisTransaksi: parsed.data.jenisTransaksi,
          noKkTerkait: parsed.data.noKkTerkait || null,
          namaKeterangan: parsed.data.namaKeterangan,
          nominal: parsed.data.nominal,
          statusBayar: finalStatusBayar,
          dicatatOleh: actor.namaLengkap,
        },
      });
    });

    revalidatePath("/");

    return {
      ok: true,
      message: needsKetuaApproval
        ? `Pengeluaran skala besar (${created.nomorTransaksi}) dicatat sebagai BELUM/Menunggu Approval Ketua RT.`
        : `Transaksi ${created.nomorTransaksi} berhasil dicatat.`,
      data: {
        id: created.id,
        nomorTransaksi: created.nomorTransaksi,
        tanggalLabel: formatWibDateTime(created.tanggal),
        tanggalShort: formatWibDate(created.tanggal),
        periodeBulan: created.periodeBulan,
        jenisTransaksi: created.jenisTransaksi,
        noKkTerkait: created.noKkTerkait,
        namaKeterangan: created.namaKeterangan,
        nominal: created.nominal,
        statusBayar: created.statusBayar,
        dicatatOleh: created.dicatatOleh,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mencatat transaksi kas.",
    };
  }
}

export async function updateStatusKasAction(
  input: unknown
): Promise<ActionResult<KasDTO>> {
  try {
    const actor = await requireVerifiedUser(["BENDAHARA", "KETUA_RT"]);
    const parsed = updateStatusKasSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data update kas tidak valid.",
      };
    }

    const existing = await prisma.kasIuran.findUnique({
      where: { id: parsed.data.kasId },
    });
    if (!existing) {
      return { ok: false, error: "Transaksi kas tidak ditemukan." };
    }

    if (
      existing.jenisTransaksi === "PENGELUARAN" &&
      existing.nominal >= LARGE_EXPENSE_THRESHOLD &&
      actor.role !== "KETUA_RT"
    ) {
      return {
        ok: false,
        error:
          "Approval pengeluaran skala besar (>= Rp 1.000.000) hanya boleh dilakukan oleh Ketua RT.",
      };
    }

    const updated = await prisma.kasIuran.update({
      where: { id: parsed.data.kasId },
      data: { statusBayar: parsed.data.statusBayar },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `Status ${updated.nomorTransaksi} diperbarui menjadi ${updated.statusBayar}.`,
      data: {
        id: updated.id,
        nomorTransaksi: updated.nomorTransaksi,
        tanggalLabel: formatWibDateTime(updated.tanggal),
        tanggalShort: formatWibDate(updated.tanggal),
        periodeBulan: updated.periodeBulan,
        jenisTransaksi: updated.jenisTransaksi,
        noKkTerkait: updated.noKkTerkait,
        namaKeterangan: updated.namaKeterangan,
        nominal: updated.nominal,
        statusBayar: updated.statusBayar,
        dicatatOleh: updated.dicatatOleh,
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui status kas.",
    };
  }
}
