// Time rules. Years are astronomical (1 BCE = 0). Never a JS Date.
import type { Time } from '../data/contract';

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
    // "1853–1890", "30–20 BCE"
    if (t.y <= 0 && t.y2 <= 0) return `${c}${1 - t.y}–${1 - t.y2} BCE`;
    return `${c}${formatYear(t.y)}–${formatYear(t.y2)}`;
  }
  if (t.precision === 'month' && t.m) return `${MONTHS[t.m - 1]} ${formatYear(t.y)}`;
  return `${c}${formatYear(t.y)}`;
}

/** The year a mark sits at on the timeline (middle of a month, start of a range). */
export function timeAnchor(t: Time): number {
  return t.y + (t.m ? (t.m - 0.5) / 12 : 0.5);
}

export function timeEnd(t: Time): number {
  return (t.y2 ?? t.y) + 1;
}

export function overlaps(t: Time, range: [number, number]): boolean {
  return t.y <= range[1] && (t.y2 ?? t.y) >= range[0];
}

export function formatRange(r: [number, number]): string {
  const a = Math.round(r[0]), b = Math.round(r[1]);
  if (a <= 0 && b <= 0) return `${1 - a}–${1 - b} BCE`;
  return `${formatYear(a)}–${formatYear(b)}`;
}

/** Nice tick steps for a range of years. */
export function ticks(range: [number, number], maxTicks = 8): number[] {
  const span = range[1] - range[0];
  const steps = [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500, 1000, 2000, 5000];
  const step = steps.find((s) => span / s <= maxTicks) ?? 10000;
  const out: number[] = [];
  for (let v = Math.ceil(range[0] / step) * step; v <= range[1]; v += step) out.push(v);
  return out;
}
