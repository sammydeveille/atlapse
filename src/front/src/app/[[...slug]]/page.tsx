import { AtLapseApp } from '@/atlapse/screens/AtLapseApp';

// One route for every state of the one screen (/, /s/<search>, /library).
// The app keeps the URL in step itself, so the core stays framework-agnostic.
export const dynamic = 'force-dynamic';

export default function Page() {
  // Without a token the app draws a flat SVG map instead of the Mapbox globe.
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN ?? process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
  return <AtLapseApp mapboxToken={mapboxToken} />;
}
