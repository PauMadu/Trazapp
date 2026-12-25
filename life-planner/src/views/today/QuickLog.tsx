import { BookOpen, Check, Droplet, Footprints, Minus, Moon, Timer, ListChecks } from 'lucide-react';
import { dayKey } from '../../lib/dates';
import type { GarminData } from '../../lib/garmin';
import { emptyDay, useDayLogs, useSettings } from '../../lib/settings';
import { usePersisted } from '../../lib/store';
import { useNow } from '../../lib/useNow';
import { CardTitle, Ring } from '../../components/ui';

/** Tarjetas «Tap to log»: tocar suma, el botón − resta (por si te equivocas). */
export function QuickLog() {
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const [reading, setReading] = usePersisted<Record<string, number>>('reading-log', {});
  const [garden] = usePersisted<Record<string, number>>('garden', {});
  const [watch] = usePersisted<GarminData>('garmin', {});
  const k = dayKey();
  const watchSteps = watch.days?.find((d) => d.date === k)?.steps;
  const steps = watchSteps ?? logs[k]?.steps ?? 0;
  const day = logs[k] ?? emptyDay;
  const patch = (p: Partial<typeof day>) => setLogs((l) => ({ ...l, [k]: { ...emptyDay, ...l[k], ...p } }));
  const L = (n: number) => n.toLocaleString('es-ES');

  const cards = [
    { icon: Droplet, label: 'Agua', value: `${L(day.water / 1000)} L`, sub: `de ${L(settings.waterGoal / 1000)} L · +250 ml`, pct: day.water / settings.waterGoal, color: '#4F6470',
      add: () => patch({ water: day.water + 250 }), less: () => patch({ water: Math.max(0, day.water - 250) }), lessLabel: 'Quitar 250 ml de agua' },
    { icon: Footprints, label: 'Pasos', value: L(steps), sub: `de ${L(settings.stepsGoal)} · ${watchSteps === undefined ? '+1.000' : 'del reloj'}`, pct: steps / settings.stepsGoal, color: '#9A5B3F',
      ...(watchSteps === undefined && { add: () => patch({ steps: day.steps + 1000 }), less: () => patch({ steps: Math.max(0, day.steps - 1000) }), lessLabel: 'Quitar 1.000 pasos' }) },
    { icon: BookOpen, label: 'Lectura', value: `${reading[k] ?? 0} min`, sub: '+15 min', pct: (reading[k] ?? 0) / 30, color: '#8F7A56',
      add: () => setReading((r) => ({ ...r, [k]: (r[k] ?? 0) + 15 })), less: () => setReading((r) => ({ ...r, [k]: Math.max(0, (r[k] ?? 0) - 15) })), lessLabel: 'Quitar 15 minutos de lectura' },
    { icon: Timer, label: 'Foco', value: `${garden[k] ?? 0} sesiones`, sub: 'de concentración hoy', pct: (garden[k] ?? 0) / 4, color: '#5F6B35' },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
      {cards.map(({ icon: Icon, label, value, sub, pct, color, add, less, lessLabel }) => {
        const body = (
          <>
            <Ring value={pct} size={52} stroke={5} color={color}>
              {pct >= 1 ? <Check size={20} style={{ color }} aria-hidden /> : <Icon size={20} style={{ color }} aria-hidden />}
            </Ring>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-muted">{label}</span>
              <span key={value} className="animate-pop block truncate text-xl font-semibold tabular-nums">{value}</span>
              <span className="block truncate text-sm text-muted">{sub}</span>
            </span>
          </>
        );
        return (
          <div key={label} style={{ ['--tint' as string]: color }} className="card tinted lift flex items-center gap-1 p-2 sm:p-2">
            {add ? (
              <button onClick={add} aria-label={`${label}: sumar. ${value}`} className="flex min-h-14 min-w-0 flex-1 items-center gap-3 rounded-xl p-2 text-left transition-transform active:scale-[0.97]">{body}</button>
            ) : (
              <div className="flex min-h-14 min-w-0 flex-1 items-center gap-3 p-2">{body}</div>
            )}
            {less && <button onClick={less} disabled={pct === 0} aria-label={lessLabel} className="icon-btn border border-line disabled:opacity-30"><Minus size={18} /></button>}
          </div>
        );
      })}
    </div>
  );
}

// A partir de las 22 h la tarjeta pasa a luz roja (sin azules): hora de recuperar.
const RED: Record<string, string> = {
  '--color-surface': '#1C0808', '--color-sunken': '#3A1010', '--color-line': '#5B1A1A', '--color-ink': '#FECACA',
  '--color-muted': '#FCA5A5', '--color-primary': '#B91C1C', '--color-primary-soft': '#4A1212', '--color-primary-ink': '#FCA5A5',
};

export function HabitsCard() {
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const now = useNow(60_000);
  const night = now.getHours() >= 22 || now.getHours() < 5;
  const k = dayKey();
  const done = logs[k]?.habits ?? [];
  const toggle = (h: string) =>
    setLogs((l) => {
      const cur = l[k] ?? emptyDay;
      const habits = cur.habits.includes(h) ? cur.habits.filter((x) => x !== h) : [...cur.habits, h];
      return { ...l, [k]: { ...cur, habits } };
    });

  return (
    <section className="card text-ink duration-700" style={night ? (RED as React.CSSProperties) : undefined}>
      <CardTitle icon={night ? <Moon size={18} /> : <ListChecks size={18} />} title="Hábitos de hoy" />
      {night && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-sunken p-3 text-sm font-semibold" role="status">
          <Moon size={18} className="mt-0.5 shrink-0" aria-hidden /> Luz roja: toca recuperar. Pantallas fuera y a dormir.
        </p>
      )}
      <ul className="space-y-2">
        {settings.habits.map((h) => {
          const on = done.includes(h);
          return (
            <li key={h}>
              <button
                onClick={() => toggle(h)} aria-pressed={on}
                className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 text-left font-medium transition-all ${on ? 'border-transparent bg-primary-soft text-ink' : 'border-line hover:border-ink/30'}`}
              >
                <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 transition-all ${on ? 'border-primary bg-primary text-primary-fg' : 'border-line'}`}>
                  {on && <Check size={16} strokeWidth={3} className="animate-pop" aria-hidden />}
                </span>
                <span className={on ? 'line-through decoration-2 opacity-70' : ''}>{h}</span>
              </button>
            </li>
          );
        })}
        {settings.habits.length === 0 && <li className="text-muted">Añade hábitos en Ajustes.</li>}
      </ul>
    </section>
  );
}
