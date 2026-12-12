// The only automatic layout decisions (ui-spec.md §3, "When the data doesn't fit").
export const FIT_THRESHOLD = 0.3;

export function showsCards(placedShare: number): boolean {
  return placedShare < FIT_THRESHOLD;
}

export function showsTimeline(datedShare: number): boolean {
  return datedShare >= FIT_THRESHOLD;
}
