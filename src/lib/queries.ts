import { prisma } from "@/lib/db";
import {
  formatAlamatWarga,
  formatPeriodeLabel,
  formatWibDate,
  formatWibDateTime,
  getCurrentPeriodeBulan,
} from "@/lib/format";
import {
  DEFAULT_PENGATURAN_LINGKUNGAN,
  type AduanDTO,
  type DashboardOverviewDTO,
  type InfoRondaDTO,
  type KasDTO,
  type KasSummaryDTO,
  type KkIuranComplianceDTO,
  type MonthlyCashflowBar,
  type PaginatedResult,
  type PengaturanLingkunganDTO,
  type PollDTO,
  type SuratDTO,
  type UmkmInventarisDTO,
  type WargaDTO,
} from "@/types/sim";
import type {
  JenisTransaksi,
  StatusAduan,
  StatusBayar,
  StatusSurat,
  StatusVerifikasi,
  TipeInfo,
  TipeUmkmInventaris,
} from "@/generated/prisma/enums";

export async function getDashboardOverview(): Promise<DashboardOverviewDTO> {
  const periodeAktif = getCurrentPeriodeBulan();

  const [
    verifiedWargaList,
    totalSuratTerbit,
    pendingSuratCount,
    pendingWargaCount,
    aduanBaruCount,
    kasLunasAll,
    iuranLunasBulanIni,
    pengumumanRows,
  ] = await Promise.all([
    prisma.masterWarga.findMany({
      where: { statusVerifikasi: "TERVERIFIKASI" },
      select: { noKk: true },
    }),
    prisma.pengajuanSurat.count({ where: { statusSurat: "TERBIT" } }),
    prisma.pengajuanSurat.count({ where: { statusSurat: "MENUNGGU" } }),
    prisma.masterWarga.count({ where: { statusVerifikasi: "PENDING" } }),
    prisma.laporAduan.count({ where: { statusAduan: { in: ["BARU", "DIPROSES"] } } }),
    prisma.kasIuran.findMany({
      where: { statusBayar: "LUNAS" },
      select: { periodeBulan: true, jenisTransaksi: true, nominal: true },
    }),
    prisma.kasIuran.findMany({
      where: {
        periodeBulan: periodeAktif,
        jenisTransaksi: "IURAN_WARGA",
        statusBayar: "LUNAS",
        noKkTerkait: { not: null },
      },
      select: { noKkTerkait: true },
    }),
    prisma.pengumumanRonda.findMany({
      where: { tipeInfo: "PENGUMUMAN" },
      orderBy: { tanggalUpdate: "desc" },
      take: 6,
    }),
  ]);

  const distinctKk = new Set(verifiedWargaList.map((w) => w.noKk));
  const totalKkTerdaftar = distinctKk.size;

  const lunasKkSet = new Set(
    iuranLunasBulanIni.map((item) => item.noKkTerkait).filter(Boolean) as string[]
  );
  const kkSudahLunasBulanIni = Array.from(distinctKk).filter((kk) =>
    lunasKkSet.has(kk)
  ).length;

  const kepatuhanIuranPersen =
    totalKkTerdaftar > 0
      ? Math.round((kkSudahLunasBulanIni / totalKkTerdaftar) * 100)
      : 0;

  let saldoKasBerjalan = 0;
  const monthlyMap = new Map<string, { pemasukan: number; pengeluaran: number }>();

  for (const row of kasLunasAll) {
    const bucket = monthlyMap.get(row.periodeBulan) ?? {
      pemasukan: 0,
      pengeluaran: 0,
    };
    if (row.jenisTransaksi === "PENGELUARAN") {
      saldoKasBerjalan -= row.nominal;
      bucket.pengeluaran += row.nominal;
    } else {
      saldoKasBerjalan += row.nominal;
      bucket.pemasukan += row.nominal;
    }
    monthlyMap.set(row.periodeBulan, bucket);
  }

  const sortedPeriods = Array.from(monthlyMap.keys()).sort().slice(-5);
  const monthlyCashflow: MonthlyCashflowBar[] = sortedPeriods.map((periode) => {
    const entry = monthlyMap.get(periode)!;
    return {
      periodeBulan: periode,
      label: formatPeriodeLabel(periode),
      pemasukan: entry.pemasukan,
      pengeluaran: entry.pengeluaran,
    };
  });

  const tickerPengumuman: InfoRondaDTO[] = pengumumanRows.map((row) => ({
    id: row.id,
    tipeInfo: row.tipeInfo,
    judulHari: row.judulHari,
    isiPetugas: row.isiPetugas,
    tanggalUpdateLabel: formatWibDateTime(row.tanggalUpdate),
  }));

  return {
    totalKkTerdaftar,
    totalSuratTerbit,
    saldoKasBerjalan,
    kepatuhanIuranPersen,
    kkSudahLunasBulanIni,
    periodeAktif,
    pendingWargaCount,
    pendingSuratCount,
    aduanBaruCount,
    tickerPengumuman,
    monthlyCashflow,
  };
}

export async function querySurat(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  status?: StatusSurat | "ALL";
  nikOnly?: string;
}): Promise<PaginatedResult<SuratDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params.pageSize ?? 8));
  const search = params.search?.trim() ?? "";

  const where = {
    ...(params.status && params.status !== "ALL"
      ? { statusSurat: params.status }
      : {}),
    ...(params.nikOnly ? { nikPemohon: params.nikOnly } : {}),
    ...(search
      ? {
          OR: [
            { nomorSuratResmi: { contains: search, mode: "insensitive" as const } },
            { namaPemohon: { contains: search, mode: "insensitive" as const } },
            { jenisSurat: { contains: search, mode: "insensitive" as const } },
            { nikPemohon: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.pengajuanSurat.count({ where }),
    prisma.pengajuanSurat.findMany({
      where,
      orderBy: { tanggalPengajuan: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  const niks = Array.from(new Set(rows.map((r) => r.nikPemohon)));
  const [wargaLookup, pengaturan] = await Promise.all([
    niks.length > 0
      ? prisma.masterWarga.findMany({
          where: { nik: { in: niks } },
          select: { nik: true, blokAlamat: true },
        })
      : Promise.resolve([]),
    getPengaturanLingkungan(),
  ]);
  const alamatMap = new Map(wargaLookup.map((w) => [w.nik, w.blokAlamat]));

  return {
    items: rows.map((r) => ({
      id: r.id,
      nomorSuratResmi: r.nomorSuratResmi,
      tanggalPengajuanIso: r.tanggalPengajuan.toISOString(),
      tanggalPengajuanLabel: formatWibDateTime(r.tanggalPengajuan),
      tanggalPengajuanShort: formatWibDate(r.tanggalPengajuan),
      nikPemohon: r.nikPemohon,
      namaPemohon: r.namaPemohon,
      jenisSurat: r.jenisSurat,
      keperluan: r.keperluan,
      statusSurat: r.statusSurat,
      disetujuiOleh: r.disetujuiOleh,
      hashQr: r.hashQr,
      blokAlamat: formatAlamatWarga(
        alamatMap.get(r.nikPemohon) ?? "",
        pengaturan.namaRtRw
      ),
    })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function queryAduan(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  kategori?: string;
  status?: StatusAduan | "ALL";
}): Promise<PaginatedResult<AduanDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params.pageSize ?? 8));
  const search = params.search?.trim() ?? "";

  const where = {
    ...(params.kategori && params.kategori !== "ALL"
      ? { kategori: params.kategori }
      : {}),
    ...(params.status && params.status !== "ALL"
      ? { statusAduan: params.status }
      : {}),
    ...(search
      ? {
          OR: [
            { nomorAduan: { contains: search, mode: "insensitive" as const } },
            { deskripsi: { contains: search, mode: "insensitive" as const } },
            { patokanAlamat: { contains: search, mode: "insensitive" as const } },
            { pelapor: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.laporAduan.count({ where }),
    prisma.laporAduan.findMany({
      where,
      orderBy: { tanggalLapor: "desc" },
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      nomorAduan: r.nomorAduan,
      tanggalLaporLabel: formatWibDateTime(r.tanggalLapor),
      kategori: r.kategori,
      deskripsi: r.deskripsi,
      patokanAlamat: r.patokanAlamat,
      koordinatGps: r.koordinatGps,
      urlBuktiFoto: r.urlBuktiFoto,
      pelapor: r.pelapor,
      statusAduan: r.statusAduan,
    })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function queryKas(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  periodeBulan?: string;
  jenisTransaksi?: JenisTransaksi | "ALL";
  statusBayar?: StatusBayar | "ALL";
}): Promise<{
  pagination: PaginatedResult<KasDTO>;
  summary: KasSummaryDTO;
}> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params.pageSize ?? 10));
  const search = params.search?.trim() ?? "";
  const periodeTarget = params.periodeBulan?.trim() || getCurrentPeriodeBulan();

  const where = {
    ...(params.periodeBulan && params.periodeBulan !== "ALL"
      ? { periodeBulan: params.periodeBulan }
      : {}),
    ...(params.jenisTransaksi && params.jenisTransaksi !== "ALL"
      ? { jenisTransaksi: params.jenisTransaksi }
      : {}),
    ...(params.statusBayar && params.statusBayar !== "ALL"
      ? { statusBayar: params.statusBayar }
      : {}),
    ...(search
      ? {
          OR: [
            { nomorTransaksi: { contains: search, mode: "insensitive" as const } },
            { namaKeterangan: { contains: search, mode: "insensitive" as const } },
            { noKkTerkait: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows, allBeforePeriod, allInPeriod, verifiedWarga, pengaturan] =
    await Promise.all([
      prisma.kasIuran.count({ where }),
      prisma.kasIuran.findMany({
        where,
        orderBy: { tanggal: "desc" },
        skip: (page - 1) * pageSize,
        take: pageSize,
      }),
      prisma.kasIuran.findMany({
        where: {
          periodeBulan: { lt: periodeTarget },
          statusBayar: "LUNAS",
        },
        select: { jenisTransaksi: true, nominal: true },
      }),
      prisma.kasIuran.findMany({
        where: { periodeBulan: periodeTarget },
        select: {
          jenisTransaksi: true,
          nominal: true,
          statusBayar: true,
          noKkTerkait: true,
        },
      }),
      prisma.masterWarga.findMany({
        where: { statusVerifikasi: "TERVERIFIKASI" },
        orderBy: { tanggalDaftar: "asc" },
        select: { noKk: true, namaLengkap: true, blokAlamat: true },
      }),
      getPengaturanLingkungan(),
    ]);

  let saldoAwal = 0;
  for (const prev of allBeforePeriod) {
    saldoAwal += prev.jenisTransaksi === "PENGELUARAN" ? -prev.nominal : prev.nominal;
  }

  let totalPemasukan = 0;
  let totalPengeluaran = 0;
  let totalBankSampah = 0;

  const iuranMap = new Map<string, { status: "LUNAS" | "BELUM"; nominal: number }>();

  for (const item of allInPeriod) {
    if (item.statusBayar === "LUNAS") {
      if (item.jenisTransaksi === "PENGELUARAN") {
        totalPengeluaran += item.nominal;
      } else {
        totalPemasukan += item.nominal;
        if (item.jenisTransaksi === "BANK_SAMPAH") {
          totalBankSampah += item.nominal;
        }
      }
    }

    if (item.jenisTransaksi === "IURAN_WARGA" && item.noKkTerkait) {
      const existing = iuranMap.get(item.noKkTerkait);
      if (!existing || item.statusBayar === "LUNAS") {
        iuranMap.set(item.noKkTerkait, {
          status: item.statusBayar,
          nominal: item.nominal,
        });
      }
    }
  }

  const kkSeen = new Set<string>();
  const kepatuhanKk: KkIuranComplianceDTO[] = [];
  for (const w of verifiedWarga) {
    if (kkSeen.has(w.noKk)) continue;
    kkSeen.add(w.noKk);
    const record = iuranMap.get(w.noKk);
    kepatuhanKk.push({
      noKk: w.noKk,
      kepalaKeluarga: w.namaLengkap,
      blokAlamat: formatAlamatWarga(w.blokAlamat, pengaturan.namaRtRw),
      statusIuran: record?.status ?? "BELUM",
      nominal: record?.nominal ?? 100000,
    });
  }

  return {
    pagination: {
      items: rows.map((r) => ({
        id: r.id,
        nomorTransaksi: r.nomorTransaksi,
        tanggalLabel: formatWibDateTime(r.tanggal),
        tanggalShort: formatWibDate(r.tanggal),
        periodeBulan: r.periodeBulan,
        jenisTransaksi: r.jenisTransaksi,
        noKkTerkait: r.noKkTerkait,
        namaKeterangan: r.namaKeterangan,
        nominal: r.nominal,
        statusBayar: r.statusBayar,
        dicatatOleh: r.dicatatOleh,
      })),
      total,
      page,
      pageSize,
      hasMore: page * pageSize < total,
    },
    summary: {
      periodeBulan: periodeTarget,
      periodeLabel: formatPeriodeLabel(periodeTarget),
      saldoAwal,
      totalPemasukan,
      totalPengeluaran,
      totalBankSampah,
      saldoAkhir: saldoAwal + totalPemasukan - totalPengeluaran,
      kepatuhanKk,
    },
  };
}

export async function queryPolling(params: {
  page?: number;
  pageSize?: number;
  noKkCurrent?: string | null;
}): Promise<PaginatedResult<PollDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(20, Math.max(1, params.pageSize ?? 6));

  const [total, polls] = await Promise.all([
    prisma.evotingPolling.count(),
    prisma.evotingPolling.findMany({
      orderBy: [{ statusPoll: "asc" }, { tanggalBuat: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        suara: {
          select: { noKk: true, pilihanOpsi: true },
        },
      },
    }),
  ]);

  return {
    items: polls.map((p) => {
      const optionLabels = [p.opsi1, p.opsi2, p.opsi3].filter(
        (x): x is string => Boolean(x && x.trim())
      );
      const totalSuara = p.suara.length;
      const options = optionLabels.map((label) => {
        const count = p.suara.filter((s) => s.pilihanOpsi === label).length;
        const percentage =
          totalSuara > 0 ? Math.round((count / totalSuara) * 100) : 0;
        return { label, count, percentage };
      });

      const userVote = params.noKkCurrent
        ? p.suara.find((s) => s.noKk === params.noKkCurrent)?.pilihanOpsi ?? null
        : null;

      return {
        id: p.id,
        judulMusyawarah: p.judulMusyawarah,
        deskripsi: p.deskripsi,
        statusPoll: p.statusPoll,
        tanggalBuatLabel: formatWibDateTime(p.tanggalBuat),
        totalSuara,
        options,
        userVotedOption: userVote,
      };
    }),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function queryUmkmInventaris(params: {
  page?: number;
  pageSize?: number;
  tipeData?: TipeUmkmInventaris | "ALL";
  search?: string;
}): Promise<PaginatedResult<UmkmInventarisDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params.pageSize ?? 9));
  const search = params.search?.trim() ?? "";

  const where = {
    ...(params.tipeData && params.tipeData !== "ALL"
      ? { tipeData: params.tipeData }
      : {}),
    ...(search
      ? {
          OR: [
            { namaItem: { contains: search, mode: "insensitive" as const } },
            { kategoriPemilik: { contains: search, mode: "insensitive" as const } },
            { deskripsi: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows] = await Promise.all([
    prisma.umkmInventaris.count({ where }),
    prisma.umkmInventaris.findMany({
      where,
      orderBy: [{ tipeData: "asc" }, { namaItem: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      tipeData: r.tipeData,
      namaItem: r.namaItem,
      kategoriPemilik: r.kategoriPemilik,
      deskripsi: r.deskripsi,
      kontakWa: r.kontakWa,
      stokTotal: r.stokTotal,
      stokTersedia: r.stokTersedia,
    })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function queryInfoRonda(params?: {
  page?: number;
  pageSize?: number;
  tipeInfo?: TipeInfo | "ALL";
}): Promise<PaginatedResult<InfoRondaDTO>> {
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params?.pageSize ?? 12));

  const where =
    params?.tipeInfo && params.tipeInfo !== "ALL"
      ? { tipeInfo: params.tipeInfo }
      : {};

  const [total, rows] = await Promise.all([
    prisma.pengumumanRonda.count({ where }),
    prisma.pengumumanRonda.findMany({
      where,
      orderBy: [{ tipeInfo: "asc" }, { tanggalUpdate: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
    }),
  ]);

  return {
    items: rows.map((r) => ({
      id: r.id,
      tipeInfo: r.tipeInfo,
      judulHari: r.judulHari,
      isiPetugas: r.isiPetugas,
      tanggalUpdateLabel: formatWibDateTime(r.tanggalUpdate),
    })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function queryWarga(params: {
  page?: number;
  pageSize?: number;
  search?: string;
  statusVerifikasi?: StatusVerifikasi | "ALL";
}): Promise<PaginatedResult<WargaDTO>> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(30, Math.max(1, params.pageSize ?? 10));
  const search = params.search?.trim() ?? "";

  const where = {
    ...(params.statusVerifikasi && params.statusVerifikasi !== "ALL"
      ? { statusVerifikasi: params.statusVerifikasi }
      : {}),
    ...(search
      ? {
          OR: [
            { namaLengkap: { contains: search, mode: "insensitive" as const } },
            { nik: { contains: search, mode: "insensitive" as const } },
            { noKk: { contains: search, mode: "insensitive" as const } },
            { blokAlamat: { contains: search, mode: "insensitive" as const } },
          ],
        }
      : {}),
  };

  const [total, rows, pengaturan] = await Promise.all([
    prisma.masterWarga.count({ where }),
    prisma.masterWarga.findMany({
      where,
      orderBy: [{ statusVerifikasi: "desc" }, { tanggalDaftar: "desc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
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

  return {
    items: rows.map((r) => ({
      id: r.id,
      nik: r.nik,
      noKk: r.noKk,
      namaLengkap: r.namaLengkap,
      blokAlamat: formatAlamatWarga(r.blokAlamat, pengaturan.namaRtRw),
      noWa: r.noWa,
      role: r.role,
      statusVerifikasi: r.statusVerifikasi,
      tanggalDaftarLabel: formatWibDateTime(r.tanggalDaftar),
    })),
    total,
    page,
    pageSize,
    hasMore: page * pageSize < total,
  };
}

export async function getPengaturanLingkungan(): Promise<PengaturanLingkunganDTO> {
  try {
    const row = await prisma.pengaturanLingkungan.findUnique({
      where: { id: "default" },
    });
    if (!row) {
      return DEFAULT_PENGATURAN_LINGKUNGAN;
    }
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
  } catch {
    return DEFAULT_PENGATURAN_LINGKUNGAN;
  }
}
