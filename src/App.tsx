import { useEffect, useState } from 'react';
import { useApp, useSession } from './context/AppContext';
import { Header } from './components/Header';
import { BottomNav, type TabId } from './components/BottomNav';
import { DemoSwitcher } from './components/DemoSwitcher';
import { LoadingBlock } from './components/ui';
import { LoginScreen } from './features/auth/LoginScreen';
import { ClockTab } from './features/clock/ClockTab';
import { OrdersTab } from './features/orders/OrdersTab';
import { InventoryTab } from './features/inventory/InventoryTab';
import { AdminPlaceholder } from './features/admin/AdminPlaceholder';

const TAB_IDS: TabId[] = ['fichar', 'partes', 'material'];
const tabFromHash = (): TabId => {
  const h = window.location.hash.slice(1) as TabId;
  return TAB_IDS.includes(h) ? h : 'fichar';
};

export default function App() {
  const { status, session } = useApp();

  if (status === 'loading') {
    return (
      <main className="grid min-h-dvh place-items-center">
        <LoadingBlock />
      </main>
    );
  }
  if (!session) return <LoginScreen />;

  return (
    <>
      {/* key: al cambiar de usuario (p. ej. en demo) se reinicia todo el estado de las pantallas */}
      <MainLayout key={session.profile.id} />
      <DemoSwitcher />
    </>
  );
}

function MainLayout() {
  const { profile } = useSession();
  const [tab, setTab] = useState<TabId>(tabFromHash);

  useEffect(() => {
    const onHash = () => setTab(tabFromHash());
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);

  const changeTab = (t: TabId) => {
    history.replaceState(null, '', `#${t}`);
    setTab(t);
    window.scrollTo({ top: 0 });
  };

  const isEmployee = profile.role === 'employee';

  return (
    <div className="min-h-dvh">
      <Header />
      <main className={`mx-auto max-w-lg px-4 pt-4 ${isEmployee ? 'pb-[calc(6rem+env(safe-area-inset-bottom))]' : 'pb-8'}`}>
        {!isEmployee ? (
          <AdminPlaceholder />
        ) : tab === 'fichar' ? (
          <ClockTab />
        ) : tab === 'partes' ? (
          <OrdersTab />
        ) : (
          <InventoryTab />
        )}
      </main>
      {isEmployee && <BottomNav active={tab} onChange={changeTab} />}
    </div>
  );
}
