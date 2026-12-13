const WIB_TIMEZONE = "Asia/Jakarta";

export function formatWibDateTime(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  const formatted = new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  }).format(date);
  return `${formatted} WIB`;
}

export function formatWibDate(input: Date | string): string {
  const date = typeof input === "string" ? new Date(input) : input;
  if (Number.isNaN(date.getTime())) return "-";
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    day: "2-digit",
    month: "long",
    year: "numeric",
  }).format(date);
}

export function getWibDateStamp(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  const day = parts.find((p) => p.type === "day")?.value ?? "01";
  return `${year}${month}${day}`;
}

export function getCurrentPeriodeBulan(date: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: WIB_TIMEZONE,
    year: "numeric",
    month: "2-digit",
  }).formatToParts(date);

  const year = parts.find((p) => p.type === "year")?.value ?? "2026";
  const month = parts.find((p) => p.type === "month")?.value ?? "01";
  return `${year}-${month}`;
}

export function formatPeriodeLabel(periodeBulan: string): string {
  const [yearStr, monthStr] = periodeBulan.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return periodeBulan;
  const date = new Date(Date.UTC(year, month - 1, 15));
  return new Intl.DateTimeFormat("id-ID", {
    timeZone: WIB_TIMEZONE,
    month: "long",
    year: "numeric",
  }).format(date);
}

export function formatRupiah(nominal: number): string {
  const safe = Number.isFinite(nominal) ? nominal : 0;
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    maximumFractionDigits: 0,
  }).format(safe);
}

export function formatWhatsAppUrl(phone: string, message?: string): string {
  const digits = phone.replace(/\D/g, "");
  const normalized = digits.startsWith("0")
    ? `62${digits.slice(1)}`
    : digits.startsWith("62")
      ? digits
      : `62${digits}`;
  const encodedMsg = message ? `?text=${encodeURIComponent(message)}` : "";
  return `https://wa.me/${normalized}${encodedMsg}`;
}

export function stripRtSuffix(blokAlamat: string): string {
  return blokAlamat
    .replace(/,?\s*RT\s*\d+\s*\/\s*RW\s*\d+/gi, "")
    .replace(/,\s*$/, "")
    .trim();
}

export function formatAlamatWarga(
  blokAlamat: string,
  namaRtRw: string
): string {
  const houseOnly = stripRtSuffix(blokAlamat);
  if (!houseOnly) return namaRtRw;
  return `${houseOnly}, ${namaRtRw}`;
}
