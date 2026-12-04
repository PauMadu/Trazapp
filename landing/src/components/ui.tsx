import type { MouseEvent, ReactNode } from 'react';
import { m, useMotionValue, useReducedMotion, useSpring } from 'framer-motion';
import { MessageCircle } from 'lucide-react';
import { wa } from '../lib/whatsapp';
import { reveal } from '../lib/motion';

export const inner = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
export const h2 = 'text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.08] font-extrabold';

export function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`font-display text-[1.375rem] font-extrabold tracking-[-0.03em] ${light ? 'text-white' : 'text-ink'}`}>
      Trazapp<span className="text-accent">.</span>
    </span>
  );
}

type Variant = 'primary' | 'secondary' | 'light';
const VARIANTS: Record<Variant, string> = {
  primary: 'bg-primary text-white shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_8px_20px_-8px_rgb(4_120_87/0.6)] hover:bg-primary-hover',
  secondary: 'card text-ink hover:border-zinc-300',
  light: 'bg-white text-forest hover:bg-brand-soft',
};

/** Botón-enlace con atracción magnética sutil y escala táctil. Esquinas rounded-lg (nunca píldora). */
export function ActionLink({
  href, external, variant = 'primary', className = '', children,
}: { href: string; external?: boolean; variant?: Variant; className?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.12);
    y.set((e.clientY - r.top - r.height / 2) * 0.2);
  };
  return (
    <m.a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onMouseMove={onMove}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      style={{ x, y }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 text-center font-semibold transition-colors ${VARIANTS[variant]} ${className}`}
    >
      {children}
    </m.a>
  );
}

export function WhatsAppButton({
  text, variant = 'primary', className = '', children,
}: { text: string; variant?: Variant; className?: string; children: ReactNode }) {
  return (
    <ActionLink href={wa(text)} external variant={variant} className={className}>
      <MessageCircle className="size-5" aria-hidden /> {children}
    </ActionLink>
  );
}

/** Cabecera de sección asimétrica: titular a la izquierda, entradilla a la derecha. */
export function SectionIntro({ eyebrow, title, text, dark = false }: { eyebrow?: string; title: ReactNode; text?: ReactNode; dark?: boolean }) {
  return (
    <m.div {...reveal()} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end">
      <div>
        {eyebrow && <p className={`text-sm font-semibold ${dark ? 'text-mint' : 'text-accent-ink'}`}>{eyebrow}</p>}
        <h2 className={`${eyebrow ? 'mt-3' : ''} ${h2}`}>{title}</h2>
      </div>
      {text && <p className={`text-lg ${dark ? 'text-white/70' : 'text-muted'}`}>{text}</p>}
    </m.div>
  );
}
