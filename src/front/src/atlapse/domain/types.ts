import type { EntryType } from '../data/contract';

export const TYPE_LABEL: Record<EntryType, string> = { person: 'People', event: 'Events', work: 'Works', place: 'Places', idea: 'Ideas' };
export const TYPE_ONE: Record<EntryType, string> = { person: 'Person', event: 'Event', work: 'Work', place: 'Place', idea: 'Idea' };

export function initials(title: string): string {
  const w = title.replace(/^(Dr|Saint) /, '').split(/\s+/).filter((x) => /^[A-ZÀ-Ý]/.test(x));
  return ((w[0] || '')[0] || '') + (w.length > 1 ? (w[w.length - 1] || '')[0] || '' : '');
}
