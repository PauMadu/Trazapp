import { m, useReducedMotion, useScroll, useTransform } from 'framer-motion';
import { ArrowRight, Lock, Palette, ShieldCheck, Smartphone } from 'lucide-react';
import { MSG } from '../config';
import { EASE, rise, stagger } from '../lib/motion';
import { LANG } from '../lib/lang';
import { ActionLink, WhatsAppButton, inner } from './ui';
import appFichar from '../assets/app-fichar.webp';

const T = {
  es: {
    chip: 'Apps de gestión y webs rápidas · Castellón',
    h1: 'Digitaliza tu negocio sin',
    mark: 'complicaciones',
    sub: 'Apps de gestión a medida (fichaje, partes, stock) y webs profesionales listas en días, con tu logo.',
    mobileStrong: 'Pensado para usarse desde el móvil',
    mobile: 'en la obra, el taller o la tienda, con botones grandes y sin formación previa.',
    demos: 'Probar demos sin registro',
    whatsapp: 'Hablar por WhatsApp',
    trust: ['Con tu logo y tus colores', 'HTTPS incluido', 'Datos en la UE (RGPD)'],
    alt: 'App de Trazapp en el móvil: pantalla de fichaje con la jornada en curso y los botones Pausar y Finalizar jornada',
  },
  va: {
    chip: 'Apps de gestió i webs ràpides · Castelló',
    h1: 'Digitalitza el teu negoci sense',
    mark: 'complicacions',
    sub: 'Apps de gestió a mida (fitxatge, parts de treball, estoc) i webs professionals llestes en dies, amb el teu logo.',
    mobileStrong: 'Pensat per a usar-se des del mòbil',
    mobile: 'a l’obra, al taller o a la botiga, amb botons grans i sense formació prèvia.',
    demos: 'Provar demos sense registre',
    whatsapp: 'Parlar per WhatsApp',
    trust: ['Amb el teu logo i els teus colors', 'HTTPS inclòs', 'Dades a la UE (RGPD)'],
    alt: 'App de Trazapp al mòbil: pantalla de fitxatge amb la jornada en curs i els botons «Pausar» i «Finalizar jornada»',
  },
}[LANG];

export function Hero() {
  const reduce = useReducedMotion();
  const { scrollY } = useScroll();
  // Parallax suave del móvil al bajar (en su propio contenedor: no choca con la inclinación 3D).
  const parallax = useTransform(scrollY, [0, 700], [0, -56]);

  return (
    <section id="inicio" className="relative overflow-hidden pt-28 pb-20 sm:pt-36 lg:pb-28">
      <div className={`${inner} relative grid grid-cols-1 items-center gap-14 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:gap-12`}>
        {/* initial={false}: el texto se pinta ya visible (es el LCP de la página); el resto sí se anima. */}
        <m.div variants={stagger} initial={false} animate="show" className="min-w-0">
          <m.p variants={rise} className="card inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm font-semibold text-muted">
            <span className="relative flex size-2">
              <span className="absolute inline-flex size-full animate-ping rounded-full bg-primary/50 motion-reduce:hidden" />
              <span className="relative inline-flex size-2 rounded-full bg-primary" />
            </span>
            {T.chip}
          </m.p>

          <m.h1 variants={rise} className="mt-6 text-[clamp(2.125rem,5.2vw,4rem)] leading-[1.03] font-extrabold">
            {T.h1}{' '}
            <span className="relative inline-block whitespace-nowrap">
              {T.mark}
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3.5 w-full overflow-visible" aria-hidden>
                <m.path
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
            </span>
            .
          </m.h1>

          <m.p variants={rise} className="mt-7 max-w-[36em] text-lg leading-relaxed text-muted">
            {T.sub}
          </m.p>

          <m.p variants={rise} className="mt-5 flex max-w-[36em] items-start gap-3 rounded-lg border border-line bg-white px-4 py-3 text-[16px] leading-snug">
            <Smartphone className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden />
            <span>
              <strong className="font-semibold">{T.mobileStrong}</strong> {T.mobile}
            </span>
          </m.p>

          <m.div variants={rise} className="mt-8 flex flex-wrap gap-3">
            <ActionLink href="#soluciones" variant="secondary">
              {T.demos} <ArrowRight className="size-5" aria-hidden />
            </ActionLink>
            <WhatsAppButton text={MSG.general}>{T.whatsapp}</WhatsAppButton>
          </m.div>

          <m.ul variants={rise} className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted">
            <li className="flex items-center gap-2"><Palette className="size-4 text-accent" aria-hidden /> {T.trust[0]}</li>
            <li className="flex items-center gap-2"><Lock className="size-4 text-accent" aria-hidden /> {T.trust[1]}</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent" aria-hidden /> {T.trust[2]}</li>
          </m.ul>
        </m.div>

        <m.div style={{ y: reduce ? 0 : parallax }} className="relative min-w-0">
          {/* Halo radial muy suave (#047857 al 6 %) detrás del móvil; el fondo sigue siendo liso */}
          <div
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-1/2 size-[44rem] -translate-x-1/2 -translate-y-1/2 rounded-full"
            style={{ background: 'radial-gradient(closest-side, rgb(4 120 87 / 0.06), transparent)' }}
          />
          <m.div
            initial={{ opacity: 0, y: 24, filter: 'blur(6px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{ duration: 0.9, delay: 0.35, ease: EASE }}
            className="relative"
          >
            {/* Captura fija de la app real: la demo interactiva vive en la sección de apps. */}
            <div className="mx-auto w-[min(17rem,72%)] overflow-hidden rounded-[2.2rem] border-[7px] border-ink bg-ink shadow-[0_30px_60px_-24px_rgb(24_24_27/0.35)]">
              <img
                src={appFichar}
                alt={T.alt}
                width={780}
                height={1328}
                fetchPriority="high"
                className="block h-auto w-full rounded-[1.7rem]"
              />
            </div>
          </m.div>
        </m.div>
      </div>
    </section>
  );
}
