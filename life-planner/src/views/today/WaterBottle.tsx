import { Droplet, Minus, Plus } from 'lucide-react';
import { dayKey } from '../../lib/dates';
import { emptyDay, useDayLogs, useSettings } from '../../lib/settings';
import { CardTitle } from '../../components/ui';

const TOP = 40;   // y donde empieza el cuerpo de la botella en el SVG
const BOTTOM = 172;

export function WaterBottle() {
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const k = dayKey();
  const water = logs[k]?.water ?? 0;
  const pct = Math.min(1, water / settings.waterGoal);
  const y = BOTTOM - pct * (BOTTOM - TOP) - 8; // 8 = altura de la cresta de la ola
  const add = (ml: number) => setLogs((l) => ({ ...l, [k]: { ...emptyDay, ...l[k], water: Math.max(0, (l[k]?.water ?? 0) + ml) } }));

  return (
    <section className="card flex h-full flex-col">
      <CardTitle icon={<Droplet size={18} />} title="Hidratación" extra={pct >= 1 && <span className="chip bg-primary-soft text-ink">Meta cumplida</span>} />
      <div className="flex flex-1 items-center gap-5">
        <svg viewBox="0 0 100 180" className="h-52 w-auto shrink-0" role="img" aria-label={`Botella al ${Math.round(pct * 100)} %`}>
          <defs>
            <clipPath id="bottle">
              <path d="M32 30h36v10q16 8 16 26v94q0 12-12 12H28q-12 0-12-12V66q0-18 16-26z" />
            </clipPath>
          </defs>
          <rect x="36" y="14" width="28" height="16" rx="4" fill="var(--color-muted)" opacity=".5" />
          <g clipPath="url(#bottle)">
            <rect width="100" height="180" fill="var(--color-sunken)" />
            <g style={{ transform: `translateY(${y}px)`, transition: 'transform 900ms cubic-bezier(0.22,1,0.36,1)' }}>
              <g className="animate-wave">
                <path d="M0 8Q12.5 0 25 8T50 8T75 8T100 8T125 8T150 8T175 8T200 8V200H0Z" fill="#8AA5B3" />
              </g>
              <g className="animate-wave" style={{ animationDuration: '5s', animationDirection: 'reverse' }}>
                <path d="M0 12Q12.5 4 25 12T50 12T75 12T100 12T125 12T150 12T175 12T200 12V200H0Z" fill="#4F6470" opacity=".8" />
              </g>
            </g>
          </g>
          <path d="M32 30h36v10q16 8 16 26v94q0 12-12 12H28q-12 0-12-12V66q0-18 16-26z" fill="none" stroke="var(--color-line)" strokeWidth="2.5" />
          <path d="M26 80v60" stroke="#fff" strokeOpacity=".5" strokeWidth="4" strokeLinecap="round" />
        </svg>
        <div className="min-w-0 space-y-3">
          <p className="font-sans tracking-tight text-3xl font-semibold tabular-nums">
            {water.toLocaleString('es-ES')}
            <span className="text-base font-semibold text-muted"> / {settings.waterGoal.toLocaleString('es-ES')} ml</span>
          </p>
          <p className="text-muted">{Math.floor(water / 250)} vasos · faltan {Math.max(0, settings.waterGoal - water).toLocaleString('es-ES')} ml</p>
          <div className="flex gap-2">
            <button className="btn-primary" onClick={() => add(250)}><Plus size={18} aria-hidden /> 250 ml</button>
            <button className="icon-btn border border-line" onClick={() => add(-250)} aria-label="Quitar 250 ml" disabled={water === 0}><Minus size={18} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
