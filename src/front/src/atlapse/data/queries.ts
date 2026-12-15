// TanStack Query factories. Every key includes the enabled source set, so
// switching a source off in Settings refetches every screen at once.
import { queryOptions } from '@tanstack/react-query';
import type { Filter, SourceId } from './contract';
import { data } from './source';

const MIN = 60_000;
const k = (sources: SourceId[]) => [...sources].sort().join(',');

export const q = {
  sources: () => queryOptions({ queryKey: ['sources'], queryFn: () => data().sources(), staleTime: 10 * MIN }),
  suggest: (term: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['suggest', term, k(sources)], queryFn: ({ signal }) => data().suggest(term, { sources, signal }), staleTime: 30_000, enabled: term.trim().length > 0 }),
  topic: (seed: string, f: Filter, sources: SourceId[]) =>
    queryOptions({ queryKey: ['topic', seed, f, k(sources)], queryFn: () => data().topic(seed, f, { sources }), staleTime: 10 * MIN }),
  lineage: (seed: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['lineage', seed, k(sources)], queryFn: () => data().lineage(seed, { sources }), staleTime: 10 * MIN }),
  works: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['works', id, k(sources)], queryFn: () => data().works(id, { sources }), staleTime: 30 * MIN }),
  entry: (id: string, topic: string | undefined, sources: SourceId[]) =>
    queryOptions({ queryKey: ['entry', id, topic, k(sources)], queryFn: () => data().entry(id, topic, { sources }), staleTime: 5 * MIN }),
  lite: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['lite', id, k(sources)], queryFn: () => data().lite(id, { sources }), staleTime: 5 * MIN }),
  connections: (id: string, topic: string | undefined, sources: SourceId[]) =>
    queryOptions({ queryKey: ['connections', id, topic, k(sources)], queryFn: () => data().connections(id, topic, { sources }), staleTime: 5 * MIN }),
  near: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['near', id, k(sources)], queryFn: () => data().near(id, { sources }), staleTime: 5 * MIN }),
  sameTime: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['sameTime', id, k(sources)], queryFn: () => data().sameTime(id, { sources }), staleTime: 5 * MIN }),
  explore: (f: Filter, sources: SourceId[]) =>
    queryOptions({ queryKey: ['explore', f, k(sources)], queryFn: () => data().explore(f, { sources }), staleTime: 5 * MIN }),
  compare: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['compare', id, k(sources)], queryFn: () => data().compare(id, { sources }), staleTime: 10 * MIN }),
  comparePartners: (id: string, sources: SourceId[]) =>
    queryOptions({ queryKey: ['comparePartners', id, k(sources)], queryFn: () => data().comparePartners(id, { sources }), staleTime: 10 * MIN }),
  link: (id: string, topic: string | undefined, sources: SourceId[]) =>
    queryOptions({ queryKey: ['link', id, topic, k(sources)], queryFn: () => data().link(id, topic, { sources }), staleTime: 5 * MIN }),
};

export { data };
