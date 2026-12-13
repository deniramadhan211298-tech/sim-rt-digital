"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarClock,
  FileText,
  Home,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Pencil,
  Settings2,
  ShieldCheck,
  Stamp,
  Store,
  UserCheck,
  Vote,
  Wallet,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { formatAlamatWarga } from "@/lib/format";
import type { SessionUser } from "@/lib/auth";
import type {
  AduanDTO,
  DashboardOverviewDTO,
  InfoRondaDTO,
  KasDTO,
  KasSummaryDTO,
  PaginatedResult,
  PengaturanLingkunganDTO,
  PollDTO,
  SuratDTO,
  UmkmInventarisDTO,
  WargaDTO,
} from "@/types/sim";
import { useToast } from "@/components/ui/ToastProvider";
import { AuthModal } from "@/components/modals/AuthModal";
import { EditAlamatModal } from "@/components/modals/EditAlamatModal";
import { PengaturanBendaharaModal } from "@/components/modals/PengaturanBendaharaModal";
import { PengaturanRtModal } from "@/components/modals/PengaturanRtModal";
import {
  OverviewModule,
  type NavTabId,
} from "@/components/modules/OverviewModule";
import { SuratModule } from "@/components/modules/SuratModule";
import { AduanModule } from "@/components/modules/AduanModule";
import { KasModule } from "@/components/modules/KasModule";
import { VotingModule } from "@/components/modules/VotingModule";
import { UmkmInventarisModule } from "@/components/modules/UmkmInventarisModule";
import { RondaMadingModule } from "@/components/modules/RondaMadingModule";
import { WargaAdminModule } from "@/components/modules/WargaAdminModule";

interface PortalShellProps {
  initialUser: SessionUser | null;
  initialPengaturan: PengaturanLingkunganDTO;
  overview: DashboardOverviewDTO;
  initialSurat: PaginatedResult<SuratDTO>;
  initialAduan: PaginatedResult<AduanDTO>;
  initialKas: {
    pagination: PaginatedResult<KasDTO>;
    summary: KasSummaryDTO;
  };
  initialPolling: PaginatedResult<PollDTO>;
  initialUmkmInventaris: PaginatedResult<UmkmInventarisDTO>;
  initialInfoRonda: PaginatedResult<InfoRondaDTO>;
  initialWarga: PaginatedResult<WargaDTO>;
}

const ROLE_BADGE_MAP: Record<
  SessionUser["role"],
  { label: string; style: string }
> = {
  KETUA_RT: {
    label: "Ketua RT",
    style: "border-emerald-400/40 bg-emerald-500/20 text-emerald-300",
  },
  BENDAHARA: {
    label: "Bendahara",
    style: "border-amber-400/40 bg-amber-500/20 text-amber-300",
  },
  SEKRETARIS: {
    label: "Sekretaris",
    style: "border-sky-400/40 bg-sky-500/20 text-sky-300",
  },
  WARGA: {
    label: "Warga",
    style: "border-slate-400/35 bg-slate-500/20 text-slate-200",
  },
};

export function PortalShell({
  initialUser,
  initialPengaturan,
  overview,
  initialSurat,
  initialAduan,
  initialKas,
  initialPolling,
  initialUmkmInventaris,
  initialInfoRonda,
  initialWarga,
}: PortalShellProps) {
  const router = useRouter();
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<NavTabId>("beranda");
  const [currentUser, setCurrentUser] = useState<SessionUser | null>(initialUser);
  const [pengaturan, setPengaturan] =
    useState<PengaturanLingkunganDTO>(initialPengaturan);
  const [authOpen, setAuthOpen] = useState(false);
  const [editAlamatOpen, setEditAlamatOpen] = useState(false);
  const [pengaturanOpen, setPengaturanOpen] = useState(false);
  const [stempelBendaharaOpen, setStempelBendaharaOpen] = useState(false);
  const [mobileMoreOpen, setMobileMoreOpen] = useState(false);

  const isKetuaRt = currentUser?.role === "KETUA_RT";
  const isBendahara = currentUser?.role === "BENDAHARA";
  const displayedAlamat = currentUser
    ? formatAlamatWarga(currentUser.blokAlamat, pengaturan.namaRtRw)
    : "";

  const isAdminWarga =
    currentUser?.role === "KETUA_RT" || currentUser?.role === "SEKRETARIS";

  const navItems: Array<{
    id: NavTabId;
    label: string;
    shortLabel: string;
    icon: React.ComponentType<{ className?: string }>;
    adminOnly?: boolean;
  }> = [
    { id: "beranda", label: "Beranda", shortLabel: "Beranda", icon: Home },
    { id: "surat", label: "Layanan Surat", shortLabel: "Surat", icon: FileText },
    { id: "aduan", label: "Aduan GPS", shortLabel: "Aduan", icon: MapPin },
    { id: "kas", label: "Kas & Iuran", shortLabel: "Kas", icon: Wallet },
    { id: "voting", label: "E-Voting", shortLabel: "Voting", icon: Vote },
    {
      id: "umkm",
      label: "UMKM & Inventaris",
      shortLabel: "UMKM",
      icon: Store,
    },
    {
      id: "ronda",
      label: "Ronda & Info",
      shortLabel: "Ronda",
      icon: CalendarClock,
    },
    {
      id: "warga",
      label: "Verifikasi Warga",
      shortLabel: "Warga",
      icon: UserCheck,
      adminOnly: true,
    },
  ];

  const visibleNavItems = navItems.filter(
    (item) => !item.adminOnly || isAdminWarga
  );

  const primaryMobileTabs = visibleNavItems.slice(0, 4);
  const overflowMobileTabs = visibleNavItems.slice(4);

  async function handleLogout() {
    const res = await logoutAction();
    setCurrentUser(null);
    setActiveTab("beranda");
    setMobileMoreOpen(false);
    showToast("Keluar Berhasil", "info", res.ok ? res.message : undefined);
    router.refresh();
  }

  function handleAuthenticated(user: SessionUser) {
    setCurrentUser(user);
    router.refresh();
  }

  function selectTab(tab: NavTabId) {
    setActiveTab(tab);
    setMobileMoreOpen(false);
    if (typeof window !== "undefined") {
      window.scrollTo({ top: 0, behavior: "smooth" });
    }
  }

  const roleBadge = currentUser ? ROLE_BADGE_MAP[currentUser.role] : null;

  return (
    <div className="min-h-screen flex flex-col pb-24 md:pb-10">
      {/* Top Sticky Glass Navbar */}
      <header className="no-print sticky top-0 z-50 border-b border-emerald-500/20 bg-[#07110d]/90 backdrop-blur-lg">
        <div className="mx-auto max-w-7xl px-4 sm:px-6">
          {/* Baris 1: Brand Kiri + Profil & Aksi Kanan (Anti-Patah di Laptop) */}
          <div className="flex items-center justify-between gap-3 py-3">
            {/* Brand */}
            <button
              type="button"
              onClick={() => selectTab("beranda")}
              className="flex min-w-0 items-center gap-2.5 text-left cursor-pointer"
            >
              <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-emerald-400/40 bg-emerald-500/15 text-emerald-400 shadow-inner">
                {pengaturan.logoDataUrl ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={pengaturan.logoDataUrl}
                    alt={`Logo ${pengaturan.namaRtRw}`}
                    className="h-full w-full object-contain p-1"
                  />
                ) : (
                  <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate font-heading text-sm font-extrabold tracking-tight text-slate-50 sm:text-base">
                  SIM-RTRW <span className="text-emerald-400">Digital</span>
                </p>
                <p className="truncate text-[11px] font-medium text-slate-400">
                  {pengaturan.namaRtRw} • {pengaturan.namaKampungKelurahan}
                </p>
              </div>
            </button>

            {/* User Badge & Auth Action */}
            <div className="flex shrink-0 items-center gap-2">
              {currentUser && roleBadge ? (
                <>
                  <div className="hidden text-right sm:block">
                    <p className="whitespace-nowrap text-xs font-bold leading-tight text-slate-100">
                      {currentUser.namaLengkap}
                    </p>
                    <button
                      type="button"
                      onClick={() => setEditAlamatOpen(true)}
                      title="Klik untuk ubah nomor rumah / blok Anda"
                      className="mt-0.5 inline-flex max-w-[240px] items-center gap-1 text-[10px] text-slate-400 transition-colors hover:text-emerald-300 cursor-pointer"
                    >
                      <span className="truncate">{displayedAlamat}</span>
                      <Pencil className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                  <span
                    className={`whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-bold ${roleBadge.style}`}
                  >
                    {roleBadge.label}
                  </span>
                  {isKetuaRt && (
                    <button
                      type="button"
                      onClick={() => setPengaturanOpen(true)}
                      title="Pengaturan Identitas, Logo & Stempel RT"
                      className="hidden sm:inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-emerald-400/35 bg-emerald-500/15 px-2.5 text-[11px] font-bold text-emerald-300 hover:bg-emerald-500/25 cursor-pointer"
                    >
                      <Settings2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Pengaturan RT</span>
                    </button>
                  )}
                  {isBendahara && (
                    <button
                      type="button"
                      onClick={() => setStempelBendaharaOpen(true)}
                      title="Kustomisasi Stempel TTE Bendahara"
                      className="hidden sm:inline-flex min-h-[36px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg border border-amber-400/35 bg-amber-500/15 px-2.5 text-[11px] font-bold text-amber-300 hover:bg-amber-500/25 cursor-pointer"
                    >
                      <Stamp className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Stempel Bendahara</span>
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => setAuthOpen(true)}
                    title="Ganti Akun / Demo Role"
                    className="hidden sm:inline-flex min-h-[36px] shrink-0 items-center whitespace-nowrap rounded-lg border border-emerald-500/25 bg-white/5 px-2.5 text-[11px] font-semibold text-slate-200 hover:bg-white/10 cursor-pointer"
                  >
                    Ganti Akun
                  </button>
                  <button
                    type="button"
                    onClick={handleLogout}
                    aria-label="Keluar dari sesi"
                    className="inline-flex min-h-[38px] shrink-0 items-center gap-1 whitespace-nowrap rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 text-xs font-semibold text-rose-300 hover:bg-rose-500/20 cursor-pointer"
                  >
                    <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                    <span className="hidden md:inline">Keluar</span>
                  </button>
                </>
              ) : (
                <button
                  type="button"
                  onClick={() => setAuthOpen(true)}
                  className="inline-flex min-h-[40px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-lg bg-emerald-500 px-3.5 py-2 text-xs font-bold text-slate-950 shadow-md shadow-emerald-500/20 hover:bg-emerald-400 cursor-pointer"
                >
                  <LogIn className="h-4 w-4" aria-hidden="true" />
                  <span>Masuk / Daftar</span>
                </button>
              )}
            </div>
          </div>

          {/* Baris 2 (Desktop): Tab Menu Navigasi Lega */}
          <nav
            aria-label="Navigasi Utama"
            className="hidden border-t border-emerald-500/15 py-2 md:flex md:flex-wrap md:items-center md:gap-1.5"
          >
            {visibleNavItems.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => selectTab(item.id)}
                  className={`inline-flex min-h-[36px] items-center gap-1.5 whitespace-nowrap rounded-lg px-3 py-1.5 text-xs font-semibold transition-all cursor-pointer ${
                    active
                      ? "bg-emerald-500 text-slate-950 shadow-md shadow-emerald-500/20"
                      : "text-slate-300 hover:bg-emerald-500/10 hover:text-emerald-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{item.label}</span>
                </button>
              );
            })}
          </nav>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6">
        {activeTab === "beranda" && (
          <OverviewModule
            overview={overview}
            pengaturan={pengaturan}
            currentUser={currentUser}
            onNavigate={selectTab}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === "surat" && (
          <SuratModule
            key={`surat-${currentUser?.id ?? "guest"}-${initialSurat.total}`}
            currentUser={currentUser}
            initialData={initialSurat}
            pengaturan={pengaturan}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === "aduan" && (
          <AduanModule
            key={`aduan-${currentUser?.id ?? "guest"}-${initialAduan.total}`}
            currentUser={currentUser}
            initialData={initialAduan}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === "kas" && (
          <KasModule
            key={`kas-${currentUser?.id ?? "guest"}-${initialKas.pagination.total}`}
            currentUser={currentUser}
            initialPagination={initialKas.pagination}
            initialSummary={initialKas.summary}
            pengaturan={pengaturan}
          />
        )}
        {activeTab === "voting" && (
          <VotingModule
            key={`voting-${currentUser?.id ?? "guest"}-${initialPolling.total}`}
            currentUser={currentUser}
            initialData={initialPolling}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === "umkm" && (
          <UmkmInventarisModule
            key={`umkm-${currentUser?.id ?? "guest"}-${initialUmkmInventaris.total}`}
            currentUser={currentUser}
            initialData={initialUmkmInventaris}
            pengaturan={pengaturan}
            onOpenAuth={() => setAuthOpen(true)}
          />
        )}
        {activeTab === "ronda" && (
          <RondaMadingModule
            key={`ronda-${currentUser?.id ?? "guest"}-${initialInfoRonda.total}`}
            currentUser={currentUser}
            initialData={initialInfoRonda}
          />
        )}
        {activeTab === "warga" && isAdminWarga && currentUser && (
          <WargaAdminModule
            key={`warga-${currentUser.id}-${initialWarga.total}`}
            currentUser={currentUser}
            initialData={initialWarga}
          />
        )}
      </main>

      {/* Mobile Fixed Bottom Navigation Bar + Overflow Drawer */}
      <nav
        aria-label="Navigasi Mobile"
        className="no-print fixed inset-x-0 bottom-0 z-50 border-t border-emerald-500/25 bg-[#07110d]/95 backdrop-blur-lg md:hidden"
      >
        <div className="grid grid-cols-5 px-1 py-1.5">
          {primaryMobileTabs.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => selectTab(item.id)}
                className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-colors cursor-pointer ${
                  active ? "text-emerald-400" : "text-slate-400"
                }`}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span>{item.shortLabel}</span>
              </button>
            );
          })}

          <button
            type="button"
            onClick={() => setMobileMoreOpen(true)}
            aria-label="Menu Lainnya"
            className={`flex min-h-[48px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 text-[10px] font-semibold transition-colors cursor-pointer ${
              overflowMobileTabs.some((t) => t.id === activeTab)
                ? "text-emerald-400"
                : "text-slate-400"
            }`}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
            <span>Lainnya</span>
          </button>
        </div>
      </nav>

      {/* Mobile Overflow Drawer */}
      {mobileMoreOpen && (
        <div
          className="no-print fixed inset-0 z-[65] flex items-end bg-black/75 backdrop-blur-sm md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Menu Lainnya"
        >
          <div className="w-full rounded-t-2xl border-t border-emerald-500/25 bg-[#0c1d16] p-5 shadow-2xl">
            <div className="flex items-center justify-between">
              <h3 className="font-heading text-base font-bold text-slate-50">
                Menu Layanan & Akun
              </h3>
              <button
                type="button"
                onClick={() => setMobileMoreOpen(false)}
                aria-label="Tutup menu"
                className="rounded-lg p-2 text-slate-400 hover:bg-white/10 cursor-pointer"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-2 gap-2.5">
              {overflowMobileTabs.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => selectTab(item.id)}
                    className={`flex min-h-[48px] items-center gap-2.5 rounded-xl border px-3.5 py-2.5 text-left text-xs font-bold cursor-pointer ${
                      active
                        ? "border-emerald-400 bg-emerald-500 text-slate-950"
                        : "border-emerald-500/20 bg-[#07110d] text-slate-200"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 border-t border-emerald-500/15 pt-4 space-y-3">
              {isKetuaRt && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setPengaturanOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-emerald-400/35 bg-emerald-500/15 px-4 text-xs font-bold text-emerald-300 cursor-pointer"
                >
                  <Settings2 className="h-4 w-4" aria-hidden="true" />
                  Pengaturan Identitas, Logo &amp; Stempel RT
                </button>
              )}

              {isBendahara && (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setStempelBendaharaOpen(true);
                  }}
                  className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-amber-400/35 bg-amber-500/15 px-4 text-xs font-bold text-amber-300 cursor-pointer"
                >
                  <Stamp className="h-4 w-4" aria-hidden="true" />
                  Kustomisasi Stempel TTE Bendahara
                </button>
              )}

              {currentUser ? (
                <div className="flex items-center justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-bold text-slate-100">
                      {currentUser.namaLengkap}
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setEditAlamatOpen(true);
                      }}
                      className="mt-0.5 flex max-w-full items-center gap-1.5 text-left text-xs text-emerald-300 cursor-pointer"
                    >
                      <span className="break-words">
                        {roleBadge?.label ?? currentUser.role} • {displayedAlamat}
                      </span>
                      <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="flex shrink-0 gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        setMobileMoreOpen(false);
                        setAuthOpen(true);
                      }}
                      className="min-h-[40px] rounded-lg border border-emerald-500/25 bg-white/5 px-3 text-xs font-semibold text-slate-200 cursor-pointer"
                    >
                      Ganti
                    </button>
                    <button
                      type="button"
                      onClick={handleLogout}
                      className="min-h-[40px] rounded-lg bg-rose-600 px-3 text-xs font-bold text-white cursor-pointer"
                    >
                      Keluar
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    setMobileMoreOpen(false);
                    setAuthOpen(true);
                  }}
                  className="min-h-[44px] w-full rounded-lg bg-emerald-500 text-sm font-bold text-slate-950 cursor-pointer"
                >
                  Masuk / Demo 4 Role
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <AuthModal
        open={authOpen}
        onClose={() => setAuthOpen(false)}
        onAuthenticated={handleAuthenticated}
      />

      {currentUser && (
        <EditAlamatModal
          key={`edit-alamat-${currentUser.id}-${currentUser.blokAlamat}`}
          open={editAlamatOpen}
          currentUser={currentUser}
          namaRtRw={pengaturan.namaRtRw}
          onClose={() => setEditAlamatOpen(false)}
          onUpdated={(updatedUser) => {
            setCurrentUser(updatedUser);
            router.refresh();
          }}
        />
      )}

      {isKetuaRt && (
        <PengaturanRtModal
          key={`pengaturan-${pengaturan.updatedAtLabel}`}
          open={pengaturanOpen}
          pengaturan={pengaturan}
          onClose={() => setPengaturanOpen(false)}
          onSaved={(updated) => {
            setPengaturan(updated);
            router.refresh();
          }}
        />
      )}

      {isBendahara && (
        <PengaturanBendaharaModal
          key={`stempel-bendahara-${pengaturan.updatedAtLabel}`}
          open={stempelBendaharaOpen}
          pengaturan={pengaturan}
          onClose={() => setStempelBendaharaOpen(false)}
          onSaved={(updated) => {
            setPengaturan(updated);
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
