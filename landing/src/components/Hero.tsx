import { ArrowRight, ClipboardList, Clock, Lock, Package, Palette, ShieldCheck } from 'lucide-react';
import { m } from 'framer-motion';
import { MSG } from '../config';
import { rise, stagger } from '../lib/motion';
import { LANG } from '../lib/lang';
import { ActionLink, WhatsAppButton, h2, inner } from './ui';
import { PhoneStage, useStoryProgress } from './PhoneStage';

const T = {
  es: {
    chip: 'Apps de gestión y webs rápidas · Castellón',
    h1: 'Digitaliza tu negocio sin',
    mark: 'complicaciones',
    sub: 'Apps de gestión a medida y webs profesionales, listas en días y con tu logo.',
    demos: 'Probar demos sin registro',
    whatsapp: 'Hablar por WhatsApp',
    trust: ['Con tu logo y tus colores', 'HTTPS incluido', 'Datos en la UE (RGPD)'],
    storyTitle: 'Un día de trabajo, en tres toques',
    steps: [
      { label: 'Fichar', title: 'Fichan desde donde estén', text: 'Entrada, pausas y salida con un toque. El registro horario, listo en PDF o CSV.' },
      { label: 'Partes', title: 'El parte llega completo', text: 'Con fotos, horas y material. Lo ves al momento, sin papeles.' },
      { label: 'Material', title: 'El stock avisa antes de que falte', text: 'Se descuenta solo y te avisa cuando queda poco.' },
    ],
  },
  va: {
    chip: 'Apps de gestió i webs ràpides · Castelló',
    h1: 'Digitalitza el teu negoci sense',
    mark: 'complicacions',
    sub: 'Apps de gestió a mida i webs professionals, llestes en dies i amb el teu logo.',
    demos: 'Provar demos sense registre',
    whatsapp: 'Parlar per WhatsApp',
    trust: ['Amb el teu logo i els teus colors', 'HTTPS inclòs', 'Dades a la UE (RGPD)'],
    storyTitle: 'Un dia de treball, en tres tocs',
    steps: [
      { label: 'Fitxar', title: 'Fitxen des d’on estiguen', text: 'Entrada, pauses i eixida amb un toc. El registre horari, llest en PDF o CSV.' },
      { label: 'Parts', title: 'El part arriba complet', text: 'Amb fotos, hores i material. Ho veus al moment, sense papers.' },
      { label: 'Material', title: 'L’estoc avisa abans que falte', text: 'Es descompta sol i t’avisa quan en queda poc.' },
    ],
  },
}[LANG];

const STEP_ICONS = [Clock, ClipboardList, Package];

/**
 * Hero + recorrido: el texto del hero y los tres pasos van a la izquierda; el móvil 3D, fijo (sticky) a la derecha
 * (en móvil, arriba), cambia de pose y de pantalla según el paso que se lee. Es la única animación con intención
 * de la página (DESIGN_SYSTEM §4.3 y §9).
 */
export function Hero() {
  const { anchor, k, stop } = useStoryProgress();

  return (
    <section id="inicio" className="relative overflow-x-clip">
      <div className={`${inner} relative grid grid-cols-1 lg:grid-cols-[minmax(0,11fr)_minmax(0,9fr)] lg:gap-x-12`}>
        {/* initial={false}: el texto se pinta ya visible (es el LCP de la página). */}
        <m.div
          ref={anchor(0)}
          variants={stagger}
          initial={false}
          animate="show"
          className="flex min-w-0 flex-col pt-28 pb-12 sm:pt-36 lg:col-start-1 lg:row-start-1 lg:min-h-svh lg:justify-center lg:py-28"
        >
          <m.p variants={rise} className="card inline-flex items-center gap-2 self-start rounded-lg px-3 py-1.5 text-sm font-semibold text-muted">
            <span className="inline-flex size-2 rounded-full bg-primary" aria-hidden />
            {T.chip}
          </m.p>

          <m.h1 variants={rise} className="mt-6 text-[clamp(2.125rem,5.2vw,4rem)] leading-[1.03] font-extrabold">
            {T.h1}{' '}
            <span className="relative inline-block whitespace-nowrap">
              {T.mark}
              <svg viewBox="0 0 300 14" preserveAspectRatio="none" className="absolute -bottom-2 left-0 h-3.5 w-full overflow-visible" aria-hidden>
                <path d="M3 10 C 70 3, 150 2, 215 6 S 285 11, 297 5" fill="none" stroke="var(--color-accent)" strokeWidth="4.5" strokeLinecap="round" />
              </svg>
            </span>
            .
          </m.h1>

          <m.p variants={rise} className="mt-7 max-w-[36em] text-lg leading-relaxed text-muted">{T.sub}</m.p>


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

        {/* En móvil este bloque envuelve móvil + pasos (para que el sticky dure todo el recorrido);
            en escritorio desaparece (contents) y sus hijos se colocan en la rejilla. */}
        <div className="lg:contents">
        <div className="sticky top-0 z-10 bg-canvas pt-[4.75rem] pb-2 [@media(max-height:500px)]:static lg:static lg:col-start-2 lg:row-span-2 lg:row-start-1 lg:bg-transparent lg:p-0">
          <PhoneStage k={k} stop={stop} />
        </div>

        <section aria-labelledby="dia-titulo" className="min-w-0 pt-4 pb-16 lg:col-start-1 lg:row-start-2 lg:pt-0 lg:pb-28">
          <h2 id="dia-titulo" className={h2}>{T.storyTitle}</h2>
          <ol className="mt-6">
            {T.steps.map((s, i) => {
              const Icon = STEP_ICONS[i];
              const current = stop === i + 1;
              return (
                <li
                  key={s.label}
                  ref={anchor(i + 1)}
                  aria-current={current ? 'step' : undefined}
                  className={`flex min-h-[42svh] flex-col justify-center border-l-2 py-10 pl-5 transition-colors duration-500 motion-reduce:transition-none lg:min-h-[60svh] lg:pl-7 ${current ? 'border-primary' : 'border-line'}`}
                >
                  <p className="flex items-center gap-2 text-sm font-semibold text-accent-ink">
                    <Icon className="size-4" aria-hidden /> {i + 1} de 3 · {s.label}
                  </p>
                  <h3 className="mt-3 max-w-[18ch] text-[1.75rem] leading-tight font-extrabold sm:text-[2rem]">{s.title}</h3>
                  <p className="mt-4 max-w-[34em] text-lg leading-relaxed text-muted">{s.text}</p>
                </li>
              );
            })}
          </ol>
        </section>
        </div>
      </div>
    </section>
  );
}
