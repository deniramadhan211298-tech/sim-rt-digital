"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import {
  updatePengaturanSchema,
  updateStempelBendaharaSchema,
} from "@/lib/validators";
import { formatWibDateTime } from "@/lib/format";
import type { ActionResult } from "@/app/actions/auth";
import type { PengaturanLingkunganDTO } from "@/types/sim";

function serializePengaturan(row: {
  id: string;
  namaRtRw: string;
  namaKampungKelurahan: string;
  namaKecamatan: string;
  namaKabupatenKota: string;
  tempatTandaTangan: string;
  alamatSekretariat: string;
  namaKetuaRt: string;
  namaBendahara: string;
  logoDataUrl: string | null;
  stempelAtas: string;
  stempelBawah: string;
  stempelBendaharaAtas: string;
  stempelBendaharaTengah: string;
  stempelBendaharaBawah: string;
  updatedAt: Date;
}): PengaturanLingkunganDTO {
  return {
    id: row.id,
    namaRtRw: row.namaRtRw,
    namaKampungKelurahan: row.namaKampungKelurahan,
    namaKecamatan: row.namaKecamatan,
    namaKabupatenKota: row.namaKabupatenKota,
    tempatTandaTangan: row.tempatTandaTangan,
    alamatSekretariat: row.alamatSekretariat,
    namaKetuaRt: row.namaKetuaRt,
    namaBendahara: row.namaBendahara,
    logoDataUrl: row.logoDataUrl,
    stempelAtas: row.stempelAtas,
    stempelBawah: row.stempelBawah,
    stempelBendaharaAtas: row.stempelBendaharaAtas,
    stempelBendaharaTengah: row.stempelBendaharaTengah,
    stempelBendaharaBawah: row.stempelBendaharaBawah,
    updatedAtLabel: formatWibDateTime(row.updatedAt),
  };
}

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
        namaKecamatan: parsed.data.namaKecamatan,
        namaKabupatenKota: parsed.data.namaKabupatenKota,
        tempatTandaTangan: parsed.data.tempatTandaTangan,
        alamatSekretariat: parsed.data.alamatSekretariat,
        namaKetuaRt: parsed.data.namaKetuaRt,
        namaBendahara: parsed.data.namaBendahara,
        logoDataUrl: parsed.data.logoDataUrl ?? null,
        stempelAtas: parsed.data.stempelAtas,
        stempelBawah: parsed.data.stempelBawah,
        ...(parsed.data.stempelBendaharaAtas
          ? { stempelBendaharaAtas: parsed.data.stempelBendaharaAtas }
          : {}),
        ...(parsed.data.stempelBendaharaTengah
          ? { stempelBendaharaTengah: parsed.data.stempelBendaharaTengah }
          : {}),
        ...(parsed.data.stempelBendaharaBawah
          ? { stempelBendaharaBawah: parsed.data.stempelBendaharaBawah }
          : {}),
      },
      create: {
        id: "default",
        namaRtRw: parsed.data.namaRtRw,
        namaKampungKelurahan: parsed.data.namaKampungKelurahan,
        namaKecamatan: parsed.data.namaKecamatan,
        namaKabupatenKota: parsed.data.namaKabupatenKota,
        tempatTandaTangan: parsed.data.tempatTandaTangan,
        alamatSekretariat: parsed.data.alamatSekretariat,
        namaKetuaRt: parsed.data.namaKetuaRt,
        namaBendahara: parsed.data.namaBendahara,
        logoDataUrl: parsed.data.logoDataUrl ?? null,
        stempelAtas: parsed.data.stempelAtas,
        stempelBawah: parsed.data.stempelBawah,
        stempelBendaharaAtas:
          parsed.data.stempelBendaharaAtas ??
          `BENDAHARA • ${parsed.data.namaRtRw}`,
        stempelBendaharaTengah:
          parsed.data.stempelBendaharaTengah ?? "SAH • TTE KAS",
        stempelBendaharaBawah:
          parsed.data.stempelBendaharaBawah ?? "TERVERIFIKASI SISTEM",
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: "Identitas lingkungan, logo, dan stempel berhasil diperbarui.",
      data: serializePengaturan(updated),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Gagal menyimpan pengaturan lingkungan.",
    };
  }
}

export async function updateStempelBendaharaAction(
  input: unknown
): Promise<ActionResult<PengaturanLingkunganDTO>> {
  try {
    await requireVerifiedUser(["BENDAHARA", "KETUA_RT"]);
    const parsed = updateStempelBendaharaSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error:
          parsed.error.issues[0]?.message ?? "Data stempel Bendahara tidak valid.",
      };
    }

    const updated = await prisma.pengaturanLingkungan.upsert({
      where: { id: "default" },
      update: {
        stempelBendaharaAtas: parsed.data.stempelBendaharaAtas,
        stempelBendaharaTengah: parsed.data.stempelBendaharaTengah,
        stempelBendaharaBawah: parsed.data.stempelBendaharaBawah,
      },
      create: {
        id: "default",
        stempelBendaharaAtas: parsed.data.stempelBendaharaAtas,
        stempelBendaharaTengah: parsed.data.stempelBendaharaTengah,
        stempelBendaharaBawah: parsed.data.stempelBendaharaBawah,
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: "Tulisan stempel TTE Bendahara berhasil diperbarui.",
      data: serializePengaturan(updated),
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Gagal menyimpan stempel Bendahara.",
    };
  }
}
