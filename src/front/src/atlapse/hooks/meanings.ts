'use client';
import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import type { Meaning } from '../data/contract';
import { data } from '../data/source';
import { startHistory } from '../state/history';
import { startPersistence } from '../state/persist';
import { useEnabledSources } from './index';

export function useResolvedMeanings(term: string): Meaning[] {
  const sources = useEnabledSources();
  const r = useQuery({ queryKey: ['resolve', term, sources.join(',')], queryFn: () => data().resolve(term, { sources }) }).data;
  return r?.kind === 'meanings' ? r.meanings : [];
}

/** Starts local persistence and URL/history sync once, before the first render of the shell. */
export function useBoot(onReady: () => void) {
  useEffect(() => {
    const stopPersist = startPersistence();
    const stopHistory = startHistory();
    onReady();
    return () => {
      stopPersist();
      stopHistory();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
}
