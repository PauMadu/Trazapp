import { useEffect } from 'react';
import { Flower2, Pause, Play, RotateCcw } from 'lucide-react';
import { addDays, dayKey, startOfWeek } from '../../lib/dates';
import { readPersisted, usePersisted } from '../../lib/store';
import { useNow } from '../../lib/useNow';
import { CardTitle, Ring } from '../../components/ui';
import { sampleGarden } from '../../data/sample';

type Focus = { mode: 'focus' | 'break'; minutes: number; endAt: number | null; remaining: number };
const initial: Focus = { mode: 'focus', minutes: 25, endAt: null, remaining: 25 * 60_000 };
const PETALS = ['#F472B6', '#FBBF24', '#A78BFA', '#FB7185', '#60A5FA', '#F97316'];

function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator(); const g = ctx.createGain();
      o.frequency.value = f; o.connect(g); g.connect(ctx.destination);
      g.gain.setValueAtTime(0.15, ctx.currentTime + i * 0.25);
      g.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.25 + 0.6);
      o.start(ctx.currentTime + i * 0.25); o.stop(ctx.currentTime + i * 0.25 + 0.6);
    });
  } catch { /* sin audio: no pasa nada */ }
}

export function FocusGarden() {
  const [focus, setFocus] = usePersisted<Focus>('focus', initial);
  const [garden, setGarden] = usePersisted<Record<string, number>>('garden', sampleGarden);
  const now = useNow(1000).getTime();

  // Al terminar: se lee el estado fresco de localStorage para no sumar dos flores (StrictMode, varias pestañas).
  useEffect(() => {
    const f = readPersisted<Focus>('focus', initial);
    if (!f.endAt || Date.now() < f.endAt) return;
    if (f.mode === 'focus') {
      setGarden((g) => ({ ...g, [dayKey()]: (g[dayKey()] ?? 0) + 1 }));
      setFocus({ mode: 'break', minutes: 5, endAt: null, remaining: 5 * 60_000 });
    } else {
      setFocus({ ...initial, minutes: f.minutes > 5 ? f.minutes : 25 });
    }
    chime();
  }, [now, setFocus, setGarden]);

  const left = focus.endAt ? Math.max(0, focus.endAt - now) : focus.remaining;
  const running = !!focus.endAt;
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');
  const preset = (mode: Focus['mode'], minutes: number) => setFocus({ mode, minutes, endAt: null, remaining: minutes * 60_000 });

  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));
  const weekTotal = week.reduce((s, d) => s + (garden[dayKey(d)] ?? 0), 0);

  return (
    <section className="card">
      <CardTitle icon={<Flower2 size={18} />} title="Focus y jardín" extra={<span className="chip">{weekTotal} flores esta semana</span>} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
        <div className="flex flex-col items-center gap-3">
          <Ring value={1 - left / (focus.minutes * 60_000)} size={168} stroke={10} color={focus.mode === 'focus' ? 'var(--color-primary)' : '#0EA5E9'}>
            <div className="text-center">
              <p className="text-sm font-medium text-muted">{focus.mode === 'focus' ? 'Concentración' : 'Descanso'}</p>
              <p className="font-display text-4xl font-extrabold tabular-nums" aria-live="polite">{mm}:{ss}</p>
            </div>
          </Ring>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => setFocus(running ? { ...focus, endAt: null, remaining: left } : { ...focus, endAt: Date.now() + left })}>
              {running ? <><Pause size={18} aria-hidden /> Pausar</> : <><Play size={18} aria-hidden /> Empezar</>}
            </button>
            <button className="icon-btn border border-line" aria-label="Reiniciar" onClick={() => preset(focus.mode, focus.minutes)}><RotateCcw size={18} /></button>
          </div>
          <div className="flex gap-1">
            {[['focus', 25], ['focus', 50], ['break', 5]].map(([m, n]) => (
              <button key={`${m}${n}`} onClick={() => preset(m as Focus['mode'], n as number)} disabled={running}
                className={`min-h-10 rounded-lg px-3 text-sm font-semibold transition-colors disabled:opacity-40 ${focus.minutes === n && focus.mode === m ? 'bg-sunken text-ink' : 'text-muted hover:text-ink'}`}>
                {n} min
              </button>
            ))}
          </div>
        </div>

        {/* Jardín de la semana: una flor por sesión completada */}
        <div className="grid grid-cols-7 gap-1.5 rounded-xl bg-primary-soft/40 p-2">
          {week.map((d) => {
            const n = garden[dayKey(d)] ?? 0;
            const isToday = dayKey(d) === dayKey();
            return (
              <div key={dayKey(d)} className="flex min-w-0 flex-col items-center">
                <div className="flex h-36 w-full flex-wrap-reverse content-start items-end justify-center gap-x-0.5 overflow-hidden">
                  {Array.from({ length: Math.min(n, 6) }, (_, i) => <Flower key={i} color={PETALS[(i + d.getDate()) % PETALS.length]} delay={i * 80} />)}
                </div>
                <div className="h-2 w-full rounded-full bg-[#A16207]/60" aria-hidden />
                <span className={`mt-1 text-xs font-semibold capitalize ${isToday ? 'text-primary-ink' : 'text-muted'}`}>
                  {d.toLocaleDateString('es-ES', { weekday: 'short' }).slice(0, 2)}
                </span>
                <span className="text-xs text-muted tabular-nums">{n > 6 ? `+${n - 6}` : n || ''}</span>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

function Flower({ color, delay }: { color: string; delay: number }) {
  return (
    <svg viewBox="0 0 20 40" className="animate-bloom h-11 w-5" style={{ animationDelay: `${delay}ms` }} aria-hidden>
      <path d="M10 40V16" stroke="#16A34A" strokeWidth="2" />
      <path d="M10 30q-6-1-7-6 5 0 7 6" fill="#22C55E" />
      {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cx="10" cy="7" rx="3.2" ry="5" fill={color} transform={`rotate(${a} 10 12)`} />)}
      <circle cx="10" cy="12" r="2.6" fill="#FDE047" />
    </svg>
  );
}
