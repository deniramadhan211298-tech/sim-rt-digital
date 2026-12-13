import dotenv from "dotenv";
import bcrypt from "bcryptjs";
import { neonConfig } from "@neondatabase/serverless";
import { PrismaNeon } from "@prisma/adapter-neon";
import { PrismaClient } from "../src/generated/prisma/client";

dotenv.config({ path: ".env.local" });
dotenv.config();

if (typeof globalThis.WebSocket !== "undefined") {
  neonConfig.webSocketConstructor = globalThis.WebSocket;
}

const connectionString = process.env.DATABASE_URL;
if (!connectionString) {
  throw new Error("DATABASE_URL belum tersedia untuk menjalankan seed.");
}

const prisma = new PrismaClient({
  adapter: new PrismaNeon({ connectionString }),
});

async function main() {
  const demoPinHash = await bcrypt.hash("123456", 10);

  // 1. MasterWarga (4 Role Demo Terverifikasi + 1 Pending + KK Tambahan)
  const wargaList = [
    {
      nik: "3273011001800001",
      noKk: "3273010101100001",
      namaLengkap: "H. Ahmad Fauzi",
      blokAlamat: "Blok A1 No. 01, RT 03/RW 08",
      noWa: "081234567001",
      role: "KETUA_RT" as const,
      statusVerifikasi: "TERVERIFIKASI" as const,
    },
    {
      nik: "3273011505850002",
      noKk: "3273010101100002",
      namaLengkap: "Siti Rahmawati, S.E.",
      blokAlamat: "Blok A2 No. 05, RT 03/RW 08",
      noWa: "081234567002",
      role: "BENDAHARA" as const,
      statusVerifikasi: "TERVERIFIKASI" as const,
    },
    {
      nik: "3273012008880003",
      noKk: "3273010101100003",
      namaLengkap: "Budi Santoso",
      blokAlamat: "Blok B1 No. 08, RT 03/RW 08",
      noWa: "081234567003",
      role: "SEKRETARIS" as const,
      statusVerifikasi: "TERVERIFIKASI" as const,
    },
    {
      nik: "3273011203920004",
      noKk: "3273010101100004",
      namaLengkap: "Andi Pratama",
      blokAlamat: "Blok B3 No. 12, RT 03/RW 08",
      noWa: "081234567004",
      role: "WARGA" as const,
      statusVerifikasi: "TERVERIFIKASI" as const,
    },
    {
      nik: "3273012507940005",
      noKk: "3273010101100005",
      namaLengkap: "Dewi Lestari",
      blokAlamat: "Blok C1 No. 03, RT 03/RW 08",
      noWa: "081234567005",
      role: "WARGA" as const,
      statusVerifikasi: "TERVERIFIKASI" as const,
    },
    {
      nik: "3273010911960006",
      noKk: "3273010101100006",
      namaLengkap: "Rizky Hidayat",
      blokAlamat: "Blok C2 No. 14, RT 03/RW 08",
      noWa: "081234567006",
      role: "WARGA" as const,
      statusVerifikasi: "PENDING" as const,
    },
  ];

  for (const w of wargaList) {
    await prisma.masterWarga.upsert({
      where: { nik: w.nik },
      update: {
        noKk: w.noKk,
        namaLengkap: w.namaLengkap,
        blokAlamat: w.blokAlamat,
        noWa: w.noWa,
        role: w.role,
        statusVerifikasi: w.statusVerifikasi,
      },
      create: {
        ...w,
        pinHash: demoPinHash,
      },
    });
  }

  // 2. PengajuanSurat (Idempotent by nomorSuratResmi)
  const suratList = [
    {
      nomorSuratResmi: "SRT-20261201-0001",
      tanggalPengajuan: new Date("2026-12-01T02:30:00Z"),
      nikPemohon: "3273011203920004",
      namaPemohon: "Andi Pratama",
      jenisSurat: "Surat Keterangan Domisili",
      keperluan: "Kelengkapan administrasi pembukaan rekening bank dan NPWP.",
      statusSurat: "TERBIT" as const,
      disetujuiOleh: "H. Ahmad Fauzi",
      hashQr: "rt03-rw08-srt-20261201-0001-verified",
    },
    {
      nomorSuratResmi: "SRT-20261205-0001",
      tanggalPengajuan: new Date("2026-12-05T04:15:00Z"),
      nikPemohon: "3273012507940005",
      namaPemohon: "Dewi Lestari",
      jenisSurat: "Surat Keterangan Usaha",
      keperluan: "Pengajuan izin usaha mikro kuliner rumahan (NIB OSS).",
      statusSurat: "TERBIT" as const,
      disetujuiOleh: "H. Ahmad Fauzi",
      hashQr: "rt03-rw08-srt-20261205-0001-verified",
    },
    {
      nomorSuratResmi: "SRT-20261209-0001",
      tanggalPengajuan: new Date("2026-12-09T01:45:00Z"),
      nikPemohon: "3273011203920004",
      namaPemohon: "Andi Pratama",
      jenisSurat: "Surat Pengantar SKCK",
      keperluan: "Persyaratan melamar pekerjaan di perusahaan swasta.",
      statusSurat: "MENUNGGU" as const,
      disetujuiOleh: null,
      hashQr: "rt03-rw08-srt-20261209-0001-pending",
    },
  ];

  for (const s of suratList) {
    await prisma.pengajuanSurat.upsert({
      where: { nomorSuratResmi: s.nomorSuratResmi },
      update: {},
      create: s,
    });
  }

  // 3. LaporAduan (Idempotent by nomorAduan)
  const aduanList = [
    {
      nomorAduan: "ADU-20261203-0001",
      tanggalLapor: new Date("2026-12-03T11:20:00Z"),
      kategori: "Fasilitas & Lampu Jalan",
      deskripsi:
        "Lampu penerangan jalan umum di pertigaan Blok B2 mati total sejak 2 malam terakhir, kondisi gelap saat warga pulang kerja.",
      patokanAlamat: "Pertigaan Pos Ronda Blok B2",
      koordinatGps: "-6.917464, 107.619123",
      urlBuktiFoto: null,
      pelapor: "Andi Pratama",
      statusAduan: "DIPROSES" as const,
    },
    {
      nomorAduan: "ADU-20261206-0001",
      tanggalLapor: new Date("2026-12-06T03:00:00Z"),
      kategori: "Kebersihan",
      deskripsi:
        "Saluran air di depan gang Blok C1 tersumbat ranting dan plastik pasca hujan deras kemarin sore.",
      patokanAlamat: "Depan Rumah Blok C1 No. 02",
      koordinatGps: "-6.917821, 107.619450",
      urlBuktiFoto: null,
      pelapor: "Anonim (Warga RT 03)",
      statusAduan: "SELESAI" as const,
    },
    {
      nomorAduan: "ADU-20261209-0001",
      tanggalLapor: new Date("2026-12-09T02:10:00Z"),
      kategori: "Keamanan",
      deskripsi:
        "Portal gerbang utara engselnya mulai kendur dan gembok sulit dikunci saat jam malam.",
      patokanAlamat: "Gerbang Utara Akses Jalan Utama",
      koordinatGps: "-6.917102, 107.618905",
      urlBuktiFoto: null,
      pelapor: "Budi Santoso",
      statusAduan: "BARU" as const,
    },
  ];

  for (const a of aduanList) {
    await prisma.laporAduan.upsert({
      where: { nomorAduan: a.nomorAduan },
      update: {},
      create: a,
    });
  }

  // 4. KasIuran (Idempotent by nomorTransaksi)
  const kasList = [
    {
      nomorTransaksi: "KAS-20261201-0001",
      tanggal: new Date("2026-12-01T01:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "PEMASUKAN_LAIN" as const,
      noKkTerkait: null,
      namaKeterangan: "Saldo Awal Kas RT 03/RW 08 Bawaan Bulan November 2026",
      nominal: 8450000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261202-0001",
      tanggal: new Date("2026-12-02T03:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "IURAN_WARGA" as const,
      noKkTerkait: "3273010101100001",
      namaKeterangan: "Iuran Kebersihan & Keamanan Des 2026 - KK H. Ahmad Fauzi",
      nominal: 100000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261202-0002",
      tanggal: new Date("2026-12-02T03:30:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "IURAN_WARGA" as const,
      noKkTerkait: "3273010101100002",
      namaKeterangan: "Iuran Kebersihan & Keamanan Des 2026 - KK Siti Rahmawati",
      nominal: 100000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261203-0001",
      tanggal: new Date("2026-12-03T05:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "IURAN_WARGA" as const,
      noKkTerkait: "3273010101100003",
      namaKeterangan: "Iuran Kebersihan & Keamanan Des 2026 - KK Budi Santoso",
      nominal: 100000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261204-0001",
      tanggal: new Date("2026-12-04T06:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "IURAN_WARGA" as const,
      noKkTerkait: "3273010101100004",
      namaKeterangan: "Iuran Kebersihan & Keamanan Des 2026 - KK Andi Pratama",
      nominal: 100000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261205-0001",
      tanggal: new Date("2026-12-05T04:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "IURAN_WARGA" as const,
      noKkTerkait: "3273010101100005",
      namaKeterangan: "Tagihan Iuran Des 2026 - KK Dewi Lestari",
      nominal: 100000,
      statusBayar: "BELUM" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261206-0001",
      tanggal: new Date("2026-12-06T08:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "BANK_SAMPAH" as const,
      noKkTerkait: "3273010101100004",
      namaKeterangan: "Setoran Bank Sampah Terpilah Blok B (18 Kg Kardus & PET)",
      nominal: 165000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261207-0001",
      tanggal: new Date("2026-12-07T09:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "PENGELUARAN" as const,
      noKkTerkait: null,
      namaKeterangan: "Pembelian 4 Unit Lampu LED PJU 30W & Kabel Perawatan Blok B2",
      nominal: 640000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
    {
      nomorTransaksi: "KAS-20261208-0001",
      tanggal: new Date("2026-12-08T10:00:00Z"),
      periodeBulan: "2026-12",
      jenisTransaksi: "PENGELUARAN" as const,
      noKkTerkait: null,
      namaKeterangan: "Honor Petugas Angkut Sampah Lingkungan Minggu 1 Des 2026",
      nominal: 450000,
      statusBayar: "LUNAS" as const,
      dicatatOleh: "Siti Rahmawati, S.E.",
    },
  ];

  for (const k of kasList) {
    await prisma.kasIuran.upsert({
      where: { nomorTransaksi: k.nomorTransaksi },
      update: {},
      create: k,
    });
  }

  // 5. EvotingPolling & EvotingSuara
  const pollId1 = "11111111-1111-4111-8111-000000000101";
  const pollId2 = "11111111-1111-4111-8111-000000000102";

  await prisma.evotingPolling.upsert({
    where: { id: pollId1 },
    update: {},
    create: {
      id: pollId1,
      judulMusyawarah: "Prioritas Alokasi Dana Surplus Kas Akhir Tahun 2026",
      deskripsi:
        "Pemilihan program prioritas lingkungan RT 03/RW 08 menggunakan saldo surplus kas triwulan IV sebesar Rp 2.500.000.",
      opsi1: "Pasang 2 Titik CCTV Tambahan di Gerbang Utara & Blok C",
      opsi2: "Perbaikan Drainase & Tutup Selokan Gang Blok B",
      opsi3: "Pengadaan Tenda Lipat & Kursi Tambahan Inventaris Warga",
      statusPoll: "AKTIF",
      tanggalBuat: new Date("2026-12-04T02:00:00Z"),
    },
  });

  await prisma.evotingPolling.upsert({
    where: { id: pollId2 },
    update: {},
    create: {
      id: pollId2,
      judulMusyawarah: "Penetapan Jadwal Kerja Bakti Akbar Menjelang Tahun Baru",
      deskripsi:
        "Menentukan hari pelaksanaan kerja bakti pembersihan saluran air dan pengecatan pos kamling RT 03.",
      opsi1: "Minggu Pagi, 20 Desember 2026 (06.30 WIB)",
      opsi2: "Sabtu Pagi, 26 Desember 2026 (07.00 WIB)",
      opsi3: null,
      statusPoll: "DITUTUP",
      tanggalBuat: new Date("2026-11-28T02:00:00Z"),
    },
  });

  const suaraSeed = [
    {
      pollId: pollId1,
      noKk: "3273010101100001",
      pilihanOpsi: "Pasang 2 Titik CCTV Tambahan di Gerbang Utara & Blok C",
    },
    {
      pollId: pollId1,
      noKk: "3273010101100002",
      pilihanOpsi: "Pasang 2 Titik CCTV Tambahan di Gerbang Utara & Blok C",
    },
    {
      pollId: pollId1,
      noKk: "3273010101100003",
      pilihanOpsi: "Perbaikan Drainase & Tutup Selokan Gang Blok B",
    },
    {
      pollId: pollId2,
      noKk: "3273010101100001",
      pilihanOpsi: "Minggu Pagi, 20 Desember 2026 (06.30 WIB)",
    },
    {
      pollId: pollId2,
      noKk: "3273010101100004",
      pilihanOpsi: "Minggu Pagi, 20 Desember 2026 (06.30 WIB)",
    },
  ];

  for (const v of suaraSeed) {
    await prisma.evotingSuara.upsert({
      where: {
        pollId_noKk: {
          pollId: v.pollId,
          noKk: v.noKk,
        },
      },
      update: {},
      create: v,
    });
  }

  // 6. UmkmInventaris
  const umkmInventarisList = [
    {
      id: "22222222-2222-4222-8222-000000000201",
      tipeData: "UMKM" as const,
      namaItem: "Dapur Bu Dewi — Nasi Box & Kue Basah Rumahan",
      kategoriPemilik: "Kuliner • Dewi Lestari (Blok C1/03)",
      deskripsi:
        "Melayani pesanan nasi box syukuran, arisan RT, risoles mayo, dan snack rapat harian dengan harga khusus warga.",
      kontakWa: "081234567005",
      stokTotal: 1,
      stokTersedia: 1,
    },
    {
      id: "22222222-2222-4222-8222-000000000202",
      tipeData: "UMKM" as const,
      namaItem: "Bengkel Listrik & Servis AC Mas Andi",
      kategoriPemilik: "Jasa Teknis • Andi Pratama (Blok B3/12)",
      deskripsi:
        "Cuci AC split, perbaikan instalasi listrik rumah tangga, pemasangan MCB, dan perbaikan pompa air cepat tanggap.",
      kontakWa: "081234567004",
      stokTotal: 1,
      stokTersedia: 1,
    },
    {
      id: "22222222-2222-4222-8222-000000000203",
      tipeData: "UMKM" as const,
      namaItem: "Warung Sembako & Galon Isi Ulang Berkah",
      kategoriPemilik: "Sembako • Ibu Rahma (Blok A2/05)",
      deskripsi:
        "Antar gratis galon air mineral, gas LPG 3kg/12kg, beras premium, dan kebutuhan dapur se-RT 03.",
      kontakWa: "081234567002",
      stokTotal: 1,
      stokTersedia: 1,
    },
    {
      id: "22222222-2222-4222-8222-000000000204",
      tipeData: "INVENTARIS" as const,
      namaItem: "Tenda Terop Hajatan RT 03 (Ukuran 4x6 Meter)",
      kategoriPemilik: "Inventaris RT • Gudang Pos Kamling",
      deskripsi:
        "Tenda rangka besi lengkap dengan terpal atap putih-hijau untuk acara hajatan, khitanan, atau takziah warga.",
      kontakWa: "081234567003",
      stokTotal: 3,
      stokTersedia: 2,
    },
    {
      id: "22222222-2222-4222-8222-000000000205",
      tipeData: "INVENTARIS" as const,
      namaItem: "Kursi Plastik Napolly Hijau (Set / Unit)",
      kategoriPemilik: "Inventaris RT • Gudang Balai Warga",
      deskripsi:
        "Kursi plastik kokoh bersih untuk kegiatan rapat warga, pengajian, atau acara keluarga.",
      kontakWa: "081234567003",
      stokTotal: 80,
      stokTersedia: 65,
    },
    {
      id: "22222222-2222-4222-8222-000000000206",
      tipeData: "INVENTARIS" as const,
      namaItem: "Paket Sound System Portable + 2 Mic Wireless",
      kategoriPemilik: "Inventaris RT • Sekretariat RT 03",
      deskripsi:
        "Speaker aktif 15 inch lengkap dengan tripod, kabel aux/bluetooth, dan 2 mikrofon nirkabel.",
      kontakWa: "081234567003",
      stokTotal: 2,
      stokTersedia: 2,
    },
  ];

  for (const item of umkmInventarisList) {
    await prisma.umkmInventaris.upsert({
      where: { id: item.id },
      update: {},
      create: item,
    });
  }

  // 7. PengumumanRonda
  const infoList = [
    {
      id: "33333333-3333-4333-8333-000000000301",
      tipeInfo: "PENGUMUMAN" as const,
      judulHari: "Fogging Nyamuk DBD & Pemeriksaan Jentik Berkala",
      isiPetugas:
        "Dilaksanakan hari Sabtu, 12 Desember 2026 pukul 07.30 WIB di seluruh Blok A, B, dan C. Mohon warga menutup makanan dan membuka akses halaman rumah.",
      tanggalUpdate: new Date("2026-12-08T09:00:00Z"),
    },
    {
      id: "33333333-3333-4333-8333-000000000302",
      tipeInfo: "PENGUMUMAN" as const,
      judulHari: "Jadwal Penimbangan Bank Sampah Periode Desember",
      isiPetugas:
        "Setoran sampah terpilah (kardus, botol PET, kaleng, minyak jelantah) dibuka setiap Minggu pagi pukul 08.00–10.30 WIB di Pelataran Balai RT 03.",
      tanggalUpdate: new Date("2026-12-07T08:00:00Z"),
    },
    {
      id: "33333333-3333-4333-8333-000000000303",
      tipeInfo: "JADWAL_RONDA" as const,
      judulHari: "Senin & Kamis Malam — Regu A (Blok A1 - A2)",
      isiPetugas:
        "Koordinator: Bp. Ahmad Fauzi | Anggota: Bp. Hendra (A1/04), Bp. Dani (A2/02), Mas Yoga (A2/09). Patroli jam 22.00–04.00 WIB.",
      tanggalUpdate: new Date("2026-12-01T12:00:00Z"),
    },
    {
      id: "33333333-3333-4333-8333-000000000304",
      tipeInfo: "JADWAL_RONDA" as const,
      judulHari: "Selasa & Jumat Malam — Regu B (Blok B1 - B3)",
      isiPetugas:
        "Koordinator: Bp. Budi Santoso | Anggota: Mas Andi Pratama (B3/12), Bp. Wahyu (B1/06), Bp. Teguh (B2/11). Patroli jam 22.00–04.00 WIB.",
      tanggalUpdate: new Date("2026-12-01T12:00:00Z"),
    },
    {
      id: "33333333-3333-4333-8333-000000000305",
      tipeInfo: "JADWAL_RONDA" as const,
      judulHari: "Rabu, Sabtu & Minggu Malam — Regu C (Blok C1 - C2)",
      isiPetugas:
        "Koordinator: Bp. Joko Susilo | Anggota: Mas Rizky (C2/14), Bp. Agus (C1/07), Bp. Eko (C2/01). Kontrol gerbang utara setiap 2 jam.",
      tanggalUpdate: new Date("2026-12-01T12:00:00Z"),
    },
  ];

  for (const info of infoList) {
    await prisma.pengumumanRonda.upsert({
      where: { id: info.id },
      update: {},
      create: info,
    });
  }

  // 8. PengaturanLingkungan (Idempotent singleton "default")
  await prisma.pengaturanLingkungan.upsert({
    where: { id: "default" },
    update: {},
    create: {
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
    },
  });

  console.log("Seed SIM-RTRW Digital RT 03/RW 08 selesai (idempotent upsert).");
}

main()
  .catch((err) => {
    console.error("Gagal menjalankan seed:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
