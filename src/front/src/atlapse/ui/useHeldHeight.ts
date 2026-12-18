'use client';
// Switching a filter inside a long, scrolled panel shouldn't make the panel
// jump: a shorter list would shrink the page and the browser would clamp the
// scroll, losing the reader's place. `hold()` keeps the block at least as tall
// as it is now until `resetKey` changes (another entry, another topic).
import { useEffect, useRef, useState, type CSSProperties } from 'react';

export function useHeldHeight<T extends HTMLElement>(resetKey: unknown): { ref: React.RefObject<T | null>; hold: () => void; style: CSSProperties } {
  const ref = useRef<T | null>(null);
  const [min, setMin] = useState(0);
  useEffect(() => setMin(0), [resetKey]);
  const hold = () => { const h = ref.current?.offsetHeight ?? 0; setMin((m) => Math.max(m, h)); };
  return { ref, hold, style: min ? { minHeight: min } : {} };
}
