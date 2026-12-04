import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import {
  AnimatePresence, LazyMotion, MotionConfig, domAnimation, m as motion, useMotionTemplate, useMotionValue, useMotionValueEvent, useReducedMotion,
  useScroll, useSpring, type Variants,
} from 'framer-motion';
import {
  ArrowRight, Check, Coffee, Globe, LayoutDashboard, Lock, LogIn, MessageCircle, Palette, Play, Server, ShieldCheck,
  Smartphone, Square,
} from 'lucide-react';
import appPanel from './assets/app-panel.webp';
import webTaller from './assets/web-taller.webp';
import dfWeb from './assets/df-web.webp';
import dfAppPractica from './assets/df-app-practica.webp';
import dfAppAgenda from './assets/df-app-agenda.webp';

// =============================================================================
//  ENLACES Y DATOS EDITABLES · pega aquí las URLs de Firebase Hosting
// =============================================================================

/** Demo #1 · App de gestión (fichaje, partes, stock + panel de gerente). */
export const DEMO_APP_URL = 'https://claude.ai/artifact/UQk8TpsfJYRQcQtiKJQobT'; // ← p. ej. https://demo-app.trazapp.es

/** Demo #2 · Web rápida con calculadora de presupuesto. */
export const DEMO_WEB_URL = 'https://claude.ai/artifact/6mFKsx1VjDQpHQDTQJseNC'; // ← p. ej. https://demo-web.trazapp.es

/**
 * Tu WhatsApp en formato internacional sin "+" ni espacios (p. ej. '34600111222').
 * Vacío: WhatsApp se abre con el mensaje escrito y la persona elige el chat.
 */
export const WHATSAPP_NUMBER = '';

/** Vídeo de 60 s: enlace de YouTube o .mp4 en /public. Vacío = portada con play. */
export const VIDEO_URL = 'demo-trazapp.mp4'; // grabación real de las dos demos (public/), 60 s

/** Proyectos reales. Cada tarjeta aparece SOLO cuando tiene `url` y `description`. */
export const REAL_PROJECTS: RealProject[] = [
  {
    name: 'Desperta, Ferro!',
    kind: 'Web corporativa',
    description:
      'Web trilingüe (valenciano, castellano e inglés) de una sección de tambores y bombos de Castelló: noticias, agenda de actuaciones, galería, merchandising, contacto e inscripciones a su escuela.',
    url: 'https://despertaferro-cs.web.app/',
    shots: { desktop: dfWeb },
  },
  {
    name: "L'Escoleta DF!",
    kind: 'App a medida',
    description:
      'App de la escuela de percusión para familias y alumnos: próxima clase y aviso de ausencia, práctica en casa con metrónomo y repertorio, agenda, avisos y cuotas, y un camino de recompensas con «ferros», rangos y cofres que engancha a los más pequeños.',
    url: 'https://df-escoleta.web.app/',
    shots: { phones: [dfAppPractica, dfAppAgenda] },
  },
];

// =============================================================================

interface RealProject {
  name: string;
  kind: string;
  description: string;
  url: string;
  shots?: { desktop?: string; phones?: string[] };
}

const MSG = {
  general: 'Hola, he visto Trazapp y me gustaría contarte lo que necesito.',
  app: 'Hola, he visto Trazapp. Me interesa una app de gestión a medida para mi negocio o proyecto.',
  web: 'Hola, he visto Trazapp. Me interesa una web rápida para mi negocio.',
};
const wa = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// --- Lenguaje de movimiento: curvas suaves, sin rebotes ------------------------------
const EASE = [0.22, 1, 0.36, 1] as const;
const stagger: Variants = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.05 } } };
const rise: Variants = {
  hidden: { opacity: 0, y: 16, filter: 'blur(4px)' },
  show: { opacity: 1, y: 0, filter: 'blur(0px)', transition: { duration: 0.7, ease: EASE } },
};
const inView = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '-80px' },
  transition: { duration: 0.7, ease: EASE },
} as const;

const inner = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const h2 = 'text-[clamp(1.875rem,3.6vw,2.75rem)] leading-[1.08] font-extrabold';

export default function App() {
  return (
    // LazyMotion + domAnimation: solo se empaquetan las funciones de animación que se usan (≈ −30 KB)
    <LazyMotion features={domAnimation} strict>
    <MotionConfig reducedMotion="user">
      <Navbar />
      <main>
        <Hero />
        <Solutions />
        <VideoDemo />
        <RealProjects />
        <Process />
        <Closing />
      </main>
      <Footer />
    </MotionConfig>
    </LazyMotion>
  );
}

// =============================================================================
//  Piezas comunes
// =============================================================================

function Logo() {
  return (
    <span className="font-display text-[1.375rem] font-extrabold tracking-[-0.03em] text-ink">
      Trazapp<span className="text-accent">.</span>
    </span>
  );
}

/** Botón con atracción magnética sutil hacia el cursor + escala táctil. */
function MagneticLink({
  href, external, variant = 'primary', className = '', children,
}: { href: string; external?: boolean; variant?: 'primary' | 'secondary'; className?: string; children: ReactNode }) {
  const reduce = useReducedMotion();
  const x = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const y = useSpring(useMotionValue(0), { stiffness: 260, damping: 20 });
  const onMove = (e: MouseEvent<HTMLAnchorElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - r.left - r.width / 2) * 0.12);
    y.set((e.clientY - r.top - r.height / 2) * 0.2);
  };
  const styles =
    variant === 'primary'
      ? 'bg-primary text-white shadow-[0_1px_0_rgb(255_255_255/0.15)_inset,0_8px_20px_-8px_rgb(4_120_87/0.6)] hover:bg-primary-hover'
      : 'card text-ink hover:border-black/15';
  return (
    <motion.a
      href={href}
      {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
      onMouseMove={onMove}
      onMouseLeave={() => { x.set(0); y.set(0); }}
      style={{ x, y }}
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      className={`inline-flex min-h-12 items-center justify-center gap-2 rounded-lg px-5 font-semibold transition-colors ${styles} ${className}`}
    >
      {children}
    </motion.a>
  );
}

const WhatsAppButton = ({ text, className = '', children }: { text: string; className?: string; children: ReactNode }) => (
  <MagneticLink href={wa(text)} external className={className}>
    <MessageCircle className="size-5" aria-hidden /> {children}
  </MagneticLink>
);

/** Tarjeta con borde iluminado y resplandor radial que sigue al ratón. */
function Spotlight({ className = '', children }: { className?: string; children: ReactNode }) {
  const mx = useMotionValue(-500);
  const my = useMotionValue(-500);
  const glow = useMotionTemplate`radial-gradient(440px circle at ${mx}px ${my}px, rgb(16 185 129 / 0.10), transparent 70%)`;
  const ring = useMotionTemplate`radial-gradient(280px circle at ${mx}px ${my}px, rgb(5 150 105 / 0.55), transparent 70%)`;
  return (
    <div
      className={`group relative rounded-2xl ${className}`}
      onMouseMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        mx.set(e.clientX - r.left);
        my.set(e.clientY - r.top);
      }}
      onMouseLeave={() => { mx.set(-500); my.set(-500); }}
    >
      {/* Borde iluminado: capa de 1 px enmascarada que solo deja ver el contorno */}
      <motion.div
        aria-hidden
        className="pointer-events-none absolute -inset-px rounded-[17px] p-px opacity-0 transition-opacity duration-300 group-hover:opacity-100"
        style={{
          background: ring,
          WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
          WebkitMaskComposite: 'xor',
          maskComposite: 'exclude',
        }}
      />
      <div className="card relative flex h-full flex-col overflow-hidden rounded-2xl">
        <motion.div aria-hidden className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100" style={{ background: glow }} />
        {children}
      </div>
    </div>
  );
}

// =============================================================================
//  1 · Navbar flotante inteligente
// =============================================================================

function Navbar() {
  const { scrollY } = useScroll();
  const [scrolled, setScrolled] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setScrolled(y > 12));

  return (
    <div className="fixed inset-x-0 top-0 z-50 px-3 pt-3 sm:px-4">
      <motion.header
        animate={{ paddingTop: scrolled ? 6 : 12, paddingBottom: scrolled ? 6 : 12 }}
        transition={{ duration: 0.3, ease: EASE }}
        className={`mx-auto flex max-w-6xl items-center gap-6 rounded-xl border px-3 backdrop-blur-md transition-[background-color,border-color,box-shadow] duration-300 sm:px-4 ${
          scrolled
            ? 'border-black/[0.08] bg-white/80 shadow-[0_10px_30px_-14px_rgb(17_24_39/0.25)]'
            : 'border-transparent bg-white/30'
        }`}
      >
        <a href="#inicio" aria-label="Trazapp, inicio" className="flex min-h-11 items-center px-1"><Logo /></a>
        <nav className="ml-auto hidden items-center gap-7 text-[15px] font-medium text-muted md:flex" aria-label="Secciones">
          <a href="#soluciones" className="hover:text-ink">Soluciones</a>
          <a href="#video" className="hover:text-ink">Vídeo</a>
          {REAL_PROJECTS.some((p) => p.url && p.description) && <a href="#proyectos" className="hover:text-ink">Proyectos</a>}
          <a href="#proceso" className="hover:text-ink">Cómo trabajamos</a>
        </nav>
        <WhatsAppButton text={MSG.general} className="ml-auto min-h-11 px-4 text-[15px] md:ml-0">
          <span className="hidden sm:inline">Hablar por WhatsApp</span>
          <span className="sm:hidden">WhatsApp</span>
        </WhatsAppButton>
      </motion.header>
    </div>
  );
}

// =============================================================================
//  2 · Hero asimétrico 55/45 con «Trazapp en vivo»
// =============================================================================

function Hero() {
  return (
    <section id="inicio" className="relative overflow-hidden pt-28 pb-20 sm:pt-36 lg:pb-28">
      <div aria-hidden className="tech-grid pointer-events-none absolute inset-0" />
      <div aria-hidden className="pointer-events-none absolute -top-40 right-[-10%] size-[38rem] rounded-full bg-brand-glow/10 blur-3xl" />
      <div className={`${inner} relative grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:gap-12`}>
        <motion.div variants={stagger} initial="hidden" animate="show" className="min-w-0">
          <motion.p variants={rise} className="card inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-brand-glow opacity-60 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-brand" />
            </span>
            Apps de gestión y webs rápidas · Castellón
          </motion.p>

          <motion.h1 variants={rise} className="mt-6 text-[clamp(2.125rem,5.2vw,4rem)] leading-[1.03] font-extrabold">
            Digitaliza tu negocio o lanza tu proyecto sin{' '}
            <span className="relative inline-block whitespace-nowrap">
              complicaciones
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3.5 w-full overflow-visible" aria-hidden>
                <motion.path
                  d="M3 10 C 70 3, 150 2, 215 6 S 285 11, 297 5"
                  fill="none"
                  stroke="var(--color-accent)"
                  strokeWidth="4.5"
                  strokeLinecap="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.9, delay: 0.75, ease: EASE }}
                />
              </svg>
            </span>{' '}
            técnicas.
          </motion.h1>

          <motion.p variants={rise} className="mt-7 max-w-[36em] text-lg leading-relaxed text-muted">
            Creamos tu app de gestión a medida (fichaje, partes de trabajo, stock o ideas propias) o tu página web
            profesional lista para funcionar en días, con tu logo y sin que tengas que pelearte con la tecnología.
          </motion.p>

          <motion.div variants={rise} className="mt-9 flex flex-wrap gap-3">
            <MagneticLink href="#soluciones" variant="secondary">
              Ver Demos Interactivas <ArrowRight className="size-5" aria-hidden />
            </MagneticLink>
            <WhatsAppButton text={MSG.general}>Hablar por WhatsApp</WhatsAppButton>
          </motion.div>

          <motion.ul variants={rise} className="mt-9 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted">
            <li className="flex items-center gap-2"><Palette className="size-4 text-accent" aria-hidden /> Con tu logo y tus colores</li>
            <li className="flex items-center gap-2"><Lock className="size-4 text-accent" aria-hidden /> HTTPS incluido</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent" aria-hidden /> Datos en la UE (RGPD)</li>
          </motion.ul>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
          animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
          transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
          className="min-w-0"
        >
          <LiveDemo />
        </motion.div>
      </div>
    </section>
  );
}

type Shift = 'off' | 'working' | 'paused';
const pad = (n: number) => String(n).padStart(2, '0');
const hms = (s: number) => `${pad(Math.floor(s / 3600))}:${pad(Math.floor((s % 3600) / 60))}:${pad(s % 60)}`;

/** Tarjeta flotante con inclinación 3D que simula la app real: el visitante puede fichar. */
function LiveDemo() {
  const reduce = useReducedMotion();
  const rx = useMotionValue(0);
  const ry = useMotionValue(0);
  const rotateX = useSpring(rx, { stiffness: 140, damping: 18 });
  const rotateY = useSpring(ry, { stiffness: 140, damping: 18 });

  const [shift, setShift] = useState<Shift>('off');
  const [worked, setWorked] = useState(0); // segundos trabajados (sin pausas)
  const [hovered, setHovered] = useState(false); // deja de flotar mientras se usa

  useEffect(() => {
    if (shift !== 'working') return;
    const id = setInterval(() => setWorked((s) => s + 1), 1000);
    return () => clearInterval(id);
  }, [shift]);

  const onMove = (e: MouseEvent<HTMLDivElement>) => {
    if (reduce) return;
    const r = e.currentTarget.getBoundingClientRect();
    ry.set(((e.clientX - r.left) / r.width - 0.5) * 9);
    rx.set(-((e.clientY - r.top) / r.height - 0.5) * 9);
  };

  const team = [
    { name: 'Javier B.', you: true, on: shift !== 'off', paused: shift === 'paused' },
    { name: 'Marcos G.', you: false, on: true, paused: false },
    { name: 'Andrea V.', you: false, on: true, paused: false },
  ];
  const active = team.filter((t) => t.on).length;

  return (
    <div className="[perspective:1200px]">
      <motion.div
        onMouseMove={onMove}
        onMouseEnter={() => setHovered(true)}
        onMouseLeave={() => { rx.set(0); ry.set(0); setHovered(false); }}
        style={{ rotateX, rotateY, transformStyle: 'preserve-3d' }}
        animate={reduce || hovered ? { y: 0 } : { y: [0, -6, 0] }}
        transition={reduce || hovered ? { duration: 0.4, ease: EASE } : { duration: 6, repeat: Infinity, ease: 'easeInOut' }}
        className="card relative mx-auto max-w-md rounded-2xl p-5 sm:p-6"
      >
        <div aria-hidden className="pointer-events-none absolute -inset-8 -z-10 rounded-[2rem] bg-brand-glow/15 blur-3xl" />

        {/* Cabecera de la app */}
        <div className="flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-accent font-display text-sm font-extrabold text-ink">RC</span>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">Reformas Castellón</p>
            <p className="text-sm text-muted">Javier Beltrán · operario</p>
          </div>
          <span className="flex items-center gap-1.5 rounded-md bg-brand-soft px-2 py-1 text-sm font-semibold text-primary">
            <span className="size-1.5 rounded-full bg-brand" /> En vivo
          </span>
        </div>

        {/* Contador y estado */}
        <div className="mt-5 rounded-xl border border-black/[0.06] bg-canvas p-5 text-center">
          <p className="text-sm font-medium text-muted">Tiempo trabajado hoy</p>
          <p className="mt-1 font-display text-5xl font-extrabold tracking-[-0.03em] tabular-nums sm:text-[3.5rem]">{hms(worked)}</p>
          <div className="mt-3 flex h-8 items-center justify-center">
            <AnimatePresence mode="wait" initial={false}>
              <motion.p
                key={shift}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.25 }}
                role="status"
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-1 text-[15px] font-semibold ${
                  shift === 'working' ? 'bg-brand-soft text-primary' : shift === 'paused' ? 'bg-amber-50 text-accent-ink' : 'bg-white text-muted'
                }`}
              >
                <span className={`size-2 rounded-full ${shift === 'working' ? 'bg-brand' : shift === 'paused' ? 'bg-accent' : 'bg-zinc-400'}`} />
                {shift === 'working' ? 'Trabajando desde las 08:30' : shift === 'paused' ? 'En pausa' : 'Fuera de turno'}
              </motion.p>
            </AnimatePresence>
          </div>
        </div>

        {/* Acciones */}
        <div className="mt-4 h-14">
          <AnimatePresence mode="wait" initial={false}>
            {shift === 'off' ? (
              <motion.button
                key="in"
                type="button"
                onClick={() => setShift('working')}
                initial={{ opacity: 0, scale: 0.98 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.98 }}
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                className="flex h-14 w-full items-center justify-center gap-2 rounded-lg bg-primary text-lg font-bold text-white shadow-[0_10px_24px_-10px_rgb(4_120_87/0.7)] hover:bg-primary-hover"
              >
                <LogIn className="size-5" aria-hidden /> Fichar entrada (08:30)
              </motion.button>
            ) : (
              <motion.div key="on" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="grid h-14 grid-cols-2 gap-2">
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => setShift(shift === 'paused' ? 'working' : 'paused')}
                  className="flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-white font-semibold hover:border-black/20"
                >
                  <Coffee className="size-5 text-accent" aria-hidden /> {shift === 'paused' ? 'Reanudar' : 'Pausar'}
                </motion.button>
                <motion.button
                  type="button"
                  whileTap={{ scale: 0.98 }}
                  onClick={() => { setShift('off'); setWorked(0); }}
                  className="flex items-center justify-center gap-2 rounded-lg border border-black/10 bg-white font-semibold text-red-700 hover:border-red-200"
                >
                  <Square className="size-4 fill-current" aria-hidden /> Finalizar
                </motion.button>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Lo que ve el gerente a la vez */}
        <div className="mt-5 border-t border-black/[0.06] pt-4">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-sm font-semibold text-muted">Panel del gerente · trabajando ahora</p>
            <motion.p key={active} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} className="font-display text-lg font-extrabold tabular-nums">
              {active}/3
            </motion.p>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {team.map((t) => (
              <li
                key={t.name}
                className={`flex items-center gap-1.5 rounded-md border px-2 py-1 text-sm transition-colors duration-300 ${
                  t.you && t.on ? 'border-brand/30 bg-brand-soft text-primary' : 'border-black/[0.06] bg-white text-muted'
                }`}
              >
                <span className={`size-1.5 rounded-full ${!t.on ? 'bg-zinc-300' : t.paused ? 'bg-accent' : 'bg-brand'}`} />
                {t.name}{t.you && ' (tú)'}
              </li>
            ))}
          </ul>
        </div>
      </motion.div>
      <p className="mt-5 text-center text-[15px] text-muted">
        Pruébalo: es la app real, simplificada.{' '}
        <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary hover:underline">
          Abrir la demo completa <ArrowRight className="size-4" aria-hidden />
        </a>
      </p>
    </div>
  );
}

// =============================================================================
//  3 · Bento con efecto spotlight: las dos soluciones + lo incluido
// =============================================================================

function SolutionCard({
  tag, icon, title, forWho, includes, price, priceNote, demoUrl, demoLabel, waText, shot, shotAlt,
}: {
  tag: string; icon: ReactNode; title: string; forWho: string; includes: string[]; price: string; priceNote: ReactNode;
  demoUrl: string; demoLabel: string; waText: string; shot: string; shotAlt: string;
}) {
  return (
    <Spotlight className="lg:col-span-2">
      <div className="relative h-44 overflow-hidden border-b border-black/[0.06] bg-canvas sm:h-52">
        <img src={shot} alt={shotAlt} width={1600} height={1000} loading="lazy" className="absolute top-5 left-5 w-[125%] max-w-none rounded-lg border border-black/[0.08] shadow-sm" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-16 bg-gradient-to-t from-white to-transparent" />
      </div>
      <div className="relative flex flex-1 flex-col p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent-ink">{icon} {tag}</p>
        <h3 className="mt-2 text-[1.625rem] leading-tight font-extrabold sm:text-[1.875rem]">{title}</h3>
        <p className="mt-3 text-[16px] leading-relaxed text-muted"><strong className="font-semibold text-ink">Para quién es:</strong> {forWho}</p>
        <ul className="mt-5 space-y-2.5">
          {includes.map((i) => (
            <li key={i} className="flex gap-2.5 text-[16px] leading-snug">
              <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-brand-soft"><Check className="size-3.5 text-primary" strokeWidth={3} aria-hidden /></span>
              <span>{i}</span>
            </li>
          ))}
        </ul>
        <div className="mt-auto pt-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-black/[0.06] pt-5">
            <p className="font-display text-[2.5rem] leading-none font-extrabold tracking-[-0.03em]">{price}</p>
            <p className="text-[15px] text-muted">{priceNote}</p>
          </div>
          <MagneticLink href={demoUrl} external className="mt-6 w-full min-h-14 text-[17px]">
            {demoLabel} <ArrowRight className="size-5" aria-hidden />
          </MagneticLink>
          <a href={wa(waText)} target="_blank" rel="noopener noreferrer" className="mt-2 flex min-h-11 items-center justify-center gap-1.5 text-[15px] font-medium text-muted hover:text-ink">
            <MessageCircle className="size-4 text-brand" aria-hidden /> o pide tu presupuesto por WhatsApp
          </a>
        </div>
      </div>
    </Spotlight>
  );
}

function Solutions() {
  return (
    <section id="soluciones" className="py-20 lg:py-28">
      <div className={inner}>
        <motion.div {...inView} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end">
          <h2 className={h2}>Dos soluciones, cero complicaciones</h2>
          <p className="text-lg text-muted">Prueba cada demo como si fuera tuya: son las mismas que adaptamos con tu logo, tus colores y tus datos.</p>
        </motion.div>

        <motion.div {...inView} className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-4">
          <SolutionCard
            tag="Línea 1"
            icon={<LayoutDashboard className="size-4" aria-hidden />}
            title="Apps de Gestión y Proyectos a Medida"
            forWho="empresas con equipo, talleres, reformas, comercios o cualquier proyecto personal que necesite una app propia con usuarios y datos."
            includes={[
              'Control horario: fichaje desde el móvil',
              'Partes de trabajo',
              'Gestión de inventario y pedidos',
              'O el desarrollo de tu idea personal a medida, con tu logo y colores',
            ]}
            price="Desde 490 €"
            priceNote={<>puesta en marcha <strong className="font-semibold text-ink">+ 59 €/mes</strong> (nube, copias de seguridad y soporte)</>}
            demoUrl={DEMO_APP_URL}
            demoLabel="Probar Demo App de Gestión"
            waText={MSG.app}
            shot={appPanel}
            shotAlt="Panel del gerente: quién trabaja ahora, partes y alertas de stock"
          />
          <SolutionCard
            tag="Línea 2"
            icon={<Globe className="size-4" aria-hidden />}
            title="Webs Rápidas y Funcionales"
            forWho="negocios locales, autónomos, eventos o proyectos personales que aún no tienen web o tienen una anticuada."
            includes={[
              'Diseño moderno adaptado al móvil',
              'Botón directo a WhatsApp, mapa y galería',
              'Minifuncionalidad a elegir: calculadora de presupuestos, catálogo, reservas simples o carta digital',
              'Alojamiento en la nube con SSL incluido',
            ]}
            price="Desde 250 €"
            priceNote={<>pago único, sin cuotas obligatorias</>}
            demoUrl={DEMO_WEB_URL}
            demoLabel="Probar Demo Web + Calculadora"
            waText={MSG.web}
            shot={webTaller}
            shotAlt="Web de un taller con su calculadora de presupuesto"
          />

          {/* Política de alojamiento y dominio */}
          <Spotlight className="lg:col-span-2">
            <div className="relative flex h-full flex-col p-6 sm:p-8">
              <Server className="size-7 text-brand" aria-hidden />
              <h3 className="mt-4 text-2xl font-extrabold">Alojamiento con HTTPS incluido</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-muted">
                Publicamos tu web o tu app en la nube de Google (Firebase Hosting), con certificado SSL, sin que tengas que contratar
                ni configurar nada. Desde el primer día en <span className="font-semibold text-ink">tunegocio.trazapp.es</span>, gratis.
              </p>
            </div>
          </Spotlight>
          <Spotlight>
            <div className="relative flex h-full flex-col p-6">
              <Globe className="size-6 text-accent" aria-hidden />
              <h3 className="mt-3 text-lg font-extrabold">Dominio propio, opcional</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">
                <span className="font-semibold text-ink">.es o .com por 12 €/año</span>, a tu nombre y a precio de coste. Sin cuotas escondidas.
              </p>
            </div>
          </Spotlight>
          <Spotlight>
            <div className="relative flex h-full flex-col p-6">
              <ShieldCheck className="size-6 text-accent" aria-hidden />
              <h3 className="mt-3 text-lg font-extrabold">Datos en la UE</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">Las apps guardan los datos en servidores europeos, con acceso por roles (RGPD).</p>
            </div>
          </Spotlight>
        </motion.div>
      </div>
    </section>
  );
}

// =============================================================================
//  4 · Vídeo de 60 s en marco de navegador
// =============================================================================

function videoEmbed(url: string): { kind: 'youtube' | 'file'; src: string } | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0` };
  return { kind: 'file', src: url };
}

function VideoDemo() {
  const [playing, setPlaying] = useState(false);
  const reduce = useReducedMotion();
  const video = videoEmbed(VIDEO_URL);

  return (
    <section id="video" className="relative py-20 lg:py-28">
      <div className={`${inner} grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <motion.div {...inView} className="min-w-0">
          <p className="text-sm font-semibold text-accent-ink">Vídeo · 60 segundos</p>
          <h2 className={`mt-3 ${h2}`}>Mira en 1 minuto cómo funcionan por dentro una web y una app creadas con Trazapp</h2>
          <ul className="mt-7 space-y-4 text-[16px]">
            <li className="flex gap-3"><Globe className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">Web:</strong> el cliente calcula su presupuesto y te escribe por WhatsApp con todo detallado.</span></li>
            <li className="flex gap-3"><Smartphone className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">App:</strong> el trabajador ficha y apunta el material desde el móvil.</span></li>
            <li className="flex gap-3"><LayoutDashboard className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">App:</strong> el gerente ve quién trabaja y exporta el registro horario.</span></li>
          </ul>
        </motion.div>

        <motion.figure {...inView} transition={{ duration: 0.8, ease: EASE, delay: 0.1 }} className="card min-w-0 overflow-hidden rounded-2xl">
          <div className="flex items-center gap-1.5 border-b border-black/[0.06] bg-canvas px-4 py-2.5">
            <span className="size-2.5 rounded-full bg-zinc-300" />
            <span className="size-2.5 rounded-full bg-zinc-300" />
            <span className="size-2.5 rounded-full bg-zinc-300" />
            <span className="ml-3 flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-white px-2 py-1 text-sm text-muted">
              <Lock className="size-3.5 shrink-0" aria-hidden /> trazapp.es/demo
            </span>
          </div>
          <div className="relative aspect-video bg-ink">
            {playing && video ? (
              video.kind === 'youtube' ? (
                <iframe src={video.src} title="Demo de Trazapp en 60 segundos" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 size-full" />
              ) : (
                <video src={video.src} controls autoPlay playsInline className="absolute inset-0 size-full bg-black" />
              )
            ) : (
              <button
                type="button"
                onClick={() => setPlaying(true)}
                className="group absolute inset-0 size-full"
                aria-label={video ? 'Reproducir vídeo de la demo' : 'Vídeo de la demo (próximamente)'}
              >
                <img src={webTaller} alt="" className="absolute inset-0 size-full object-cover object-left-top opacity-60 transition-transform duration-700 group-hover:scale-[1.02]" />
                <span className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/25 to-ink/10" />
                <span className="absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center sm:size-24">
                  {!reduce && (
                    <motion.span
                      aria-hidden
                      className="absolute inset-0 rounded-full bg-white/40"
                      animate={{ scale: [1, 1.45], opacity: [0.55, 0] }}
                      transition={{ duration: 2, repeat: Infinity, ease: 'easeOut' }}
                    />
                  )}
                  <span className="relative grid size-full place-items-center rounded-full bg-white text-ink shadow-xl transition-transform duration-200 group-hover:scale-105">
                    <Play className="ml-1 size-9 fill-current" aria-hidden />
                  </span>
                </span>
                <span className="absolute bottom-4 left-4 rounded-lg bg-ink/80 px-3 py-1.5 text-[15px] font-semibold text-white backdrop-blur-sm">
                  {playing && !video ? 'El vídeo llega muy pronto. Mientras, prueba la demo.' : 'Web rápida y app de gestión · 1 min'}
                </span>
              </button>
            )}
          </div>
        </motion.figure>
      </div>
    </section>
  );
}

// =============================================================================
//  Proyectos reales
// =============================================================================

function RealProjects() {
  const projects = REAL_PROJECTS.filter((p) => p.url && p.description);
  if (!projects.length) return null;
  return (
    <section id="proyectos" className="border-y border-black/[0.06] bg-white py-20 lg:py-28">
      <div className={inner}>
        <motion.div {...inView} className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:items-end">
          <h2 className={h2}>Proyectos reales</h2>
          <p className="text-lg text-muted">Además de las demos, esto ya está funcionando.</p>
        </motion.div>
        <div className="mt-12 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {projects.map((p, i) => (
            <motion.a
              key={p.url}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              {...inView}
              transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
              whileHover={{ y: -2 }}
              className="card group flex min-w-0 flex-col overflow-hidden rounded-2xl"
            >
              {p.shots && (
                <span className="relative flex h-64 items-end justify-center gap-4 overflow-hidden border-b border-black/[0.06] bg-[#F0E6D2] px-6 pt-6 sm:h-72">
                  {p.shots.desktop && (
                    <img src={p.shots.desktop} alt={`Captura de ${p.name}`} width={1600} height={1000} className="h-auto w-full self-start rounded-lg border border-black/10" loading="lazy" />
                  )}
                  {p.shots.phones?.map((src, k) => (
                    <img
                      key={src}
                      src={src}
                      alt={k === 0 ? `Capturas de ${p.name}` : ''}
                      width={780}
                      height={1328}
                      className={`h-auto w-[38%] max-w-48 rounded-t-[1.6rem] border-x-[5px] border-t-[5px] border-ink ${k === 1 ? 'translate-y-6' : ''}`}
                      loading="lazy"
                    />
                  ))}
                </span>
              )}
              <span className="flex flex-1 flex-col p-6 sm:p-8">
                <span className="text-sm font-semibold text-accent-ink">{p.kind}</span>
                <span className="mt-1 font-display text-2xl font-extrabold tracking-[-0.03em]">{p.name}</span>
                <span className="mt-2 flex-1 text-[16px] leading-relaxed text-muted">{p.description}</span>
                <span className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-primary">
                  Visitar {new URL(p.url).host} <ArrowRight className="size-4 transition-transform group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </motion.a>
          ))}
        </div>
      </div>
    </section>
  );
}

// =============================================================================
//  5 · Proceso en 3 pasos con línea de progreso ligada al scroll
// =============================================================================

const STEPS = [
  { title: 'Nos cuentas qué necesitas por WhatsApp en 2 minutos.', text: 'Sin reuniones largas ni formularios: un audio o cuatro líneas bastan.' },
  { title: 'Te enseñamos una propuesta funcional adaptada.', text: 'No un PDF: una versión que puedes tocar, con tu caso concreto.' },
  { title: 'La estrenas con tu logo y lista para usar en días.', text: 'Publicada con HTTPS y con nosotros detrás si necesitas cambios.' },
];

function Process() {
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <section id="proceso" className="py-20 lg:py-28">
      <div className={`${inner} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <motion.div {...inView} className="lg:sticky lg:top-32 lg:self-start">
          <h2 className={h2}>¿Cómo trabajamos?</h2>
          <p className="mt-4 max-w-sm text-lg text-muted">Tres pasos, sin tecnicismos y con un precio cerrado antes de empezar.</p>
        </motion.div>

        <ol ref={ref} className="relative space-y-6">
          {/* Raíl gris + línea verde que se dibuja con el scroll */}
          <span aria-hidden className="absolute top-7 bottom-7 left-[27px] w-0.5 rounded-full bg-black/[0.07]" />
          <motion.span aria-hidden style={{ scaleY: progress }} className="absolute top-7 bottom-7 left-[27px] w-0.5 origin-top rounded-full bg-gradient-to-b from-brand to-brand-glow" />
          {STEPS.map((s, i) => (
            <motion.li
              key={s.title}
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, margin: '-25% 0px' }}
              transition={{ duration: 0.6, ease: EASE }}
              className="relative flex gap-5"
            >
              <motion.span
                initial={{ backgroundColor: '#FFFFFF', color: '#111827' }}
                whileInView={{ backgroundColor: '#047857', color: '#FFFFFF' }}
                viewport={{ once: true, margin: '-30% 0px' }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="relative z-10 grid size-14 shrink-0 place-items-center rounded-full border border-black/10 font-display text-xl font-extrabold shadow-sm"
              >
                {i + 1}
              </motion.span>
              <div className="card min-w-0 flex-1 rounded-2xl p-6">
                <h3 className="text-xl leading-snug font-extrabold">{s.title}</h3>
                <p className="mt-1.5 text-[16px] text-muted">{s.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// =============================================================================
//  6 · Cierre y pie
// =============================================================================

function Closing() {
  return (
    <section className="pb-20 lg:pb-28">
      <div className={inner}>
        <motion.div {...inView} className="card relative overflow-hidden rounded-3xl px-6 py-16 text-center sm:px-12 lg:py-24">
          <div aria-hidden className="tech-grid pointer-events-none absolute inset-0" />
          <div aria-hidden className="pointer-events-none absolute -bottom-40 left-1/2 size-[30rem] -translate-x-1/2 rounded-full bg-brand-glow/15 blur-3xl" />
          <p className="relative mx-auto max-w-3xl font-display text-[clamp(1.75rem,3.8vw,2.75rem)] leading-[1.12] font-extrabold tracking-[-0.03em]">
            Cuéntame qué necesitas por WhatsApp en 2 minutos y te digo cómo lo resolvemos y cuánto cuesta exactamente.
          </p>
          <div className="relative mt-10">
            <WhatsAppButton text={MSG.general} className="min-h-14 px-8 text-lg">Hablar por WhatsApp</WhatsAppButton>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-black/[0.06] py-10 text-[15px] text-muted">
      <div className={`${inner} flex flex-wrap items-center justify-between gap-6`}>
        <div>
          <Logo />
          <p className="mt-1">Apps de gestión y webs rápidas · Castellón</p>
        </div>
        <nav className="flex flex-wrap gap-x-6" aria-label="Enlaces">
          <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">Demo app de gestión</a>
          <a href={DEMO_WEB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">Demo web rápida</a>
          <a href={wa(MSG.general)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">WhatsApp</a>
        </nav>
        <p className="w-full text-sm">© {new Date().getFullYear()} Trazapp</p>
      </div>
    </footer>
  );
}
