import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import type { RoleWarga, StatusVerifikasi } from "@/generated/prisma/enums";

export const SESSION_COOKIE_NAME = "sim_rtrw_session";
const SESSION_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 hari

export interface SessionUser {
  id: string;
  nik: string;
  noKk: string;
  namaLengkap: string;
  blokAlamat: string;
  noWa: string;
  role: RoleWarga;
  statusVerifikasi: StatusVerifikasi;
}

function getJwtSecret(): Uint8Array {
  const secret = process.env.AUTH_SECRET;
  if (!secret) {
    if (process.env.NODE_ENV === "production") {
      throw new Error("AUTH_SECRET environment variable wajib disetel di production.");
    }
    return new TextEncoder().encode("sim-rtrw-dev-secret-change-in-production-32chars");
  }
  return new TextEncoder().encode(secret);
}

export async function hashPin(pin: string): Promise<string> {
  return bcrypt.hash(pin, 10);
}

export async function verifyPin(pin: string, hash: string): Promise<boolean> {
  return bcrypt.compare(pin, hash);
}

export async function createSessionToken(user: {
  id: string;
  nik: string;
  role: RoleWarga;
}): Promise<string> {
  return new SignJWT({
    sub: user.id,
    nik: user.nik,
    role: user.role,
  })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_TTL_SECONDS}s`)
    .sign(getJwtSecret());
}

export async function setSessionCookie(token: string): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
  });
}

export async function clearSessionCookie(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(SESSION_COOKIE_NAME);
}

export async function getCurrentUser(): Promise<SessionUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
    if (!token) return null;

    const { payload } = await jwtVerify(token, getJwtSecret());
    const userId = payload.sub;
    if (!userId || typeof userId !== "string") return null;

    const warga = await prisma.masterWarga.findUnique({
      where: { id: userId },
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

    return warga ?? null;
  } catch {
    return null;
  }
}

export async function requireVerifiedUser(
  allowedRoles?: RoleWarga[]
): Promise<SessionUser> {
  const user = await getCurrentUser();
  if (!user) {
    throw new Error("Silakan login terlebih dahulu untuk melakukan aksi ini.");
  }
  if (user.statusVerifikasi !== "TERVERIFIKASI") {
    throw new Error(
      "Akun Anda masih berstatus PENDING dan menunggu verifikasi oleh Ketua RT atau Sekretaris."
    );
  }
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    throw new Error(
      `Akses ditolak. Fitur ini khusus untuk peran: ${allowedRoles.join(", ")}.`
    );
  }
  return user;
}
