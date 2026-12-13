'use client';
// The panel's type filter (All, People, Events…), drawn as tags (pills that
// wrap) or as tabs (one underlined row), as chosen in Settings.
import { ENTRY_TYPES, type EntryType } from '../data/contract';
import { TYPE_LABEL } from '../domain/types';

export function TypeFilter({ style, chip, total, counts, onPick }: {
  style: 'tags' | 'tabs';
  chip: EntryType | null | undefined;
  total: number;
  counts: Partial<Record<EntryType, number>>;
  onPick: (t: EntryType | null) => void;
}) {
  const types = ENTRY_TYPES.filter((t) => counts[t]);
  const cls = style === 'tabs' ? 'at-typetab' : 'at-chip';
  return (
    <div className={style === 'tabs' ? 'at-tabs at-typetabs' : 'at-chips'} role="group" aria-label="Filter by type">
      <button className={cls} aria-pressed={!chip} onClick={() => onPick(null)}>All<span className="n">{total}</span></button>
      {types.map((t) => (
        <button key={t} className={cls} aria-pressed={chip === t} onClick={() => onPick(chip === t ? null : t)}>
          {TYPE_LABEL[t]}<span className="n">{counts[t]}</span>
        </button>
      ))}
    </div>
  );
}
