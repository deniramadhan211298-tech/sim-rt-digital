-- CreateEnum
CREATE TYPE "RoleWarga" AS ENUM ('WARGA', 'KETUA_RT', 'BENDAHARA', 'SEKRETARIS');

-- CreateEnum
CREATE TYPE "StatusVerifikasi" AS ENUM ('TERVERIFIKASI', 'PENDING');

-- CreateEnum
CREATE TYPE "StatusSurat" AS ENUM ('TERBIT', 'MENUNGGU');

-- CreateEnum
CREATE TYPE "StatusAduan" AS ENUM ('BARU', 'DIPROSES', 'SELESAI');

-- CreateEnum
CREATE TYPE "JenisTransaksi" AS ENUM ('IURAN_WARGA', 'PEMASUKAN_LAIN', 'PENGELUARAN', 'BANK_SAMPAH');

-- CreateEnum
CREATE TYPE "StatusBayar" AS ENUM ('LUNAS', 'BELUM');

-- CreateEnum
CREATE TYPE "StatusPoll" AS ENUM ('AKTIF', 'DITUTUP');

-- CreateEnum
CREATE TYPE "TipeUmkmInventaris" AS ENUM ('UMKM', 'INVENTARIS');

-- CreateEnum
CREATE TYPE "TipeInfo" AS ENUM ('PENGUMUMAN', 'JADWAL_RONDA');

-- CreateTable
CREATE TABLE "MasterWarga" (
    "id" TEXT NOT NULL,
    "nik" TEXT NOT NULL,
    "noKk" TEXT NOT NULL,
    "namaLengkap" TEXT NOT NULL,
    "blokAlamat" TEXT NOT NULL,
    "noWa" TEXT NOT NULL,
    "pinHash" TEXT NOT NULL,
    "role" "RoleWarga" NOT NULL DEFAULT 'WARGA',
    "statusVerifikasi" "StatusVerifikasi" NOT NULL DEFAULT 'PENDING',
    "tanggalDaftar" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MasterWarga_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PengajuanSurat" (
    "id" TEXT NOT NULL,
    "nomorSuratResmi" TEXT NOT NULL,
    "tanggalPengajuan" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "nikPemohon" TEXT NOT NULL,
    "namaPemohon" TEXT NOT NULL,
    "jenisSurat" TEXT NOT NULL,
    "keperluan" TEXT NOT NULL,
    "statusSurat" "StatusSurat" NOT NULL DEFAULT 'MENUNGGU',
    "disetujuiOleh" TEXT,
    "hashQr" TEXT NOT NULL,

    CONSTRAINT "PengajuanSurat_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LaporAduan" (
    "id" TEXT NOT NULL,
    "nomorAduan" TEXT NOT NULL,
    "tanggalLapor" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kategori" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "patokanAlamat" TEXT NOT NULL,
    "koordinatGps" TEXT,
    "urlBuktiFoto" TEXT,
    "pelapor" TEXT NOT NULL,
    "statusAduan" "StatusAduan" NOT NULL DEFAULT 'BARU',

    CONSTRAINT "LaporAduan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KasIuran" (
    "id" TEXT NOT NULL,
    "nomorTransaksi" TEXT NOT NULL,
    "tanggal" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "periodeBulan" TEXT NOT NULL,
    "jenisTransaksi" "JenisTransaksi" NOT NULL,
    "noKkTerkait" TEXT,
    "namaKeterangan" TEXT NOT NULL,
    "nominal" INTEGER NOT NULL,
    "statusBayar" "StatusBayar" NOT NULL DEFAULT 'LUNAS',
    "dicatatOleh" TEXT NOT NULL,

    CONSTRAINT "KasIuran_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvotingPolling" (
    "id" TEXT NOT NULL,
    "judulMusyawarah" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "opsi1" TEXT NOT NULL,
    "opsi2" TEXT NOT NULL,
    "opsi3" TEXT,
    "statusPoll" "StatusPoll" NOT NULL DEFAULT 'AKTIF',
    "tanggalBuat" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvotingPolling_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EvotingSuara" (
    "id" TEXT NOT NULL,
    "pollId" TEXT NOT NULL,
    "noKk" TEXT NOT NULL,
    "pilihanOpsi" TEXT NOT NULL,
    "waktuVote" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "EvotingSuara_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UmkmInventaris" (
    "id" TEXT NOT NULL,
    "tipeData" "TipeUmkmInventaris" NOT NULL,
    "namaItem" TEXT NOT NULL,
    "kategoriPemilik" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "kontakWa" TEXT NOT NULL,
    "stokTotal" INTEGER NOT NULL DEFAULT 0,
    "stokTersedia" INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT "UmkmInventaris_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PengumumanRonda" (
    "id" TEXT NOT NULL,
    "tipeInfo" "TipeInfo" NOT NULL,
    "judulHari" TEXT NOT NULL,
    "isiPetugas" TEXT NOT NULL,
    "tanggalUpdate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PengumumanRonda_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "MasterWarga_nik_key" ON "MasterWarga"("nik");

-- CreateIndex
CREATE INDEX "MasterWarga_noKk_idx" ON "MasterWarga"("noKk");

-- CreateIndex
CREATE INDEX "MasterWarga_statusVerifikasi_idx" ON "MasterWarga"("statusVerifikasi");

-- CreateIndex
CREATE UNIQUE INDEX "PengajuanSurat_nomorSuratResmi_key" ON "PengajuanSurat"("nomorSuratResmi");

-- CreateIndex
CREATE UNIQUE INDEX "PengajuanSurat_hashQr_key" ON "PengajuanSurat"("hashQr");

-- CreateIndex
CREATE INDEX "PengajuanSurat_nikPemohon_idx" ON "PengajuanSurat"("nikPemohon");

-- CreateIndex
CREATE INDEX "PengajuanSurat_statusSurat_idx" ON "PengajuanSurat"("statusSurat");

-- CreateIndex
CREATE INDEX "PengajuanSurat_tanggalPengajuan_idx" ON "PengajuanSurat"("tanggalPengajuan");

-- CreateIndex
CREATE UNIQUE INDEX "LaporAduan_nomorAduan_key" ON "LaporAduan"("nomorAduan");

-- CreateIndex
CREATE INDEX "LaporAduan_kategori_idx" ON "LaporAduan"("kategori");

-- CreateIndex
CREATE INDEX "LaporAduan_statusAduan_idx" ON "LaporAduan"("statusAduan");

-- CreateIndex
CREATE INDEX "LaporAduan_tanggalLapor_idx" ON "LaporAduan"("tanggalLapor");

-- CreateIndex
CREATE UNIQUE INDEX "KasIuran_nomorTransaksi_key" ON "KasIuran"("nomorTransaksi");

-- CreateIndex
CREATE INDEX "KasIuran_periodeBulan_idx" ON "KasIuran"("periodeBulan");

-- CreateIndex
CREATE INDEX "KasIuran_jenisTransaksi_idx" ON "KasIuran"("jenisTransaksi");

-- CreateIndex
CREATE INDEX "KasIuran_noKkTerkait_idx" ON "KasIuran"("noKkTerkait");

-- CreateIndex
CREATE INDEX "KasIuran_tanggal_idx" ON "KasIuran"("tanggal");

-- CreateIndex
CREATE INDEX "EvotingPolling_statusPoll_idx" ON "EvotingPolling"("statusPoll");

-- CreateIndex
CREATE UNIQUE INDEX "EvotingSuara_pollId_noKk_key" ON "EvotingSuara"("pollId", "noKk");

-- CreateIndex
CREATE INDEX "UmkmInventaris_tipeData_idx" ON "UmkmInventaris"("tipeData");

-- CreateIndex
CREATE INDEX "PengumumanRonda_tipeInfo_idx" ON "PengumumanRonda"("tipeInfo");

-- CreateIndex
CREATE INDEX "PengumumanRonda_tanggalUpdate_idx" ON "PengumumanRonda"("tanggalUpdate");

-- AddForeignKey
ALTER TABLE "EvotingSuara" ADD CONSTRAINT "EvotingSuara_pollId_fkey" FOREIGN KEY ("pollId") REFERENCES "EvotingPolling"("id") ON DELETE CASCADE ON UPDATE CASCADE;
