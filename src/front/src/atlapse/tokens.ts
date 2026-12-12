// One palette for the DOM (via --at-* CSS variables in atlapse.css) and for
// WebGL (the map) and the timeline engine. ui-spec.md §5.
import type { EntryType } from './data/contract';

export const TYPE_COLOR: Record<EntryType, string> = {
  person: '#2C64A8', // blue
  event: '#1E726D', // teal
  work: '#A1416A', // fig
  place: '#56693A', // olive
  idea: '#5E5D59', // slate
};

export const CLAY = '#D97757';
export const CLAY_TEXT = '#A9502F';
export const SLATE = '#141413';
export const IVORY = '#FAF9F5';

export const THEME = {
  light: { paper: '#FAF9F5', card: '#FFFFFF', map: '#F0EEE6', ink: '#141413', muted: '#5E5D59', line: '#D1CFC5', land: '#FFFFFF', water: '#F0EEE6' },
  dark: { paper: '#262624', card: '#30302E', map: '#1F1E1D', ink: '#FAF9F5', muted: '#B0AEA5', line: '#4D4C48', land: '#30302E', water: '#1F1E1D' },
} as const;

export type ThemeName = keyof typeof THEME;

/** The user's Mapbox Studio styles from the prototype, with stock styles as fallback. */
export const MAP_STYLE: Record<ThemeName, string> = {
  light: 'mapbox://styles/sdevmb/cmp7dog9z001601qt0kyq3qwj',
  dark: 'mapbox://styles/sdevmb/cmp7cm53g006j01s608ct092m',
};
export const MAP_STYLE_FALLBACK: Record<ThemeName, string> = {
  light: 'mapbox://styles/mapbox/light-v11',
  dark: 'mapbox://styles/mapbox/dark-v11',
};
