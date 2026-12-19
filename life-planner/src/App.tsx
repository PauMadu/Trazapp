import { lazy, Suspense, useEffect } from 'react';
import { Moon, Sun } from 'lucide-react';
import { SkyHeader } from './components/SkyHeader';
import { Dock, TABS, type TabId } from './components/Dock';
import { usePersisted } from './lib/store';
import Today from './views/Today';
import { Splash } from './components/Splash';
import { useSettings } from './lib/settings';
import { applyPlans } from './lib/money';
import type { Account } from './data/sample';

// Las vistas secundarias se cargan al abrirlas: la de Hoy pinta antes.
const Agenda = lazy(() => import('./views/Agenda'));
const Health = lazy(() => import('./views/Health'));
const Money = lazy(() => import('./views/Money'));
const Wishlist = lazy(() => import('./views/Wishlist'));
const Goals = lazy(() => import('./views/Goals'));
const Settings = lazy(() => import('./views/Settings'));

export default function App() {
  const [tab, setTab] = usePersisted<TabId>('tab', 'hoy');
  const [theme, setTheme] = usePersisted<'light' | 'dark'>('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [, setAccounts] = usePersisted<Account[]>('accounts', []);
  const [settings] = useSettings();
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#101012' : '#F9F8F6');
  }, [theme]);

  // Planes de inversión: el día 16 se suman al fondo y se restan de la cuenta de origen
  useEffect(() => {
    const run = () => setAccounts((a) => applyPlans(a));
    run();
    const onVisible = () => document.visibilityState === 'visible' && run();
    document.addEventListener('visibilitychange', onVisible);
    return () => document.removeEventListener('visibilitychange', onVisible);
  }, [setAccounts]);

  const current = TABS.find((t) => t.id === tab) ?? TABS[0];
  const view = {
    hoy: <Today />, agenda: <Agenda />, salud: <Health />, capital: <Money />,
    wishlist: <Wishlist />, metas: <Goals />, ajustes: <Settings theme={theme} toggleTheme={toggleTheme} />,
  }[current.id];

  return (
    <div className="mx-auto max-w-6xl px-3 pt-3 pb-28 sm:px-6 sm:pt-6">
      <Splash name={settings.name} />
      <SkyHeader>
        <button onClick={toggleTheme} aria-label={theme === 'dark' ? 'Cambiar a tema claro' : 'Cambiar a tema oscuro'}
          className="grid size-11 place-items-center rounded-full bg-black/15 text-current backdrop-blur transition-transform hover:scale-105 active:scale-95">
          {theme === 'dark' ? <Sun size={20} /> : <Moon size={20} />}
        </button>
      </SkyHeader>
      <main className="-mt-14 relative px-1 sm:px-3">
        <Suspense fallback={<div className="card text-muted">Cargando…</div>}>
          <div key={current.id} className="stagger">{view}</div>
        </Suspense>
      </main>
      <Dock tab={current.id} onChange={(t) => { setTab(t); scrollTo({ top: 0, behavior: 'smooth' }); }} />
    </div>
  );
}
