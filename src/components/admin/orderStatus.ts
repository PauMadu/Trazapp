import type { WorkOrderStatus } from '../../types/database';

export const STATUS_META: Record<WorkOrderStatus, { label: string; badge: string; dot: string; column: string }> = {
  pending: { label: 'Pendiente', badge: 'bg-slate-100 text-slate-700', dot: 'bg-slate-400', column: 'bg-slate-100' },
  in_progress: { label: 'En curso', badge: 'bg-blue-50 text-blue-700', dot: 'bg-blue-500', column: 'bg-blue-50/60' },
  completed: { label: 'Completado', badge: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500', column: 'bg-emerald-50/60' },
};
