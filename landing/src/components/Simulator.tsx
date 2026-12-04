import { useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Check, Info, MessageCircle } from 'lucide-react';
import { BUSINESSES, NEEDS, PRICES } from '../config';
import { EASE, reveal } from '../lib/motion';
import { euro, wa } from '../lib/whatsapp';
import { SectionIntro, inner } from './ui';

type BusinessId = (typeof BUSINESSES)[number]['id'];
type NeedId = (typeof NEEDS)[number]['id'];

const chip = (on: boolean) =>
  `min-h-11 rounded-lg border px-4 text-[15px] font-semibold transition-colors ${
    on ? 'border-primary bg-primary text-white' : 'border-line bg-white hover:border-zinc-300'
  }`;

export function Simulator() {
  const [biz, setBiz] = useState<BusinessId>('reformas');
  const [needs, setNeeds] = useState<NeedId[]>(['horario']);

  const business = BUSINESSES.find((b) => b.id === biz) ?? BUSINESSES[0];
  const chosen = NEEDS.filter((n) => needs.includes(n.id));
  const needsApp = chosen.some((n) => n.line === 'app');
  const needsWeb = chosen.some((n) => n.line === 'web');
  const custom = needs.includes('custom');
  const modules = chosen.flatMap((n) => n.modules);

  const toggle = (id: NeedId) => setNeeds((x) => (x.includes(id) ? x.filter((i) => i !== id) : [...x, id]));

  const priceLines = [
    needsApp && { label: custom ? 'App de gestión a medida' : 'App de gestión', value: `desde ${euro(PRICES.app.setup)} + ${PRICES.app.monthly} €/mes`, note: custom ? 'según alcance' : 'nube, copias y soporte' },
    needsWeb && { label: 'Web rápida', value: `desde ${euro(PRICES.web.setup)}`, note: 'pago único' },
  ].filter(Boolean) as { label: string; value: string; note: string }[];

  const message = [
    'Hola, he montado mi sistema en la web de Trazapp:',
    `• Negocio: ${business.label}`,
    `• Necesito: ${chosen.map((n) => n.label).join(', ')}`,
    `• Precio orientativo: ${priceLines.map((p) => `${p.label} ${p.value}`).join(' + ')}`,
    '¿Me cuentas cómo lo haríais y el precio cerrado?',
  ].join('\n');

  return (
    <section id="simulador" className="border-y border-line bg-white py-20 lg:py-28">
      <div className={inner}>
        <SectionIntro
          eyebrow="Simulador"
          title="Monta tu sistema en 20 segundos"
          text="Elige tu tipo de negocio y lo que necesitas. Te enseñamos qué módulos tendría y desde cuánto, sin letra pequeña."
        />

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-10">
          <m.div {...reveal()} className="min-w-0 space-y-8">
            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold text-muted">1. Tu negocio</legend>
              <div className="mt-3 flex flex-wrap gap-2">
                {BUSINESSES.map((b) => (
                  <m.button key={b.id} type="button" whileTap={{ scale: 0.97 }} aria-pressed={b.id === biz} onClick={() => setBiz(b.id)} className={chip(b.id === biz)}>
                    {b.label}
                  </m.button>
                ))}
              </div>
            </fieldset>

            <fieldset className="min-w-0">
              <legend className="text-sm font-semibold text-muted">2. Lo que necesitas (puedes marcar varias)</legend>
              <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {NEEDS.map((n) => {
                  const on = needs.includes(n.id);
                  return (
                    <m.button
                      key={n.id}
                      type="button"
                      whileTap={{ scale: 0.98 }}
                      aria-pressed={on}
                      onClick={() => toggle(n.id)}
                      className={`flex min-h-14 items-center gap-3 rounded-lg border px-4 text-left text-[15px] font-semibold transition-colors ${
                        on ? 'border-primary bg-brand-soft' : 'border-line bg-white hover:border-zinc-300'
                      }`}
                    >
                      <span className={`grid size-5 shrink-0 place-items-center rounded-md border-2 transition-colors ${on ? 'border-primary bg-primary text-white' : 'border-zinc-300'}`}>
                        {on && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
                      </span>
                      {n.label}
                    </m.button>
                  );
                })}
              </div>
            </fieldset>

            <p className="rounded-lg border border-line bg-canvas px-4 py-3 text-[15px] leading-relaxed text-muted">
              <strong className="font-semibold text-ink">{business.label}:</strong> {business.note}
            </p>
          </m.div>

          <m.div {...reveal(0.1)} className="card min-w-0 rounded-2xl p-6 sm:p-8" aria-live="polite">
            {chosen.length === 0 ? (
              <p className="py-10 text-center text-[16px] text-muted">Marca al menos una necesidad para ver tu sistema.</p>
            ) : (
              <>
                <p className="text-sm font-semibold text-muted">Módulos recomendados</p>
                <ul className="mt-3 space-y-2">
                  <AnimatePresence initial={false}>
                    {modules.map((mod) => (
                      <m.li
                        key={mod}
                        layout
                        initial={{ opacity: 0, x: -8 }}
                        animate={{ opacity: 1, x: 0 }}
                        exit={{ opacity: 0, x: 8 }}
                        transition={{ duration: 0.3, ease: EASE }}
                        className="flex gap-2.5 text-[16px] leading-snug"
                      >
                        <Check className="mt-0.5 size-4 shrink-0 text-primary" strokeWidth={3} aria-hidden /> {mod}
                      </m.li>
                    ))}
                  </AnimatePresence>
                </ul>

                <div className="mt-6 space-y-3 border-t border-line pt-5">
                  {priceLines.map((p) => (
                    <div key={p.label} className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                      <span className="text-[15px] text-muted">{p.label} <span className="text-sm">({p.note})</span></span>
                      <span className="font-display text-xl font-extrabold tracking-[-0.03em] tabular-nums">{p.value}</span>
                    </div>
                  ))}
                  {needsApp && needsWeb && (
                    <p className="flex items-baseline justify-between gap-4 rounded-lg bg-brand-soft px-3 py-2 text-[15px]">
                      <span className="font-semibold text-primary">Todo junto, orientativo</span>
                      <span className="font-display text-lg font-extrabold tabular-nums">desde {euro(PRICES.app.setup + PRICES.web.setup)} + {PRICES.app.monthly} €/mes</span>
                    </p>
                  )}
                </div>

                <p className="mt-4 flex items-start gap-2 text-sm leading-relaxed text-muted">
                  <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
                  Sin cuotas por usuario: añade a todo tu equipo sin pagar más. Te damos el precio cerrado antes de empezar.
                </p>

                <m.a
                  href={wa(message)}
                  target="_blank"
                  rel="noopener noreferrer"
                  whileHover={{ scale: 1.02 }}
                  whileTap={{ scale: 0.98 }}
                  data-testid="sim-whatsapp"
                  className="mt-6 flex min-h-14 items-center justify-center gap-2 rounded-lg bg-primary px-4 text-center text-[17px] font-bold text-white hover:bg-primary-hover"
                >
                  <MessageCircle className="size-5 shrink-0" aria-hidden /> Enviar esta configuración por WhatsApp
                </m.a>
              </>
            )}
          </m.div>
        </div>
      </div>
    </section>
  );
}
