import { CalendarDays, Gem, HeartPulse, Home, Mountain, Settings, ShoppingBag } from 'lucide-react';

export const TABS = [
  { id: 'hoy', label: 'Hoy', icon: Home },
  { id: 'agenda', label: 'Agenda', icon: CalendarDays },
  { id: 'salud', label: 'Salud', icon: HeartPulse },
  { id: 'capital', label: 'Capital', icon: Gem },
  { id: 'wishlist', label: 'Wishlist', icon: ShoppingBag },
  { id: 'metas', label: 'Metas', icon: Mountain },
  { id: 'ajustes', label: 'Ajustes', icon: Settings },
] as const;
export type TabId = (typeof TABS)[number]['id'];

export function Dock({ tab, onChange }: { tab: TabId; onChange: (t: TabId) => void }) {
  return (
    <nav aria-label="Secciones" className="fixed inset-x-0 bottom-3 z-40 flex justify-center px-3 pb-[env(safe-area-inset-bottom)]">
      <ul className="flex max-w-full gap-1 overflow-x-auto rounded-2xl border border-line bg-surface/85 p-1.5 shadow-lg backdrop-blur-xl">
        {TABS.map(({ id, label, icon: Icon }) => {
          const active = id === tab;
          return (
            <li key={id}>
              <button
                onClick={() => onChange(id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-12 min-w-11 items-center justify-center gap-2 rounded-xl px-2.5 sm:px-3 text-sm font-semibold transition-all duration-300 ${
                  active ? 'bg-ink text-canvas' : 'text-muted hover:bg-sunken hover:text-ink'
                }`}
              >
                <Icon size={20} aria-label={label} />
                <span className={active ? 'hidden sm:inline' : 'hidden lg:inline'}>{label}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
