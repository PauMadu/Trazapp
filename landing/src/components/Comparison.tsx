import { m } from 'framer-motion';
import { Check, Minus } from 'lucide-react';
import { PRICES } from '../config';
import { reveal } from '../lib/motion';
import { SectionIntro, inner } from './ui';

const COLS = ['Software estándar (SaaS)', 'Agencia o freelance clásico', 'Trazapp'] as const;
const ROWS = [
  { label: 'Complejidad', values: ['Mil funciones genéricas que tu equipo no usa', 'Depende del proyecto; muchas reuniones', 'Solo lo que necesitas, con botones grandes'] },
  { label: 'Plazo', values: ['Inmediato, pero adaptas tu negocio al programa', 'Semanas o meses', 'Propuesta funcional primero; web en días'] },
  { label: 'Modelo de precio', values: ['Cuota por usuario que crece con tu equipo', 'Presupuesto alto por adelantado', `Desde ${PRICES.web.setup} € (web) o ${PRICES.app.setup} € + ${PRICES.app.monthly} €/mes (app), sin cuotas por usuario`] },
  { label: 'Soporte', values: ['Tickets y centros de ayuda', 'Variable una vez entregado', 'Directo por WhatsApp, en Castellón'] },
];

export function Comparison() {
  return (
    <section id="por-que" className="py-20 lg:py-28">
      <div className={inner}>
        <SectionIntro eyebrow="Por qué Trazapp" title="Lo que te ahorras frente a las alternativas" text="Sin tecnicismos: así se compara con lo que probablemente ya has mirado." />

        {/* Escritorio: tabla real */}
        <m.div {...reveal()} className="card mt-12 hidden overflow-hidden rounded-2xl md:block">
          <table className="w-full table-fixed text-left text-[15px]">
            <caption className="sr-only">Comparativa entre software estándar, agencia clásica y Trazapp</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="w-[18%] p-5"><span className="sr-only">Aspecto</span></th>
                {COLS.map((c, i) => (
                  <th key={c} scope="col" className={`p-5 font-display text-[17px] font-extrabold tracking-[-0.02em] ${i === 2 ? 'bg-forest text-white' : ''}`}>{c}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {ROWS.map((r, k) => (
                <tr key={r.label} className={k < ROWS.length - 1 ? 'border-b border-line' : ''}>
                  <th scope="row" className="p-5 font-semibold">{r.label}</th>
                  {r.values.map((v, i) => (
                    <td key={i} className={`p-5 align-top leading-snug ${i === 2 ? 'bg-forest font-semibold text-white' : 'text-muted'}`}>
                      <span className="flex gap-2">
                        {i === 2 ? <Check className="mt-0.5 size-4 shrink-0 text-mint" strokeWidth={3} aria-hidden /> : <Minus className="mt-0.5 size-4 shrink-0 text-zinc-400" aria-hidden />}
                        {v}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </m.div>

        {/* Móvil: una tarjeta por aspecto, Trazapp destacado */}
        <div className="mt-10 space-y-4 md:hidden">
          {ROWS.map((r) => (
            <m.div key={r.label} {...reveal()} className="card overflow-hidden rounded-2xl">
              <p className="border-b border-line px-5 py-3 font-display text-lg font-extrabold">{r.label}</p>
              <dl className="divide-y divide-line">
                {r.values.map((v, i) => (
                  <div key={i} className={`px-5 py-3 ${i === 2 ? 'bg-forest text-white' : ''}`}>
                    <dt className={`text-sm font-semibold ${i === 2 ? 'text-mint' : 'text-muted'}`}>{COLS[i]}</dt>
                    <dd className={`mt-0.5 text-[15px] leading-snug ${i === 2 ? 'font-semibold' : 'text-muted'}`}>{v}</dd>
                  </div>
                ))}
              </dl>
            </m.div>
          ))}
        </div>
      </div>
    </section>
  );
}
