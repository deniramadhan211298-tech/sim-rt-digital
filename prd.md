# Blueprint Produk & Master Context: SIM-RTRW Digital

> Dokumen ini disusun sesuai standar **ZettBOT v4.1** & **Official Playbook Zettbos**.  
> Tidak ada kode aplikasi yang akan ditulis sebelum Anda menyetujui blueprint ini (**OKE TERAPKAN**).

---

## ZONA ATAS: SPESIFIKASI KEBUTUHAN PRODUK (BLUEPRINT AWAL)

### 1. Nama Projek & Problem Statement
- **Nama Aplikasi:** SIM-RTRW Digital (Default Wilayah: **RT 03 / RW 08**)
- **Masalah yang Diselesaikan:** Pengelolaan administrasi surat pengantar warga, transparansi kas & iuran RT, pelaporan aduan fasilitas lingkungan, musyawarah/voting warga, direktori UMKM, peminjaman inventaris, dan jadwal ronda masih tersebar manual atau bergantung pada spreadsheet yang sulit diaudit, rawan duplikasi suara voting, dan lambat diakses dari HP.
- **Solusi:** Portal web full-stack terpadu berbasis **Next.js App Router + Neon Serverless PostgreSQL + Prisma ORM** yang aman dengan RBAC multi-role, cetak surat ber-QR Code verifikasi publik, laporan kas siap cetak, dan antarmuka responsif bertema *Dark Forest Emerald*.

### 2. Peran Pengguna & Hak Akses (RBAC)
Seluruh mutasi divalidasi di **Server Actions / API Routes** menggunakan token sesi **HTTP-only Cookie** (`jose` JWT) dan pengecekan `role` + `statusVerifikasi === 'TERVERIFIKASI'` di server:
1. **`WARGA`**:
   - Melihat portal beranda & statistik lingkungan, pengajuan surat pengantar, lapor aduan GPS/foto, transparansi kas & status iuran, ikut e-voting (1 KK = 1 suara), melihat direktori UMKM, ajukan pinjam inventaris, serta melihat jadwal ronda & mading.
2. **`KETUA_RT` (Super Admin)**:
   - Akses penuh ke seluruh modul: verifikasi akun warga (`PENDING` → `TERVERIFIKASI`), approval akhir surat pengantar (`MENUNGGU` → `TERBIT`), approval pengeluaran kas skala besar, manajemen polling e-voting (buat/tutup), serta manajemen pengumuman/ronda.
3. **`BENDAHARA`**:
   - Akses khusus modul keuangan: pencatatan pemasukan/pengeluaran kas, verifikasi status pembayaran iuran bulanan per KK (`LUNAS`/`BELUM`), pencatatan Bank Sampah, dan cetak/export Laporan Kas Bulanan resmi.
4. **`SEKRETARIS`**:
   - Akses kelola data master warga/KK, administrasi registrasi surat, pengelolaan inventaris/UMKM, jadwal siskamling/ronda, serta publikasi pengumuman mading digital.

### 3. Arsitektur & Lingkungan Kerja
- **Framework:** Next.js (App Router, TypeScript, Server Components + Server Actions + Route Handlers).
- **Database:** Neon Serverless PostgreSQL (`aws-ap-southeast-1` Singapore) dengan `@neondatabase/serverless` + Prisma ORM (`@prisma/adapter-neon`).
- **Keamanan & Validasi:** `bcryptjs` untuk hashing PIN/password warga, `jose` untuk signed JWT di HTTP-only cookie, `zod` untuk validasi seluruh payload server-side.
- **UI/UX & Styling:** Tailwind CSS + `lucide-react` + `qrcode` (SVG/DataURL QR Code). Tema *Dark Forest Emerald & Deep Slate* (`#07110d`, `#0b1913`, `#10241c/80`, aksen `#10b981` / `#22c55e`) dengan *Dual-Theme Print Isolation* (`#ffffff` + `@media print`) khusus pratinjau cetak Surat Pengantar & Laporan Kas Bulanan.
- **Target Perangkat:** Mobile-First Responsive (Top Sticky Glass Navbar di desktop `md:flex`, Bottom Navigation Bar + Menu Drawer "Lainnya" di mobile `md:hidden`).
- **Hosting & CI/CD:** GitHub + Vercel.

### 4. Alur Kerja Aplikasi (User Flow Utama)
1. **Portal Beranda Publik/Warga:** Pengunjung/warga melihat 4 KPI real-time (Total KK Terdaftar, Total Surat Terbit, Saldo Kas RT Berjalan, Persentase Kepatuhan Iuran) dan ticker pengumuman dari PostgreSQL.
2. **Registrasi & Login Warga:**
   - Warga daftar dengan NIK (16 digit), Nomor KK (16 digit), Nama Lengkap, Blok/Alamat, No WA, dan PIN/Password (6+ karakter, di-hash `bcrypt`). Status awal `PENDING` sampai diverifikasi `KETUA_RT`/`SEKRETARIS` (akun demo seed sudah `TERVERIFIKASI` untuk uji langsung 4 role).
   - Login berbasis NIK + PIN menghasilkan cookie sesi HTTP-only dan menampilkan Badge Role aktif di navbar.
3. **Layanan Surat Pengantar 24/7 + QR Code:**
   - Warga mengisi jenis surat (Domisili, Pengantar SKCK, Keterangan Usaha, Keterangan Tidak Mampu, Pengantar Nikah, dll.) dan keperluan.
   - Server men-generate `nomorSuratResmi` (`SRT-YYYYMMDD-XXXX`) dan `hashQr` unik dalam transaksi DB.
   - `KETUA_RT` menyetujui surat (`TERBIT`), lalu muncul pratinjau dokumen resmi berlatar putih dengan QR Code yang mengarah ke halaman publik `/verify/[hash]` + tombol Cetak / Simpan PDF (`window.print()`).
4. **Lapor Aduan Lingkungan (Foto + GPS):**
   - Warga memilih kategori (Fasilitas & Lampu Jalan, Kebersihan, Keamanan, Sosial), mengisi deskripsi, patokan alamat, ambil koordinat GPS browser / pilih titik peta, opsi Anonim, dan unggah foto (terkompresi otomatis di client sebelum dikirim).
   - Pengurus memperbarui status aduan (`BARU` → `DIPROSES` → `SELESAI`).
5. **Keuangan, Kas RT, Iuran KK & Bank Sampah:**
   - Daftar transaksi dengan filter periode/jenis & pagination backend (`take`/`skip`).
   - Bendahara/Ketua RT mencatat pemasukan, pengeluaran, iuran warga per KK, atau setoran Bank Sampah (`KAS-YYYYMMDD-XXXX`).
   - Tombol **Cetak / Export Laporan Kas Bulanan** membuka modal pratinjau formal berlatar putih berisi saldo awal, ringkasan pemasukan/pengeluaran, rekap kepatuhan iuran KK, dan kolom tanda tangan resmi Ketua RT & Bendahara.
6. **Musyawarah & E-Voting (1 KK = 1 Suara):**
   - Ketua RT membuat/menutup polling (maks 3 opsi).
   - Warga memilih opsi; sistem menyimpan suara ke `EvotingSuara` dengan `@@unique([pollId, noKk])` agar 1 Nomor KK hanya bisa memilih 1 kali per polling. Hasil ditampilkan dengan progress bar persentase real-time.
7. **UMKM Warga & Inventaris RT/RW:**
   - Tab UMKM menampilkan produk/jasa warga dengan tombol kontak langsung ke `wa.me/...`.
   - Tab Inventaris menampilkan stok total & tersedia (tenda, kursi, sound system) + modal ajukan pinjam (memperbarui stok tersedia secara atomik di server).
8. **Jadwal Siskamling / Ronda & Mading Digital:**
   - Menampilkan jadwal ronda per hari/regu dan pengumuman lingkungan. Sekretaris/Ketua RT dapat menambah/mengedit/menghapus entri.

### 5. Desain Basis Data (`prisma/schema.prisma`)
Seluruh model menggunakan PostgreSQL (Neon) dengan non-destructive migration (`prisma migrate deploy`) dan seeder idempoten (`prisma/seed.ts` dengan `upsert()`):
1. `MasterWarga`: `id` (UUID), `nik` (unique), `noKk` (index), `namaLengkap`, `blokAlamat`, `noWa`, `pinHash`, `role` (`WARGA | KETUA_RT | BENDAHARA | SEKRETARIS`), `statusVerifikasi` (`TERVERIFIKASI | PENDING`), `tanggalDaftar`
2. `PengajuanSurat`: `id` (UUID), `nomorSuratResmi` (unique), `tanggalPengajuan`, `nikPemohon` (index), `namaPemohon`, `jenisSurat`, `keperluan`, `statusSurat` (`TERBIT | MENUNGGU`), `disetujuiOleh` (nullable), `hashQr` (unique)
3. `LaporAduan`: `id` (UUID), `nomorAduan` (unique, `ADU-YYYYMMDD-XXXX`), `tanggalLapor`, `kategori` (index), `deskripsi` (Text), `patokanAlamat`, `koordinatGps` (nullable), `urlBuktiFoto` (Text nullable), `pelapor`, `statusAduan` (`BARU | DIPROSES | SELESAI`)
4. `KasIuran`: `id` (UUID), `nomorTransaksi` (unique), `tanggal`, `periodeBulan` (index), `jenisTransaksi` (`IURAN_WARGA | PEMASUKAN_LAIN | PENGELUARAN | BANK_SAMPAH`), `noKkTerkait` (nullable, index), `namaKeterangan`, `nominal` (Int), `statusBayar` (`LUNAS | BELUM`), `dicatatOleh`
5. `EvotingPolling`: `id` (UUID), `judulMusyawarah`, `deskripsi` (Text), `opsi1`, `opsi2`, `opsi3` (nullable), `statusPoll` (`AKTIF | DITUTUP`), `tanggalBuat`, relasi `suara: EvotingSuara[]`
6. `EvotingSuara`: `id` (UUID), `pollId`, `noKk`, `pilihanOpsi`, `waktuVote`, constraint `@@unique([pollId, noKk])`
7. `UmkmInventaris`: `id` (UUID), `tipeData` (`UMKM | INVENTARIS`), `namaItem`, `kategoriPemilik`, `deskripsi` (Text), `kontakWa`, `stokTotal`, `stokTersedia`
8. `PengumumanRonda`: `id` (UUID), `tipeInfo` (`PENGUMUMAN | JADWAL_RONDA`), `judulHari`, `isiPetugas` (Text), `tanggalUpdate`

### 6. Aturan Validasi, Penomoran & Standar Teknis
- **Penomoran Sekuensial Harian (Anti-Tabrakan):** Generator nomor di dalam `prisma.$transaction` memindai nomor urut maksimum (`MAX + 1`) pada tanggal hari ini (`Asia/Jakarta`):
  - Surat: `SRT-YYYYMMDD-0001`
  - Aduan: `ADU-YYYYMMDD-0001`
  - Kas: `KAS-YYYYMMDD-0001`
- **Anti-Lag:** Seluruh daftar tabel/katalog menggunakan server-side pagination (`take`/`skip` + tombol Load More / Paginasi) serta pencarian & filter langsung melalui query `WHERE` terindeks di PostgreSQL.
- **Optimistic UI & Cache:** Menggunakan `useOptimistic` / state instan di client + `revalidatePath()` di Server Actions.
- **Waktu & Serialisasi:** Timestamp UTC di PostgreSQL diformat ke zona waktu `Asia/Jakarta` (WIB) sebagai string aman sebelum dikirim ke Client Components (nol `Date` / `BigInt` mentah yang gagal serialisasi).
- **Keamanan Input:** Validasi `zod` pada seluruh input, tanpa `alert()`/`confirm()`/`prompt()` bawaan browser (semua menggunakan custom toast & modal konfirmasi).

### 7. Rencana Antarmuka & Struktur Proyek
- **Design System (UI/UX Pro Max + Referensi Visual):**
  - Tipografi: `Plus Jakarta Sans` (heading & KPI `tabular-nums`) + `Inter` (teks isi).
  - Warna: Background `#07110d` & `#0b1913`, Glass Card `bg-[#10241c]/80 backdrop-blur-md border border-emerald-500/20`, Aksen `#10b981` & `#22c55e`, Teks `#f8fafc` / `#94a3b8`.
  - Radius: `rounded-2xl` (kontainer), `rounded-xl` (kartu statistik), `rounded-lg` (tombol/input).
  - Ikon: 100% SVG via `lucide-react` (bebas emoji di kontrol navigasi/tombol).
  - Touch targets min `44px`, focus ring emerald yang jelas, `prefers-reduced-motion` aman, dan *Baris Gendut yang Rapi* (tanpa pemotongan teks penting dengan ellipsis).
- **Struktur Berkas:**
  - `prisma/schema.prisma`, `prisma/seed.ts`
  - `src/lib/db.ts`, `src/lib/auth.ts`, `src/lib/format.ts`, `src/lib/sequence.ts`, `src/lib/validators.ts`
  - `src/app/actions/*.ts` (auth, warga, surat, aduan, kas, voting, umkm-inventaris, info)
  - `src/app/page.tsx`, `src/app/verify/[hash]/page.tsx`, `src/app/globals.css`, `src/app/layout.tsx`
  - `src/components/**/*.tsx` (Navbar, MobileBottomNav, ToastProvider, ConfirmModal, OverviewDashboard, SuratModule, SuratPrintModal, AduanModule, KasModule, KasPrintModal, VotingModule, UmkmInventarisModule, RondaMadingModule, WargaAdminModule)
  - `.env.example`

### 8. Kriteria Pengujian
- [ ] Login berhasil untuk 4 akun demo (`WARGA`, `KETUA_RT`, `BENDAHARA`, `SEKRETARIS`) dan menampilkan Badge Role sesuai akun.
- [ ] Akses mutasi RBAC ditolak di server (`403/Unauthorized`) jika role tidak berwenang.
- [ ] Pengajuan surat menghasilkan `SRT-YYYYMMDD-XXXX`, dapat disetujui Ketua RT, dan QR Code membuka `/verify/[hash]` secara publik dengan status valid.
- [ ] E-Voting menolak vote kedua dari `noKk` yang sama pada polling yang sama.
- [ ] Laporan Kas Bulanan & Surat Pengantar tampil bersih berlatar putih saat Pratinjau Cetak dan saat `window.print()`.
- [ ] Build `npm run build` sukses tanpa error TypeScript/ESLint.

---

## ZONA BAWAH: MASTER CONTEXT & LOGIKA SISTEM TERKINI (LIVING CONTEXT)
- **Status Proyek:** Live di Production Vercel (`https://warga-rt-digital.vercel.app`) & terhubung ke GitHub (`deniramadhan211298-tech/sim-rt-digital`) + Neon Singapore (`aws-ap-southeast-1`).
- **Arsitektur Aktif:** Next.js `16.5.1` (App Router, Turbopack, `cacheComponents: true` dengan `<Suspense>`) + TypeScript + Tailwind CSS v4 + Neon Serverless PostgreSQL (`@neondatabase/serverless`, region `aws-ap-southeast-1`) + Prisma ORM `7.10.1` (`@prisma/adapter-neon`, `prisma7.config.ts`) + HTTP-only Cookie JWT (`jose` + `bcryptjs`).
- **Branding & Ikon:** Menggunakan favicon kustom SVG perisai emerald (`src/app/icon.svg`, tanpa `favicon.ico` bawaan Next.js).
- **Skema Database Aktif:** `MasterWarga`, `PengajuanSurat`, `LaporAduan`, `KasIuran`, `EvotingPolling`, `EvotingSuara` (`@@unique([pollId, noKk])`), `UmkmInventaris`, `PengumumanRonda`, `PengaturanLingkungan`.
- **Aturan Bisnis & UI Aktif:**
  - 1 KK = 1 Suara pada setiap polling E-Voting (`@@unique([pollId, noKk])`).
  - Penomoran unik harian sekuensial di dalam transaksi DB (`SRT-`, `ADU-`, `KAS-` berbasis `MAX + 1`).
  - Pengeluaran skala besar (`>= Rp 1.000.000`) oleh Bendahara otomatis berstatus `BELUM` dan hanya dapat disetujui oleh `KETUA_RT`.
  - Hanya role `KETUA_RT` yang dapat mengubah identitas lingkungan (`namaRtRw`, `namaKampungKelurahan`, `namaKecamatan`, `namaKabupatenKota`, `tempatTandaTangan`, `alamatSekretariat`, `namaKetuaRt`, `namaBendahara`), teks stempel RT, dan logo custom RT (`PengaturanLingkungan`).
  - Role `BENDAHARA` (via tombol `Stempel Bendahara`) dan `KETUA_RT` (via `Pengaturan RT`) dapat mengubah 3 baris teks Segel TTE Bendahara (`stempelBendaharaAtas`, `stempelBendaharaTengah`, `stempelBendaharaBawah`) melalui `updateStempelBendaharaAction`.
  - Hanya role `KETUA_RT` dan `SEKRETARIS` yang dapat menghapus item UMKM/Inventaris RT (`deleteUmkmInventarisAction`), mencatat pengembalian unit secara manual (`kembalikanInventarisAction`), serta menambah/mengurangi stok total aset inventaris (`sesuaikanStokInventarisAction`).
  - Seluruh waktu ditampilkan dalam `Asia/Jakarta` (WIB).
  - Navbar desktop menggunakan tata letak 2 baris lega (brand + profil `shrink-0 whitespace-nowrap` di atas, tab menu di bawah) agar nama/badge tidak terlipat di laptop; input bulan (`type="month"`) dibungkus `overflow-hidden min-w-0 appearance-none` agar sejajar di iOS Safari.
  - Alamat setiap akun (`blokAlamat`) diformat dinamis melalui `formatAlamatWarga(blokAlamat, pengaturan.namaRtRw)` sehingga selalu menampilkan `<No. Rumah / Blok>, <RT/RW aktif>` secara konsisten di Navbar Laptop, Menu HP, Tabel Iuran Kas, Surat Pengantar, Verifikasi Warga, Aduan, dan `/verify/[hash]`; setiap pengguna juga dapat memperbarui nomor rumah/bloknya sendiri melalui `EditAlamatModal.tsx` (`updateMyAlamatAction`).
  - Dokumen cetak Surat Pengantar (`TERBIT`), Laporan Kas Bulanan, dan Halaman Verifikasi QR (`/verify/[hash]`) menampilkan identitas wilayah lengkap termasuk `namaKecamatan` dan `namaKabupatenKota`, titimangsa 1 baris menggunakan `tempatTandaTangan` custom, nama penandatangan Ketua RT bersih tanpa akhiran `(Ketua RT 03)`, Stempel Resmi SVG Ketua RT (`RtStampSvg.tsx`), serta Segel TTE Vektor Bendahara (`BendaharaSealSvg.tsx`) bersama QR Code verifikasi (`/verify/[hash]`).
- **Log Pembaruan Resmi:**
  - *Revisi Penyelarasan Alamat Pengguna & RT/RW:* Penambahan `formatAlamatWarga` & `stripRtSuffix` di `format.ts`, modal `EditAlamatModal.tsx` + `updateMyAlamatAction` di `warga.ts`, sinkronisasi alamat dinamis pada Navbar Laptop & Menu HP (`PortalShell.tsx`), `queries.ts`, `surat.ts`, `aduan.ts`, `/verify/[hash]`, serta pembersihan akhiran statis di `seed.ts`.
