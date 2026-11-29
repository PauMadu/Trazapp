import { ShieldCheck } from 'lucide-react';
import { Card } from '../../components/ui';
import { isDemoMode } from '../../services/dataService';

/** Pantalla temporal del gerente hasta construir el panel de administración. */
export function AdminPlaceholder() {
  return (
    <Card className="mt-2 text-center">
      <ShieldCheck className="mx-auto size-14 text-brand-ink" aria-hidden />
      <h1 className="mt-3 text-2xl font-extrabold">Panel del gerente</h1>
      <p className="mt-2 text-base text-slate-600">
        Fichajes del equipo, partes, stock y exportación a CSV/PDF estarán disponibles en el próximo módulo.
      </p>
      {isDemoMode && (
        <p className="mt-4 rounded-xl bg-slate-50 p-3 text-base text-slate-700">
          Usa el botón flotante para ver la app como trabajador.
        </p>
      )}
    </Card>
  );
}
