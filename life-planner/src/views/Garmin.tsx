// Pestaña «Salud y Garmin»: pinta lo que sube garmin/sync.py desde el PC.
import { useState } from 'react';
import { Activity, BatteryMedium, ChevronLeft, ChevronRight, Footprints, Gauge, HeartPulse, Moon, Waves, Watch } from 'lucide-react';
import { average, latest, series, warning, type GarminData, type GarminDay } from '../lib/garmin';
import { fromKey } from '../lib/dates';
import { useSettings } from '../lib/settings';
import { usePersisted } from '../lib/store';
import { Bar, CardTitle, Ring } from '../components/ui';

const n = (v: number) => v.toLocaleString('es-ES');
const day = (k: string) => fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });
const HRV: Record<string, string> = { BALANCED: 'equilibrada', UNBALANCED: 'desequilibrada', LOW: 'baja', POOR: 'muy baja' };

/** Línea simple; los días sin dato se saltan. Al tocar o pasar por encima dice el valor y cuándo fue. */
function Line({ points, names, unit, color, label }: { points: (number | null)[]; names: string[]; unit: string; color: string; label: string }) {
  const [sel, setSel] = useState<number | null>(null);
  const known = points.flatMap((v, i) => (v === null ? [] : [i]));
  if (known.length < 2) return <p className="py-6 text-sm text-muted">Hacen falta al menos dos días con datos.</p>;
  const vals = known.map((i) => points[i]!);
  const lo = Math.min(...vals), hi = Math.max(...vals), span = hi - lo || 1;
  const x = (i: number) => (i / (points.length - 1)) * 100, y = (i: number) => 95 - ((points[i]! - lo) / span) * 90;
  const text = (i: number) => `${n(points[i]!)}${unit && ` ${unit}`}${names[i] ? ` (${names[i]})` : ''}`;
  const at = sel !== null && points[sel] != null ? sel : null;
  const pickAt = (e: React.PointerEvent<HTMLDivElement>) => {
    const box = e.currentTarget.getBoundingClientRect(), pos = ((e.clientX - box.left) / box.width) * 100;
    setSel(known.reduce((a, b) => (Math.abs(x(b) - pos) < Math.abs(x(a) - pos) ? b : a)));
  };
  const step = (d: number) => setSel(known[Math.min(known.length - 1, Math.max(0, (at === null ? known.length : known.indexOf(at)) + d))]);
  return (
    <>
      <div className="relative h-24 cursor-crosshair touch-pan-y rounded-lg" tabIndex={0} role="group"
        aria-label={`${label}: entre ${n(lo)} y ${n(hi)}. Usa las flechas para ver cada valor.`}
        onPointerDown={pickAt} onPointerMove={pickAt}
        onKeyDown={(e) => { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); step(e.key === 'ArrowLeft' ? -1 : 1); } }}>
        <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="size-full" aria-hidden>
          <polyline points={known.map((i) => `${x(i)},${y(i)}`).join(' ')} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
        </svg>
        {at !== null && <span aria-hidden className="pointer-events-none absolute size-3 -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface" style={{ left: `${x(at)}%`, top: `${y(at)}%`, background: color }} />}
      </div>
      <p className="mt-1 text-sm font-semibold tabular-nums" aria-live="polite">
        {at !== null ? text(at) : `Máx. ${text(known[vals.indexOf(hi)])} · mín. ${text(known[vals.indexOf(lo)])}`}
      </p>
    </>
  );
}

const Big = ({ value, unit }: { value?: number; unit: string }) => (
  <span className="text-2xl font-semibold tabular-nums">{value === undefined ? '–' : n(value)} <span className="text-sm text-muted">{unit}</span></span>
);

export default function Garmin() {
  const [pick, setPick] = useState<number | null>(null); // noche elegida en la tarjeta de sueño
  const [data] = usePersisted<GarminData>('garmin', {});
  const [settings] = useSettings();

  if (!data.days?.length) {
    return (
      <section className="card space-y-3">
        <CardTitle icon={<Watch size={18} />} title="Conecta tu reloj" />
        {data.error && <p role="status" className="text-sm text-down">{warning(data)}</p>}
        <ol className="list-decimal space-y-1 pl-5 text-sm">
          <li>En Ajustes, entra con Google en «Sincronizar dispositivos».</li>
          <li><a className="underline" href="https://github.com/PauMadu/Trazapp/archive/refs/heads/Pau-life-planner.zip">Descarga el proyecto</a> en tu PC, descomprímelo (extraer todo) y abre la carpeta <code>life-planner/garmin</code>.</li>
          <li>En Ajustes, pulsa «Copiar clave para el PC».</li>
          <li>Haz doble clic en <code>instalar.bat</code> y sigue lo que pida.</li>
        </ol>
      </section>
    );
  }

  // Las últimas 7 noches con sueño; por defecto, la más reciente.
  const nights = (data.days ?? []).filter((d) => d.sleep).slice(-7) as (GarminDay & Required<Pick<GarminDay, 'sleep'>>)[];
  const idx = pick === null ? nights.length - 1 : Math.min(pick, nights.length - 1);
  const night = nights[idx] as (typeof nights)[number] | undefined;
  const rest = latest(data, 'restingHr');
  const hrv = latest(data, 'hrv');
  const stress = latest(data, 'stress');
  const steps = latest(data, 'steps');
  const vo2 = latest(data, 'vo2max');
  const kcal = latest(data, 'kcal');
  const spo2 = (data.days ?? []).findLast((d) => d.spo2) as (GarminDay & { spo2: NonNullable<GarminDay['spo2']> }) | undefined;
  const bb = data.now?.bodyBattery ?? [];
  const intensity = series(data, 'intensityMin', 7).reduce((a, p) => a + (p.v ?? 0), 0);
  const warn = warning(data);

  const trend = (title: string, icon: React.ReactNode, key: Parameters<typeof series>[1], unit: string, value: number | undefined, color: string, note?: string) => (
    <section className="card lg:col-span-6">
      <CardTitle icon={icon} title={`${title} · 30 días`} extra={<Big value={value} unit={unit} />} />
      <Line points={series(data, key).map((p) => p.v)} names={series(data, key).map((p) => day(p.date))} unit={unit} color={color} label={title} />
      <p className="text-sm text-muted">{[average(data, key) !== null && `Media de 7 días: ${n(average(data, key)!)} ${unit}`, note].filter(Boolean).join(' · ')}</p>
    </section>
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      <p className={`flex items-center gap-2 text-sm lg:col-span-12 ${warn ? 'text-down' : 'text-muted'}`} role="status">
        <Watch size={18} aria-hidden />
        <span>{data.updatedAt && `Última sincronización: ${new Date(data.updatedAt).toLocaleString('es-ES', { dateStyle: 'medium', timeStyle: 'short' })}. `}{warn}</span>
      </p>

      <section className="card lg:col-span-6">
        <CardTitle icon={<Moon size={18} />} title={night ? `Sueño · ${day(night.date)}` : 'Sueño'} extra={nights.length > 1 && (
          <span className="flex items-center gap-1">
            <button className="icon-btn" aria-label="Noche anterior" disabled={idx <= 0} onClick={() => setPick(idx - 1)}><ChevronLeft size={18} aria-hidden /></button>
            <span className="text-sm tabular-nums text-muted">{idx + 1}/{nights.length}</span>
            <button className="icon-btn" aria-label="Noche siguiente" disabled={idx >= nights.length - 1} onClick={() => setPick(idx + 1)}><ChevronRight size={18} aria-hidden /></button>
          </span>)} />
        {night ? (
          <div className="flex items-center gap-5">
            <Ring value={night.sleep.hours / 8} size={130} stroke={11} color="#4F6470">
              <div className="text-center">
                <p className="text-2xl font-semibold tabular-nums">{n(night.sleep.hours)} h</p>
                {night.sleep.score != null && <p className="text-sm text-muted">nota {night.sleep.score}</p>}
              </div>
            </Ring>
            <ul className="min-w-0 flex-1 space-y-2">
              {([['Profundo', night.sleep.deep, '#2F3E46'], ['Ligero', night.sleep.light, '#6B8794'], ['REM', night.sleep.rem, '#8F7A56'], ['Despierto', night.sleep.awake, '#C9B79A']] as const).map(([k, v, c]) => (
                <li key={k}>
                  <p className="flex justify-between text-sm"><span>{k}</span><span className="tabular-nums text-muted">{n(v)} h</span></p>
                  <Bar value={v / night.sleep.hours} color={c} label={`${k}: ${v} horas`} />
                </li>
              ))}
            </ul>
          </div>
        ) : <p className="text-sm text-muted">Todavía no hay datos de anoche. Ponte el reloj al dormir; el PC lo recoge en su siguiente sincronización, así que si estaba apagado, se actualiza al encenderlo.</p>}
      </section>

      <section className="card lg:col-span-6">
        <CardTitle icon={<Waves size={18} />} title="Oxígeno de la noche" extra={spo2 && <span className="text-sm text-muted">{day(spo2.date)}</span>} />
        {spo2?.spo2 ? (
          <dl className="grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-sunken p-3"><dt className="text-sm text-muted">Media</dt><dd className="text-2xl font-semibold tabular-nums">{spo2.spo2.avg ?? '—'} %</dd></div>
            <div className="rounded-xl bg-sunken p-3"><dt className="text-sm text-muted">Mínima</dt><dd className="text-2xl font-semibold tabular-nums">{spo2.spo2.low ?? '—'} %</dd></div>
          </dl>
        ) : <p className="text-sm text-muted">Todavía no hay datos de SpO₂. Se mide sola mientras duermes con el reloj puesto.</p>}
      </section>

      <section className="card lg:col-span-6">
        <CardTitle icon={<BatteryMedium size={18} />} title="Body Battery" extra={<Big value={bb.at(-1)} unit="ahora" />} />
        <Line points={bb} unit="" color="#4F6470" label="Body Battery de hoy"
          names={(data.now?.bodyBatteryAt ?? []).map((t) => new Date(t).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }))} />
        <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
          {([['Último pulso', data.now?.hr, 'ppm'], ['Calorías', kcal?.kcal, 'kcal'], ['VO₂ máx', vo2?.vo2max, '']] as const).map(([k, v, u]) => (
            <div key={k} className="rounded-xl bg-sunken p-3">
              <dt className="text-muted">{k}</dt>
              <dd className="text-lg font-semibold tabular-nums">{v == null ? '–' : `${n(v)} ${u}`}</dd>
            </div>
          ))}
        </dl>
        <p className="mt-3 flex justify-between text-sm"><span>Minutos de intensidad (7 días)</span><span className="tabular-nums">{n(intensity)} / 150</span></p>
        <Bar value={intensity / 150} color="#5F6B35" label={`Minutos de intensidad: ${intensity} de 150`} />
      </section>

      {trend('FC en reposo', <HeartPulse size={18} />, 'restingHr', 'ppm', rest?.restingHr, '#8C3B3B')}
      {trend('Variabilidad (VFC)', <Waves size={18} />, 'hrv', 'ms', hrv?.hrv, '#4F6470', hrv?.hrvStatus && HRV[hrv.hrvStatus] ? `estado: ${HRV[hrv.hrvStatus]}` : undefined)}
      {trend('Pasos', <Footprints size={18} />, 'steps', 'pasos', steps?.steps, '#9A5B3F', `meta: ${n(settings.stepsGoal)}`)}
      {trend('Estrés', <Gauge size={18} />, 'stress', 'de 100', stress?.stress, '#8F7A56')}

      <section className="card lg:col-span-12">
        <CardTitle icon={<Activity size={18} />} title="Actividades recientes" />
        {data.activities?.length ? (
          <ul className="grid gap-2 sm:grid-cols-2">
            {data.activities.slice(0, 10).map((a) => (
              <li key={a.id} className="rounded-xl border border-line p-3">
                <p className="font-semibold">{a.name}</p>
                <p className="text-sm text-muted tabular-nums">
                  {[a.date && day(a.date), a.km > 0 && `${n(a.km)} km`, `${a.minutes} min`, a.avgHr && `${a.avgHr} ppm`, a.kcal && `${n(a.kcal)} kcal`].filter(Boolean).join(' · ')}
                </p>
              </li>
            ))}
          </ul>
        ) : <p className="text-sm text-muted">Aún no hay actividades registradas.</p>}
      </section>
    </div>
  );
}
