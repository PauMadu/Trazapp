import { ArrowUpRight, Check, FolderKanban, ListChecks, Plane } from 'lucide-react';
import { usePersisted } from '../../lib/store';
import { progress, type Project } from '../../lib/projects';
import { daysUntil, nextTrip, type Trip } from '../../lib/trips';
import { fromKey } from '../../lib/dates';
import { Bar, CardTitle } from '../../components/ui';
import type { TabId } from '../../components/TopBar';
import { useTasks } from './TasksPanel';

const fmtDay = (k: string) => fromKey(k).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' });

/** Bajo el plan semanal: proyectos activos, próximo viaje y prioridades de la semana. */
export function PlanSummary() {
  const [, setTab] = usePersisted<TabId>('tab', 'hoy'); // misma clave que App: cambia de pestaña
  const [projects] = usePersisted<Project[]>('projects', []);
  const [trips] = usePersisted<Trip[]>('trips', []);
  const [tasks, setTasks] = useTasks();
  const active = projects.filter((p) => p.status === 'curso');
  const trip = nextTrip(trips);
  const priorities = tasks.filter((t) => !t.done && t.group !== 'pendiente').slice(0, 5);
  const go = (t: TabId | 'agenda-panel') => (
    <button className="icon-btn" aria-label="Abrir" onClick={() => (t === 'agenda-panel' ? window.dispatchEvent(new Event('lp-open-agenda')) : (setTab(t), scrollTo({ top: 0 })))}><ArrowUpRight size={18} /></button>
  );

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
      <section className="card lift">
        <CardTitle icon={<FolderKanban size={18} />} title="Proyectos activos" extra={go('proyectos')} />
        {active.length === 0 && <p className="text-muted">Ningún proyecto en curso.</p>}
        <ul className="space-y-4">
          {active.slice(0, 3).map((p) => (
            <li key={p.id}>
              <p className="mb-1.5 flex justify-between gap-3"><span className="truncate">{p.name}</span><span className="text-sm text-muted tabular-nums">{Math.round(progress(p) * 100)} %</span></p>
              <Bar value={progress(p)} color="var(--color-wine)" label={`Progreso de ${p.name}`} />
            </li>
          ))}
        </ul>
      </section>

      <section className="card lift">
        <CardTitle icon={<Plane size={18} />} title="Próximo viaje" extra={go('viajar')} />
        {trip ? (
          <>
            <p className="font-display text-4xl leading-tight">{trip.destination}</p>
            <p className="mt-1 text-sm text-muted tabular-nums">{trip.tbd ? 'Fechas por decidir' : `${fmtDay(trip.start)} – ${fmtDay(trip.end)}`}</p>
            <p className="mt-4 text-2xl font-light tabular-nums">
              {trip.tbd ? `${trip.options?.length ?? 0} propuestas` : daysUntil(trip.start) > 0 ? <>Faltan {daysUntil(trip.start)} {daysUntil(trip.start) === 1 ? 'día' : 'días'}</> : daysUntil(trip.start) === 0 ? 'Es hoy' : 'En curso'}
            </p>
          </>
        ) : <p className="text-muted">Sin viajes a la vista.</p>}
      </section>

      <section className="card lift">
        <CardTitle icon={<ListChecks size={18} />} title="Prioridades" extra={go('agenda-panel')} />
        {priorities.length === 0 && <p className="text-muted">Nada urgente para hoy ni esta semana.</p>}
        <ul className="divide-y divide-line">
          {priorities.map((t) => (
            <li key={t.id}>
              <button className="flex min-h-11 w-full items-center gap-3 text-left" onClick={() => setTasks(tasks.map((x) => (x.id === t.id ? { ...x, done: true } : x)))}>
                <span className="grid size-5 shrink-0 place-items-center rounded-sm border border-ink/40 text-transparent transition-colors hover:text-ink"><Check size={14} aria-hidden /></span>
                <span className="min-w-0 flex-1 truncate">{t.text}</span>
                <span className="text-xs text-muted">{t.group === 'hoy' ? 'Hoy' : 'Semana'}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
