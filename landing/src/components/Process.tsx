import { useRef } from 'react';
import { m, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import { EASE, reveal } from '../lib/motion';
import { h2, inner } from './ui';

const STEPS = [
  { title: 'Nos cuentas qué necesitas por WhatsApp en 2 minutos.', text: 'Sin reuniones largas ni formularios: un audio o cuatro líneas bastan.' },
  { title: 'Te enseñamos una propuesta funcional adaptada.', text: 'No un PDF: una versión que puedes tocar, con tu caso concreto.' },
  { title: 'La estrenas con tu logo y lista para usar en días.', text: 'Publicada con HTTPS y con nosotros detrás si necesitas cambios.' },
];

export function Process() {
  const reduce = useReducedMotion();
  const ref = useRef<HTMLOListElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 75%', 'end 55%'] });
  const progress = useSpring(scrollYProgress, { stiffness: 120, damping: 30, restDelta: 0.001 });

  return (
    <section id="proceso" className="border-y border-line bg-white py-20 lg:py-28">
      <div className={`${inner} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <m.div {...reveal()} className="lg:sticky lg:top-32 lg:self-start">
          <h2 className={h2}>¿Cómo trabajamos?</h2>
          <p className="mt-4 max-w-sm text-lg text-muted">Tres pasos, sin tecnicismos y con un precio cerrado antes de empezar.</p>
        </m.div>

        <ol ref={ref} className="relative space-y-6">
          {/* Raíl gris + línea verde que se rellena con el scroll */}
          <span aria-hidden className="absolute top-7 bottom-7 left-[27px] w-0.5 rounded-full bg-line" />
          <m.span aria-hidden style={{ scaleY: reduce ? 1 : progress }} className="absolute top-7 bottom-7 left-[27px] w-0.5 origin-top rounded-full bg-primary" />
          {STEPS.map((s, i) => (
            <m.li
              key={s.title}
              initial={{ opacity: 0, x: 12 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, ease: EASE }}
              className="relative flex gap-5"
            >
              <m.span
                initial={{ backgroundColor: '#FFFFFF', color: '#111827' }}
                whileInView={{ backgroundColor: '#047857', color: '#FFFFFF' }}
                viewport={{ once: true, margin: '-30% 0px' }}
                transition={{ duration: 0.4, delay: 0.15 }}
                className="relative z-10 grid size-14 shrink-0 place-items-center rounded-full border border-line font-display text-xl font-extrabold shadow-sm"
              >
                {i + 1}
              </m.span>
              <div className="card min-w-0 flex-1 rounded-2xl p-6">
                <h3 className="text-xl leading-snug font-extrabold">{s.title}</h3>
                <p className="mt-1.5 text-[16px] text-muted">{s.text}</p>
              </div>
            </m.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
