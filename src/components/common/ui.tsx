import { useEffect, type ReactNode } from 'react';
import { CircleExclamationPoint, LoaderCircle, Minus, Plus, RefreshCw, X } from 'lucide-react';
import type { WorkOrderStatus } from '../../types/database';

export function Spinner({ className = 'size-6' }: { className?: string }) {
  return <LoaderCircle className={`animate-spin ${className}`} aria-hidden />;
}

export function LoadingBlock({ label = 'Cargando…' }: { label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 py-16 text-slate-500" role="status">
      <Spinner />
      <span className="text-base">{label}</span>
    </div>
  );
}

export function ErrorBlock({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div className="flex flex-col items-center gap-4 rounded-2xl border border-red-200 bg-red-50 p-6 text-center" role="alert">
      <CircleExclamationPoint className="size-8 text-red-600" aria-hidden />
      <p className="text-base font-medium text-red-800">{message}</p>
      {onRetry && (
        <button onClick={onRetry} className="flex h-12 items-center gap-2 rounded-xl bg-red-700 px-5 font-semibold text-white active:bg-red-800">
          <RefreshCw className="size-5" aria-hidden /> Reintentar
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon, title, text }: { icon: ReactNode; title: string; text?: string }) {
  return (
    <div className="flex flex-col items-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 px-6 py-12 text-center">
      <div className="mb-1 text-slate-400">{icon}</div>
      <p className="text-lg font-semibold text-slate-700">{title}</p>
      {text && <p className="text-base text-slate-500">{text}</p>}
    </div>
  );
}

export function Card({ children, className = '' }: { children: ReactNode; className?: string }) {
  return <section className={`rounded-2xl bg-white p-4 shadow-sm ring-1 ring-slate-200 ${className}`}>{children}</section>;
}

export function SectionTitle({ children, action }: { children: ReactNode; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-2">
      <h2 className="text-sm font-bold tracking-wide text-slate-500 uppercase">{children}</h2>
      {action}
    </div>
  );
}

const ORDER_STATUS: Record<WorkOrderStatus, { label: string; cls: string }> = {
  pending: { label: 'Pendiente', cls: 'bg-slate-200 text-slate-800' },
  in_progress: { label: 'En curso', cls: 'bg-blue-100 text-blue-800' },
  completed: { label: 'Terminado', cls: 'bg-emerald-100 text-emerald-800' },
};

export function OrderStatusPill({ status }: { status: WorkOrderStatus }) {
  const s = ORDER_STATUS[status];
  return <span className={`inline-flex shrink-0 items-center rounded-full px-3 py-1 text-sm font-semibold ${s.cls}`}>{s.label}</span>;
}

/** Panel inferior modal (patrón nativo en móvil, alcanzable con el pulgar). */
export function Sheet({
  open, onClose, title, children,
}: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [open, onClose]);

  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex flex-col justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-slate-950/50" onClick={onClose} />
      <div className="animate-sheet-up relative mx-auto flex max-h-[88dvh] w-full max-w-lg flex-col rounded-t-3xl bg-white pb-safe shadow-2xl">
        <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-5 py-4">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-11 place-items-center rounded-full text-slate-500 active:bg-slate-100">
            <X className="size-6" />
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
      </div>
    </div>
  );
}

/** Confirmación para acciones irreversibles (finalizar jornada, cerrar parte). */
export function ConfirmSheet({
  open, title, message, confirmLabel, tone = 'brand', busy, onConfirm, onCancel,
}: {
  open: boolean; title: string; message: ReactNode; confirmLabel: string;
  tone?: 'brand' | 'danger'; busy?: boolean; onConfirm: () => void; onCancel: () => void;
}) {
  const toneCls = tone === 'danger' ? 'bg-red-700 text-white active:bg-red-800' : 'bg-brand text-brand-fg active:opacity-90';
  return (
    <Sheet open={open} onClose={onCancel} title={title}>
      <div className="text-lg text-slate-700">{message}</div>
      <div className="mt-6 grid gap-3">
        <button onClick={onConfirm} disabled={busy} className={`flex h-16 items-center justify-center gap-2 rounded-2xl text-lg font-bold disabled:opacity-60 ${toneCls}`}>
          {busy && <Spinner />} {confirmLabel}
        </button>
        <button onClick={onCancel} className="h-14 rounded-2xl bg-slate-100 text-lg font-semibold text-slate-700 active:bg-slate-200">
          Cancelar
        </button>
      </div>
    </Sheet>
  );
}

/** Botones − / + de 56 px alrededor de un campo numérico (cómodo con guantes). */
export function Stepper({ onMinus, onPlus, children }: { onMinus: () => void; onPlus: () => void; children: ReactNode }) {
  return (
    <div className="flex items-center gap-2">
      <button onClick={onMinus} aria-label="Restar" className="grid size-14 place-items-center rounded-xl bg-slate-100 active:bg-slate-200">
        <Minus className="size-6" />
      </button>
      {children}
      <button onClick={onPlus} aria-label="Sumar" className="grid size-14 place-items-center rounded-xl bg-slate-100 active:bg-slate-200">
        <Plus className="size-6" />
      </button>
    </div>
  );
}
