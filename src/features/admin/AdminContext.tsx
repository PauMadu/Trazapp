import { createContext, useContext, type ReactNode } from 'react';
import { useApp } from '../../context/AppContext';
import { useResource } from '../../lib/hooks';
import type { TeamMember } from '../../lib/types';

interface AdminContextValue {
  team: TeamMember[];
  activeEmployees: TeamMember[];
  nameOf: (id: string | null) => string;
  reloadTeam: () => Promise<void>;
}

const AdminContext = createContext<AdminContextValue | null>(null);

/** Datos compartidos por todas las secciones del panel (equipo). */
export function AdminProvider({ children }: { children: ReactNode }) {
  const { service } = useApp();
  const { data, reload } = useResource(() => service.listTeam(), [service]);
  const team = data ?? [];
  const names = new Map(team.map((m) => [m.id, m.full_name]));
  return (
    <AdminContext.Provider
      value={{
        team,
        activeEmployees: team.filter((m) => m.active),
        nameOf: (id) => (id ? (names.get(id) ?? '—') : 'Sin asignar'),
        reloadTeam: reload,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin fuera de <AdminProvider>');
  return ctx;
}
