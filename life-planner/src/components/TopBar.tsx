import { useEffect, type ReactNode } from 'react';
import { CalendarDays, FolderKanban, Gem, HeartPulse, Home, ListTodo, Mountain, Plane, Settings, ShoppingBag, Sparkles } from 'lucide-react';
import panelVida from '../assets/panel-vida.png';
import { pendingCount } from '../lib/tasks';
import { useTasks } from '../views/agenda/TasksPanel';

export const TABS = [
  { id: 'hoy', label: 'Hoy', icon: Home },
  { id: 'agenda', label: 'Plan', icon: CalendarDays },
  { id: 'salud', label: 'Salud', icon: HeartPulse },
  { id: 'capital', label: 'Capital', icon: Gem },
  { id: 'proyectos', label: 'Proyectos', icon: FolderKanban },
  { id: 'viajar', label: 'Viajar', icon: Plane },
  { id: 'wishlist', label: 'Wishlist', icon: ShoppingBag },
  { id: 'metas', label: 'Metas', icon: Mountain },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
] as const;
export type TabId = (typeof TABS)[number]['id'];

/** Monograma: dos lentes entrelazadas. Hereda el color del texto y escala sin pixelarse. */
export const Logo = ({ size = 28 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <circle cx="12" cy="16" r="8" /><circle cx="20" cy="16" r="8" />
  </svg>
);

/** Barra superior fija a todo lo ancho: marca, botón de la Agenda, tema y pestañas en píldora. */
export function TopBar({ tab, onChange, onOpenAgenda, onOpenAssistant, themeButton }: {
  tab: TabId; onChange: (t: TabId) => void; onOpenAgenda: () => void; onOpenAssistant: () => void; themeButton: ReactNode;
}) {
  const [tasks] = useTasks();
  const pending = pendingCount(tasks);

  // En móvil las pestañas se desplazan: la activa se trae a la vista
  useEffect(() => {
    document.querySelector('[data-tabbar] [aria-current=page]')?.scrollIntoView({ inline: 'center', block: 'nearest' });
  }, [tab]);

  return (
    <header className="vt-topbar sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="flex items-center gap-2 pt-3 pb-2 sm:gap-3">
          <button onClick={() => onChange('hoy')} className="flex items-center gap-2.5 font-display text-2xl leading-none whitespace-nowrap sm:text-3xl" aria-label="Life Planner, ir a Hoy">
            <Logo /> <span className="max-[430px]:sr-only">Life Planner</span>
          </button>
          <a href="https://panel-de-vida-myp.web.app/#inicio" target="_blank" rel="noopener noreferrer" title="Panel de Vida" aria-label="Abrir Panel de Vida"
            className="ml-auto grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:border-wine hover:text-wine active:scale-95">
            <img src={panelVida} alt="" width={28} height={28} className="size-7 dark:invert" />
          </a>
          <button className="relative grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:border-wine hover:text-wine active:scale-95"
            onClick={onOpenAgenda} aria-label={`Abrir Agenda${pending ? `, ${pending} pendientes` : ''}`}>
            <ListTodo size={18} aria-hidden />
            {pending > 0 && (
              <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-wine px-1 text-xs font-semibold text-white tabular-nums" aria-hidden>{pending}</span>
            )}
          </button>
          <button onClick={onOpenAssistant} aria-label="Abrir Asistente" title="Asistente"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:border-wine hover:text-wine active:scale-95">
            <Sparkles size={18} aria-hidden />
          </button>
          {themeButton}
        </div>
        <nav aria-label="Secciones" data-tabbar className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-3 [scrollbar-width:none] md:justify-center">
          {TABS.map(({ id, label, icon: Icon }) => {
            const active = id === tab;
            return (
              <button key={id} onClick={() => onChange(id)} aria-current={active ? 'page' : undefined}
                className={`flex min-h-10 shrink-0 items-center gap-1.5 rounded-full px-3.5 text-sm font-medium transition-colors duration-200 ${active ? 'bg-wine text-white' : 'text-muted hover:bg-sunken hover:text-ink'}`}>
                <Icon size={16} aria-hidden /> {label}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
