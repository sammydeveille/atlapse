'use client';
// Settings opens over the current screen and never clears it.
import { intents, useApp, useSources } from '../hooks';
import type { Theme } from '../hooks/settings';
import { Icon } from '../ui/primitives';

const THEMES: { id: Theme; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

export function Settings() {
  const theme = useApp((s) => s.prefs.theme);
  const enabled = useApp((s) => s.enabledSources);
  const sources = useSources();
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
        </div>
      </div>
    </aside>
  );
}
