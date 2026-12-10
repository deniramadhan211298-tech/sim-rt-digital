"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireVerifiedUser } from "@/lib/auth";
import { queryUmkmInventaris } from "@/lib/queries";
import {
  createUmkmInventarisSchema,
  pinjamInventarisSchema,
} from "@/lib/validators";
import type { ActionResult } from "@/app/actions/auth";
import type { PaginatedResult, UmkmInventarisDTO } from "@/types/sim";
import type { TipeUmkmInventaris } from "@/generated/prisma/enums";

export async function fetchUmkmInventarisAction(params: {
  page?: number;
  pageSize?: number;
  tipeData?: TipeUmkmInventaris | "ALL";
  search?: string;
}): Promise<ActionResult<PaginatedResult<UmkmInventarisDTO>>> {
  try {
    const data = await queryUmkmInventaris(params);
    return { ok: true, data };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Gagal memuat data UMKM & Inventaris.",
    };
  }
}

export async function createUmkmInventarisAction(
  input: unknown
): Promise<ActionResult<UmkmInventarisDTO>> {
  try {
    const user = await requireVerifiedUser();
    const parsed = createUmkmInventarisSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data item tidak valid.",
      };
    }

    if (
      parsed.data.tipeData === "INVENTARIS" &&
      user.role !== "SEKRETARIS" &&
      user.role !== "KETUA_RT"
    ) {
      return {
        ok: false,
        error:
          "Hanya Sekretaris atau Ketua RT yang dapat menambah aset Inventaris RT.",
      };
    }

    const stokTersedia = Math.min(parsed.data.stokTersedia, parsed.data.stokTotal);

    const created = await prisma.umkmInventaris.create({
      data: {
        tipeData: parsed.data.tipeData,
        namaItem: parsed.data.namaItem,
        kategoriPemilik: parsed.data.kategoriPemilik,
        deskripsi: parsed.data.deskripsi,
        kontakWa: parsed.data.kontakWa,
        stokTotal: parsed.data.stokTotal,
        stokTersedia,
      },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `${created.tipeData === "UMKM" ? "Usaha UMKM" : "Aset Inventaris"} berhasil ditambahkan.`,
      data: created,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menambah data.",
    };
  }
}

export async function pinjamInventarisAction(
  input: unknown
): Promise<ActionResult<UmkmInventarisDTO>> {
  try {
    const user = await requireVerifiedUser();
    const parsed = pinjamInventarisSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data peminjaman tidak valid.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.umkmInventaris.findUnique({
        where: { id: parsed.data.itemId },
      });

      if (!item || item.tipeData !== "INVENTARIS") {
        throw new Error("Aset inventaris tidak ditemukan.");
      }

      if (item.stokTersedia < parsed.data.jumlahPinjam) {
        throw new Error(
          `Stok tersedia saat ini hanya ${item.stokTersedia} unit.`
        );
      }

      return tx.umkmInventaris.update({
        where: { id: item.id },
        data: {
          stokTersedia: item.stokTersedia - parsed.data.jumlahPinjam,
        },
      });
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `Permohonan pinjam ${parsed.data.jumlahPinjam} unit ${updated.namaItem} atas nama ${user.namaLengkap} tercatat.`,
      data: updated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mengajukan peminjaman.",
    };
  }
}

const returnSchema = z.object({
  itemId: z.string().min(1),
  jumlahKembali: z.number().int().min(1, "Minimal 1 unit.").max(10000),
});

export async function kembalikanInventarisAction(
  input: unknown
): Promise<ActionResult<UmkmInventarisDTO>> {
  try {
    await requireVerifiedUser(["SEKRETARIS", "KETUA_RT"]);
    const parsed = returnSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Jumlah pengembalian tidak valid.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.umkmInventaris.findUnique({
        where: { id: parsed.data.itemId },
      });
      if (!item || item.tipeData !== "INVENTARIS") {
        throw new Error("Aset inventaris tidak ditemukan.");
      }

      const sedangDipinjam = Math.max(0, item.stokTotal - item.stokTersedia);
      if (sedangDipinjam === 0) {
        throw new Error("Seluruh unit sudah tersedia di gudang.");
      }
      if (parsed.data.jumlahKembali > sedangDipinjam) {
        throw new Error(
          `Jumlah pengembalian (${parsed.data.jumlahKembali}) melebihi unit yang sedang dipinjam (${sedangDipinjam}).`
        );
      }

      return tx.umkmInventaris.update({
        where: { id: item.id },
        data: { stokTersedia: item.stokTersedia + parsed.data.jumlahKembali },
      });
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `${parsed.data.jumlahKembali} unit ${updated.namaItem} dicatat kembali (Tersedia: ${updated.stokTersedia}/${updated.stokTotal}).`,
      data: updated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal mencatat pengembalian.",
    };
  }
}

const adjustStokSchema = z.object({
  itemId: z.string().min(1),
  mode: z.enum(["TAMBAH", "KURANGI"]),
  jumlah: z.number().int().min(1, "Minimal 1 unit.").max(10000),
});

export async function sesuaikanStokInventarisAction(
  input: unknown
): Promise<ActionResult<UmkmInventarisDTO>> {
  try {
    await requireVerifiedUser(["SEKRETARIS", "KETUA_RT"]);
    const parsed = adjustStokSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "Data penyesuaian stok tidak valid.",
      };
    }

    const updated = await prisma.$transaction(async (tx) => {
      const item = await tx.umkmInventaris.findUnique({
        where: { id: parsed.data.itemId },
      });
      if (!item || item.tipeData !== "INVENTARIS") {
        throw new Error("Aset inventaris tidak ditemukan.");
      }

      if (parsed.data.mode === "TAMBAH") {
        return tx.umkmInventaris.update({
          where: { id: item.id },
          data: {
            stokTotal: item.stokTotal + parsed.data.jumlah,
            stokTersedia: item.stokTersedia + parsed.data.jumlah,
          },
        });
      }

      if (parsed.data.jumlah > item.stokTersedia) {
        throw new Error(
          `Stok tersedia di gudang saat ini ${item.stokTersedia} unit. Catat pengembalian unit yang dipinjam terlebih dahulu sebelum mengurangi stok.`
        );
      }

      return tx.umkmInventaris.update({
        where: { id: item.id },
        data: {
          stokTotal: item.stokTotal - parsed.data.jumlah,
          stokTersedia: item.stokTersedia - parsed.data.jumlah,
        },
      });
    });

    revalidatePath("/");

    return {
      ok: true,
      message:
        parsed.data.mode === "TAMBAH"
          ? `Stok ${updated.namaItem} bertambah +${parsed.data.jumlah} unit (${updated.stokTersedia}/${updated.stokTotal}).`
          : `Stok ${updated.namaItem} dikurangi -${parsed.data.jumlah} unit (${updated.stokTersedia}/${updated.stokTotal}).`,
      data: updated,
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Gagal menyesuaikan stok inventaris.",
    };
  }
}

const deleteItemSchema = z.object({
  itemId: z.string().min(1, "ID item tidak valid."),
});

export async function deleteUmkmInventarisAction(
  input: unknown
): Promise<ActionResult<{ id: string }>> {
  try {
    await requireVerifiedUser(["KETUA_RT", "SEKRETARIS"]);
    const parsed = deleteItemSchema.safeParse(input);
    if (!parsed.success) {
      return {
        ok: false,
        error: parsed.error.issues[0]?.message ?? "ID item tidak valid.",
      };
    }

    const existing = await prisma.umkmInventaris.findUnique({
      where: { id: parsed.data.itemId },
      select: { id: true, namaItem: true, tipeData: true },
    });

    if (!existing) {
      return { ok: false, error: "Data UMKM atau Inventaris tidak ditemukan." };
    }

    await prisma.umkmInventaris.delete({
      where: { id: existing.id },
    });

    revalidatePath("/");

    return {
      ok: true,
      message: `${existing.tipeData === "UMKM" ? "UMKM" : "Inventaris"} "${existing.namaItem}" berhasil dihapus.`,
      data: { id: existing.id },
    };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error ? err.message : "Gagal menghapus data UMKM/Inventaris.",
    };
  }
}
