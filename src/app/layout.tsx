import type { Metadata } from "next";
import { Inter, Plus_Jakarta_Sans } from "next/font/google";
import { ToastProvider } from "@/components/ui/ToastProvider";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin"],
  weight: ["500", "600", "700", "800"],
});

export const metadata: Metadata = {
  title: "SIM-RTRW Digital • Portal Terpadu RT 03 / RW 08",
  description:
    "Sistem Informasi Manajemen Lingkungan RT/RW Digital: Surat Pengantar QR Code, Lapor Aduan GPS, Transparansi Kas & Iuran, E-Voting 1 KK 1 Suara, UMKM & Ronda.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="id"
      className={`${inter.variable} ${jakarta.variable} h-full antialiased`}
    >
      <body className="min-h-full font-sans text-slate-50 selection:bg-emerald-500/30 selection:text-emerald-100">
        <ToastProvider>{children}</ToastProvider>
      </body>
    </html>
  );
}
