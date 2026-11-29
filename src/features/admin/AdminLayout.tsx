import { useEffect, useState } from 'react';
import { Activity, Boxes, ClipboardList, Clock3, LogOut, Menu, Settings, X } from 'lucide-react';
import { useApp, useSession } from '../../context/AppContext';
import { CompanyLogo } from '../../components/Header';
import { DemoSwitcher } from '../../components/DemoSwitcher';
import { AdminProvider } from './AdminContext';
import { DashboardPage } from './dashboard/DashboardPage';
import { TimesheetPage } from './timesheet/TimesheetPage';
import { OrdersPage } from './orders/OrdersPage';
import { InventoryPage } from './inventory/InventoryPage';
import { SettingsPage } from './settings/SettingsPage';

export type AdminSection = 'resumen' | 'horario' | 'partes' | 'inventario' | 'ajustes';

const NAV: { id: AdminSection; label: string; Icon: typeof Activity }[] = [
  { id: 'resumen', label: 'Resumen en vivo', Icon: Activity },
  { id: 'horario', label: 'Control horario', Icon: Clock3 },
  { id: 'partes', label: 'Partes de trabajo', Icon: ClipboardList },
  { id: 'inventario', label: 'Inventario', Icon: Boxes },
  { id: 'ajustes', label: 'Ajustes de empresa', Icon: Settings },
];

const fromHash = (): AdminSection => {
  const h = window.location.hash.slice(1) as AdminSection;
  return NAV.some((n) => n.id === h) ? h : 'resumen';
};

export function AdminLayout() {
  const [section, setSection] = useState<AdminSection>(fromHash);
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onHash = () => setSection(fromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const go = (s: AdminSection) => {
    history.replaceState(null, '', `#${s}`);
    setSection(s);
    setMenuOpen(false);
    window.scrollTo({ top: 0 });
  };

  return (
    <AdminProvider>
      <div className="min-h-dvh bg-slate-50">
        {/* Sidebar fija (escritorio) */}
        <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 border-r border-slate-200 bg-white lg:block">
          <SidebarContent active={section} onNavigate={go} />
        </aside>

        {/* Barra superior + menú lateral (móvil/tablet) */}
        <header className="sticky top-0 z-40 flex h-14 items-center gap-3 border-b border-slate-200 bg-white px-3 pt-safe lg:hidden">
          <button onClick={() => setMenuOpen(true)} aria-label="Abrir menú" className="grid size-10 place-items-center rounded-lg hover:bg-slate-100">
            <Menu className="size-6" />
          </button>
          <MobileBrand />
          <DemoSwitcher variant="icon" />
        </header>
        {menuOpen && (
          <div className="fixed inset-0 z-50 lg:hidden" role="dialog" aria-modal="true" aria-label="Menú">
            <div className="animate-fade-in absolute inset-0 bg-slate-950/40" onClick={() => setMenuOpen(false)} />
            <aside className="animate-fade-in relative h-full w-72 max-w-[85vw] bg-white shadow-xl">
              <button onClick={() => setMenuOpen(false)} aria-label="Cerrar menú" className="absolute top-3 right-3 grid size-9 place-items-center rounded-lg hover:bg-slate-100">
                <X className="size-5" />
              </button>
              <SidebarContent active={section} onNavigate={go} />
            </aside>
          </div>
        )}

        <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-8 lg:py-8">
          <div className="mx-auto max-w-7xl">
            {section === 'resumen' && <DashboardPage onNavigate={go} />}
            {section === 'horario' && <TimesheetPage />}
            {section === 'partes' && <OrdersPage />}
            {section === 'inventario' && <InventoryPage />}
            {section === 'ajustes' && <SettingsPage />}
          </div>
        </main>
      </div>
    </AdminProvider>
  );
}

function MobileBrand() {
  const { company } = useSession();
  return (
    <div className="flex min-w-0 flex-1 items-center gap-2">
      <CompanyLogo name={company.name} logoUrl={company.logo_url} size="size-8" />
      <span className="truncate font-semibold">{company.name}</span>
    </div>
  );
}

function SidebarContent({ active, onNavigate }: { active: AdminSection; onNavigate: (s: AdminSection) => void }) {
  const { service, signOut } = useApp();
  const { company, profile } = useSession();
  return (
    <div className="flex h-full flex-col pt-safe">
      <div className="flex items-center gap-3 px-5 py-5">
        <CompanyLogo name={company.name} logoUrl={company.logo_url} size="size-10" />
        <div className="min-w-0">
          <p className="line-clamp-2 font-bold leading-tight">{company.name}</p>
          <p className="text-xs text-slate-500">Panel de gestión</p>
        </div>
      </div>
      <nav className="flex-1 space-y-1 px-3" aria-label="Secciones">
        {NAV.map(({ id, label, Icon }) => {
          const on = id === active;
          return (
            <button
              key={id}
              onClick={() => onNavigate(id)}
              aria-current={on ? 'page' : undefined}
              className={`flex h-10 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium transition ${
                on ? 'bg-brand-soft text-brand-ink' : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <Icon className="size-5" aria-hidden strokeWidth={on ? 2.4 : 2} />
              {label}
            </button>
          );
        })}
      </nav>
      <div className="space-y-1 border-t border-slate-100 p-3 pb-safe">
        <div className="px-3 py-2">
          <p className="truncate text-sm font-semibold">{profile.full_name}</p>
          <p className="text-xs text-slate-500">Gerente</p>
        </div>
        {service.mode === 'demo' ? (
          <DemoSwitcher variant="sidebar" />
        ) : (
          <button onClick={() => void signOut()} className="flex h-9 w-full items-center gap-2 rounded-lg px-3 text-sm font-medium text-slate-500 hover:bg-slate-100 hover:text-slate-800">
            <LogOut className="size-4" aria-hidden /> Cerrar sesión
          </button>
        )}
      </div>
    </div>
  );
}
