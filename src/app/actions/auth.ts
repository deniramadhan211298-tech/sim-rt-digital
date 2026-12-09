"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import {
  clearSessionCookie,
  createSessionToken,
  hashPin,
  setSessionCookie,
  verifyPin,
  type SessionUser,
} from "@/lib/auth";
import { loginWargaSchema, registerWargaSchema } from "@/lib/validators";
import type { RoleWarga } from "@/generated/prisma/enums";

export type ActionResult<T = unknown> =
  | { ok: true; data: T; message?: string }
  | { ok: false; error: string };

const DEMO_NIK_BY_ROLE: Record<RoleWarga, string> = {
  KETUA_RT: "3273011001800001",
  BENDAHARA: "3273011505850002",
  SEKRETARIS: "3273012008880003",
  WARGA: "3273011203920004",
};

export async function loginAction(
  input: unknown
): Promise<ActionResult<SessionUser>> {
  const parsed = loginWargaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data login tidak valid.",
    };
  }

  const warga = await prisma.masterWarga.findUnique({
    where: { nik: parsed.data.nik },
  });

  if (!warga) {
    return { ok: false, error: "NIK tidak terdaftar di sistem RT 03/RW 08." };
  }

  const valid = await verifyPin(parsed.data.pin, warga.pinHash);
  if (!valid) {
    return { ok: false, error: "PIN/Password salah. Silakan periksa kembali." };
  }

  const token = await createSessionToken({
    id: warga.id,
    nik: warga.nik,
    role: warga.role,
  });
  await setSessionCookie(token);
  revalidatePath("/");

  return {
    ok: true,
    message: `Selamat datang, ${warga.namaLengkap}!`,
    data: {
      id: warga.id,
      nik: warga.nik,
      noKk: warga.noKk,
      namaLengkap: warga.namaLengkap,
      blokAlamat: warga.blokAlamat,
      noWa: warga.noWa,
      role: warga.role,
      statusVerifikasi: warga.statusVerifikasi,
    },
  };
}

export async function demoQuickLoginAction(
  role: RoleWarga
): Promise<ActionResult<SessionUser>> {
  const nik = DEMO_NIK_BY_ROLE[role];
  if (!nik) {
    return { ok: false, error: "Role demo tidak dikenali." };
  }

  const warga = await prisma.masterWarga.findUnique({
    where: { nik },
  });

  if (!warga) {
    return {
      ok: false,
      error: "Akun demo belum tersedia di database. Jalankan seed terlebih dahulu.",
    };
  }

  const token = await createSessionToken({
    id: warga.id,
    nik: warga.nik,
    role: warga.role,
  });
  await setSessionCookie(token);
  revalidatePath("/");

  return {
    ok: true,
    message: `Masuk sebagai demo ${warga.role} (${warga.namaLengkap}).`,
    data: {
      id: warga.id,
      nik: warga.nik,
      noKk: warga.noKk,
      namaLengkap: warga.namaLengkap,
      blokAlamat: warga.blokAlamat,
      noWa: warga.noWa,
      role: warga.role,
      statusVerifikasi: warga.statusVerifikasi,
    },
  };
}

export async function registerAction(
  input: unknown
): Promise<ActionResult<SessionUser>> {
  const parsed = registerWargaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? "Data pendaftaran tidak valid.",
    };
  }

  const existing = await prisma.masterWarga.findUnique({
    where: { nik: parsed.data.nik },
    select: { id: true },
  });

  if (existing) {
    return {
      ok: false,
      error: "NIK sudah terdaftar. Silakan masuk menggunakan NIK & PIN Anda.",
    };
  }

  const pinHash = await hashPin(parsed.data.pin);
  const created = await prisma.masterWarga.create({
    data: {
      nik: parsed.data.nik,
      noKk: parsed.data.noKk,
      namaLengkap: parsed.data.namaLengkap,
      blokAlamat: parsed.data.blokAlamat,
      noWa: parsed.data.noWa,
      pinHash,
      role: "WARGA",
      statusVerifikasi: "PENDING",
    },
  });

  const token = await createSessionToken({
    id: created.id,
    nik: created.nik,
    role: created.role,
  });
  await setSessionCookie(token);
  revalidatePath("/");

  return {
    ok: true,
    message:
      "Pendaftaran berhasil! Akun berstatus PENDING dan menunggu verifikasi Ketua RT/Sekretaris.",
    data: {
      id: created.id,
      nik: created.nik,
      noKk: created.noKk,
      namaLengkap: created.namaLengkap,
      blokAlamat: created.blokAlamat,
      noWa: created.noWa,
      role: created.role,
      statusVerifikasi: created.statusVerifikasi,
    },
  };
}

export async function logoutAction(): Promise<ActionResult<null>> {
  await clearSessionCookie();
  revalidatePath("/");
  return { ok: true, data: null, message: "Anda telah keluar dari sesi." };
}
