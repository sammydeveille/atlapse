// The palettes (ui-spec.md §5). One source for the DOM (as --at-* variables,
// set on .at-root by AtLapseApp), the WebGL map and the canvas icons.
// Folio is the default. Classic is the original Claude look.
import type { EntryType } from './data/contract';

export type ThemeName = 'light' | 'dark';
export type PaletteName = 'folio' | 'rubric' | 'classic';
export const PALETTE_NAMES: PaletteName[] = ['folio', 'rubric', 'classic'];
export const DEFAULT_PALETTE: PaletteName = 'folio';

export type Tokens = {
  paper: string; side: string; card: string; map: string; slot: string;
  land: string; water: string;
  ink: string; ink2: string; muted: string; line: string;
  /** "r, g, b" of the colour hairlines and washes are mixed from. */
  lineRGB: string;
  accent: string; accentText: string;
  /** Rules and the map's neat line; gilt in the dark book palettes. */
  orn: string;
  /** The ring around filled marks, so they sit clear of the map. */
  halo: string;
  /** Text on a filled type colour (initials in a person's circle). */
  onType: string;
  shadow: string;
  types: Record<EntryType, string>;
};

const CLASSIC_TYPES: Record<EntryType, string> = { person: '#2C64A8', event: '#1E726D', work: '#A1416A', place: '#56693A', idea: '#5E5D59' };

export const PALETTES: Record<PaletteName, Record<ThemeName, Tokens>> = {
  folio: {
    light: {
      paper: '#F8F5EE', side: '#F1EDE3', card: '#FFFDF8', map: '#E4E3D9', slot: '#E9E3D5', land: '#FBF8F1', water: '#E4E3D9',
      ink: '#1B1915', ink2: '#3B3832', muted: '#655F55', line: '#D8D0BF', lineRGB: '43, 36, 26',
      accent: '#D97757', accentText: '#9E4A2C', orn: '#B9A98A', halo: '#FFFDF8', onType: '#FFFFFF', shadow: 'rgba(43, 36, 26, 0.14)',
      types: { person: '#245592', event: '#1A655F', work: '#8C2F57', place: '#5B6D33', idea: '#746E64' },
    },
    dark: {
      paper: '#1D1A16', side: '#171512', card: '#28241F', map: '#14120F', slot: '#36312A', land: '#2A2620', water: '#14120F',
      ink: '#F2ECDF', ink2: '#DDD5C5', muted: '#A79F90', line: '#463F36', lineRGB: '242, 236, 223',
      accent: '#E0876A', accentText: '#E8957A', orn: '#A88B52', halo: '#1D1A16', onType: '#1D1A16', shadow: 'rgba(0, 0, 0, 0.5)',
      types: { person: '#8AB0E2', event: '#7ACABC', work: '#D47DA1', place: '#B2C47C', idea: '#9C9588' },
    },
  },
  rubric: {
    light: {
      paper: '#F5EFE2', side: '#EDE6D6', card: '#FCF9F1', map: '#DCDFD8', slot: '#E6DDC9', land: '#F9F4E8', water: '#DCDFD8',
      ink: '#221C16', ink2: '#40382F', muted: '#675D50', line: '#D3C8B2', lineRGB: '50, 38, 24',
      accent: '#B5422B', accentText: '#9C2F1F', orn: '#9C2F1F', halo: '#FCF9F1', onType: '#FFFFFF', shadow: 'rgba(50, 38, 24, 0.16)',
      types: { person: '#204C88', event: '#155D57', work: '#842B50', place: '#55672D', idea: '#70685C' },
    },
    dark: {
      paper: '#141920', side: '#10141A', card: '#1C222B', map: '#0D1116', slot: '#29313C', land: '#1F2630', water: '#0D1116',
      ink: '#EFE9DC', ink2: '#D6D0C3', muted: '#A09B91', line: '#353E4A', lineRGB: '239, 233, 220',
      accent: '#D9B46E', accentText: '#D9B46E', orn: '#B8975A', halo: '#141920', onType: '#141920', shadow: 'rgba(0, 0, 0, 0.55)',
      types: { person: '#93B6E8', event: '#80D0C2', work: '#D883A7', place: '#BCCB82', idea: '#A09A8E' },
    },
  },
  classic: {
    light: {
      paper: '#FAF9F5', side: '#F5F4ED', card: '#FFFFFF', map: '#F0EEE6', slot: '#E8E6DC', land: '#FFFFFF', water: '#F0EEE6',
      ink: '#141413', ink2: '#3D3D3A', muted: '#5E5D59', line: '#D1CFC5', lineRGB: '31, 30, 29',
      accent: '#D97757', accentText: '#A9502F', orn: '#D1CFC5', halo: '#FFFFFF', onType: '#FFFFFF', shadow: 'rgba(20, 20, 19, 0.14)',
      types: CLASSIC_TYPES,
    },
    dark: {
      paper: '#262624', side: '#1F1E1D', card: '#30302E', map: '#1F1E1D', slot: '#3D3D3A', land: '#30302E', water: '#1F1E1D',
      ink: '#FAF9F5', ink2: '#E8E6DC', muted: '#B0AEA5', line: '#4D4C48', lineRGB: '250, 249, 245',
      accent: '#D97757', accentText: '#E8A285', orn: '#4D4C48', halo: '#FFFFFF', onType: '#FFFFFF', shadow: 'rgba(0, 0, 0, 0.45)',
      // Retuned for dark grounds: the light set sat at about 2.2:1 here.
      types: { person: '#80A8DC', event: '#78C7BA', work: '#D683A5', place: '#ABBE78', idea: '#A19B91' },
    },
  },
};

export function tokensFor(palette: PaletteName | undefined, theme: ThemeName): Tokens {
  return (PALETTES[palette ?? DEFAULT_PALETTE] ?? PALETTES[DEFAULT_PALETTE])[theme];
}

const rgb = (hex: string) => {
  const h = hex.replace('#', '');
  return `${parseInt(h.slice(0, 2), 16)}, ${parseInt(h.slice(2, 4), 16)}, ${parseInt(h.slice(4, 6), 16)}`;
};

/** The --at-* variables for .at-root. */
export function cssVars(t: Tokens): Record<string, string> {
  const v: Record<string, string> = {
    '--at-paper': t.paper, '--at-paper-rgb': rgb(t.paper), '--at-side': t.side, '--at-card': t.card, '--at-map': t.map, '--at-slot': t.slot,
    '--at-ink': t.ink, '--at-ink-rgb': rgb(t.ink), '--at-ink2': t.ink2, '--at-muted': t.muted, '--at-line': t.line, '--at-line-rgb': t.lineRGB,
    '--at-accent': t.accent, '--at-accent-rgb': rgb(t.accent), '--at-accent-text': t.accentText, '--at-orn': t.orn, '--at-halo': t.halo, '--at-on-type': t.onType,
    '--at-shadow': `0 12px 32px ${t.shadow}`,
  };
  for (const [k, c] of Object.entries(t.types)) v[`--at-t-${k}`] = c;
  return v;
}

/** Type colours for anything drawn in the DOM (inline styles, HTML strings, inline SVG). */
export const TYPE_COLOR: Record<EntryType, string> = {
  person: 'var(--at-t-person)', event: 'var(--at-t-event)', work: 'var(--at-t-work)', place: 'var(--at-t-place)', idea: 'var(--at-t-idea)',
};
export const CLAY = 'var(--at-accent)';
export const CLAY_TEXT = 'var(--at-accent-text)';
export const HALO = 'var(--at-halo)';
/** The accent at an opacity, for washes and glows. */
export const accentA = (a: number) => `rgba(var(--at-accent-rgb), ${a})`;

/** Kept for the legacy screen and tests that read the classic light values. */
export const SLATE = '#141413';
export const IVORY = '#FAF9F5';
export const THEME = { light: PALETTES.classic.light, dark: PALETTES.classic.dark } as const;

/** The user's Mapbox Studio styles from the prototype, with stock styles as fallback. */
export const MAP_STYLE: Record<ThemeName, string> = {
  light: 'mapbox://styles/sdevmb/cmp7dog9z001601qt0kyq3qwj',
  dark: 'mapbox://styles/sdevmb/cmp7cm53g006j01s608ct092m',
};
export const MAP_STYLE_FALLBACK: Record<ThemeName, string> = {
  light: 'mapbox://styles/mapbox/light-v11',
  dark: 'mapbox://styles/mapbox/dark-v11',
};
