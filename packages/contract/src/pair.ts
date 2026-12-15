// "A vs B", "A and B", "A & B", "A / B", "A ⇄ B": a search that names two
// things to compare. One narrow rule, shared by the front end (to skip the
// round trip when a term names one thing) and the API (to resolve the halves).

const SEP = /\s+(vs\.?|versus|compared (?:with|to)|and|&|with)\s+|\s*(\/|⇄)\s*/i;

/**
 * The two halves of a typed pair, or null. `explicit`: the separator can only
 * mean a comparison (vs, versus, ⇄); "and", "&", "with" and "/" also join the
 * words of one title (Romeo and Juliet), so the API checks that first.
 */
export function splitPair(q: string): { a: string; b: string; explicit: boolean } | null {
  const s = q.trim();
  const m = SEP.exec(s);
  if (!m) return null;
  const a = s.slice(0, m.index).trim(), b = s.slice(m.index + m[0].length).trim();
  if (!a || !b || SEP.test(b)) return null;
  const sep = (m[1] ?? m[2]).toLowerCase();
  return { a, b, explicit: /^(vs\.?|versus|compared|⇄)/.test(sep) };
}

/** A pair's id: the two entry ids, A first. */
export const pairId = (a: string, b: string) => `${a}~${b}`;
export function parsePairId(id: string): [string, string] | null {
  const m = /^([^~]+)~([^~]+)$/.exec(id);
  return m && m[1] !== m[2] ? [m[1], m[2]] : null;
}
