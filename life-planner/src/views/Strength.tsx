import { useState } from 'react';
import { BarChart3, Dumbbell, Target, TrendingUp, Trophy } from 'lucide-react';
import type { GymSession } from '../data/sample';
import { dayKey, fromKey, startOfWeek } from '../lib/dates';
import { exerciseTitle, isRecord, lastTime, nextTarget, progress, setsPerMuscle, weightKey } from '../lib/strength';
import { Bar, CardTitle } from '../components/ui';

const day = (k: string) => fromKey(k).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const num = (n: number) => n.toLocaleString('es-ES');

export default function Strength({ sessions, selected, setKg }: { sessions: GymSession[]; selected?: GymSession; setKg: (changes: Record<string, number | null>) => void }) {
  const withSets = sessions.filter((s) => s.exercises?.length).sort((a, b) => b.date.localeCompare(a.date));
  const current = withSets.find((s) => s.id === selected?.id) ?? withSets[0];
  const exercises = [...new Map(withSets.flatMap((s) => s.exercises!).map((e) => [e.key, e])).values()];
  const [pick, setPick] = useState('');
  const key = exercises.some((e) => e.key === pick) ? pick : exercises[0]?.key ?? '';
  const history = progress(withSets, key).slice(-8);
  const best = Math.max(0, ...history.map((h) => h.orm));
  const change = history.length > 1 ? history.at(-1)!.orm - history[0].orm : null;

  const next = nextTarget(withSets, key);
  const monday = dayKey(startOfWeek(new Date()));
  const weekly = Object.entries(setsPerMuscle(withSets.filter((s) => s.date >= monday).flatMap((s) => s.exercises!))).sort((a, b) => b[1] - a[1]);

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
          {current.exercises!.map((e) => {
            const before = lastTime(withSets, e.key, current.date);
            // Solo rellena las series vacías: lo que ya tiene peso no se toca.
            const fill = Object.fromEntries(e.sets.flatMap(([, kg], i) => {
              const old = before?.[Math.min(i, before.length - 1)]?.[1];
              return !kg && old ? [[weightKey(current.garminId!, e.key, i), old]] : [];
            }));
            return (
            <div key={e.key}>
              <p className="font-semibold">{exerciseTitle(e)}
                {isRecord(withSets, e.key, current.date) && <span className="chip ml-2 inline-flex items-center gap-1 align-middle"><Trophy size={14} aria-hidden /> Récord</span>}</p>
              <p className="text-sm text-muted">{[e.name, e.m.join(', ')].filter(Boolean).join(' · ') || 'Corrige el ejercicio en Garmin Connect'}</p>
              {before && <p className="text-sm text-muted tabular-nums">Última vez: {before.map(([r, kg]) => `${r || '—'}×${kg ? num(kg) : '—'}`).join(' · ')}</p>}
              {Object.keys(fill).length > 0 && <button type="button" className="btn-ghost mt-1 min-h-10 px-3 text-sm" onClick={() => setKg(fill)}>Usar los pesos de la última vez</button>}
              <ul className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {e.sets.map(([reps, kg], i) => (
                  <li key={i} className="flex items-center gap-2 text-sm tabular-nums">
                    <span className="w-28 shrink-0">Serie {i + 1} · {reps || '—'} rep</span>
                    <input type="number" inputMode="decimal" min={0} max={500} step="any" className="field min-w-0 flex-1" placeholder="kg"
                      aria-label={`Kilos de la serie ${i + 1} de ${exerciseTitle(e)}`} value={kg ?? ''}
                      onChange={(ev) => setKg({ [weightKey(current.garminId!, e.key, i)]: ev.target.value === '' ? null : Math.max(0, Number(ev.target.value)) })} />
                  </li>
                ))}
              </ul>
            </div>
            );
          })}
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
        {next && <p className="mt-3 flex items-start gap-2 rounded-xl bg-primary-soft p-3 text-sm"><Target size={18} className="shrink-0" aria-hidden />
          <span><b>Próxima vez:</b> {num(next.kg)} kg × {next.reps} repeticiones, solo si la técnica sale limpia.</span></p>}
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

      <section className="card lg:col-span-12">
        <CardTitle icon={<BarChart3 size={18} />} title="Series por músculo esta semana" />
        <p className="mb-3 text-sm text-muted">Para ganar músculo, una referencia habitual es de 10 a 20 series semanales por músculo. Las de apoyo cuentan la mitad.</p>
        {weekly.length === 0 && <p className="text-muted">Esta semana aún no hay series del reloj.</p>}
        <ul className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {weekly.map(([m, n]) => (
            <li key={m} className="text-sm">
              <p className="mb-1 flex justify-between gap-2"><span className="font-semibold">{m}</span><span className="tabular-nums">{num(n)} {n < 10 ? '· faltan para 10' : n <= 20 ? '· en rango' : '· muchas'}</span></p>
              <Bar value={n / 10} label={`Series de ${m}`} />
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}
