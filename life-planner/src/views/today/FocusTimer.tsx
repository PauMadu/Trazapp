import { useEffect } from 'react';
import { Pause, Play, RotateCcw, Timer } from 'lucide-react';
import { addDays, dayKey, startOfWeek } from '../../lib/dates';
import { readPersisted, usePersisted } from '../../lib/store';
import { useNow } from '../../lib/useNow';
import { CardTitle, Ring } from '../../components/ui';

// label/subject: bloque de estudio que se está haciendo (modo exámenes)
export type Focus = { mode: 'focus' | 'break'; minutes: number; endAt: number | null; remaining: number; label?: string; subject?: string };
export const initial: Focus = { mode: 'focus', minutes: 25, endAt: null, remaining: 25 * 60_000 };
const LONG = 'color-mix(in oklab, var(--color-accent) 60%, black)'; // bloques de 50 min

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

export function FocusTimer() {
  const [focus, setFocus] = usePersisted<Focus>('focus', initial);
  const [garden, setGarden] = usePersisted<Record<string, number>>('garden', {});
  const [long, setLong] = usePersisted<Record<string, number>>('garden-long', {}); // cuántas de las de `garden` fueron de 50 min
  const [, setStudyFocus] = usePersisted<Record<string, number>>('study-focus', {});
  const now = useNow(1000).getTime();

  // Al terminar: se lee el estado fresco de localStorage para no sumar dos sesiones (StrictMode, varias pestañas).
  useEffect(() => {
    const f = readPersisted<Focus>('focus', initial);
    if (!f.endAt || Date.now() < f.endAt) return;
    if (f.mode === 'focus') {
      setGarden((g) => ({ ...g, [dayKey()]: (g[dayKey()] ?? 0) + 1 }));
      if (f.minutes >= 50) setLong((g) => ({ ...g, [dayKey()]: (g[dayKey()] ?? 0) + 1 }));
      if (f.subject) setStudyFocus((s) => ({ ...s, [f.subject!]: (s[f.subject!] ?? 0) + f.minutes }));
      setFocus({ mode: 'break', minutes: 5, endAt: null, remaining: 5 * 60_000 });
    } else {
      setFocus({ ...initial, minutes: f.minutes > 5 ? f.minutes : 25 });
    }
    chime();
  }, [now, setFocus, setGarden, setLong, setStudyFocus]);

  const left = focus.endAt ? Math.max(0, focus.endAt - now) : focus.remaining;
  const running = !!focus.endAt;
  const mm = String(Math.floor(left / 60_000)).padStart(2, '0');
  const ss = String(Math.floor((left % 60_000) / 1000)).padStart(2, '0');
  const preset = (mode: Focus['mode'], minutes: number) => setFocus({ mode, minutes, endAt: null, remaining: minutes * 60_000 });

  const week = Array.from({ length: 7 }, (_, i) => addDays(startOfWeek(new Date()), i));
  const weekTotal = week.reduce((s, d) => s + (garden[dayKey(d)] ?? 0), 0);

  return (
    <section id="foco" className="card scroll-mt-32">
      <CardTitle icon={<Timer size={18} />} title="Concentración" extra={<span className="chip">{weekTotal} sesiones esta semana</span>} />
      <div className="grid grid-cols-1 gap-6 sm:grid-cols-[auto_minmax(0,1fr)] sm:items-center">
        <div className="flex flex-col items-center gap-3">
          {focus.mode === 'focus' && focus.label && <p className="max-w-[14rem] text-center text-sm font-medium text-accent-ink">Ahora: {focus.label}</p>}
          <Ring value={1 - left / (focus.minutes * 60_000)} size={168} stroke={10} color={focus.mode === 'focus' ? 'var(--color-accent)' : '#4F6470'}>
            <div className="text-center">
              <p className="text-sm font-medium text-muted">{focus.mode === 'focus' ? 'Concentración' : 'Descanso'}</p>
              <p className="text-4xl font-light tracking-tight tabular-nums" aria-live="polite">{mm}:{ss}</p>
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

        {/* La semana: un bloque por sesión completada; las de 50 min, abajo y más oscuras */}
        <div className="rounded-lg border border-line p-3">
        <div className="grid grid-cols-7 gap-2">
          {week.map((d) => {
            const n = garden[dayKey(d)] ?? 0;
            const isToday = dayKey(d) === dayKey();
            return (
              <div key={dayKey(d)} className="flex min-w-0 flex-col items-center">
                <div className="flex h-36 w-full flex-col-reverse items-center gap-1 overflow-hidden pb-1">
                  {Array.from({ length: Math.min(n, 8) }, (_, i) => (
                    <span key={i} title={`${i < (long[dayKey(d)] ?? 0) ? 50 : 25} min`} className="animate-grow h-3 w-full max-w-6 rounded-sm bg-accent"
                      style={{ animationDelay: `${i * 70}ms`, ...(i < (long[dayKey(d)] ?? 0) && { background: LONG }) }} />
                  ))}
                </div>
                <div className="h-px w-full bg-ink/20" aria-hidden />
                <span className={`mt-2 text-xs font-semibold capitalize ${isToday ? 'text-accent-ink' : 'text-muted'}`}>
                  {d.toLocaleDateString('es-ES', { weekday: 'short' }).slice(0, 2)}
                </span>
                <span className="text-xs text-muted tabular-nums">{n > 8 ? `+${n - 8}` : n || ''}</span>
              </div>
            );
          })}
        </div>
        <p className="mt-3 flex justify-center gap-4 text-xs text-muted">
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm bg-accent" aria-hidden /> 25 min</span>
          <span className="flex items-center gap-1.5"><span className="size-3 rounded-sm" style={{ background: LONG }} aria-hidden /> 50 min</span>
        </p>
        </div>
      </div>
    </section>
  );
}
