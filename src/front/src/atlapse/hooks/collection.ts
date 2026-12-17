'use client';
// The open collection's overview: each search's topic read through the same
// cache as the panel, then summed up by domain/collection.
import { useQueries } from '@tanstack/react-query';
import { useMemo } from 'react';
import { q } from '../data/queries';
import { framedYears, summarize, type CollectionPart, type CollectionSummary } from '../domain/collection';
import { timeAnchor } from '../domain/time';
import type { TimelineScene } from '../timeline/TimelineEngine';
import type { Search } from '../state/types';
import { useEnabledSources } from './index';

/** What a search is about: the topic its first step opened. */
const topicOf = (s: Search) => s.path[0]?.view.topic;

export function useCollectionOverview(searches: Search[]): { summary: CollectionSummary | null; pending: boolean; uncounted: number } {
  const sources = useEnabledSources();
  const withTopic = searches.filter((s) => !!topicOf(s));
  const rs = useQueries({
    queries: withTopic.map((s) => ({
      ...q.topic(topicOf(s)!, {}, sources),
      // A topic built for the first time comes in parts: ask again until it is complete.
      refetchInterval: (query: { state: { data?: { pending?: boolean } } }) => (query.state.data?.pending ? 1500 : false),
    })),
  });
  const pending = rs.some((r) => r.isPending);
  const stamp = rs.map((r) => r.dataUpdatedAt).join(',');
  const summary = useMemo(() => {
    const parts: CollectionPart[] = [];
    withTopic.forEach((s, i) => {
      const d = rs[i]?.data;
      if (d) parts.push({ search: s.id, title: s.title, topic: d.seed, members: d.members });
    });
    return parts.length ? summarize(parts) : null;
    // `stamp` changes when any topic arrives; the arrays themselves are new on every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stamp, withTopic.map((s) => s.id).join(',')]);
  return { summary, pending, uncounted: searches.length - withTopic.length };
}

/** The small timeline under a collection's page: every dated entry of its searches, or null when none is dated. */
export function collectionTimeline(summary: CollectionSummary | null, range: [number, number] | null, dark: boolean): TimelineScene | null {
  const home = summary ? framedYears(summary.dated) : null;
  if (!summary || !home) return null;
  const marks = summary.dated.map((d) => ({ id: d.entry.id, type: d.entry.type, t: timeAnchor(d.entry.time!), title: d.entry.title }));
  const shown = range ?? home;
  return { range: shown, full: [Math.min(shown[0], home[0]), Math.max(shown[1], home[1])], home, marks, light: [], dark };
}
