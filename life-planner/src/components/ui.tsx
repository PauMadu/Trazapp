import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDown, X } from 'lucide-react';

export function CardTitle({ icon, title, extra }: { icon: ReactNode; title: string; extra?: ReactNode }) {
  return (
    <div className="mb-5 flex min-w-0 flex-wrap items-center justify-between gap-x-3 gap-y-2">
      <h2 className="flex min-w-0 items-center gap-3 text-2xl">
        <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-accent-ink">{icon}</span>
        <span>{title}</span>
      </h2>
      {extra}
    </div>
  );
}

/** Contenido que se despliega y pliega con animación de altura (grid 0fr→1fr: sin medir nada). Oculto = no enfocable (inert). */
export function Collapse({ open, children }: { open: boolean; children: ReactNode }) {
  return (
    <div inert={!open} className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'}`}>
      <div className="min-h-0 overflow-hidden">{children}</div>
    </div>
  );
}

/** Tarjeta plegable: solo se ve el título (y un resumen opcional) hasta que se pulsa. */
export function Fold({ icon, title, summary, defaultOpen = false, className = '', children }: { icon: ReactNode; title: string; summary?: ReactNode; defaultOpen?: boolean; className?: string; children: ReactNode }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={`card ${className}`}>
      <button aria-expanded={open} onClick={() => setOpen(!open)} className="flex w-full min-w-0 items-center justify-between gap-3 text-left">
        <span className="flex min-w-0 items-center gap-3 font-display text-2xl">
          <span className="grid size-9 shrink-0 place-items-center rounded-md bg-primary-soft text-accent-ink">{icon}</span>
          <span>{title}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3 text-sm text-muted tabular-nums">
          {summary}
          <ChevronDown size={20} aria-hidden className={`transition-transform duration-300 motion-reduce:transition-none ${open ? 'rotate-180' : ''}`} />
        </span>
      </button>
      <Collapse open={open}><div className="pt-5">{children}</div></Collapse>
    </section>
  );
}

/** Panel lateral que entra desde la derecha (pantalla completa en móvil). <dialog> nativo: foco atrapado y Esc para cerrar. */
export function SlideOver({ open, onClose, title, subtitle, closeLabel = 'Volver al calendario', children }: { open: boolean; onClose: () => void; title: string; subtitle?: string; closeLabel?: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog ref={ref} onClose={onClose} onClick={(e) => e.target === ref.current && onClose()}
      className="slide-over m-0 ml-auto h-dvh max-h-none w-[min(100vw,38rem)] max-w-none flex-col border-l border-line bg-canvas p-0 text-ink backdrop:bg-black/30 backdrop:backdrop-blur-sm open:flex">
      {open && (
        <>
          <header className="flex items-start justify-between gap-4 border-b border-line px-6 pt-6 pb-5 sm:px-10 sm:pt-8">
            <div>
              <h2 className="text-5xl leading-none">{title}</h2>
              {subtitle && <p className="mt-2 text-sm text-muted tabular-nums">{subtitle}</p>}
            </div>
            <button className="btn-ghost shrink-0 max-sm:size-11 max-sm:!px-0" aria-label={closeLabel} onClick={onClose}><X size={18} aria-hidden /> <span className="max-sm:hidden">{closeLabel}</span></button>
          </header>
          <div className="flex-1 overflow-y-auto px-6 py-8 sm:px-10">{children}</div>
        </>
      )}
    </dialog>
  );
}

/** true en cuanto el elemento entra en pantalla: anillos y barras arrancan en 0 y se llenan al verse. */
export function useSeen<T extends Element>() {
  const ref = useRef<T>(null);
  const [seen, setSeen] = useState(false);
  useEffect(() => {
    const io = new IntersectionObserver(([e]) => {
      if (e.isIntersecting) { setSeen(true); io.disconnect(); }
    });
    io.observe(ref.current!);
    return () => io.disconnect();
  }, []);
  return [ref, seen] as const;
}

export function Bar({ value, color = 'var(--color-primary)', label }: { value: number; color?: string; label: string }) {
  const pct = Math.max(0, Math.min(1, value)) * 100;
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className="h-2.5 overflow-hidden rounded-full bg-sunken" role="progressbar" aria-label={label} aria-valuenow={Math.round(pct)} aria-valuemin={0} aria-valuemax={100}>
      <div className="h-full rounded-full transition-[width] duration-1000 ease-out" style={{ width: `${seen ? pct : 0}%`, background: color }} />
    </div>
  );
}

/** Anillo de progreso SVG. */
export function Ring({ value, size = 64, stroke = 7, color = 'var(--color-primary)', children }: {
  value: number; size?: number; stroke?: number; color?: string; children?: ReactNode;
}) {
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const [ref, seen] = useSeen<HTMLDivElement>();
  return (
    <div ref={ref} className="relative grid shrink-0 place-items-center" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--color-sunken)" strokeWidth={stroke} />
        <circle
          cx={size / 2} cy={size / 2} r={r} fill="none" stroke={color} strokeWidth={stroke} strokeLinecap="round" opacity={value > 0 ? 1 : 0}
          strokeDasharray={c} strokeDashoffset={c * (1 - (seen ? Math.max(0, Math.min(1, value)) : 0))}
          className="transition-[stroke-dashoffset] duration-1000 ease-out"
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}

/** Modal con <dialog> nativo: trae foco atrapado y cierre con Esc. */
export function Modal({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current!;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);
  return (
    <dialog
      ref={ref}
      onClose={onClose}
      onClick={(e) => e.target === ref.current && onClose()}
      className="m-auto w-[min(92vw,30rem)] rounded-xl border border-line bg-surface p-0 text-ink shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {open && (
        <div className="animate-view-in p-6">
          <div className="mb-5 flex items-center justify-between gap-3">
            <h2 className="text-3xl">{title}</h2>
            <button className="icon-btn -mr-2" onClick={onClose} aria-label="Cerrar"><X size={20} /></button>
          </div>
          {children}
        </div>
      )}
    </dialog>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label }: {
  value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string;
}) {
  return (
    <div role="tablist" aria-label={label} className="inline-flex rounded-full border border-line bg-sunken p-1">
      {options.map((o) => (
        <button
          key={o.value} role="tab" aria-selected={o.value === value} onClick={() => onChange(o.value)}
          className={`min-h-10 rounded-full px-4 text-sm font-semibold transition-all ${o.value === value ? 'bg-surface text-ink shadow-sm' : 'text-muted hover:text-ink'}`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

/** Texto blanco u oscuro según la luminancia del fondo (para lomos de libros, etiquetas de color…). */
export function textOn(hex: string) {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) => {
    const s = v / 255;
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.18 ? '#111111' : '#FFFFFF';
}
