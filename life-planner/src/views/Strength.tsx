import { useState } from 'react';
import { BarChart3, Dumbbell, Pencil, Plus, RotateCcw, Target, Trash2, TrendingUp, Trophy } from 'lucide-react';
import type { GymSession } from '../data/sample';
import { dayKey, fromKey, startOfWeek } from '../lib/dates';
import { choices, exerciseTitle, isCardio, isRecord, lastTime, nextTarget, muscleLoad, progress, replaceExercise, setsPerMuscle, type Exercise, unit } from '../lib/strength';
import { uid } from '../lib/store';
import { Bar, CardTitle } from '../components/ui';
import StravaImport from './StravaImport';

const day = (k: string) => fromKey(k).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' });
const num = (n: number) => n.toLocaleString('es-ES');

const label = (e: Omit<Exercise, 'sets'>) => `${exerciseTitle(e)}${e.name ? ` (${e.name})` : ''}`;

type Props = { sessions: GymSession[]; selected?: GymSession; setExercises: (activityId: string, exercises: Exercise[] | null) => void; edited: (activityId: string) => boolean; save: (s: GymSession) => void };

export default function Strength({ sessions, selected, setExercises, edited, save }: Props) {
  const withSets = sessions.filter((s) => s.exercises?.length).sort((a, b) => b.date.localeCompare(a.date));
  // Un solo día a la vez: el que elijas aquí o el de la sesión que toques en «Sesiones».
  const [picked, setPicked] = useState<{ day: string; sel?: string }>();
  const date = picked && picked.sel === selected?.id ? picked.day : selected?.date ?? withSets[0]?.date ?? dayKey();
  const onDay = withSets.filter((s) => s.date === date);
  const current = onDay.find((s) => s.id === selected?.id) ?? onDay[0];
  const sid = current ? current.garminId ?? current.id : '';
  const exercises = [...new Map(withSets.flatMap((s) => s.exercises!).filter((e) => !isCardio(e.key)).map((e) => [e.key, e])).values()];
  const [pick, setPick] = useState('');
  const [editing, setEditing] = useState(false);
  const key = exercises.some((e) => e.key === pick) ? pick : exercises[0]?.key ?? '';
  const history = progress(withSets, key).slice(-8);
  const best = Math.max(0, ...history.map((h) => h.orm));
  const change = history.length > 1 ? history.at(-1)!.orm - history[0].orm : null;

  const next = nextTarget(withSets, key);
  const monday = dayKey(startOfWeek(new Date()));
  const weekly = Object.entries(setsPerMuscle(withSets.filter((s) => s.date >= monday).flatMap((s) => s.exercises!))).sort((a, b) => b[1] - a[1]);

  // Las capturas van al entreno de fuerza de ese día; si no hay, se crea.
  const importTo = (exercises: Exercise[]) => {
    const target = current ?? sessions.find((s) => s.date === date && s.type.startsWith('Fuerza'));
    if (target?.exercises?.length) setExercises(target.garminId ?? target.id, exercises);
    else save({ ...(target ?? { id: uid(), date, minutes: 0, type: 'Fuerza', note: 'Importado de Strava' }), ...muscleLoad(exercises), exercises });
  };

  const list = current?.exercises ?? [];
  const options = choices(withSets.flatMap((s) => s.exercises!));
  const unused = options.find((o) => !list.some((e) => e.key === o.key));
  const update = (next: Exercise[]) => setExercises(sid, next);
  const setSets = (i: number, sets: Exercise['sets']) => update(sets.length ? list.map((e, n) => (n === i ? { ...e, sets } : e)) : list.filter((_, n) => n !== i));
  const setValue = (i: number, set: number, at: 0 | 1, text: string) => setSets(i, list[i].sets.map((v, n): Exercise['sets'][number] => {
    if (n !== set) return v;
    const value = text === '' ? null : Math.max(0, Number(text));
    return at === 0 ? [Math.round(value ?? 0), v[1]] : [v[0], value];
  }));

  return (
    <>
      <section className={`card ${withSets.length ? 'lg:col-span-7' : 'lg:col-span-12'}`}>
        <CardTitle icon={<Dumbbell size={18} />} title="Series y pesos" />
        <label className="label" htmlFor="st-day">Día del entreno</label>
        <input id="st-day" type="date" className="field mb-3" value={date} max={dayKey()}
          onChange={(e) => { if (e.target.value) { setPicked({ day: e.target.value, sel: selected?.id }); setEditing(false); } }} />
        <div className="mb-3 flex flex-wrap items-start gap-2">
          <StravaImport key={date} replaces={list.length > 0} onSave={importTo} />
          {current && <button type="button" className="btn-ghost min-h-10 px-3 text-sm" aria-pressed={editing} onClick={() => setEditing(!editing)}><Pencil size={16} aria-hidden /> {editing ? 'Listo' : 'Corregir'}</button>}
          {current && editing && edited(sid) && <button type="button" className="btn-ghost min-h-10 px-3 text-sm"
            onClick={() => confirm('¿Borrar tus correcciones de este entreno y volver a lo del reloj?') && setExercises(sid, null)}><RotateCcw size={16} aria-hidden /> Volver a lo del reloj</button>}
        </div>
        {!current && <p className="text-muted">Ese día no tiene ejercicios. Sube tus capturas de Strava (todas a la vez) o graba el entreno con «Fuerza» en el reloj.</p>}
        <div className="space-y-4">
          {list.map((e, i) => {
            const before = lastTime(withSets, e.key, current.date);
            // Solo rellena las series vacías: lo que ya tiene peso no se toca.
            const filled = e.sets.map(([r, kg], n): Exercise['sets'][number] => [r, kg || before?.[Math.min(n, before.length - 1)]?.[1] || kg]);
            return (
            <div key={e.key}>
              {editing ? (
                <select className="field" aria-label={`Ejercicio ${i + 1}`} value={e.key}
                  onChange={(ev) => update(replaceExercise(list, i, options.find((o) => o.key === ev.target.value)!))}>
                  {options.map((o) => <option key={o.key} value={o.key}>{label(o)}</option>)}
                </select>
              ) : (
                <p className="font-semibold">{exerciseTitle(e)}
                  {isRecord(withSets, e.key, current.date) && <span className="chip ml-2 inline-flex items-center gap-1 align-middle"><Trophy size={14} aria-hidden /> Récord</span>}</p>
              )}
              <p className="text-sm text-muted">{[e.name, e.m.join(', ')].filter(Boolean).join(' · ') || 'Toca «Corregir» y elige el ejercicio'}</p>
              {before && <p className="text-sm text-muted tabular-nums">Última vez: {before.map(([r, kg]) => `${r || '—'}×${kg ? num(kg) : '—'} ${unit(e.key)}`).join(' · ')}</p>}
              {filled.some(([, kg], n) => kg !== e.sets[n][1]) && <button type="button" className="btn-ghost mt-1 min-h-10 px-3 text-sm" onClick={() => setSets(i, filled)}>{isCardio(e.key) ? 'Usar las distancias' : 'Usar los pesos'} de la última vez</button>}
              <ul className={`mt-2 grid grid-cols-1 gap-2 ${editing ? '' : 'sm:grid-cols-2'}`}>
                {e.sets.map(([reps, kg], n) => {
                  const of = `de la serie ${n + 1} de ${exerciseTitle(e)}`;
                  return (
                    <li key={n} className="flex items-center gap-2 text-sm tabular-nums">
                      {editing ? (
                        <>
                          <span className="w-14 shrink-0">Serie {n + 1}</span>
                          <input type="number" inputMode="numeric" min={0} max={500} step={1} className="field min-w-0 flex-1" placeholder="rep"
                            aria-label={`Repeticiones ${of}`} value={reps || ''} onChange={(ev) => setValue(i, n, 0, ev.target.value)} />
                        </>
                      ) : <span className="w-28 shrink-0">Serie {n + 1} · {reps || '—'} rep</span>}
                      <span className="relative min-w-0 flex-1">
                        <input type="number" inputMode="decimal" min={0} max={isCardio(e.key) ? 100000 : 500} step="any" className="field w-full pr-10 tabular-nums" placeholder="—"
                          aria-label={`${isCardio(e.key) ? 'Metros' : 'Kilos'} ${of}`} value={kg ?? ''} onChange={(ev) => setValue(i, n, 1, ev.target.value)} />
                        <span aria-hidden className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-xs text-muted">{unit(e.key)}</span>
                      </span>
                      {editing && <button type="button" className="btn-ghost min-h-11 min-w-11 shrink-0 px-0" aria-label={`Borrar la serie ${n + 1} de ${exerciseTitle(e)}`}
                        disabled={list.length === 1 && e.sets.length === 1} onClick={() => setSets(i, e.sets.filter((_, x) => x !== n))}><Trash2 size={16} aria-hidden /></button>}
                    </li>
                  );
                })}
              </ul>
              {editing && <button type="button" className="btn-ghost mt-2 min-h-10 px-3 text-sm" onClick={() => setSets(i, [...e.sets, e.sets.at(-1)!])}><Plus size={16} aria-hidden /> Serie</button>}
            </div>
            );
          })}
        </div>
        {editing && unused && <button type="button" className="btn-ghost mt-4 min-h-10 px-3 text-sm" onClick={() => update([...list, { ...unused, sets: [[10, null]] }])}><Plus size={16} aria-hidden /> Añadir ejercicio</button>}
      </section>

      {withSets.length > 0 && <>
      <section className="card lg:col-span-5">
        <CardTitle icon={<TrendingUp size={18} />} title="Progresión" />
        <label className="label" htmlFor="st-ex">Ejercicio</label>
        <select id="st-ex" className="field" value={key} onChange={(e) => setPick(e.target.value)}>
          {exercises.map((e) => <option key={e.key} value={e.key}>{label(e)}</option>)}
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
      </>}
    </>
  );
}
