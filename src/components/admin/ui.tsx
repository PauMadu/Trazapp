// Kit de UI del panel de administración: densidad de escritorio (SaaS B2B),
// responsive hasta móvil. La app del empleado usa components/ui.tsx (botones XL).
import { useEffect, useRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { Spinner } from '../common/ui';

// --- Botón -------------------------------------------------------------------------

type Variant = 'primary' | 'secondary' | 'danger' | 'ghost';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-brand text-brand-fg hover:opacity-90 shadow-sm',
  secondary: 'bg-white text-slate-800 ring-1 ring-slate-300 hover:bg-slate-50 shadow-sm',
  danger: 'bg-red-600 text-white hover:bg-red-700 shadow-sm',
  ghost: 'text-slate-600 hover:bg-slate-100',
};

export function Button({
  variant = 'secondary', size = 'md', icon, loading, children, className = '', ...rest
}: ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant; size?: 'sm' | 'md'; icon?: ReactNode; loading?: boolean;
}) {
  const sz = size === 'sm' ? 'h-9 px-3 text-sm gap-1.5' : 'h-10 px-4 text-sm gap-2';
  return (
    <button
      {...rest}
      disabled={rest.disabled || loading}
      className={`inline-flex shrink-0 items-center justify-center rounded-lg font-semibold whitespace-nowrap transition-all duration-200 enabled:hover:-translate-y-0.5 disabled:opacity-50 motion-reduce:transition-none motion-reduce:hover:translate-y-0 ${sz} ${VARIANTS[variant]} ${className}`}
    >
      {loading ? <Spinner className="size-4" /> : icon}
      {children}
    </button>
  );
}

// --- Formularios ---------------------------------------------------------------------

/** Campo sin ancho: combínalo con w-24, w-40, w-auto… */
export const inputBase =
  'h-10 rounded-lg border border-slate-300 bg-white px-3 text-sm text-slate-900 shadow-sm placeholder:text-slate-400 focus:border-brand focus:outline-2 focus:outline-brand/30';
export const inputCls = `${inputBase} w-full`;

export function Field({
  label, hint, error, children, className = '',
}: { label: string; hint?: string; error?: string | null; children: ReactNode; className?: string }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1 block text-sm font-medium text-slate-700">{label}</span>
      {children}
      {error ? (
        <span className="mt-1 block text-sm font-medium text-red-600">{error}</span>
      ) : (
        hint && <span className="mt-1 block text-sm text-slate-500">{hint}</span>
      )}
    </label>
  );
}

// --- Contenedores ------------------------------------------------------------------------

export function Panel({ title, actions, children, className = '', bodyClass = 'p-4' }: {
  title?: ReactNode; actions?: ReactNode; children: ReactNode; className?: string; bodyClass?: string;
}) {
  return (
    <section className={`rounded-xl bg-white shadow-sm border border-line ${className}`}>
      {(title || actions) && (
        <header className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-3">
          {typeof title === 'string' ? <h2 className="font-semibold text-slate-900">{title}</h2> : title}
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </header>
      )}
      {/* tabIndex: una tabla que se desplaza en horizontal debe poder moverse con el teclado */}
      <div className={bodyClass} tabIndex={bodyClass.includes('overflow') ? 0 : undefined}>{children}</div>
    </section>
  );
}

export function PageHeader({ title, description, actions }: { title: string; description?: string; actions?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
        {description && <p className="mt-1 text-sm text-slate-500">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type Tone = 'brand' | 'green' | 'red' | 'amber' | 'slate';
const TONES: Record<Tone, string> = {
  brand: 'bg-brand-soft text-brand-ink',
  green: 'bg-emerald-50 text-emerald-700',
  red: 'bg-red-50 text-red-700',
  amber: 'bg-amber-50 text-amber-700',
  slate: 'bg-slate-100 text-slate-600',
};

export function KpiCard({
  label, value, sub, icon, tone = 'brand', onClick,
}: { label: string; value: ReactNode; sub?: ReactNode; icon: ReactNode; tone?: Tone; onClick?: () => void }) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag
      onClick={onClick}
      className={`flex items-start gap-4 rounded-xl bg-white p-4 text-left shadow-sm border border-line ${onClick ? 'transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-300 hover:shadow-sm motion-reduce:transition-none motion-reduce:hover:translate-y-0' : ''}`}
    >
      <span className={`grid size-11 shrink-0 place-items-center rounded-lg ${TONES[tone]}`}>{icon}</span>
      <span className="min-w-0">
        <span className="block text-sm font-medium text-slate-500">{label}</span>
        <span className="tabular mt-0.5 block text-2xl font-bold text-slate-900">{value}</span>
        {sub && <span className="mt-0.5 block text-sm text-slate-500">{sub}</span>}
      </span>
    </Tag>
  );
}

export function Badge({ tone = 'slate', children }: { tone?: Tone; children: ReactNode }) {
  return <span className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-sm font-semibold ${TONES[tone]}`}>{children}</span>;
}

const AVATAR_COLORS = ['bg-sky-700', 'bg-violet-700', 'bg-emerald-700', 'bg-rose-700', 'bg-amber-700', 'bg-teal-700', 'bg-indigo-700']; // tono 700: iniciales blancas ≥ 5:1

export function Avatar({ name, size = 'size-9' }: { name: string; size?: string }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const ini = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]!.toUpperCase()).join('');
  return (
    <span aria-hidden className={`${size} grid shrink-0 place-items-center rounded-full text-sm font-bold text-white ${AVATAR_COLORS[hash % AVATAR_COLORS.length]}`}>
      {ini}
    </span>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 px-6 py-12 text-center">
      <span className="text-slate-300">{icon}</span>
      <p className="font-semibold text-slate-700">{title}</p>
      {text && <p className="max-w-sm text-sm text-slate-500">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

// --- Modales -------------------------------------------------------------------------------

/** Pila de modales abiertos: Escape solo cierra el que está encima. */
const modalStack: symbol[] = [];

function useModal(open: boolean, onClose: () => void) {
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const id = Symbol('modal');
    modalStack.push(id);
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && modalStack[modalStack.length - 1] === id) onCloseRef.current();
    };
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      modalStack.splice(modalStack.indexOf(id), 1);
      document.body.style.overflow = prev;
    };
  }, [open]);
}

/** Modal centrado en escritorio, panel inferior en móvil. */
export function Dialog({
  open, onClose, title, description, children, footer, size = 'md',
}: {
  open: boolean; onClose: () => void; title: string; description?: string;
  children: ReactNode; footer?: ReactNode; size?: 'md' | 'lg' | 'xl';
}) {
  useModal(open, onClose);
  if (!open) return null;
  const w = { md: 'sm:max-w-lg', lg: 'sm:max-w-2xl', xl: 'sm:max-w-4xl' }[size];
  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-slate-950/50" onClick={onClose} />
      <div className={`animate-sheet-up sm:animate-fade-in relative flex max-h-[92dvh] w-full flex-col rounded-t-2xl bg-white shadow-2xl sm:rounded-2xl ${w}`}>
        <header className="flex items-start justify-between gap-4 border-b border-slate-100 px-5 py-4">
          <div>
            <h2 className="text-lg font-semibold">{title}</h2>
            {description && <p className="mt-0.5 text-sm text-slate-500">{description}</p>}
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-9 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </header>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-100 px-5 py-3 pb-safe">{footer}</footer>}
      </div>
    </div>
  );
}

/** Panel lateral derecho para ver el detalle sin perder la lista de fondo. */
export function Drawer({
  open, onClose, title, subtitle, children, footer,
}: { open: boolean; onClose: () => void; title: string; subtitle?: ReactNode; children: ReactNode; footer?: ReactNode }) {
  useModal(open, onClose);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[55] flex justify-end" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-slate-950/40" onClick={onClose} />
      <aside className="animate-fade-in relative flex h-full w-full flex-col bg-slate-50 shadow-2xl sm:max-w-xl">
        <header className="flex items-start justify-between gap-4 border-b border-slate-200 bg-white px-5 py-4 pt-[calc(1rem+env(safe-area-inset-top))]">
          <div className="min-w-0">
            <h2 className="text-lg leading-snug font-semibold">{title}</h2>
            {subtitle && <div className="mt-1">{subtitle}</div>}
          </div>
          <button onClick={onClose} aria-label="Cerrar" className="-mr-2 grid size-9 shrink-0 place-items-center rounded-lg text-slate-500 hover:bg-slate-100">
            <X className="size-5" />
          </button>
        </header>
        <div className="flex-1 overflow-y-auto p-5">{children}</div>
        {footer && <footer className="flex flex-wrap justify-end gap-2 border-t border-slate-200 bg-white px-5 py-3 pb-safe">{footer}</footer>}
      </aside>
    </div>
  );
}

export function ConfirmDialog({
  open, title, message, confirmLabel, busy, onConfirm, onClose,
}: { open: boolean; title: string; message: ReactNode; confirmLabel: string; busy?: boolean; onConfirm: () => void; onClose: () => void }) {
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={title}
      footer={
        <>
          <Button onClick={onClose}>Cancelar</Button>
          <Button variant="danger" loading={busy} onClick={onConfirm}>{confirmLabel}</Button>
        </>
      }
    >
      <div className="text-sm text-slate-600">{message}</div>
    </Dialog>
  );
}

// --- Tablas ------------------------------------------------------------------------------------

export const th = 'px-4 py-2.5 text-left text-sm font-semibold tracking-wide text-slate-500 uppercase whitespace-nowrap';
export const td = 'px-4 py-3 text-sm text-slate-700 align-middle';
