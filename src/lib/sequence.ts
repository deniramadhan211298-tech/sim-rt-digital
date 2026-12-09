import type { Prisma } from "@/generated/prisma/client";
import { getWibDateStamp } from "@/lib/format";

export async function generateDailySequence(
  tx: Prisma.TransactionClient,
  kind: "SRT" | "ADU" | "KAS"
): Promise<string> {
  const dateStamp = getWibDateStamp();
  const prefix = `${kind}-${dateStamp}-`;

  let latestCode: string | null = null;

  if (kind === "SRT") {
    const latest = await tx.pengajuanSurat.findFirst({
      where: { nomorSuratResmi: { startsWith: prefix } },
      orderBy: { nomorSuratResmi: "desc" },
      select: { nomorSuratResmi: true },
    });
    latestCode = latest?.nomorSuratResmi ?? null;
  } else if (kind === "ADU") {
    const latest = await tx.laporAduan.findFirst({
      where: { nomorAduan: { startsWith: prefix } },
      orderBy: { nomorAduan: "desc" },
      select: { nomorAduan: true },
    });
    latestCode = latest?.nomorAduan ?? null;
  } else {
    const latest = await tx.kasIuran.findFirst({
      where: { nomorTransaksi: { startsWith: prefix } },
      orderBy: { nomorTransaksi: "desc" },
      select: { nomorTransaksi: true },
    });
    latestCode = latest?.nomorTransaksi ?? null;
  }

  let nextNumber = 1;
  if (latestCode) {
    const suffix = latestCode.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed >= 1) {
      nextNumber = parsed + 1;
    }
  }

  return `${prefix}${String(nextNumber).padStart(4, "0")}`;
}
