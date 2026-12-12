// Reading Wikidata claims: entity values, quantities, coordinates, and time
// values turned into astronomical years with a precision.
import type { Time } from '@atlapse/contract';
import type { WdClaim, WdEntity } from '../raw/wiki';

/** Claims that count: preferred if any, else normal; never deprecated. */
export function best(e: WdEntity, pid: string): WdClaim[] {
  const cs = (e.claims?.[pid] ?? []).filter((c) => c.rank !== 'deprecated' && c.mainsnak.snaktype === 'value');
  const pref = cs.filter((c) => c.rank === 'preferred');
  return pref.length ? pref : cs;
}

export function itemIds(e: WdEntity, pid: string): string[] {
  return best(e, pid).map((c) => c.mainsnak.datavalue?.value?.id).filter((x): x is string => typeof x === 'string');
}

export const itemId = (e: WdEntity, pid: string): string | undefined => itemIds(e, pid)[0];

export function str(e: WdEntity, pid: string): string | undefined {
  const v = best(e, pid)[0]?.mainsnak.datavalue?.value;
  return typeof v === 'string' ? v : undefined;
}

export function coord(e: WdEntity): { lon: number; lat: number } | undefined {
  for (const c of best(e, 'P625')) {
    const v = c.mainsnak.datavalue?.value;
    // Only coordinates on Earth (globe Q2), not on Mercury or the Moon.
    if (v && typeof v.latitude === 'number' && (!v.globe || v.globe.endsWith('/Q2'))) return { lon: v.longitude, lat: v.latitude };
  }
  return undefined;
}

export function quantity(e: WdEntity, pid: string): { amount: number; unit?: string } | undefined {
  const v = best(e, pid)[0]?.mainsnak.datavalue?.value;
  if (!v || v.amount === undefined) return undefined;
  const unit = typeof v.unit === 'string' && v.unit !== '1' ? v.unit.split('/').pop() : undefined;
  return { amount: Number(v.amount), unit };
}

const CIRCA = 'Q5727902';

export type WdTime = { y: number; m?: number; d?: number; precision: Time['precision']; approx?: boolean };

/** "+1853-03-30T00:00:00Z", precision 11 → { y: 1853, m: 3, precision: 'day' }. Wikidata BCE years have no year 0. */
export function parseTime(c: WdClaim | undefined): WdTime | undefined {
  const v = c?.mainsnak.datavalue?.value;
  if (!v?.time) return undefined;
  const m = /^([+-])(\d+)-(\d\d)-(\d\d)/.exec(v.time as string);
  if (!m) return undefined;
  let y = Number(m[2]);
  if (m[1] === '-') y = 1 - y; // 44 BCE → -43
  const p = Number(v.precision);
  const precision: Time['precision'] = p >= 11 ? 'day' : p === 10 ? 'month' : p === 9 ? 'year' : p === 8 ? 'decade' : 'century';
  const approx = (c?.qualifiers?.P1480 ?? []).some((q) => q.datavalue?.value?.id === CIRCA) || p < 7 || undefined;
  return { y, ...(p >= 10 ? { m: Number(m[3]) || undefined } : {}), ...(p >= 11 ? { d: Number(m[4]) || undefined } : {}), precision, ...(approx ? { approx } : {}) };
}

export const firstTime = (e: WdEntity, ...pids: string[]): WdTime | undefined => {
  for (const pid of pids) {
    const t = parseTime(best(e, pid)[0]);
    if (t) return t;
  }
  return undefined;
};

export const label = (e: WdEntity) => e.labels?.en?.value;
export const description = (e: WdEntity) => e.descriptions?.en?.value;
export const enwiki = (e: WdEntity) => e.sitelinks?.enwiki?.title;
export const sitelinkCount = (e: WdEntity) => e.sitelinkCount ?? Object.keys(e.sitelinks ?? {}).filter((k) => k.endsWith('wiki') && k !== 'commonswiki').length;
