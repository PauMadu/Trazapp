import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { loadDataService, type DataService } from '../services/dataService';
import { applyBrand } from '../lib/brand';
import { errorMessage } from '../lib/errors';
import type { SessionData } from '../types/database';

type Status = 'loading' | 'signedOut' | 'ready' | 'error';

interface AppContextValue {
  service: DataService;
  session: SessionData | null;
  status: Status;
  error: string | null;
  reloadSession: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const [dataService, setDataService] = useState<DataService | null>(null);
  const [session, setSession] = useState<SessionData | null>(null);
  const [status, setStatus] = useState<Status>('loading');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    loadDataService().then(setDataService, (e) => {
      setError(errorMessage(e));
      setStatus('error');
    });
  }, []);

  const reloadSession = useCallback(async () => {
    if (!dataService) return;
    try {
      const s = await dataService.getSession();
      setSession(s);
      setError(null);
      setStatus(s ? 'ready' : 'signedOut');
    } catch (e) {
      setSession(null);
      setError(errorMessage(e));
      setStatus('signedOut');
    }
  }, [dataService]);

  useEffect(() => {
    if (!dataService) return;
    void reloadSession();
    return dataService.onAuthChange(() => void reloadSession());
  }, [dataService, reloadSession]);

  // Marca blanca: color, título de pestaña y theme-color del navegador.
  useEffect(() => {
    applyBrand(session?.company.primary_color, session?.company.name ?? 'Trazapp');
  }, [session?.company.primary_color, session?.company.name]);

  const signOut = useCallback(async () => {
    await dataService?.signOut();
    await reloadSession();
  }, [dataService, reloadSession]);

  if (!dataService) {
    return status === 'error' ? (
      <p role="alert" className="p-6 text-center text-lg text-red-700">
        No se pudo cargar la aplicación. Revisa la conexión y recarga la página.
      </p>
    ) : null;
  }

  return (
    <AppContext.Provider value={{ service: dataService, session, status, error, reloadSession, signOut }}>
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp debe usarse dentro de <AppProvider>');
  return ctx;
}

/** Atajo para pantallas que solo se muestran con sesión iniciada. */
export function useSession(): SessionData {
  const { session } = useApp();
  if (!session) throw new Error('Sin sesión');
  return session;
}
