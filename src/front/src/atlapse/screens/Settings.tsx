'use client';
// Settings opens over the current screen and never clears it.
import { intents, useApp, useSources } from '../hooks';
import type { Palette, SectionStyle, Theme } from '../hooks/settings';
import { PALETTES } from '../tokens';
import { useState } from 'react';
import { Icon } from '../ui/primitives';

const THEMES: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

const SECTION_STYLES: { id: SectionStyle; label: string }[] = [
  { id: 'tags', label: 'Tags' },
  { id: 'tabs', label: 'Tabs' },
];

const PALETTE_CHOICES: { id: Palette; label: string; description: string }[] = [
  { id: 'folio', label: 'Folio', description: 'Book paper, printer’s ink, clay.' },
  { id: 'rubric', label: 'Rubric', description: 'Cream, rubric red, gilt in dark.' },
  { id: 'classic', label: 'Classic', description: 'The original warm neutrals.' },
];

function Swatch({ id }: { id: Palette }) {
  return (
    <span className="at-palette-sw" aria-hidden="true">
      {(['light', 'dark'] as const).map((m) => {
        const t = PALETTES[id][m];
        return (
          <span key={m} className="at-palette-half" style={{ background: t.paper }}>
            <span style={{ fontFamily: "'Newsreader', Georgia, serif", fontSize: 15, lineHeight: 1, color: t.ink }}>Aa</span>
            <span style={{ width: 26, height: 3, borderRadius: 2, background: t.accent }} />
            <span className="at-palette-dots">{Object.values(t.types).map((c) => <span key={c} style={{ background: c }} />)}</span>
          </span>
        );
      })}
    </span>
  );
}

export function Settings() {
  const theme = useApp((s) => s.prefs.theme);
  const palette = useApp((s) => s.prefs.palette) ?? 'folio';
  const sections = useApp((s) => s.prefs.sections) ?? 'tags';
  const enabled = useApp((s) => s.enabledSources);
  const sources = useSources();
  const [advanced, setAdvanced] = useState(false);
  return (
    <aside aria-label="Settings" className="at-settings">
      <button className="at-ghost at-icon-btn at-panel-close" onClick={intents.closeOverlay} aria-label="Close settings">{Icon.close}</button>
      <div className="at-panel-scroll">
        <div className="at-panel-body">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, paddingRight: 36 }}>
            <h2 className="at-h2" style={{ fontSize: 32 }}>Settings</h2>
            <span className="at-muted" style={{ fontSize: 13 }}>Your screen stays as it is behind this panel.</span>
          </div>
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <h3 className="at-h3">Appearance</h3>
            <div role="radiogroup" aria-label="Appearance" className="at-seg">
              {THEMES.map((t) => (
                <button key={t.id} role="radio" aria-checked={theme === t.id} onClick={() => intents.setTheme(t.id)}>{t.label}</button>
              ))}
            </div>
          </section>
          <section style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <h3 className="at-h3">Sources</h3>
              <span style={{ fontSize: 13, lineHeight: 1.45, color: 'var(--at-ink2)' }}>Every fact AtLapse shows comes from these. Turn one off and its facts disappear everywhere, and “sources differ” is worked out again.</span>
            </div>
            <div className="at-card" style={{ display: 'flex', flexDirection: 'column' }}>
              {sources.map((s) => {
                const on = enabled.includes(s.id);
                return (
                  <div key={s.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '12px 14px', borderBottom: '0.5px solid rgba(var(--at-line-rgb),0.1)' }}>
                    <span className="at-srcmark" style={{ margin: 0, minWidth: 30, justifyContent: 'center' }}>{s.short}</span>
                    <span style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                      <span style={{ fontSize: 14, fontWeight: 500 }}>{s.label}</span>
                      <span className="at-row-meta" style={{ lineHeight: 1.35 }}>{s.description}</span>
                    </span>
                    <button role="switch" aria-checked={on} aria-label={s.label} className="at-switch" onClick={() => intents.setSource(s.id, !on)}><span /></button>
                  </div>
                );
              })}
            </div>
            <span className="at-row-meta" style={{ lineHeight: 1.4 }}>New sources appear here as they are plugged in. There is no source picker in search: AtLapse merges them for you.</span>
          </section>
          <section className="at-advanced">
            <button className="at-advanced-toggle" aria-expanded={advanced} aria-controls="at-advanced-body" onClick={() => setAdvanced(!advanced)}>
              <span className="at-h3">Advanced</span>{advanced ? Icon.up : Icon.down}
            </button>
            {advanced && (
              <div id="at-advanced-body" style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                <span style={{ fontSize: 13, fontWeight: 500 }}>Palette</span>
                <div role="radiogroup" aria-label="Palette" className="at-palettes">
                  {PALETTE_CHOICES.map((p) => (
                    <button key={p.id} role="radio" aria-checked={palette === p.id} className="at-palette" onClick={() => intents.setPalette(p.id)}>
                      <Swatch id={p.id} />
                      <span className="at-palette-name">{p.label}{p.id === 'folio' && <span className="at-muted" style={{ fontWeight: 400 }}> · default</span>}</span>
                      <span className="at-palette-desc">{p.description}</span>
                    </button>
                  ))}
                </div>
                <span className="at-row-meta" style={{ lineHeight: 1.4 }}>Each palette has a light and a dark version and follows Appearance above.</span>
                <span style={{ fontSize: 13, fontWeight: 500, paddingTop: 10 }}>Type filter</span>
                <div role="radiogroup" aria-label="Type filter" className="at-seg" style={{ gridTemplateColumns: 'repeat(2, minmax(0, 1fr))' }}>
                  {SECTION_STYLES.map((o) => (
                    <button key={o.id} role="radio" aria-checked={sections === o.id} onClick={() => intents.setSections(o.id)}>{o.label}</button>
                  ))}
                </div>
                <span className="at-row-meta" style={{ lineHeight: 1.4 }}>How All, People, Events and the other types show in the panel. Tags wrap onto a second line. Tabs stay on one row.</span>
              </div>
            )}
          </section>
        </div>
      </div>
    </aside>
  );
}
