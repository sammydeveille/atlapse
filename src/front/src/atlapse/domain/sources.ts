// How sources are displayed: quiet initials tags, merged when sources agree.
import type { Source, SourceId } from '../data/contract';

export function sourceMark(ids: SourceId[], all: Source[]): { text: string; title: string } | null {
  const list = ids.map((id) => all.find((s) => s.id === id)).filter((s): s is Source => !!s);
  if (!list.length) return null;
  return { text: list.map((s) => s.short).join(' · '), title: list.map((s) => s.label).join(', ') };
}

/** "From Wikipedia, Wikidata and 2 more" */
export function sourcesLine(ids: SourceId[], all: Source[]): string {
  const labels = ids.map((id) => all.find((s) => s.id === id)?.label).filter((l): l is string => !!l);
  if (!labels.length) return 'No sources enabled';
  if (labels.length <= 2) return 'From ' + labels.join(' and ');
  const rest = labels.length - 2;
  return `From ${labels[0]}, ${labels[1]} and ${rest} more`;
}

export function sourcesList(ids: SourceId[], all: Source[]): string {
  const labels = ids.map((id) => all.find((s) => s.id === id)?.label).filter((l): l is string => !!l);
  if (labels.length <= 1) return labels.join('');
  return labels.slice(0, -1).join(', ') + ' and ' + labels[labels.length - 1];
}
