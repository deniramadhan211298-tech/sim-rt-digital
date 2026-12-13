import type {
  JenisTransaksi,
  RoleWarga,
  StatusAduan,
  StatusBayar,
  StatusPoll,
  StatusSurat,
  StatusVerifikasi,
  TipeInfo,
  TipeUmkmInventaris,
} from "@/generated/prisma/enums";

export interface WargaDTO {
  id: string;
  nik: string;
  noKk: string;
  namaLengkap: string;
  blokAlamat: string;
  noWa: string;
  role: RoleWarga;
  statusVerifikasi: StatusVerifikasi;
  tanggalDaftarLabel: string;
}

export interface SuratDTO {
  id: string;
  nomorSuratResmi: string;
  tanggalPengajuanIso: string;
  tanggalPengajuanLabel: string;
  tanggalPengajuanShort: string;
  nikPemohon: string;
  namaPemohon: string;
  jenisSurat: string;
  keperluan: string;
  statusSurat: StatusSurat;
  disetujuiOleh: string | null;
  hashQr: string;
  blokAlamat?: string;
}

export interface AduanDTO {
  id: string;
  nomorAduan: string;
  tanggalLaporLabel: string;
  kategori: string;
  deskripsi: string;
  patokanAlamat: string;
  koordinatGps: string | null;
  urlBuktiFoto: string | null;
  pelapor: string;
  statusAduan: StatusAduan;
}

export interface KasDTO {
  id: string;
  nomorTransaksi: string;
  tanggalLabel: string;
  tanggalShort: string;
  periodeBulan: string;
  jenisTransaksi: JenisTransaksi;
  noKkTerkait: string | null;
  namaKeterangan: string;
  nominal: number;
  statusBayar: StatusBayar;
  dicatatOleh: string;
}

export interface KkIuranComplianceDTO {
  noKk: string;
  kepalaKeluarga: string;
  blokAlamat: string;
  statusIuran: "LUNAS" | "BELUM";
  nominal: number;
}

export interface KasSummaryDTO {
  periodeBulan: string;
  periodeLabel: string;
  saldoAwal: number;
  totalPemasukan: number;
  totalPengeluaran: number;
  totalBankSampah: number;
  saldoAkhir: number;
  kepatuhanKk: KkIuranComplianceDTO[];
}

export interface PollOptionStat {
  label: string;
  count: number;
  percentage: number;
}

export interface PollDTO {
  id: string;
  judulMusyawarah: string;
  deskripsi: string;
  statusPoll: StatusPoll;
  tanggalBuatLabel: string;
  totalSuara: number;
  options: PollOptionStat[];
  userVotedOption: string | null;
}

export interface UmkmInventarisDTO {
  id: string;
  tipeData: TipeUmkmInventaris;
  namaItem: string;
  kategoriPemilik: string;
  deskripsi: string;
  kontakWa: string;
  stokTotal: number;
  stokTersedia: number;
}

export interface InfoRondaDTO {
  id: string;
  tipeInfo: TipeInfo;
  judulHari: string;
  isiPetugas: string;
  tanggalUpdateLabel: string;
}

export interface MonthlyCashflowBar {
  periodeBulan: string;
  label: string;
  pemasukan: number;
  pengeluaran: number;
}

export interface DashboardOverviewDTO {
  totalKkTerdaftar: number;
  totalSuratTerbit: number;
  saldoKasBerjalan: number;
  kepatuhanIuranPersen: number;
  kkSudahLunasBulanIni: number;
  periodeAktif: string;
  pendingWargaCount: number;
  pendingSuratCount: number;
  aduanBaruCount: number;
  tickerPengumuman: InfoRondaDTO[];
  monthlyCashflow: MonthlyCashflowBar[];
}

export interface PaginatedResult<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}

export interface PengaturanLingkunganDTO {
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
  updatedAtLabel: string;
}

export const DEFAULT_PENGATURAN_LINGKUNGAN: PengaturanLingkunganDTO = {
  id: "default",
  namaRtRw: "RT 03 / RW 08",
  namaKampungKelurahan: "Kelurahan Sukamaju",
  namaKecamatan: "Kecamatan Sukamaju",
  namaKabupatenKota: "Kota Bandung",
  tempatTandaTangan: "Sukamaju",
  alamatSekretariat: "Balai Warga Blok A1 No. 01",
  namaKetuaRt: "H. Ahmad Fauzi",
  namaBendahara: "Siti Rahmawati, S.E.",
  logoDataUrl: null,
  stempelAtas: "PENGURUS RT 03 • RW 08",
  stempelBawah: "KELURAHAN SUKAMAJU",
  stempelBendaharaAtas: "BENDAHARA • RT 03 / RW 08",
  stempelBendaharaTengah: "SAH • TTE KAS",
  stempelBendaharaBawah: "TERVERIFIKASI SISTEM",
  updatedAtLabel: "-",
};
