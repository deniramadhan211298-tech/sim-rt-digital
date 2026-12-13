"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { getCurrentUser, requireVerifiedUser, type SessionUser } from "@/lib/auth";
import { getPengaturanLingkungan, queryWarga } from "@/lib/queries";
import {
  formatAlamatWarga,
  formatWibDateTime,
  stripRtSuffix,
} from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { PaginatedResult, WargaDTO } from "@/types/sim";
import type { StatusVerifikasi } from "@/generated/prisma/enums";

const verifySchema = z.object({
  wargaId: z.string().min(1),
  statusVerifikasi: z.enum(["TERVERIFIKASI", "PENDING"]),
  role: z.enum(["WARGA", "KETUA_RT", "BENDAHARA", "SEKRETARIS"]).optional(),
});

export async function fetchWargaAction(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  statusVerifikasi?: StatusVerifikasi | "ALL";
}): Promise<ActionResult<PaginatedResult<WargaDTO>>> {
  try {
    await requireVerifiedUser(["KETUA_RT", "SEKRETARIS"]);
    const data = await queryWarga(params);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat data warga.",
    };
  }
}

export async function verifyWargaAction(
  input: unknown
): Promise<ActionResult<WargaDTO>> {
  try {
    const actor = await requireVerifiedUser(["KETUA_RT", "SEKRETARIS"]);
    const parsed = verifySchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Payload verifikasi tidak valid.",
      };
    }

    if (parsed.data.role && actor.role !== "KETUA_RT") {
      return {
        ok: false,
        error: "Hanya Ketua RT yang berwenang mengubah hak akses role pengurus.",
      };
    }

    const [updated, pengaturan] = await Promise.all([
      prisma.masterWarga.update({
        where: { id: parsed.data.wargaId },
        data: {
          statusVerifikasi: parsed.data.statusVerifikasi,
          ...(parsed.data.role && actor.role === "KETUA_RT"
            ? { role: parsed.data.role }
            : {}),
        },
        select: {
          id: true,
          nik: true,
          noKk: true,
          namaLengkap: true,
          blokAlamat: true,
          noWa: true,
          role: true,
          statusVerifikasi: true,
          tanggalDaftar: true,
        },
      }),
      getPengaturanLingkungan(),
    ]);

    revalidatePath("/");

    return {
      ok: true,
      message: `Data warga ${updated.namaLengkap} berhasil diperbarui.`,
      data: {
        id: updated.id,
        nik: updated.nik,
        noKk: updated.noKk,
        namaLengkap: updated.namaLengkap,
        blokAlamat: formatAlamatWarga(updated.blokAlamat, pengaturan.namaRtRw),
        noWa: updated.noWa,
        role: updated.role,
        statusVerifikasi: updated.statusVerifikasi,
        tanggalDaftarLabel: formatWibDateTime(updated.tanggalDaftar),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memverifikasi warga.",
    };
  }
}

const updateMyAlamatSchema = z.object({
  blokAlamat: z
    .string()
    .trim()
    .min(2, "Nomor rumah / blok minimal 2 karakter.")
    .max(120, "Nomor rumah / blok maksimal 120 karakter."),
});

export async function updateMyAlamatAction(
  input: unknown
): Promise<ActionResult<SessionUser>> {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return { ok: false, error: "Silakan login terlebih dahulu." };
    }

    const parsed = updateMyAlamatSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Alamat tidak valid.",
      };
    }

    const cleanAlamat = stripRtSuffix(parsed.data.blokAlamat) || parsed.data.blokAlamat.trim();

    const updated = await prisma.masterWarga.update({
      where: { id: user.id },
      data: { blokAlamat: cleanAlamat },
      select: {
        id: true,
        nik: true,
        noKk: true,
        namaLengkap: true,
        blokAlamat: true,
        noWa: true,
        role: true,
        statusVerifikasi: true,
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: "Nomor rumah / blok Anda berhasil diperbarui.",
      data: updated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memperbarui alamat.",
    };
  }
}
