// Semáforo del día: solo aparece cuando el reloj ya ha subido datos de hoy.
import { HeartPulse } from 'lucide-react';
import { ADVICE, CALIBRATION_DAYS, readiness, type GarminData } from '../../lib/garmin';
import { usePersisted } from '../../lib/store';
import { CardTitle } from '../../components/ui';

const DOT = { go: 'var(--color-up)', easy: 'var(--color-accent)', rest: 'var(--color-down)' };

export function Readiness() {
  const [data] = usePersisted<GarminData>('garmin', {});
  const r = readiness(data);
  if (!r) return null;
  return (
    <section className="card">
      <CardTitle icon={<HeartPulse size={18} />} title="Cómo estás hoy" />
      <p className="flex items-center gap-3 font-display text-3xl leading-tight">
        <span className="size-4 shrink-0 rounded-full" style={{ background: DOT[r.level] }} aria-hidden />{ADVICE[r.level].title}
      </p>
      <p className="mt-1">{ADVICE[r.level].text}</p>
      <ul className="mt-3 space-y-1 text-sm text-muted">{r.reasons.map((x) => <li key={x}>{x}</li>)}</ul>
      <p className="mt-3 text-xs text-muted">
        {r.baselineDays < CALIBRATION_DAYS && `Aún aprendiendo lo normal en ti (${r.baselineDays} de ${CALIBRATION_DAYS} días): de momento pesa sobre todo el sueño. `}
        Orientativo, no es un consejo médico.
      </p>
    </section>
  );
}
