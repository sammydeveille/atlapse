import { Providers } from '@/components/Providers';
import { MapShellWrapper } from '@/components/MapShellWrapper';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { SESSION_COOKIE } from '@/atlapse/session';

// The old prototype screen (Wikipedia search on a rotating globe), kept at /legacy.
// Like the main route, it needs the stand-in session so the map is never drawn signed out.
export default async function LegacyLayout({ children }: { children: React.ReactNode }) {
  if ((await cookies()).get(SESSION_COOKIE)?.value !== '1') redirect('/');
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN ?? '';
  return (
    <Providers>
      {mapboxToken ? (
        <MapShellWrapper mapboxToken={mapboxToken}>{children}</MapShellWrapper>
      ) : (
        <div className="flex items-center justify-center h-screen text-red-500">MAPBOX_ACCESS_TOKEN is not configured</div>
      )}
    </Providers>
  );
}
