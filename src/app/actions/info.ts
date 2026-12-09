"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import { queryInfoRonda } from "@/lib/queries";
import { createPengumumanRondaSchema } from "@/lib/validators";
import { formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { InfoRondaDTO, PaginatedResult } from "@/types/sim";
import type { TipeInfo } from "@/generated/prisma/enums";

export async function fetchInfoRondaAction(params?: {
  page?: number;
  pageSize?: number;
  tipeInfo?: TipeInfo | "ALL";
}): Promise<ActionResult<PaginatedResult<InfoRondaDTO>>> {
  try {
    const data = await queryInfoRonda(params);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal memuat informasi ronda & mading.",
    };
  }
}

export async function createInfoRondaAction(
  input: unknown
): Promise<ActionResult<InfoRondaDTO>> {
  try {
    await requireVerifiedUser(["SEKRETARIS", "KETUA_RT"]);
    const parsed = createPengumumanRondaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data mading/ronda tidak valid.",
      };
    }

    const created = await prisma.pengumumanRonda.create({
      data: {
        tipeInfo: parsed.data.tipeInfo,
        judulHari: parsed.data.judulHari,
        isiPetugas: parsed.data.isiPetugas,
        tanggalUpdate: new Date(),
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `${created.tipeInfo === "PENGUMUMAN" ? "Pengumuman Mading" : "Jadwal Ronda"} berhasil dipublikasikan.`,
      data: {
        id: created.id,
        tipeInfo: created.tipeInfo,
        judulHari: created.judulHari,
        isiPetugas: created.isiPetugas,
        tanggalUpdateLabel: formatWibDateTime(created.tanggalUpdate),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyimpan informasi.",
    };
  }
}

export async function deleteInfoRondaAction(
  id: string
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireVerifiedUser(["SEKRETARIS", "KETUA_RT"]);
    if (!id) return { ok: false, error: "ID tidak valid." };

    await prisma.pengumumanRonda.delete({ where: { id } });
    revalidatePath("/");

    return { ok: true, data: { id }, message: "Informasi berhasil dihapus." };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menghapus informasi.",
    };
  }
}
