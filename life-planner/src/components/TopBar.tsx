import { useEffect, useState, type ReactNode } from 'react';
import { CalendarDays, FolderKanban, Gem, HeartPulse, Home, ListTodo, Mountain, NotebookPen, Plane, Settings, ShoppingBag } from 'lucide-react';
import { uid } from '../lib/store';
import { pendingCount } from '../lib/tasks';
import { useTasks } from '../views/agenda/TasksPanel';

export const TABS = [
  { id: 'hoy', label: 'Hoy', icon: Home },
  { id: 'agenda', label: 'Plan', icon: CalendarDays },
  { id: 'notas', label: 'Agenda', icon: NotebookPen },
  { id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
  { id: 'viajar', label: 'Viajar', icon: Plane },
  { id: 'salud', label: 'Salud', icon: HeartPulse },
  { id: 'capital', label: 'Capital', icon: Gem },
  { id: 'wishlist', label: 'Wishlist', icon: ShoppingBag },
  { id: 'metas', label: 'Metas', icon: Mountain },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
] as const;
export type TabId = (typeof TABS)[number]['id'];

/** Barra superior fija a todo lo ancho: marca, captura rápida, «Abrir Agenda», tema y pestañas en píldora. */
export function TopBar({ tab, onChange, onOpenAgenda, themeButton }: {
  tab: TabId; onChange: (t: TabId) => void; onOpenAgenda: () => void; themeButton: ReactNode;
}) {
  const [tasks, setTasks] = useTasks();
  const [idea, setIdea] = useState('');
  const [saved, setSaved] = useState(false);
  const pending = pendingCount(tasks);

  // En móvil las pestañas se desplazan: la activa se trae a la vista
  useEffect(() => {
    document.querySelector('[data-tabbar] [aria-current=page]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [tab]);

  return (
    <header className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-3 pt-3 pb-2">
          <button onClick={() => onChange('hoy')} className="font-display text-2xl leading-none whitespace-nowrap sm:text-3xl">Life Planner</button>
          <form className="ml-auto hidden min-w-0 flex-1 justify-end md:flex" onSubmit={(e) => {
            e.preventDefault();
            if (!idea.trim()) return;
            setTasks([...tasks, { id: uid(), text: idea.trim(), done: false, group: 'pendiente' }]);
            setIdea('');
            setSaved(true);
            setTimeout(() => setSaved(false), 1800);
          }}>
            <label htmlFor="idea" className="sr-only">Anota una idea rápida</label>
            <input id="idea" value={idea} onChange={(e) => setIdea(e.target.value)}
              placeholder={saved ? 'Guardada en Agenda · Pendiente' : 'Anota una idea rápida…'}
              className="field !min-h-10 w-full max-w-xs rounded-full !px-4 text-sm" />
          </form>
          <button className="btn-primary ml-auto min-h-10 px-3 text-sm md:ml-0" onClick={onOpenAgenda} aria-label={`Abrir Agenda${pending ? `, ${pending} pendientes` : ''}`}>
            <ListTodo size={16} aria-hidden /><span className="max-sm:hidden">Abrir Agenda</span>
            {pending > 0 && <span className="rounded-full bg-primary-fg/20 px-2 text-xs tabular-nums" aria-hidden>{pending}</span>}
          </button>
          {themeButton}
        </div>
        <nav aria-label="Secciones" data-tabbar className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-3 [scrollbar-width:none] md:justify-center">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = id === tab;
            return (
              <button key={id} onClick={() => onChange(id)} aria-current={active ? 'page' : undefined}
                className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors duration-200 ${active ? 'bg-ink text-canvas' : 'text-muted hover:bg-sunken hover:text-ink'}`}>
                <Icon size={16} aria-hidden /> {label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
