import { useEffect, useState } from 'react';
import { Header } from '../../components/layout/Header';
import { BottomNav, type TabId } from '../../components/layout/BottomNav';
import { ClockPage } from './ClockPage';
import { MyOrdersPage } from './MyOrdersPage';
import { StockPage } from './StockPage';

const TAB_IDS: TabId[] = ['fichar', 'partes', 'material'];
const tabFromHash = (): TabId => {
  const h = window.location.hash.slice(1) as TabId;
  return TAB_IDS.includes(h) ? h : 'fichar';
};

/** App móvil del operario: cabecera de marca + 3 pestañas con navegación inferior. */
export function EmployeeLayout() {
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

  return (
    <div className="min-h-dvh">
      <Header />
      <main className="mx-auto max-w-lg px-4 pt-4 pb-[calc(6rem+env(safe-area-inset-bottom))]">
        {tab === 'fichar' ? <ClockPage /> : tab === 'partes' ? <MyOrdersPage /> : <StockPage />}
      </main>
      <BottomNav active={tab} onChange={changeTab} />
    </div>
  );
}
