import { useState } from 'react';
import { m, useMotionValueEvent, useScroll } from 'framer-motion';
import { MSG, REAL_PROJECTS } from '../config';
import { EASE } from '../lib/motion';
import { LANG } from '../lib/lang';
import { Logo, WhatsAppButton } from './ui';

const va = LANG === 'va';
const LINKS = [
  ['#soluciones', va ? 'Solucions' : 'Soluciones'],
  ['#simulador', 'Simulador'],
  ['#por-que', va ? 'Per què' : 'Por qué'],
  ['#video', 'Vídeo'],
  ['#faq', va ? 'Preguntes' : 'Preguntas'],
] as const;

/**
 * Arriba: barra ancha y transparente. Tras 30 px de scroll: píldora flotante centrada,
 * con blur, borde y sombra suave. (El contenedor es píldora; los botones siguen siendo rounded-lg.)
 */
export function Navbar() {
  const { scrollY } = useScroll();
  const [floating, setFloating] = useState(false);
  useMotionValueEvent(scrollY, 'change', (y) => setFloating(y > 30));
  const hasProjects = REAL_PROJECTS.some((p) => p.url && p.description);

  return (
    <div className="fixed inset-x-0 top-0 z-50 px-3 sm:px-4">
      <m.header
        initial={false}
        animate={{
          maxWidth: floating ? 960 : 1152,
          marginTop: floating ? 12 : 0,
          paddingTop: floating ? 6 : 14,
          paddingBottom: floating ? 6 : 14,
          borderRadius: floating ? 999 : 0,
        }}
        transition={{ duration: 0.45, ease: EASE }}
        className={`mx-auto flex items-center gap-6 border pr-2 pl-4 transition-[background-color,border-color,box-shadow] duration-300 sm:pl-5 ${
          floating
            ? 'border-line bg-white/80 shadow-[0_12px_32px_-14px_rgb(17_24_39/0.28)] backdrop-blur-md'
            : 'border-transparent bg-transparent'
        }`}
      >
        <a href="#inicio" aria-label="Trazapp, inicio" className="flex min-h-11 items-center"><Logo /></a>
        <nav className="ml-auto hidden items-center gap-5 text-[15px] whitespace-nowrap font-medium text-muted lg:flex" aria-label="Secciones">
          {LINKS.map(([href, label]) => (
            <a key={href} href={href} className="inline-flex min-h-11 items-center hover:text-ink">{label}</a>
          ))}
          {hasProjects && <a href="#proyectos" className="inline-flex min-h-11 items-center hover:text-ink">{va ? 'Projectes' : 'Proyectos'}</a>}
        </nav>
        {/* Cambio de idioma: navegación completa (sin router); hreflang/lang ayudan a lectores y buscadores. */}
        <a
          href={va ? '/' : '/va'}
          hrefLang={va ? 'es' : 'ca-ES-valencia'}
          lang={va ? 'es' : 'ca-ES-valencia'}
          className="ml-auto inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-lg px-2 text-[15px] font-semibold text-muted hover:text-ink lg:ml-0"
        >
          <span className="sm:hidden">{va ? 'ES' : 'VA'}</span>
          <span className="hidden sm:inline">{va ? 'Castellano' : 'Valencià'}</span>
        </a>
        <WhatsAppButton text={MSG.general} className="min-h-11 shrink-0 px-4 text-[15px] whitespace-nowrap">
          <span className="hidden sm:inline">{va ? 'Parlar per WhatsApp' : 'Hablar por WhatsApp'}</span>
          <span className="sm:hidden">WhatsApp</span>
        </WhatsAppButton>
      </m.header>
    </div>
  );
}
