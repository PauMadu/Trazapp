import { useEffect, useState, type ReactNode } from 'react';
import { ArrowDownRight, ArrowUpRight, BookOpen, CalendarCheck, Check, Copy, Dumbbell, Flame, Footprints, Gem, Minus, Moon, Smile, Timer } from 'lucide-react';
import { addDays, dayKey, fmtEuro, fromKey } from '../../lib/dates';
import { usePersisted } from '../../lib/store';
import { weeklyReview, type Stat } from '../../lib/review';
import { googleCalendar, googleConnected } from '../../services/calendar';
import { Fold, useSeen } from '../../components/ui';
import type { GarminData } from '../../lib/garmin';
import { useWorkouts } from '../../lib/useWorkouts';

/** Título del evento de día completo que escribe la tarea «Planificación semanal» de Claude. */
const PLAN_TITLE = 'Plan de la semana';
const WEEKDAYS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
const num = (n: number) => n.toLocaleString('es-ES', { maximumFractionDigits: 1 });
const short = (k: string) => fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

export default function WeeklyReview() {
  const { sessions } = useWorkouts();
  const [watch] = usePersisted<GarminData>('garmin', {});
  const [reading] = usePersisted<Record<string, number>>('reading-log', {});
  const [focus] = usePersisted<Record<string, number>>('garden', {});
  const [moods] = usePersisted<Record<string, { m: number }>>('moods', {});
  const [snaps] = usePersisted<{ date: string; total: number }[]>('net-worth', []);
  const [copied, setCopied] = useState('');
  const r = weeklyReview({ sessions, reading, focus, moods, snaps, health: watch.days }, new Date());
  const day = new Date().getDay();

  const tiles = [
    { label: 'Entrenos', icon: <Dumbbell size={16} />, s: r.workouts, fmt: num, note: `${num(r.minutes.cur ?? 0)} min en total` },
    { label: 'Lectura', icon: <BookOpen size={16} />, s: r.reading, fmt: (n: number) => `${num(n)} min` },
    { label: 'Foco', icon: <Timer size={16} />, s: r.focus, fmt: (n: number) => `${num(n)} ses.` },
    { label: 'Ánimo', icon: <Smile size={16} />, s: r.mood, fmt: (n: number) => `${num(n)} / 5` },
    { label: 'Capital', icon: <Gem size={16} />, s: r.capital, fmt: (n: number) => `${n > 0 ? '+' : ''}${fmtEuro(Math.round(n * 100) / 100)}`, note: 'cambio en la semana' },
    ...(r.health ? [
      { label: 'Sueño', icon: <Moon size={16} />, s: r.health.sleep, fmt: (n: number) => `${num(n)} h`, note: 'media por noche' },
      { label: 'Intensidad', icon: <Flame size={16} />, s: r.health.intensity, fmt: (n: number) => `${num(n)} min`, note: 'objetivo: 150 a la semana' },
      { label: 'Pasos', icon: <Footprints size={16} />, s: r.health.steps, fmt: (n: number) => num(Math.round(n)), note: 'media diaria' },
    ] : []),
  ];
  const comparable = tiles.filter((t) => t.s.cur !== null && t.s.prev !== null);
  const better = comparable.filter((t) => t.s.cur! > t.s.prev!).length;
  const headline = !comparable.some((t) => t.s.cur || t.s.prev) ? 'Aún no hay nada apuntado.'
    : better === 0 ? 'Semana tranquila: nada por encima de la anterior.'
      : better === 1 ? 'Has mejorado en 1 cosa.' : `Has mejorado en ${better} cosas.`;
  const range = `${short(r.start)} – ${short(r.end)}`;

  const copy = async () => {
    const lines = tiles.map((t) => `- ${t.label}: ${t.s.cur === null ? 'sin datos' : t.fmt(t.s.cur)}${t.s.prev === null ? '' : ` (antes ${t.fmt(t.s.prev)})`}`);
    try {
      await navigator.clipboard.writeText(`Mi repaso semanal (${range}), frente a los mismos días de la anterior:\n${lines.join('\n')}`);
      setCopied('Copiado: pégalo en la conversación de tu planificación semanal.');
    } catch {
      setCopied('El navegador no ha dejado copiar.');
    }
  };

  return (
    <Fold icon={<CalendarCheck size={18} />} title="Repaso semanal" summary={<span className="max-sm:hidden">{range}</span>} defaultOpen={day === 0 || day === 1}>
      <p className="mb-4 font-display text-3xl leading-tight">{headline}</p>
      <ul className={`grid grid-cols-2 gap-3 ${r.health ? 'lg:grid-cols-4' : 'lg:grid-cols-5'}`}>
        {tiles.map((t) => <Tile key={t.label} {...t} />)}
      </ul>
      <p className="mt-2 text-xs text-muted">{r.closed ? 'Semana cerrada' : 'Lo que va de semana'} frente a los mismos días de la anterior. En las barras: color = esta, gris = la anterior.</p>
      <Plan day={r.planDay} />
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <button className="btn-ghost" onClick={copy}>{copied.startsWith('Copiado') ? <Check size={16} aria-hidden /> : <Copy size={16} aria-hidden />} Copiar para Claude</button>
        <p role="status" className="text-sm text-muted">{copied}</p>
      </div>
    </Fold>
  );
}

function Tile({ label, icon, s, fmt, note }: { label: string; icon: ReactNode; s: Stat; fmt: (n: number) => string; note?: string }) {
  const [ref, seen] = useSeen<HTMLLIElement>();
  const value = useCountUp(s.cur ?? 0, seen);
  const diff = s.cur === null || s.prev === null ? null : s.cur - s.prev;
  const Arrow = !diff ? Minus : diff > 0 ? ArrowUpRight : ArrowDownRight;
  const max = Math.max(1, ...s.daily, ...s.prevDaily);
  const h = (v: number) => ({ height: seen ? `${(v / max) * 100}%` : '0%' });
  return (
    <li ref={ref} className="flex min-w-0 flex-col gap-2 rounded-xl border border-line p-4 odd:last:max-lg:col-span-2">
      <p className="flex items-center gap-2 text-sm text-muted"><span aria-hidden>{icon}</span>{label}</p>
      <p className="truncate text-2xl font-light tabular-nums" aria-label={s.cur === null ? 'Sin datos' : fmt(s.cur)}>{s.cur === null ? '—' : fmt(value)}</p>
      <p className={`flex items-center gap-1 text-sm tabular-nums ${!diff ? 'text-muted' : diff > 0 ? 'text-up' : 'text-down'}`}>
        {diff === null ? <span className="text-muted">Sin comparación</span> : <><Arrow size={14} aria-hidden /> {diff === 0 ? 'Igual' : `${diff > 0 ? '+' : '−'}${fmt(Math.abs(diff)).replace(/^\+/, '')}`}</>}
      </p>
      {s.daily.length > 0 && (
        <div className="flex h-9 gap-1" aria-hidden>
          {s.daily.map((v, i) => (
            <div key={i} title={`${WEEKDAYS[i]}: ${num(v)} (antes ${num(s.prevDaily[i])})`} className="flex min-w-0 flex-1 items-end gap-px border-b border-line">
              <span className="flex-1 rounded-t-sm bg-muted/30 transition-[height] duration-700 ease-out" style={h(s.prevDaily[i])} />
              <span className="flex-1 rounded-t-sm bg-wine transition-[height] duration-700 ease-out dark:bg-accent" style={{ ...h(v), transitionDelay: `${i * 50}ms` }} />
            </div>
          ))}
        </div>
      )}
      {note && <p className="mt-auto text-xs text-muted">{note}</p>}
    </li>
  );
}

/** Cuenta de 0 al valor cuando la tarjeta entra en pantalla. */
function useCountUp(to: number, run: boolean) {
  const [v, setV] = useState(0);
  useEffect(() => {
    if (!run) return;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { setV(to); return; }
    let raf = 0;
    const t0 = performance.now();
    const step = (t: number) => {
      const p = Math.min(1, Math.max(0, (t - t0) / 700));
      setV(p === 1 ? to : Math.round(to * (1 - (1 - p) ** 3)));
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, run]);
  return v;
}

/** Plan que la tarea de Claude deja en el calendario cada domingo. */
function Plan({ day }: { day: string }) {
  const [text, setText] = useState<string | null>(null);
  const [state, setState] = useState<'loading' | 'off' | 'none' | 'ok' | 'error'>(googleConnected() ? 'loading' : 'off');
  useEffect(() => {
    if (!googleConnected()) return;
    let alive = true;
    googleCalendar.list(fromKey(day), addDays(fromKey(day), 1)).then(({ events }) => {
      if (!alive) return;
      const e = events.find((x) => x.title.includes(PLAN_TITLE));
      // Google puede devolver la descripción con HTML: se deja en texto plano.
      setText(e?.description?.replace(/<br\s*\/?>|<\/(p|li)>/gi, '\n').replace(/<[^>]*>/g, '').trim() ?? '');
      setState(e ? 'ok' : 'none');
    }, () => alive && setState('error'));
    return () => { alive = false; };
  }, [day]);

  return (
    <div className="mt-4 rounded-xl bg-sunken p-4">
      <h3 className="text-xl">Plan de Claude · domingo {short(day)}</h3>
      <p className="mt-1 text-sm whitespace-pre-line text-muted">
        {state === 'ok' ? text || 'El evento del plan no tiene texto.'
          : state === 'loading' ? 'Buscando en tu calendario…'
            : state === 'off' ? 'Conecta Google en la pestaña Plan para ver aquí las prioridades de la semana.'
              : state === 'error' ? 'No se ha podido leer el calendario.'
                : day === dayKey() ? 'Claude lo prepara hoy a las 17:39.' : 'Ese domingo no dejó ningún plan en el calendario.'}
      </p>
    </div>
  );
}
