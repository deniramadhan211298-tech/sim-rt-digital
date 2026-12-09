-- CreateTable
CREATE TABLE "PengaturanLingkungan" (
    "id" TEXT NOT NULL DEFAULT 'default',
    "namaRtRw" TEXT NOT NULL DEFAULT 'RT 03 / RW 08',
    "namaKampungKelurahan" TEXT NOT NULL DEFAULT 'Kelurahan Sukamaju',
    "alamatSekretariat" TEXT NOT NULL DEFAULT 'Balai Warga Blok A1 No. 01',
    "namaKetuaRt" TEXT NOT NULL DEFAULT 'H. Ahmad Fauzi',
    "namaBendahara" TEXT NOT NULL DEFAULT 'Siti Rahmawati, S.E.',
    "logoDataUrl" TEXT,
    "stempelAtas" TEXT NOT NULL DEFAULT 'PENGURUS RT 03 • RW 08',
    "stempelBawah" TEXT NOT NULL DEFAULT 'KELURAHAN SUKAMAJU',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "PengaturanLingkungan_pkey" PRIMARY KEY ("id")
);
