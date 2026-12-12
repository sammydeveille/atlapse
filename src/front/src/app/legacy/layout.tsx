import { Providers } from '@/components/Providers';
import { MapShellWrapper } from '@/components/MapShellWrapper';

// The old prototype screen (Wikipedia search on a rotating globe), kept at /legacy.
export default function LegacyLayout({ children }: { children: React.ReactNode }) {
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
