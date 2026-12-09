import { Suspense } from "react";
import { getCurrentUser } from "@/lib/auth";
import {
  getDashboardOverview,
  getPengaturanLingkungan,
  queryAduan,
  queryInfoRonda,
  queryKas,
  queryPolling,
  querySurat,
  queryUmkmInventaris,
  queryWarga,
} from "@/lib/queries";
import { getCurrentPeriodeBulan } from "@/lib/format";
import { PortalShell } from "@/components/PortalShell";

async function PortalDataLoader() {
  const user = await getCurrentUser();
  const periodeAktif = getCurrentPeriodeBulan();

  const isPengurusSurat =
    user?.role === "KETUA_RT" || user?.role === "SEKRETARIS";

  const [
    overview,
    initialPengaturan,
    initialSurat,
    initialAduan,
    initialKas,
    initialPolling,
    initialUmkmInventaris,
    initialInfoRonda,
    initialWarga,
  ] = await Promise.all([
    getDashboardOverview(),
    getPengaturanLingkungan(),
    user
      ? querySurat({
          page: 1,
          pageSize: 8,
          nikOnly: isPengurusSurat ? undefined : user.nik,
        })
      : Promise.resolve({
          items: [],
          total: 0,
          page: 1,
          pageSize: 8,
          hasMore: false,
        }),
    queryAduan({ page: 1, pageSize: 6 }),
    queryKas({ page: 1, pageSize: 10, periodeBulan: periodeAktif }),
    queryPolling({
      page: 1,
      pageSize: 6,
      noKkCurrent: user?.noKk ?? null,
    }),
    queryUmkmInventaris({ page: 1, pageSize: 9 }),
    queryInfoRonda({ page: 1, pageSize: 20 }),
    isPengurusSurat
      ? queryWarga({ page: 1, pageSize: 10 })
      : Promise.resolve({
          items: [],
          total: 0,
          page: 1,
          pageSize: 10,
          hasMore: false,
        }),
  ]);

  return (
    <PortalShell
      initialUser={user}
      initialPengaturan={initialPengaturan}
      overview={overview}
      initialSurat={initialSurat}
      initialAduan={initialAduan}
      initialKas={initialKas}
      initialPolling={initialPolling}
      initialUmkmInventaris={initialUmkmInventaris}
      initialInfoRonda={initialInfoRonda}
      initialWarga={initialWarga}
    />
  );
}

function PortalSkeleton() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6">
      <div className="h-16 w-full rounded-2xl skeleton-shimmer" />
      <div className="h-40 w-full rounded-2xl skeleton-shimmer" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <div className="h-28 rounded-xl skeleton-shimmer" />
        <div className="h-28 rounded-xl skeleton-shimmer" />
        <div className="h-28 rounded-xl skeleton-shimmer" />
        <div className="h-28 rounded-xl skeleton-shimmer" />
      </div>
    </div>
  );
}

export default function HomePage() {
  return (
    <Suspense fallback={<PortalSkeleton />}>
      <PortalDataLoader />
    </Suspense>
  );
}
