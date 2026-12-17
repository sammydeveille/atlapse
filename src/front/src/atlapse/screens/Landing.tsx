'use client';
// The signed-out front door: the AtLapse title and a Sign in button over a wall
// of works that drifts through time, oldest on the left. Nothing here loads the
// map, so a visitor who never signs in costs no Mapbox renders.
// Sign in is a stand-in until real auth exists: it sets the session cookie and
// goes to /, where the route now serves the app's search start.
import '../ui/landing.css';
import { useMemo, type CSSProperties } from 'react';
import { WALL_WORKS, wallImage, type WallWork } from '../ui/wallWorks';
import { SESSION_COOKIE } from '../session';

type Column = { works: WallWork[]; sum: number };

// Stack works into columns until each is about as tall as it is wide times
// TARGET, so every column fills the wall's height with no cropping.
const TARGET = 3.2;
function toColumns(works: WallWork[]): Column[] {
  const cols: Column[] = [];
  let cur: Column = { works: [], sum: 0 };
  for (const w of works) {
    cur.works.push(w);
    cur.sum += 1 / w.ratio;
    if (cur.sum >= TARGET || cur.works.length === 5) {
      cols.push(cur);
      cur = { works: [], sum: 0 };
    }
  }
  if (cur.works.length) cols.push(cur);
  return cols;
}

function yearLabel(y: number): string {
  if (y < 0) return `${Math.abs(y).toLocaleString('en-GB')} BCE`;
  if (y < 1000) return `${y} CE`;
  return String(y);
}

// Images that finish before hydration fire no onLoad, so check on mount too.
function settle(img: HTMLImageElement | null) {
  if (!img || !img.complete) return;
  if (img.naturalWidth > 0) img.classList.add('is-in');
  else img.remove();
}

function Wall() {
  const cols = useMemo(() => toColumns(WALL_WORKS), []);
  // Two copies side by side: the track slides one copy's width, then repeats.
  const strip = (copy: number) =>
    cols.map((c, i) => (
      <div
        key={`${copy}-${i}`}
        className="lw-col"
        style={{ '--n': c.works.length, '--s': c.sum.toFixed(3) } as CSSProperties}
        aria-hidden={copy > 0 || undefined}
      >
        <div className="lw-stack">
          {c.works.map((w) => (
            <figure key={w.path} className="lw-tile" style={{ aspectRatio: String(w.ratio) }}>
              <img
                src={wallImage(w.path)}
                alt=""
                loading={copy === 0 && i < 8 ? 'eager' : 'lazy'}
                decoding="async"
                draggable={false}
                ref={settle}
                onLoad={(e) => e.currentTarget.classList.add('is-in')}
                onError={(e) => e.currentTarget.remove()}
              />
              <figcaption>
                <span>{w.title}</span>
                <span className="lw-y">{yearLabel(w.year)}</span>
              </figcaption>
            </figure>
          ))}
        </div>
        <div className="lw-tick">{yearLabel(c.works[0].year)}</div>
      </div>
    ));
  return (
    <div className="lw-wall">
      <div className="lw-track" style={{ '--cols': cols.length } as CSSProperties}>
        {strip(0)}
        {strip(1)}
      </div>
    </div>
  );
}

export function Landing() {
  const signIn = () => {
    document.cookie = `${SESSION_COOKIE}=1; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    window.location.assign('/');
  };
  return (
    <div className="lw-root">
      <Wall />
      <div className="lw-veil" aria-hidden="true" />
      <main className="lw-hero">
        <p className="lw-kicker">An atlas of time</p>
        <h1 className="lw-title">AtLapse</h1>
        <p className="lw-tag">
          Every work. <em>Every era.</em>
        </p>
        <button type="button" className="lw-signin" onClick={signIn}>
          Sign in
        </button>
      </main>
    </div>
  );
}
