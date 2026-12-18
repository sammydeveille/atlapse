'use client';
// The one screen: sidebar, header with the path, map and timeline always on,
// reading panel. The data picks whether the map or the reading takes the main
// area (useMainContent), and the reader can swap them. Mounted once by the Next route; nothing here imports Next.
import '../ui/atlapse.css';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { intents, useApp, useMainContent, useView } from '../hooks';
import { usePalette, useResolvedTheme } from '../hooks/scenes';
import { cssVars, tokensFor } from '../tokens';
import { useBoot } from '../hooks/meanings';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { Stage } from './Stage';
import { Panel } from './Panel';
import { Settings } from './Settings';
import { Legend } from './Legend';
import { Library } from './Library';
import { CollectionPage, CollectionsPage } from './Collections';
import { CollectionAside } from './CollectionOverview';

function Shell({ mapboxToken }: { mapboxToken: string }) {
  const theme = useResolvedTheme();
  const palette = usePalette();
  const vars = useMemo(() => cssVars(tokensFor(palette, theme)) as CSSProperties, [palette, theme]);
  const sidebarOpen = useApp((s) => s.prefs.sidebarOpen);
  const page = useApp((s) => s.page);
  const overlay = useApp((s) => s.overlay);
  const v = useView();
  const inSearch = page === 'search' && !!v;
  const choice = useMainContent(v);
  const [mapSlot, setMapSlot] = useState<HTMLDivElement | null>(null);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        intents.newSearch();
      }
      if (e.key === 'Escape' && overlay) intents.closeOverlay();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [overlay]);

  return (
    <div className="at-root" data-theme={theme} data-palette={palette} style={vars}>
      {sidebarOpen && <Sidebar />}
      <div className="at-main">
        {inSearch && <Header />}
        <Stage mapboxToken={mapboxToken} choice={choice} mapSlot={mapSlot} />
        {page === 'library' && <Library />}
        {page === 'collection' && <CollectionPage />}
        {page === 'collections' && <CollectionsPage />}
      </div>
      {inSearch && <Panel choice={choice} onMapSlot={setMapSlot} />}
      {page === 'collection' && <CollectionAside />}
      {overlay === 'settings' && <Settings />}
      {overlay === 'legend' && <Legend />}
    </div>
  );
}

export function AtLapseApp({ mapboxToken }: { mapboxToken: string }) {
  const [client] = useState(() => new QueryClient({ defaultOptions: { queries: { refetchOnWindowFocus: false, gcTime: 30 * 60_000 } } }));
  const [ready, setReady] = useState(false);
  useBoot(() => setReady(true));
  return <QueryClientProvider client={client}>{ready ? <Shell mapboxToken={mapboxToken} /> : null}</QueryClientProvider>;
}
