import { useState } from 'react';
import { Dumbbell, TrendingUp } from 'lucide-react';
import type { GymSession } from '../data/sample';
import { fromKey } from '../lib/dates';
import { exerciseTitle, progress, weightKey } from '../lib/strength';
import { Bar, CardTitle } from '../components/ui';

const day = (k: string) => fromKey(k).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const num = (n: number) => n.toLocaleString('es-ES');

export default function Strength({ sessions, selected, setWeight }: { sessions: GymSession[]; selected?: GymSession; setWeight: (key: string, kg: number | null) => void }) {
  const withSets = sessions.filter((s) => s.exercises?.length).sort((a, b) => b.date.localeCompare(a.date));
  const current = withSets.find((s) => s.id === selected?.id) ?? withSets[0];
  const exercises = [...new Map(withSets.flatMap((s) => s.exercises!).map((e) => [e.key, e])).values()];
  const [pick, setPick] = useState('');
  const key = exercises.some((e) => e.key === pick) ? pick : exercises[0]?.key ?? '';
  const history = progress(withSets, key).slice(-8);
  const best = Math.max(0, ...history.map((h) => h.orm));
  const change = history.length > 1 ? history.at(-1)!.orm - history[0].orm : null;

  if (!current) return (
    <section className="card lg:col-span-12">
      <CardTitle icon={<Dumbbell size={18} />} title="Series y pesos" />
      <p className="text-muted">Graba un entreno con la actividad «Fuerza» del reloj. Tras la siguiente sincronización del PC saldrán aquí los ejercicios, las series y los pesos.</p>
    </section>
  );

  return (
    <>
      <section className="card lg:col-span-7">
        <CardTitle icon={<Dumbbell size={18} />} title={`Series y pesos · ${day(current.date)}`} />
        <p className="mb-3 text-sm text-muted">Escribe o corrige los kilos. Para ver otro entreno, tócalo en «Sesiones».</p>
        <div className="space-y-4">
          {current.exercises!.map((e) => (
            <div key={e.key}>
              <p className="font-semibold">{exerciseTitle(e)}</p>
              <p className="text-sm text-muted">{[e.name, e.m.join(', ')].filter(Boolean).join(' · ') || 'Corrige el ejercicio en Garmin Connect'}</p>
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {e.sets.map(([reps, kg], i) => (
                  <li key={i} className="flex items-center gap-2 text-sm tabular-nums">
                    <span className="w-28 shrink-0">Serie {i + 1} · {reps || '—'} rep</span>
                    <input type="number" inputMode="decimal" min={0} max={500} step="any" className="field min-w-0 flex-1" placeholder="kg"
                      aria-label={`Kilos de la serie ${i + 1} de ${exerciseTitle(e)}`} value={kg ?? ''}
                      onChange={(ev) => setWeight(weightKey(current.garminId!, e.key, i), ev.target.value === '' ? null : Math.max(0, Number(ev.target.value)))} />
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      <section className="card lg:col-span-5">
        <CardTitle icon={<TrendingUp size={18} />} title="Progresión" />
        <label className="label" htmlFor="st-ex">Ejercicio</label>
        <select id="st-ex" className="field" value={key} onChange={(e) => setPick(e.target.value)}>
          {exercises.map((e) => <option key={e.key} value={e.key}>{exerciseTitle(e)}{e.name ? ` (${e.name})` : ''}</option>)}
        </select>
        {history.length === 0 && <p className="mt-3 text-muted">Pon los kilos de alguna serie para ver la evolución.</p>}
        {change !== null && <p className="mt-3 font-semibold">{change > 0 ? `Has subido ${num(change)} kg` : change < 0 ? `Has bajado ${num(-change)} kg` : 'Te mantienes'} en tu máximo estimado.</p>}
        <ul className="mt-3 space-y-3">
          {history.map((h) => (
            <li key={h.date} className="text-sm tabular-nums">
              <p className="flex justify-between gap-2"><span className="font-semibold">{day(h.date)}</span><span>máx. {num(h.top)} kg</span></p>
              <p className="mb-1 text-muted">1RM estimada {num(h.orm)} kg · volumen {num(Math.round(h.volume))} kg</p>
              <Bar value={h.orm / best} label={`1RM estimada del ${day(h.date)}`} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
