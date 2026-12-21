import { useEffect, useRef, useState } from 'react';
import { Activity, Check, BatteryMedium, ChevronDown, Dumbbell, Flame, HeartPulse, Moon, Pencil, Plus, Trash2, Watch } from 'lucide-react';
import { addDays, dayKey, fromKey, startOfWeek, streakWeeks } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import type { GymSession } from '../data/sample';
import { PRESET, musclesOf, onTypeChange } from '../lib/muscles';
import { recovery } from '../lib/recovery';
import { garmin, type GarminData } from '../services/garmin';
import { BodyMap } from '../components/BodyMap';
import { Bar, CardTitle, Collapse, Ring, Segmented } from '../components/ui';

const MUSCLES = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Piernas', 'Glúteos'];
const TYPES = ['Fuerza', 'Fuerza + cardio', 'Running', 'Pádel', 'Ciclismo', 'Movilidad', 'Otro'];

export default function Health() {
  const [sub, setSub] = usePersisted<'gym' | 'garmin'>('health-tab', 'gym');
  return (
    <div className="space-y-4">
      <Segmented label="Apartado de salud" value={sub} onChange={setSub}
        options={[{ value: 'gym', label: 'Gimnasio y entreno' }, { value: 'garmin', label: 'Salud y Garmin' }]} />
      <div key={sub} className="animate-view-in">{sub === 'gym' ? <Gym /> : <Garmin />}</div>
    </div>
  );
}

// ------------------------------------------------------------------ Gimnasio
function Gym() {
  const [sessions, setSessions] = usePersisted<GymSession[]>('gym', []);
  const [form, setForm] = useState({ date: dayKey(), minutes: 0, type: 'Fuerza', muscles: [] as string[], note: '' });
  const [sel, setSel] = useState<string | null>(null);
  const [editId, setEditId] = useState<string | null>(null);
  const [openWeeks, setOpenWeeks] = useState<Record<string, boolean>>({}); // por defecto, solo la semana actual abierta
  const formRef = useRef<HTMLElement>(null);
  const now = new Date();
  const todayKey = dayKey(now);
  const done = sessions.filter((s) => s.date <= todayKey); // las futuras son planes
  const month = done.filter((s) => s.date.slice(0, 7) === todayKey.slice(0, 7));
  const weekStart = startOfWeek(now);
  const week = Array.from({ length: 7 }, (_, i) => dayKey(addDays(weekStart, i)));
  const streak = streakWeeks(done.map((s) => s.date), now);
  const chosen = sessions.find((s) => s.id === sel);

  // Lo que ilumina el cuerpo: la sesión elegida, o toda la semana (más color = más veces).
  const counts: Record<string, number> = {};
  (chosen ? [chosen] : done.filter((s) => s.date >= week[0])).forEach((s) => musclesOf(s).forEach((m) => (counts[m] = (counts[m] ?? 0) + 1)));

  // Veces que se ha trabajado cada músculo esta semana, y cuánto descanso le queda a cada uno.
  const weekCounts: Record<string, number> = {};
  done.filter((x) => x.date >= week[0]).forEach((x) => musclesOf(x).forEach((m) => (weekCounts[m] = (weekCounts[m] ?? 0) + 1)));
  const rec = Object.fromEntries(MUSCLES.map((m) => [m, recovery(m, done, todayKey)]));
  const resting = MUSCLES.filter((m) => (rec[m]?.left ?? 0) > 0);
  // Sesiones agrupadas por semana (lunes), de más reciente a más antigua. shortcut: solo las últimas 12 semanas, subir si hace falta ver más historial.
  const thisWeek = dayKey(startOfWeek(now));
  const weekGroups = Object.entries([...sessions].sort((a, b) => b.date.localeCompare(a.date)).reduce<Record<string, GymSession[]>>((g, x) => {
    (g[dayKey(startOfWeek(fromKey(x.date)))] ??= []).push(x);
    return g;
  }, {})).sort((a, b) => b[0].localeCompare(a[0])).slice(0, 12);
  const weekLabel = (k: string) => {
    const diff = Math.round((fromKey(k).getTime() - fromKey(thisWeek).getTime()) / (7 * 86_400_000));
    return diff === 0 ? 'Esta semana' : diff === -1 ? 'Semana pasada' : diff === 1 ? 'Próxima semana' : `Semana del ${fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })}`;
  };
  const daysWord = (n: number) => `${n} ${n === 1 ? 'día' : 'días'}`;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="grid grid-cols-3 gap-3 lg:col-span-12">
        {[
          { icon: Dumbbell, label: 'Sesiones este mes', value: month.length },
          { icon: Flame, label: 'Racha (semanas seguidas)', value: streak },
          { icon: Activity, label: 'Horas este mes', value: month.some((x) => x.minutes) ? (month.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1).replace('.', ',') : '—' },
        ].map(({ icon: Icon, label, value }, i) => (
          <div key={label} style={{ ['--tint' as string]: ['#5F6B35', '#8F7A56', '#4F6470'][i] }} className="card tinted flex min-w-0 flex-col gap-1 p-4">
            <Icon size={20} style={{ color: ['#5F6B35', '#8F7A56', '#4F6470'][i] }} aria-hidden />
            <span className="font-sans tracking-tight text-3xl font-semibold tabular-nums">{value}</span>
            <span className="text-sm text-muted">{label}</span>
          </div>
        ))}
      </div>

      <section className="card lg:col-span-7">
        <CardTitle icon={<Dumbbell size={18} />} title={chosen ? `${chosen.type} · ${fromKey(chosen.date).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' })}` : 'Músculos de esta semana'} extra={
          chosen ? <button className="btn-ghost min-h-10 px-3 text-sm" onClick={() => setSel(null)}>Ver semana</button> : (
            <div className="flex gap-1" aria-label="Días entrenados esta semana">
              {week.map((d) => <span key={d} className={`size-3 rounded-full ${done.some((s) => s.date === d) ? 'bg-primary' : 'bg-sunken'}`} title={d} />)}
            </div>)} />
        <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <BodyMap counts={counts} label={`Músculos trabajados: ${Object.keys(counts).join(', ') || 'ninguno'}`} />
          <div className="grid grid-cols-2 gap-2">
            {MUSCLES.map((m) => {
              const r = rec[m];
              const left = r?.left ?? 0;
              const hitsLast = done.filter((x) => musclesOf(x).includes(m)).map((x) => x.date).sort().at(-1);
              const ago = hitsLast ? Math.round((fromKey(todayKey).getTime() - fromKey(hitsLast).getTime()) / 86_400_000) : null;
              return (
                <div key={m} className={`rounded-xl border-2 p-2.5 transition-colors ${chosen ? (counts[m] ? 'border-primary bg-primary-soft' : 'border-line') : left > 0 ? 'border-accent bg-accent/20' : 'border-line bg-sunken'}`}>
                  <p className="flex items-center justify-between gap-2 font-semibold">{m}
                    {!chosen && !!weekCounts[m] && <span className="chip tabular-nums" title="Veces esta semana">{weekCounts[m]}×</span>}</p>
                  {chosen ? <p className="text-sm text-muted">{counts[m] ? 'Trabajado' : '—'}</p> : (
                    <>
                      <p className="text-sm font-semibold tabular-nums">{!r ? 'Sin registros' : left > 0 ? `Descansa ${daysWord(left)}` : 'Listo'}</p>
                      <p className="text-xs text-muted">{!r ? 'Aún no lo has trabajado' : left > 0 ? `Listo ${fromKey(r.ready).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' })}` : ago === 0 ? 'Trabajado hoy' : `Hace ${ago} d`}</p>
                      {r && r.total > 0 && <div className="mt-2"><Bar value={left > 0 ? 1 - left / r.total : 1} color="var(--color-accent)" label={`Recuperación de ${m}`} /></div>}
                    </>
                  )}
                </div>
              );
            })}
          </div>
        </div>
        {!chosen && (
          <div className="mt-4 space-y-1 text-sm">
            <p><b>Listos hoy:</b> <span className="text-muted">{MUSCLES.filter((m) => !resting.includes(m)).join(', ') || 'ninguno'}</span></p>
            {resting.length > 0 && <p><b>En reposo:</b> <span className="text-muted">{resting.map((m) => `${m} (${rec[m]!.left} d)`).join(', ')}</span></p>}
          </div>
        )}

        <h3 className="mt-6 mb-2 font-bold">Sesiones <span className="text-sm font-normal text-muted">· toca una para verla en el cuerpo</span></h3>
        {sessions.length === 0 && <p className="text-muted">Aún no hay sesiones. Registra la primera a la derecha.</p>}
        <div className="divide-y divide-line">
          {weekGroups.map(([k, list]) => {
            const open = openWeeks[k] ?? k === thisWeek;
            const mins = list.reduce((t, x) => t + x.minutes, 0);
            return (
              <div key={k}>
                <button aria-expanded={open} onClick={() => setOpenWeeks({ ...openWeeks, [k]: !open })} className="flex w-full items-center justify-between gap-3 py-3 text-left">
                  <span className="font-semibold">{weekLabel(k)}</span>
                  <span className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm text-muted tabular-nums">
                    {list.length} {list.length === 1 ? 'sesión' : 'sesiones'}{mins > 0 && ` · ${(mins / 60).toFixed(1).replace('.', ',')} h`}
                    <ChevronDown size={18} aria-hidden className={`transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
                  </span>
                </button>
                <Collapse open={open}>
                  <ul className="divide-y divide-line">
                    {list.map((s) => (
                    <li key={s.id} className="flex items-center gap-1">
                      <button onClick={() => setSel(sel === s.id ? null : s.id)} aria-pressed={sel === s.id}
                        className={`min-h-14 min-w-0 flex-1 rounded-lg px-2 py-2 text-left transition-colors ${sel === s.id ? 'bg-sunken' : 'hover:bg-sunken/60'}`}>
                        <p className="font-semibold">{s.type}{s.minutes > 0 && <> · <span className="tabular-nums">{s.minutes} min</span></>}
                          {s.date > todayKey && <span className="chip ml-2 align-middle">Planificada</span>}</p>
                        <p className="truncate text-sm text-muted">{fromKey(s.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · {musclesOf(s).join(', ') || '—'}{s.note && ` · ${s.note}`}</p>
                      </button>
                      <button className="icon-btn" aria-label="Editar sesión" onClick={() => {
                        setEditId(s.id);
                        setForm({ date: s.date, minutes: s.minutes, type: s.type, muscles: musclesOf(s), note: s.note ?? '' });
                        formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
                      }}><Pencil size={18} /></button>
                      <button className="icon-btn" aria-label="Borrar sesión" onClick={() => { setSessions(sessions.filter((x) => x.id !== s.id)); if (sel === s.id) setSel(null); if (editId === s.id) setEditId(null); }}><Trash2 size={18} /></button>
                    </li>
                    ))}
                  </ul>
                </Collapse>
              </div>
            );
          })}
        </div>
      </section>

      <section ref={formRef} className="card scroll-mt-4 lg:col-span-5">
        <CardTitle icon={editId ? <Pencil size={18} /> : <Plus size={18} />} title={editId ? 'Editar sesión' : 'Registrar sesión'}
          extra={editId ? <button type="button" className="btn-ghost min-h-10 px-3 text-sm" onClick={() => { setEditId(null); setForm({ date: dayKey(), minutes: 0, type: 'Fuerza', muscles: [], note: '' }); }}>Cancelar</button> : undefined} />
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          const next = { ...form, note: form.note.trim() || undefined };
          setSessions(editId ? sessions.map((s) => (s.id === editId ? { ...s, ...next } : s)) : [...sessions, { id: uid(), ...next }]);
          setEditId(null);
          setForm({ ...form, minutes: 0, muscles: [], note: '' });
        }}>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="g-d">Fecha</label><input id="g-d" type="date" required className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div><label className="label" htmlFor="g-m">Minutos (opcional)</label><input id="g-m" type="number" inputMode="numeric" min={0} max={600} className="field" value={form.minutes || ''} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) || 0 })} /></div>
          </div>
          <fieldset>
            <legend className="label">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button type="button" key={t} aria-pressed={form.type === t} onClick={() => setForm({ ...form, type: t, muscles: onTypeChange(form.type, t, form.muscles) })}
                  className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${form.type === t ? 'border-ink bg-ink text-canvas' : 'border-line'}`}>{t}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Músculos trabajados</legend>
            <p className="mb-2 text-sm text-muted">{PRESET[form.type] ? `Marcados solos para ${form.type}. Toca uno para quitarlo o añadir otro.` : 'Elige tú los músculos de esta sesión.'}</p>
            <div className="grid grid-cols-2 gap-2">
              {MUSCLES.map((m) => {
                const on = form.muscles.includes(m);
                return (
                  <button type="button" key={m} aria-pressed={on}
                    onClick={() => setForm({ ...form, muscles: on ? form.muscles.filter((x) => x !== m) : [...form.muscles, m] })}
                    className={`min-h-11 rounded-lg border-2 px-3 text-left text-sm font-semibold transition-all ${on ? 'border-primary bg-primary-soft' : 'border-line hover:border-ink/30'}`}>{m}</button>
                );
              })}
            </div>
          </fieldset>
          <div><label className="label" htmlFor="g-n">Nota (opcional)</label><input id="g-n" className="field" placeholder="Ej. salir a correr" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} /></div>
          <p className="text-sm text-muted">Con una fecha futura se guarda como planificada y no cuenta hasta que llegue el día.</p>
          <button className="btn-primary w-full">{editId ? <Check size={18} aria-hidden /> : <Plus size={18} aria-hidden />} {editId ? 'Guardar cambios' : 'Guardar sesión'}</button>
        </form>
      </section>
    </div>
  );
}

// ------------------------------------------------------------------ Garmin
function Garmin() {
  const [data, setData] = useState<GarminData | null>(null);
  useEffect(() => { garmin.fetchToday().then(setData); }, []);
  if (!data) return <div className="card text-muted">Cargando datos…</div>;

  const hrs = data.restingHr.map((d) => d.bpm);
  const [lo, hi] = [Math.min(...hrs) - 2, Math.max(...hrs) + 2];
  const hrPts = hrs.map((b, i) => `${(i / (hrs.length - 1)) * 300},${100 - ((b - lo) / (hi - lo)) * 90}`).join(' ');
  const bbPts = data.bodyBattery.series.map((v, i) => `${(i / 23) * 300},${100 - v}`).join(' ');
  const stages = [
    { k: 'Profundo', v: data.sleep.deep, c: '#2F3E46' }, { k: 'Ligero', v: data.sleep.light, c: '#6B8794' },
    { k: 'REM', v: data.sleep.rem, c: '#8F7A56' }, { k: 'Despierto', v: data.sleep.awake, c: '#C9B79A' },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <p className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 py-3 text-sm text-muted lg:col-span-12">
        <Watch size={18} aria-hidden /> Datos simulados. Se conectarán al Garmin Forerunner 165 en cuanto llegue (ver ROADMAP.md).
      </p>

      <section className="card lg:col-span-5">
        <CardTitle icon={<Moon size={18} />} title="Sueño de anoche" />
        <div className="flex items-center gap-5">
          <Ring value={data.sleep.hours / 9} size={150} stroke={12} color="#4F6470">
            <div className="text-center">
              <p className="font-sans tracking-tight text-3xl font-semibold tabular-nums">{String(data.sleep.hours).replace('.', ',')} h</p>
              <p className="text-sm text-muted">calidad {data.sleep.score}</p>
            </div>
          </Ring>
          <ul className="min-w-0 flex-1 space-y-2">
            {stages.map((s) => (
              <li key={s.k}>
                <div className="flex justify-between text-sm"><span>{s.k}</span><span className="tabular-nums text-muted">{String(s.v).replace('.', ',')} h</span></div>
                <div className="h-2 rounded-full bg-sunken"><div className="h-full rounded-full" style={{ width: `${(s.v / data.sleep.hours) * 100}%`, background: s.c }} /></div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card lg:col-span-7">
        <CardTitle icon={<HeartPulse size={18} />} title="Pulso en reposo · 14 días" extra={<span className="font-sans tracking-tight text-2xl font-semibold tabular-nums">{hrs.at(-1)} <span className="text-sm font-semibold text-muted">ppm</span></span>} />
        <svg viewBox="-4 0 308 104" className="h-40 w-full" role="img" aria-label={`Pulso en reposo entre ${Math.min(...hrs)} y ${Math.max(...hrs)} ppm`}>
          <polyline points={hrPts} fill="none" stroke="#8C3B3B" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {hrs.map((b, i) => <circle key={i} cx={(i / (hrs.length - 1)) * 300} cy={100 - ((b - lo) / (hi - lo)) * 90} r="3" fill="var(--color-surface)" stroke="#8C3B3B" strokeWidth="2"><title>{data.restingHr[i].date}: {b} ppm</title></circle>)}
        </svg>
      </section>

      <section className="card lg:col-span-7">
        <CardTitle icon={<BatteryMedium size={18} />} title="Body Battery" extra={<span className="chip">mín {data.bodyBattery.low} · máx {data.bodyBattery.high}</span>} />
        <div className="flex items-center gap-5">
          <Ring value={data.bodyBattery.now / 100} size={110} stroke={10} color="#4F6470">
            <span className="font-sans tracking-tight text-3xl font-semibold tabular-nums">{data.bodyBattery.now}</span>
          </Ring>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-28 min-w-0 flex-1" aria-hidden>
            <polygon points={`0,100 ${bbPts} 300,100`} fill="#4F6470" opacity=".18" />
            <polyline points={bbPts} fill="none" stroke="#4F6470" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-sunken p-3"><p className="text-sm text-muted">Estrés medio</p><p className="font-sans tracking-tight text-xl font-semibold tabular-nums">{data.stress}</p></div>
          <div className="rounded-xl bg-sunken p-3"><p className="text-sm text-muted">Pasos (reloj)</p><p className="font-sans tracking-tight text-xl font-semibold tabular-nums">{data.steps.toLocaleString('es-ES')}</p></div>
        </div>
      </section>

      <section className="card lg:col-span-5">
        <CardTitle icon={<Activity size={18} />} title="Actividades recientes" />
        <ul className="space-y-2">
          {data.activities.map((a) => (
            <li key={a.id} className="rounded-xl border border-line p-3">
              <p className="font-semibold">{a.name}</p>
              <p className="text-sm text-muted tabular-nums">
                {fromKey(a.date).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' })} · {String(a.km).replace('.', ',')} km · {a.minutes} min · {a.avgHr} ppm
              </p>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
