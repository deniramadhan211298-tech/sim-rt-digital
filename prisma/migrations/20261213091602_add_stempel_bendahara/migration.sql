-- AlterTable
ALTER TABLE "PengaturanLingkungan" ADD COLUMN     "stempelBendaharaAtas" TEXT NOT NULL DEFAULT 'BENDAHARA • RT 03 / RW 08',
ADD COLUMN     "stempelBendaharaBawah" TEXT NOT NULL DEFAULT 'TERVERIFIKASI SISTEM',
ADD COLUMN     "stempelBendaharaTengah" TEXT NOT NULL DEFAULT 'SAH • TTE KAS';
