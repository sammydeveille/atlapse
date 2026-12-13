// The only automatic layout decisions (ui-spec.md §3, "When the data doesn't fit").
export const FIT_THRESHOLD = 0.3;

export function showsCards(placedShare: number): boolean {
  return placedShare < FIT_THRESHOLD;
}

export function showsTimeline(datedShare: number): boolean {
  return datedShare >= FIT_THRESHOLD;
}

/** The lineage tab shows when a topic has at least this many ideas linked to each other. */
export const LINEAGE_MIN_IDEAS = 4;

export function showsLineage(l: { nodes: { out: boolean }[]; links: { kind: string }[] } | undefined): boolean {
  if (!l) return false;
  return l.nodes.filter((n) => !n.out).length >= LINEAGE_MIN_IDEAS && l.links.filter((x) => x.kind === 'grew').length >= LINEAGE_MIN_IDEAS - 1;
}

/**
 * Reading first: an entry opens with its text in the main area and the map in
 * the panel when it has no place, or when few of the entries it links to have
 * one (a theorem, a poem, an abstract idea). The reader can swap it back.
 */
export function readsFirst(e: { place?: unknown } | undefined, linked: { place?: unknown }[] | undefined): boolean {
  if (!e) return false;
  if (!e.place) return true;
  if (!linked || linked.length < 5) return false;
  return linked.filter((x) => x.place).length / linked.length < FIT_THRESHOLD;
}
