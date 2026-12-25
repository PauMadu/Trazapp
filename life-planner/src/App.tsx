import { lazy, Suspense, useEffect, useState, type ComponentType } from 'react';
import { flushSync } from 'react-dom';
import { Moon } from 'lucide-react';
import { Masthead } from './components/Masthead';
import { TopBar, TABS, type TabId } from './components/TopBar';
import { TasksPanel } from './views/agenda/TasksPanel';
import { usePersisted } from './lib/store';
import Today from './views/Today';
import { Splash } from './components/Splash';
import { useSettings } from './lib/settings';
import { applyPlans } from './lib/money';
import { NightMode } from './components/NightMode';
import { dailySummary, speak } from './lib/summary';
import type { Account } from './data/sample';

// Las vistas secundarias se cargan al abrirlas: la de Hoy pinta antes.
// Las vistas secundarias se cargan al abrirlas: la de Hoy pinta antes. «preload» trae el código
// antes de la transición, para que no se deslice un «Cargando…».
function view<P extends object>(load: () => Promise<{ default: ComponentType<P> }>) {
  let ready: ComponentType<P> | undefined;
  const Lazy = lazy(load);
  function View(props: P) {
    const [Comp] = useState<ComponentType<P>>(() => ready ?? (Lazy as unknown as ComponentType<P>)); // fijo mientras esté montada
    return <Comp {...props} />;
  }
  return Object.assign(View, { preload: () => load().then((m) => { ready = m.default; }) });
}
const Agenda = view(() => import('./views/Agenda'));
const Health = view(() => import('./views/Health'));
const Money = view(() => import('./views/Money'));
const Wishlist = view(() => import('./views/Wishlist'));
const Goals = view(() => import('./views/Goals'));
const Settings = view(() => import('./views/Settings'));
const Projects = view(() => import('./views/Projects'));
const Travel = view(() => import('./views/Travel'));
const Assistant = lazy(() => import('./views/Assistant'));
const VIEWS: Partial<Record<TabId, { preload: () => Promise<void> }>> = {
  agenda: Agenda, salud: Health, capital: Money, proyectos: Projects, viajar: Travel, wishlist: Wishlist, metas: Goals, ajustes: Settings,
};

export default function App() {
  const [tab, setTab] = usePersisted<TabId>('tab', 'hoy');
  const [theme, setTheme] = usePersisted<'light' | 'dark'>('theme', matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const [, setAccounts] = usePersisted<Account[]>('accounts', []);
  const [settings] = useSettings();
  const [agendaOpen, setAgendaOpen] = useState(false);
  const [night, setNight] = useState(false);
  const [assistant, setAssistant] = useState<boolean | null>(null); // null = nunca abierto (no se carga)
  useEffect(() => {
    const open = () => setAgendaOpen(true);
    window.addEventListener('lp-open-agenda', open);
    return () => window.removeEventListener('lp-open-agenda', open);
  }, []);
  const toggleTheme = () => setTheme(theme === 'dark' ? 'light' : 'dark');

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.querySelector('meta[name=theme-color]')?.setAttribute('content', theme === 'dark' ? '#0E0E10' : '#F7F6F2');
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
  const content = {
    hoy: <Today />, agenda: <Agenda />, salud: <Health />, capital: <Money />,
    proyectos: <Projects />, viajar: <Travel />,
    wishlist: <Wishlist />, metas: <Goals />, ajustes: <Settings theme={theme} toggleTheme={toggleTheme} />,
  }[current.id];

  // Cambio de pestaña: el contenido se desliza hacia el lado de la pestaña elegida.
  const [slid, setSlid] = useState(false); // tras deslizar, sobra la entrada escalonada
  const goTo = async (t: TabId) => {
    if (t === current.id) return scrollTo({ top: 0, behavior: 'smooth' });
    await VIEWS[t]?.preload().catch(() => {}); // sin red: lo resolverá el propio lazy
    const animate = 'startViewTransition' in document && !matchMedia('(prefers-reduced-motion: reduce)').matches;
    const change = () => { flushSync(() => { setSlid(animate); setTab(t); }); scrollTo(0, 0); };
    if (!animate) return change();
    const index = (id: TabId) => TABS.findIndex((x) => x.id === id);
    document.documentElement.dataset.dir = index(t) > index(current.id) ? 'next' : 'prev';
    document.startViewTransition(change);
  };

  return (
    <>
      <Splash name={settings.name} />
      <TopBar tab={current.id} onChange={goTo} onOpenAgenda={() => setAgendaOpen(true)} onOpenAssistant={() => setAssistant(true)}
        themeButton={
          <button onClick={() => setNight(true)} aria-label="Modo noche"
            className="grid size-10 shrink-0 place-items-center rounded-full border border-line bg-surface text-ink transition-all duration-300 hover:border-ink/30 active:scale-95">
            <Moon size={18} />
          </button>} />
      {night && <NightMode onExit={() => { setNight(false); dailySummary(settings).then(speak, () => {}); }} />}
      <div className="vt-page mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        {current.id === 'hoy' ? <Masthead /> : (
          <h1 key={current.id} className={`${slid ? '' : 'animate-view-in '}px-1 pt-8 pb-6 text-[clamp(2.5rem,8vw,4.5rem)] leading-none sm:px-3 sm:pt-12 sm:pb-10`}>{current.label}</h1>
        )}
        <main className="px-1 pt-5 sm:px-3 sm:pt-6">
          <Suspense fallback={<div className="card text-muted">Cargando…</div>}>
            <div key={current.id} className={slid ? undefined : 'stagger'}>{content}</div>
          </Suspense>
        </main>
      </div>
      <TasksPanel open={agendaOpen} onClose={() => setAgendaOpen(false)} />
      {assistant !== null && <Suspense fallback={null}><Assistant open={assistant} onClose={() => setAssistant(false)} /></Suspense>}
    </>
  );
}
