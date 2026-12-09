"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import { updatePengaturanSchema } from "@/lib/validators";
import { formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { PengaturanLingkunganDTO } from "@/types/sim";

export async function updatePengaturanAction(
  input: unknown
): Promise<ActionResult<PengaturanLingkunganDTO>> {
  try {
    await requireVerifiedUser(["KETUA_RT"]);
    const parsed = updatePengaturanSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data pengaturan tidak valid.",
      };
    }

    const updated = await prisma.pengaturanLingkungan.upsert({
      where: { id: "default" },
      update: {
        namaRtRw: parsed.data.namaRtRw,
        namaKampungKelurahan: parsed.data.namaKampungKelurahan,
        alamatSekretariat: parsed.data.alamatSekretariat,
        namaKetuaRt: parsed.data.namaKetuaRt,
        namaBendahara: parsed.data.namaBendahara,
        logoDataUrl: parsed.data.logoDataUrl ?? null,
        stempelAtas: parsed.data.stempelAtas,
        stempelBawah: parsed.data.stempelBawah,
      },
      create: {
        id: "default",
        namaRtRw: parsed.data.namaRtRw,
        namaKampungKelurahan: parsed.data.namaKampungKelurahan,
        alamatSekretariat: parsed.data.alamatSekretariat,
        namaKetuaRt: parsed.data.namaKetuaRt,
        namaBendahara: parsed.data.namaBendahara,
        logoDataUrl: parsed.data.logoDataUrl ?? null,
        stempelAtas: parsed.data.stempelAtas,
        stempelBawah: parsed.data.stempelBawah,
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: "Identitas lingkungan, logo, dan stempel RT berhasil diperbarui.",
      data: {
        id: updated.id,
        namaRtRw: updated.namaRtRw,
        namaKampungKelurahan: updated.namaKampungKelurahan,
        alamatSekretariat: updated.alamatSekretariat,
        namaKetuaRt: updated.namaKetuaRt,
        namaBendahara: updated.namaBendahara,
        logoDataUrl: updated.logoDataUrl,
        stempelAtas: updated.stempelAtas,
        stempelBawah: updated.stempelBawah,
        updatedAtLabel: formatWibDateTime(updated.updatedAt),
      },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan lingkungan.",
    };
  }
}
