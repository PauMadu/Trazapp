import { ClipboardList, Clock, Package } from 'lucide-react';

export type TabId = 'fichar' | 'partes' | 'material';

const TABS: { id: TabId; label: string; Icon: typeof Clock }[] = [
  { id: 'fichar', label: 'Fichar', Icon: Clock },
  { id: 'partes', label: 'Mis Partes', Icon: ClipboardList },
  { id: 'material', label: 'Material', Icon: Package },
];

export function BottomNav({ active, onChange }: { active: TabId; onChange: (t: TabId) => void }) {
  return (
    <nav className="fixed inset-x-0 bottom-0 z-40 border-t border-slate-200 bg-white pb-safe" aria-label="Navegación principal">
      <div className="mx-auto grid max-w-lg grid-cols-3">
        {TABS.map(({ id, label, Icon }) => {
          const isActive = id === active;
          return (
            <button
              key={id}
              onClick={() => onChange(id)}
              aria-current={isActive ? 'page' : undefined}
              className={`relative flex h-[4.5rem] flex-col items-center justify-center gap-1 text-sm font-semibold transition-colors ${
                isActive ? 'text-brand-ink' : 'text-slate-500 active:bg-slate-50'
              }`}
            >
              {isActive && <span className="absolute inset-x-6 top-0 h-1 rounded-b-full bg-brand" />}
              <Icon className="size-7" strokeWidth={isActive ? 2.5 : 2} aria-hidden />
              {label}
            </button>
          );
        })}
      </div>
    </nav>
  );
}
