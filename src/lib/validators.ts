import { z } from "zod";

export const registerWargaSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK wajib 16 digit angka."),
  noKk: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "Nomor KK wajib 16 digit angka."),
  namaLengkap: z
    .string()
    .trim()
    .min(3, "Nama lengkap minimal 3 karakter.")
    .max(100, "Nama lengkap maksimal 100 karakter."),
  blokAlamat: z
    .string()
    .trim()
    .min(2, "Blok/Alamat wajib diisi.")
    .max(120, "Blok/Alamat maksimal 120 karakter."),
  noWa: z
    .string()
    .trim()
    .regex(/^(\+?62|0)8\d{7,13}$/, "Nomor WhatsApp tidak valid (contoh: 081234567890)."),
  pin: z
    .string()
    .min(6, "PIN/Password minimal 6 karakter.")
    .max(32, "PIN/Password maksimal 32 karakter."),
});

export const loginWargaSchema = z.object({
  nik: z
    .string()
    .trim()
    .regex(/^\d{16}$/, "NIK wajib 16 digit angka."),
  pin: z.string().min(4, "PIN/Password wajib diisi."),
});

export const createSuratSchema = z.object({
  jenisSurat: z.enum([
    "Surat Keterangan Domisili",
    "Surat Pengantar SKCK",
    "Surat Keterangan Usaha",
    "Surat Keterangan Tidak Mampu",
    "Surat Pengantar Nikah",
    "Surat Pengantar Pindah",
    "Surat Keterangan Kelahiran/Kematian",
  ]),
  keperluan: z
    .string()
    .trim()
    .min(5, "Keperluan surat minimal 5 karakter.")
    .max(300, "Keperluan surat maksimal 300 karakter."),
});

export const createAduanSchema = z.object({
  kategori: z.enum([
    "Fasilitas & Lampu Jalan",
    "Kebersihan",
    "Keamanan",
    "Sosial",
  ]),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Deskripsi kejadian minimal 10 karakter.")
    .max(1000, "Deskripsi kejadian maksimal 1000 karakter."),
  patokanAlamat: z
    .string()
    .trim()
    .min(3, "Patokan alamat minimal 3 karakter.")
    .max(180, "Patokan alamat maksimal 180 karakter."),
  koordinatGps: z
    .string()
    .trim()
    .max(80, "Koordinat tidak valid.")
    .optional()
    .nullable(),
  urlBuktiFoto: z
    .string()
    .max(900_000, "Ukuran foto terkompresi terlalu besar.")
    .optional()
    .nullable(),
  anonim: z.boolean().default(false),
});

export const updateStatusAduanSchema = z.object({
  aduanId: z.string().min(1),
  statusAduan: z.enum(["BARU", "DIPROSES", "SELESAI"]),
});

export const createKasSchema = z.object({
  periodeBulan: z
    .string()
    .regex(/^\d{4}-\d{2}$/, "Format periode harus YYYY-MM."),
  jenisTransaksi: z.enum([
    "IURAN_WARGA",
    "PEMASUKAN_LAIN",
    "PENGELUARAN",
    "BANK_SAMPAH",
  ]),
  noKkTerkait: z
    .string()
    .trim()
    .refine(
      (val) => val === "" || /^\d{16}$/.test(val),
      "Nomor KK terkait harus 16 digit atau dikosongkan."
    )
    .optional()
    .nullable(),
  namaKeterangan: z
    .string()
    .trim()
    .min(3, "Keterangan transaksi minimal 3 karakter.")
    .max(200, "Keterangan transaksi maksimal 200 karakter."),
  nominal: z
    .number({ error: "Nominal harus berupa angka." })
    .int("Nominal harus bilangan bulat.")
    .positive("Nominal harus lebih dari 0.")
    .max(500_000_000, "Nominal melebihi batas transaksi."),
  statusBayar: z.enum(["LUNAS", "BELUM"]),
});

export const updateStatusKasSchema = z.object({
  kasId: z.string().min(1),
  statusBayar: z.enum(["LUNAS", "BELUM"]),
});

export const createPollSchema = z.object({
  judulMusyawarah: z
    .string()
    .trim()
    .min(5, "Judul musyawarah minimal 5 karakter.")
    .max(160, "Judul musyawarah maksimal 160 karakter."),
  deskripsi: z
    .string()
    .trim()
    .min(10, "Deskripsi minimal 10 karakter.")
    .max(1000, "Deskripsi maksimal 1000 karakter."),
  opsi1: z.string().trim().min(1, "Opsi 1 wajib diisi.").max(120),
  opsi2: z.string().trim().min(1, "Opsi 2 wajib diisi.").max(120),
  opsi3: z.string().trim().max(120).optional().nullable(),
});

export const castVoteSchema = z.object({
  pollId: z.string().min(1),
  pilihanOpsi: z.string().trim().min(1, "Pilihan opsi wajib dipilih."),
});

export const createUmkmInventarisSchema = z.object({
  tipeData: z.enum(["UMKM", "INVENTARIS"]),
  namaItem: z.string().trim().min(2, "Nama item minimal 2 karakter.").max(120),
  kategoriPemilik: z
    .string()
    .trim()
    .min(2, "Kategori/pemilik minimal 2 karakter.")
    .max(120),
  deskripsi: z
    .string()
    .trim()
    .min(5, "Deskripsi minimal 5 karakter.")
    .max(600),
  kontakWa: z
    .string()
    .trim()
    .regex(/^(\+?62|0)8\d{7,13}$/, "Nomor WhatsApp tidak valid."),
  stokTotal: z.number().int().min(0).max(10000),
  stokTersedia: z.number().int().min(0).max(10000),
});

export const pinjamInventarisSchema = z.object({
  itemId: z.string().min(1),
  jumlahPinjam: z.number().int().min(1, "Minimal pinjam 1 unit.").max(500),
  keperluan: z.string().trim().min(3, "Keperluan minimal 3 karakter.").max(200),
});

export const createPengumumanRondaSchema = z.object({
  tipeInfo: z.enum(["PENGUMUMAN", "JADWAL_RONDA"]),
  judulHari: z.string().trim().min(3, "Judul / Hari wajib diisi.").max(120),
  isiPetugas: z
    .string()
    .trim()
    .min(5, "Isi / Daftar Petugas minimal 5 karakter.")
    .max(1000),
});

export const updatePengaturanSchema = z.object({
  namaRtRw: z
    .string()
    .trim()
    .min(2, "Nama RT/RW minimal 2 karakter.")
    .max(40, "Nama RT/RW maksimal 40 karakter."),
  namaKampungKelurahan: z
    .string()
    .trim()
    .min(2, "Nama Kampung/Kelurahan minimal 2 karakter.")
    .max(80, "Nama Kampung/Kelurahan maksimal 80 karakter."),
  namaKecamatan: z
    .string()
    .trim()
    .min(2, "Nama Kecamatan minimal 2 karakter.")
    .max(80, "Nama Kecamatan maksimal 80 karakter."),
  namaKabupatenKota: z
    .string()
    .trim()
    .min(2, "Nama Kabupaten/Kota minimal 2 karakter.")
    .max(80, "Nama Kabupaten/Kota maksimal 80 karakter."),
  tempatTandaTangan: z
    .string()
    .trim()
    .min(2, "Tempat tanggal tanda tangan minimal 2 karakter.")
    .max(60, "Tempat tanggal tanda tangan maksimal 60 karakter."),
  alamatSekretariat: z
    .string()
    .trim()
    .min(3, "Alamat Sekretariat minimal 3 karakter.")
    .max(150, "Alamat Sekretariat maksimal 150 karakter."),
  namaKetuaRt: z
    .string()
    .trim()
    .min(2, "Nama Ketua RT minimal 2 karakter.")
    .max(80, "Nama Ketua RT maksimal 80 karakter."),
  namaBendahara: z
    .string()
    .trim()
    .min(2, "Nama Bendahara minimal 2 karakter.")
    .max(80, "Nama Bendahara maksimal 80 karakter."),
  logoDataUrl: z
    .string()
    .max(450_000, "Ukuran gambar logo terlalu besar (maks 350 KB).")
    .optional()
    .nullable(),
  stempelAtas: z
    .string()
    .trim()
    .min(2, "Teks stempel atas minimal 2 karakter.")
    .max(45, "Teks stempel atas maksimal 45 karakter."),
  stempelBawah: z
    .string()
    .trim()
    .min(2, "Teks stempel bawah minimal 2 karakter.")
    .max(45, "Teks stempel bawah maksimal 45 karakter."),
  stempelBendaharaAtas: z
    .string()
    .trim()
    .min(2, "Teks stempel Bendahara atas minimal 2 karakter.")
    .max(45, "Teks stempel Bendahara atas maksimal 45 karakter.")
    .optional(),
  stempelBendaharaTengah: z
    .string()
    .trim()
    .min(2, "Teks stempel Bendahara tengah minimal 2 karakter.")
    .max(30, "Teks stempel Bendahara tengah maksimal 30 karakter.")
    .optional(),
  stempelBendaharaBawah: z
    .string()
    .trim()
    .min(2, "Teks stempel Bendahara bawah minimal 2 karakter.")
    .max(45, "Teks stempel Bendahara bawah maksimal 45 karakter.")
    .optional(),
});

export const updateStempelBendaharaSchema = z.object({
  stempelBendaharaAtas: z
    .string()
    .trim()
    .min(2, "Teks atas minimal 2 karakter.")
    .max(45, "Teks atas maksimal 45 karakter."),
  stempelBendaharaTengah: z
    .string()
    .trim()
    .min(2, "Teks tengah minimal 2 karakter.")
    .max(30, "Teks tengah maksimal 30 karakter."),
  stempelBendaharaBawah: z
    .string()
    .trim()
    .min(2, "Teks bawah minimal 2 karakter.")
    .max(45, "Teks bawah maksimal 45 karakter."),
});
