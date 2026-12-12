// Time and place rules, the same as the front end's domain/time.ts and
// domain/geo.ts (kept in step by hand; both are small and pure).
// Years are astronomical (1 BCE = 0). Never a JS Date.
import { createHash } from 'node:crypto';
import type { Time } from '@atlapse/contract';

const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

export function formatYear(y: number): string {
  const r = Math.round(y);
  if (r <= 0) return `${1 - r} BCE`;
  if (r < 1000) return `AD ${r}`;
  return String(r);
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd'];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

export function formatTime(t: Time | undefined): string {
  if (!t) return '';
  const c = t.approx ? 'c. ' : '';
  if (t.precision === 'century') {
    const cent = t.y > 0 ? Math.floor((t.y - 1) / 100) + 1 : Math.floor(-t.y / 100) + 1;
    return `${ordinal(cent)} c.${t.y <= 0 ? ' BCE' : ''}`;
  }
  if (t.precision === 'decade') return `${c}${Math.floor(t.y / 10) * 10}s`;
  if (t.y2 !== undefined && t.y2 !== t.y) {
    if (t.y <= 0 && t.y2 <= 0) return `${c}${1 - t.y}–${1 - t.y2} BCE`;
    return `${c}${formatYear(t.y)}–${formatYear(t.y2)}`;
  }
  if ((t.precision === 'month' || t.precision === 'day') && t.m) return `${MONTHS[t.m - 1]} ${formatYear(t.y)}`;
  return `${c}${formatYear(t.y)}`;
}

export function overlaps(t: Time, range: [number, number]): boolean {
  return t.y <= range[1] && (t.y2 ?? t.y) >= range[0];
}

export function formatRange(r: [number, number]): string {
  const a = Math.round(r[0]), b = Math.round(r[1]);
  if (a <= 0 && b <= 0) return `${1 - a}–${1 - b} BCE`;
  return `${formatYear(a)}–${formatYear(b)}`;
}

export function distanceKm(a: { lon: number; lat: number }, b: { lon: number; lat: number }): number {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLon = ((b.lon - a.lon) * Math.PI) / 180;
  const la1 = (a.lat * Math.PI) / 180, la2 = (b.lat * Math.PI) / 180;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(la1) * Math.cos(la2) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

export function bboxOf(points: { lon: number; lat: number }[]): [number, number, number, number] | undefined {
  if (!points.length) return undefined;
  let w = 180, s = 90, e = -180, n = -90;
  for (const p of points) {
    w = Math.min(w, p.lon); e = Math.max(e, p.lon);
    s = Math.min(s, p.lat); n = Math.max(n, p.lat);
  }
  return [w, s, e, n];
}

/**
 * A Commons thumbnail URL, built without an API call. Widths should be one of
 * Wikimedia's standard steps (120, 250, 330, 500, 960, 1280) so the thumbnail
 * is already rendered and cached on their side.
 */
export function commonsThumb(file: string, width: 120 | 250 | 330 | 500 | 960 | 1280 = 330): string {
  const name = file.replace(/ /g, '_');
  const md5 = createHash('md5').update(name).digest('hex');
  const enc = encodeURIComponent(name);
  const ext = name.split('.').pop()!.toLowerCase();
  if (['tif', 'tiff', 'pdf', 'djvu', 'webm', 'ogv'].includes(ext)) return `https://commons.wikimedia.org/wiki/Special:FilePath/${enc}?width=${width}`;
  const suffix = ext === 'svg' ? '.png' : '';
  return `https://upload.wikimedia.org/wikipedia/commons/thumb/${md5[0]}/${md5.slice(0, 2)}/${enc}/${width}px-${enc}${suffix}`;
}
