import { lazy, Suspense } from 'react';
import { useApp } from './context/AppContext';
import { DemoSwitcher } from './components/demo/DemoSwitcher';
import { LoadingBlock } from './components/common/ui';
import { LoginPage } from './pages/LoginPage';
import { EmployeeLayout } from './pages/employee/EmployeeLayout';

// El panel de gerente se descarga solo si entra un admin: los operarios no lo cargan en el móvil.
const AdminLayout = lazy(() => import('./pages/admin/AdminLayout').then((m) => ({ default: m.AdminLayout })));

const FullScreenLoader = () => (
  <main className="grid min-h-dvh place-items-center">
    <LoadingBlock />
  </main>
);

/** Enrutado por rol: sin sesión → login; admin → panel; empleado → app móvil. */
export default function App() {
  const { status, session } = useApp();

  if (status === 'loading') return <FullScreenLoader />;
  if (!session) return <LoginPage />;

  return (
    <>
      {/* key: al cambiar de usuario (p. ej. en demo) se reinicia el estado de todas las pantallas */}
      {session.profile.role === 'admin' ? (
        <Suspense fallback={<FullScreenLoader />}>
          <AdminLayout key={session.profile.id} />
        </Suspense>
      ) : (
        <EmployeeLayout key={session.profile.id} />
      )}
      {/* Solo se pinta en modo demo */}
      <DemoSwitcher />
    </>
  );
}
