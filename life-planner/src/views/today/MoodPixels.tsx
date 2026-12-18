import { useState } from 'react';
import { Palette } from 'lucide-react';
import { dayKey, fromKey } from '../../lib/dates';
import { usePersisted } from '../../lib/store';
import { CardTitle } from '../../components/ui';
import { sampleMoods } from '../../data/sample';

export const MOODS = [
  { v: 5, label: 'Genial', color: '#15803D' },
  { v: 4, label: 'Bien', color: '#4ADE80' },
  { v: 3, label: 'Normal', color: '#FACC15' },
  { v: 2, label: 'Regular', color: '#FB923C' },
  { v: 1, label: 'Mal', color: '#DC2626' },
] as const;
const MONTHS = ['E', 'F', 'M', 'A', 'M', 'J', 'J', 'A', 'S', 'O', 'N', 'D'];

type Entry = { m: number; note?: string };

export function MoodPixels() {
  const [moods, setMoods] = usePersisted<Record<string, Entry>>('moods', sampleMoods);
  const now = new Date();
  const [sel, setSel] = useState(dayKey(now));
  const year = now.getFullYear();
  const entry = moods[sel];
  const set = (p: Partial<Entry>) => setMoods((all) => ({ ...all, [sel]: { ...(all[sel] ?? { m: 3 }), ...p } }));
  const counts = MOODS.map((m) => Object.entries(moods).filter(([k, e]) => k.startsWith(String(year)) && e.m === m.v).length);

  return (
    <section className="card">
      <CardTitle icon={<Palette size={18} />} title={`Year in Pixels ${year}`} />

      <div className="flex gap-1.5">
        <div className="grid shrink-0 grid-rows-12 gap-[3px] text-[10px] leading-none font-semibold text-muted" aria-hidden>
          {MONTHS.map((m, i) => <span key={i} className="flex items-center">{m}</span>)}
        </div>
        <div className="grid flex-1 grid-rows-12 gap-[3px]" role="grid" aria-label="Estado de ánimo de cada día del año">
          {MONTHS.map((_, mi) => (
            <div key={mi} role="row" className="grid gap-[3px]" style={{ gridTemplateColumns: 'repeat(31, minmax(0, 1fr))' }}>
              {Array.from({ length: 31 }, (_, di) => {
                const d = new Date(year, mi, di + 1);
                if (d.getMonth() !== mi) return <span key={di} />;
                const k = dayKey(d);
                const e = moods[k];
                const future = d > now;
                return (
                  <button key={di} role="gridcell" disabled={future} onClick={() => setSel(k)}
                    aria-label={`${d.toLocaleDateString('es-ES')}${e ? `: ${MOODS.find((m) => m.v === e.m)?.label}` : ''}`}
                    className={`aspect-square rounded-[2px] transition-transform hover:scale-150 disabled:opacity-30 disabled:hover:scale-100 ${k === sel ? 'ring-2 ring-ink' : ''}`}
                    style={{ background: e ? MOODS.find((m) => m.v === e.m)?.color : 'var(--color-sunken)' }} />
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <div className="mt-4 rounded-xl bg-sunken p-3">
        <p className="mb-2 text-sm font-semibold">
          {sel === dayKey(now) ? '¿Cómo ha ido hoy?' : fromKey(sel).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
        </p>
        <div className="flex flex-wrap gap-2">
          {MOODS.map((m, i) => (
            <button key={m.v} onClick={() => set({ m: m.v })} aria-pressed={entry?.m === m.v}
              className={`flex min-h-11 items-center gap-2 rounded-lg border bg-surface px-3 text-sm font-semibold transition-all hover:-translate-y-0.5 ${entry?.m === m.v ? 'border-ink' : 'border-line'}`}>
              <span className="size-4 rounded-full" style={{ background: m.color }} aria-hidden />
              {m.label}
              <span className="text-muted tabular-nums">{counts[i]}</span>
            </button>
          ))}
        </div>
        <label className="sr-only" htmlFor="mood-note">Nota del día</label>
        <input id="mood-note" key={sel} defaultValue={entry?.note ?? ''} placeholder="Nota rápida del día…" className="field mt-2"
          onBlur={(e) => (e.target.value !== (entry?.note ?? '')) && set({ note: e.target.value })} />
      </div>
    </section>
  );
}
