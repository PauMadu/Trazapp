import { BookOpen, Check, Droplet, Footprints, Sprout } from 'lucide-react';
import { dayKey } from '../../lib/dates';
import { emptyDay, useDayLogs, useSettings } from '../../lib/settings';
import { usePersisted } from '../../lib/store';
import { Ring } from '../../components/ui';
import { sampleGarden, sampleReading } from '../../data/sample';

/** Tarjetas «Tap to log»: un toque suma. */
export function QuickLog() {
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const [reading, setReading] = usePersisted<Record<string, number>>('reading-log', sampleReading);
  const [garden] = usePersisted<Record<string, number>>('garden', sampleGarden);
  const k = dayKey();
  const day = logs[k] ?? emptyDay;
  const patch = (p: Partial<typeof day>) => setLogs((l) => ({ ...l, [k]: { ...emptyDay, ...l[k], ...p } }));

  const cards = [
    { icon: Droplet, label: 'Agua', value: `${(day.water / 1000).toLocaleString('es-ES')} L`, sub: `de ${settings.waterGoal / 1000} L · toca +250 ml`,
      pct: day.water / settings.waterGoal, color: '#0EA5E9', onTap: () => patch({ water: day.water + 250 }) },
    { icon: Footprints, label: 'Pasos', value: day.steps.toLocaleString('es-ES'), sub: `de ${settings.stepsGoal.toLocaleString('es-ES')} · toca +1.000`,
      pct: day.steps / settings.stepsGoal, color: '#F97316', onTap: () => patch({ steps: day.steps + 1000 }) },
    { icon: BookOpen, label: 'Lectura', value: `${reading[k] ?? 0} min`, sub: 'toca +15 min',
      pct: (reading[k] ?? 0) / 30, color: '#D97706', onTap: () => setReading((r) => ({ ...r, [k]: (r[k] ?? 0) + 15 })) },
    { icon: Sprout, label: 'Focus', value: `${garden[k] ?? 0} sesiones`, sub: 'flores en el jardín de hoy',
      pct: (garden[k] ?? 0) / 4, color: '#15803D', onTap: undefined },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {cards.map(({ icon: Icon, label, value, sub, pct, color, onTap }) => {
        const done = pct >= 1;
        const Tag = onTap ? 'button' : 'div';
        return (
          <Tag
            key={label}
            onClick={onTap}
            className={`card flex min-w-0 items-center gap-3 p-4 text-left ${onTap ? 'cursor-pointer transition-all hover:-translate-y-0.5 hover:shadow-sm active:scale-[0.98]' : ''}`}
          >
            <Ring value={pct} size={52} stroke={5} color={color}>
              {done ? <Check size={20} style={{ color }} aria-hidden /> : <Icon size={20} style={{ color }} aria-hidden />}
            </Ring>
            <span className="min-w-0">
              <span className="block text-sm font-medium text-muted">{label}</span>
              <span key={value} className="animate-pop block truncate font-display text-xl font-extrabold tabular-nums">{value}</span>
              <span className="block truncate text-sm text-muted">{sub}</span>
            </span>
          </Tag>
        );
      })}
    </div>
  );
}

export function Habits() {
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const k = dayKey();
  const done = logs[k]?.habits ?? [];
  const toggle = (h: string) =>
    setLogs((l) => {
      const cur = l[k] ?? emptyDay;
      const habits = cur.habits.includes(h) ? cur.habits.filter((x) => x !== h) : [...cur.habits, h];
      return { ...l, [k]: { ...cur, habits } };
    });
  return (
    <ul className="space-y-2">
      {settings.habits.map((h) => {
        const on = done.includes(h);
        return (
          <li key={h}>
            <button
              onClick={() => toggle(h)} aria-pressed={on}
              className={`flex min-h-12 w-full items-center gap-3 rounded-xl border px-3 text-left font-medium transition-all ${
                on ? 'border-transparent bg-primary-soft text-ink' : 'border-line hover:border-ink/30'
              }`}
            >
              <span className={`grid size-6 shrink-0 place-items-center rounded-md border-2 transition-all ${on ? 'border-primary bg-primary text-white' : 'border-line'}`}>
                {on && <Check size={16} strokeWidth={3} className="animate-pop" aria-hidden />}
              </span>
              <span className={on ? 'line-through decoration-2 opacity-70' : ''}>{h}</span>
            </button>
          </li>
        );
      })}
      {settings.habits.length === 0 && <li className="text-muted">Añade hábitos en Ajustes.</li>}
    </ul>
  );
}
