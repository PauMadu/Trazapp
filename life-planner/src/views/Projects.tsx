import { useState } from 'react';
import { Check, ChevronDown, Plus, Trash2, X } from 'lucide-react';
import { uid, usePersisted } from '../lib/store';
import { progress, STATUSES, type Project, type ProjectStatus } from '../lib/projects';
import { daysUntil } from '../lib/trips';
import { Bar } from '../components/ui';

export default function Projects() {
  const [projects, setProjects] = usePersisted<Project[]>('projects', []);
  const [filter, setFilter] = useState<'todos' | ProjectStatus>('todos');
  const [name, setName] = useState('');
  const shown = projects.filter((p) => filter === 'todos' || p.status === filter);
  const patch = (id: string, p: Partial<Project>) => setProjects(projects.map((x) => (x.id === id ? { ...x, ...p } : x)));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div role="group" aria-label="Filtrar por estado" className="flex flex-wrap gap-1">
          {[{ id: 'todos' as const, label: 'Todos' }, ...STATUSES].map((s) => {
            const n = s.id === 'todos' ? projects.length : projects.filter((p) => p.status === s.id).length;
            return (
              <button key={s.id} aria-pressed={filter === s.id} onClick={() => setFilter(s.id)}
                className={`min-h-10 rounded-full border px-4 text-sm font-medium transition-colors ${filter === s.id ? 'border-ink bg-ink text-canvas' : 'border-line text-muted hover:text-ink'}`}>
                {s.label} <span className="tabular-nums opacity-70">{n}</span>
              </button>
            );
          })}
        </div>
        <form className="flex w-full gap-2 sm:w-auto" onSubmit={(e) => {
          e.preventDefault();
          if (!name.trim()) return;
          setProjects([{ id: uid(), name: name.trim(), status: 'curso', milestones: [] }, ...projects]);
          setName('');
          setFilter('todos');
        }}>
          <label htmlFor="np" className="sr-only">Nombre del proyecto</label>
          <input id="np" className="field sm:w-64" placeholder="Nuevo proyecto" value={name} onChange={(e) => setName(e.target.value)} />
          <button className="btn-primary shrink-0"><Plus size={18} aria-hidden /> Crear</button>
        </form>
      </div>

      {shown.length === 0 && (
        <p className="card text-muted">{projects.length ? 'Ningún proyecto con este estado.' : 'Aún no hay proyectos. Crea el primero arriba.'}</p>
      )}
      <div className="grid grid-cols-1 items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {shown.map((p) => (
          <ProjectCard key={p.id} p={p} patch={(x) => patch(p.id, x)}
            onDelete={() => confirm(`¿Borrar el proyecto «${p.name}»?`) && setProjects(projects.filter((x) => x.id !== p.id))} />
        ))}
      </div>
    </div>
  );
}

function ProjectCard({ p, patch, onDelete }: { p: Project; patch: (x: Partial<Project>) => void; onDelete: () => void }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState('');
  const pct = progress(p);
  const left = p.deadline ? daysUntil(p.deadline) : null;
  const done = p.milestones.filter((m) => m.done).length;
  const setM = (milestones: Project['milestones']) => patch({ milestones });

  return (
    <article className="card lift flex flex-col gap-5">
      <div className="flex items-center justify-between gap-2">
        <label className="sr-only" htmlFor={`st-${p.id}`}>Estado</label>
        <select id={`st-${p.id}`} value={p.status} onChange={(e) => patch({ status: e.target.value as ProjectStatus })}
          className={`min-h-10 rounded-full border px-3 text-sm font-medium ${p.status === 'curso' ? 'border-accent text-accent-ink' : 'border-line text-muted'}`}>
          {STATUSES.map((s) => <option key={s.id} value={s.id}>{s.label}</option>)}
        </select>
        <button className="icon-btn" aria-label={`Borrar ${p.name}`} onClick={onDelete}><Trash2 size={18} /></button>
      </div>
      <label className="sr-only" htmlFor={`n-${p.id}`}>Nombre</label>
      <input id={`n-${p.id}`} value={p.name} onChange={(e) => patch({ name: e.target.value })}
        className="-mx-1 rounded-md bg-transparent px-1 font-display text-3xl leading-tight" />
      <div>
        <p className="mb-2 flex items-baseline justify-between text-sm text-muted">
          <span>Progreso</span><span className="text-xl font-light text-ink tabular-nums">{Math.round(pct * 100)} %</span>
        </p>
        <Bar value={pct} color="var(--color-accent)" label={`Progreso de ${p.name}`} />
      </div>
      <label className="flex items-center justify-between gap-3 text-sm text-muted">
        <span>Fecha límite{left !== null && p.status !== 'completado' && (
          <span className={`ml-2 tabular-nums ${left < 0 ? 'text-down' : 'text-ink'}`}>{left < 0 ? `vencido hace ${-left} d` : left === 0 ? 'hoy' : `faltan ${left} d`}</span>)}</span>
        <input type="date" className="field !w-auto text-sm" value={p.deadline ?? ''} onChange={(e) => patch({ deadline: e.target.value || undefined })} />
      </label>

      <div className="border-t border-line pt-3">
        <button className="flex min-h-11 w-full items-center justify-between text-sm font-medium" aria-expanded={open} onClick={() => setOpen(!open)}>
          Hitos <span className="flex items-center gap-2 text-muted tabular-nums">{done}/{p.milestones.length}<ChevronDown size={18} className={`transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden /></span>
        </button>
        {open && (
          <div className="animate-view-in">
            <ul>
              {p.milestones.map((m) => (
                <li key={m.id} className="flex items-center gap-1">
                  <button role="checkbox" aria-checked={m.done} aria-label={`Hecho: ${m.text}`} className="grid size-11 shrink-0 place-items-center"
                    onClick={() => setM(p.milestones.map((x) => (x.id === m.id ? { ...x, done: !x.done } : x)))}>
                    <span className={`grid size-5 place-items-center rounded-sm border ${m.done ? 'border-ink bg-ink text-canvas' : 'border-ink/40'}`}>{m.done && <Check size={14} />}</span>
                  </button>
                  <span className={`min-w-0 flex-1 break-words ${m.done ? 'text-muted line-through' : ''}`}>{m.text}</span>
                  <button className="icon-btn" aria-label={`Quitar ${m.text}`} onClick={() => setM(p.milestones.filter((x) => x.id !== m.id))}><X size={16} /></button>
                </li>
              ))}
            </ul>
            <form className="flex items-center gap-1" onSubmit={(e) => {
              e.preventDefault();
              if (!draft.trim()) return;
              setM([...p.milestones, { id: uid(), text: draft.trim(), done: false }]);
              setDraft('');
            }}>
              <span className="grid size-11 shrink-0 place-items-center text-muted"><Plus size={18} aria-hidden /></span>
              <input aria-label="Nuevo hito" placeholder="Añadir hito" className="min-h-11 min-w-0 flex-1 bg-transparent" value={draft} onChange={(e) => setDraft(e.target.value)} />
            </form>
          </div>
        )}
      </div>
    </article>
  );
}
