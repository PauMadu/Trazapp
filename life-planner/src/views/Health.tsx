import { useEffect, useState } from 'react';
import { Activity, BatteryMedium, Dumbbell, Flame, HeartPulse, Moon, Plus, Trash2, Watch } from 'lucide-react';
import { addDays, dayKey, fromKey, startOfWeek, streakWeeks } from '../lib/dates';
import { uid, usePersisted } from '../lib/store';
import { sampleGym, type GymSession } from '../data/sample';
import { garmin, type GarminData } from '../services/garmin';
import { CardTitle, Ring, Segmented } from '../components/ui';

const MUSCLES = ['Pecho', 'Espalda', 'Hombros', 'Bíceps', 'Tríceps', 'Core', 'Piernas', 'Glúteos'];
const TYPES = ['Fuerza', 'Running', 'Pádel', 'Ciclismo', 'Movilidad', 'Otro'];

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
  const [sessions, setSessions] = usePersisted<GymSession[]>('gym', sampleGym);
  const [form, setForm] = useState({ date: dayKey(), minutes: 60, type: 'Fuerza', muscles: [] as string[] });
  const now = new Date();
  const month = sessions.filter((s) => s.date.slice(0, 7) === dayKey(now).slice(0, 7));
  const weekStart = startOfWeek(now);
  const week = Array.from({ length: 7 }, (_, i) => dayKey(addDays(weekStart, i)));
  const streak = streakWeeks(sessions.map((s) => s.date), now);

  const status = (m: string) => {
    const hits = sessions.filter((s) => s.muscles.includes(m)).map((s) => s.date).sort().reverse();
    const daysAgo = hits[0] ? Math.round((fromKey(dayKey(now)).getTime() - fromKey(hits[0]).getTime()) / 86_400_000) : Infinity;
    const thisWeek = hits.filter((d) => d >= week[0]).length;
    if (daysAgo <= 1) return { label: 'Descansa', tone: 'bg-accent/20 border-accent', thisWeek };
    if (thisWeek > 0) return { label: `${thisWeek}× esta semana`, tone: 'bg-primary-soft border-primary', thisWeek };
    return { label: daysAgo === Infinity ? 'Sin registros' : `Toca · hace ${daysAgo} d`, tone: 'bg-sunken border-line', thisWeek };
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <div className="grid grid-cols-3 gap-3 lg:col-span-12">
        {[
          { icon: Dumbbell, label: 'Sesiones este mes', value: month.length },
          { icon: Flame, label: 'Racha (semanas seguidas)', value: streak },
          { icon: Activity, label: 'Horas este mes', value: (month.reduce((s, x) => s + x.minutes, 0) / 60).toFixed(1).replace('.', ',') },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label} className="card flex min-w-0 flex-col gap-1 p-4">
            <Icon size={20} className="text-muted" aria-hidden />
            <span className="font-display text-3xl font-extrabold tabular-nums">{value}</span>
            <span className="text-sm text-muted">{label}</span>
          </div>
        ))}
      </div>

      <section className="card lg:col-span-7">
        <CardTitle icon={<Dumbbell size={18} />} title="Grupos musculares" extra={
          <div className="flex gap-1" aria-label="Días entrenados esta semana">
            {week.map((d) => <span key={d} className={`size-3 rounded-full ${sessions.some((s) => s.date === d) ? 'bg-primary' : 'bg-sunken'}`} title={d} />)}
          </div>} />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          {MUSCLES.map((m) => {
            const st = status(m);
            return (
              <div key={m} className={`rounded-xl border-2 p-3 transition-colors ${st.tone}`}>
                <p className="font-semibold">{m}</p>
                <p className="text-sm text-muted">{st.label}</p>
              </div>
            );
          })}
        </div>
        <h3 className="mt-6 mb-2 font-bold">Últimas sesiones</h3>
        <ul className="divide-y divide-line">
          {[...sessions].sort((a, b) => b.date.localeCompare(a.date)).slice(0, 6).map((s) => (
            <li key={s.id} className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <p className="font-semibold">{s.type} · <span className="tabular-nums">{s.minutes} min</span></p>
                <p className="truncate text-sm text-muted">{fromKey(s.date).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' })} · {s.muscles.join(', ') || '—'}</p>
              </div>
              <button className="icon-btn" aria-label="Borrar sesión" onClick={() => setSessions(sessions.filter((x) => x.id !== s.id))}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      </section>

      <section className="card lg:col-span-5">
        <CardTitle icon={<Plus size={18} />} title="Registrar sesión" />
        <form className="space-y-4" onSubmit={(e) => {
          e.preventDefault();
          setSessions([...sessions, { id: uid(), ...form }]);
          setForm({ ...form, muscles: [] });
        }}>
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="g-d">Fecha</label><input id="g-d" type="date" required className="field" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
            <div><label className="label" htmlFor="g-m">Duración (min)</label><input id="g-m" type="number" inputMode="numeric" min={5} max={600} required className="field" value={form.minutes} onChange={(e) => setForm({ ...form, minutes: Number(e.target.value) })} /></div>
          </div>
          <fieldset>
            <legend className="label">Tipo</legend>
            <div className="flex flex-wrap gap-2">
              {TYPES.map((t) => (
                <button type="button" key={t} aria-pressed={form.type === t} onClick={() => setForm({ ...form, type: t })}
                  className={`min-h-10 rounded-lg border px-3 text-sm font-semibold ${form.type === t ? 'border-ink bg-ink text-canvas' : 'border-line'}`}>{t}</button>
              ))}
            </div>
          </fieldset>
          <fieldset>
            <legend className="label">Músculos trabajados</legend>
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
          <button className="btn-primary w-full"><Plus size={18} aria-hidden /> Guardar sesión</button>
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
    { k: 'Profundo', v: data.sleep.deep, c: '#1E3A8A' }, { k: 'Ligero', v: data.sleep.light, c: '#60A5FA' },
    { k: 'REM', v: data.sleep.rem, c: '#A78BFA' }, { k: 'Despierto', v: data.sleep.awake, c: '#F472B6' },
  ];

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <p className="flex items-center gap-2 rounded-xl border border-dashed border-line bg-surface px-4 py-3 text-sm text-muted lg:col-span-12">
        <Watch size={18} aria-hidden /> Datos simulados. Se conectarán al Garmin Forerunner 165 en cuanto llegue (ver ROADMAP.md).
      </p>

      <section className="card lg:col-span-5">
        <CardTitle icon={<Moon size={18} />} title="Sueño de anoche" />
        <div className="flex items-center gap-5">
          <Ring value={data.sleep.hours / 9} size={150} stroke={12} color="#6366F1">
            <div className="text-center">
              <p className="font-display text-3xl font-extrabold tabular-nums">{String(data.sleep.hours).replace('.', ',')} h</p>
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
        <CardTitle icon={<HeartPulse size={18} />} title="Pulso en reposo · 14 días" extra={<span className="font-display text-2xl font-extrabold tabular-nums">{hrs.at(-1)} <span className="text-sm font-semibold text-muted">ppm</span></span>} />
        <svg viewBox="-4 0 308 104" className="h-40 w-full" role="img" aria-label={`Pulso en reposo entre ${Math.min(...hrs)} y ${Math.max(...hrs)} ppm`}>
          <polyline points={hrPts} fill="none" stroke="#DC2626" strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
          {hrs.map((b, i) => <circle key={i} cx={(i / (hrs.length - 1)) * 300} cy={100 - ((b - lo) / (hi - lo)) * 90} r="3" fill="var(--color-surface)" stroke="#DC2626" strokeWidth="2"><title>{data.restingHr[i].date}: {b} ppm</title></circle>)}
        </svg>
      </section>

      <section className="card lg:col-span-7">
        <CardTitle icon={<BatteryMedium size={18} />} title="Body Battery" extra={<span className="chip">mín {data.bodyBattery.low} · máx {data.bodyBattery.high}</span>} />
        <div className="flex items-center gap-5">
          <Ring value={data.bodyBattery.now / 100} size={110} stroke={10} color="#0EA5E9">
            <span className="font-display text-3xl font-extrabold tabular-nums">{data.bodyBattery.now}</span>
          </Ring>
          <svg viewBox="0 0 300 100" preserveAspectRatio="none" className="h-28 min-w-0 flex-1" aria-hidden>
            <polygon points={`0,100 ${bbPts} 300,100`} fill="#0EA5E9" opacity=".18" />
            <polyline points={bbPts} fill="none" stroke="#0EA5E9" strokeWidth="2.5" vectorEffect="non-scaling-stroke" />
          </svg>
        </div>
        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-xl bg-sunken p-3"><p className="text-sm text-muted">Estrés medio</p><p className="font-display text-xl font-extrabold tabular-nums">{data.stress}</p></div>
          <div className="rounded-xl bg-sunken p-3"><p className="text-sm text-muted">Pasos (reloj)</p><p className="font-display text-xl font-extrabold tabular-nums">{data.steps.toLocaleString('es-ES')}</p></div>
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
