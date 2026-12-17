import { cookies } from 'next/headers';
import { AtLapseApp } from '@/atlapse/screens/AtLapseApp';
import { Landing } from '@/atlapse/screens/Landing';
import { SESSION_COOKIE } from '@/atlapse/session';

// One route for every state of the one screen (/, /s/<search>, /library).
// The app keeps the URL in step itself, so the core stays framework-agnostic.
// Signed out, every path shows the landing page instead, so the map (and its
// Mapbox renders) only loads after Sign in, which then opens the search start.
export const dynamic = 'force-dynamic';

export default async function Page() {
  const signedIn = (await cookies()).get(SESSION_COOKIE)?.value === '1';
  if (!signedIn) return <Landing />;
  // Without a token the app draws a flat SVG map instead of the Mapbox globe.
  const mapboxToken = process.env.MAPBOX_ACCESS_TOKEN ?? process.env.NEXT_PUBLIC_MAPBOX_TOKEN ?? '';
  return <AtLapseApp mapboxToken={mapboxToken} />;
}
