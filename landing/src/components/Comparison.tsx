import { m } from 'framer-motion';
import { Check, Minus } from 'lucide-react';
import { reveal } from '../lib/motion';
import { SectionIntro, inner } from './ui';
import { t } from '../lib/lang';

const COLS = [t('Software estándar (SaaS)', 'Programari estàndard (SaaS)'), t('Agencia o freelance clásico', 'Agència o freelance clàssic'), 'Trazapp'];
const ROWS = [
  { label: t('Complejidad', 'Complexitat'), values: [t('Mil funciones que no usas', 'Mil funcions que no uses'), t('Muchas reuniones', 'Moltes reunions'), t('Solo lo que necesitas', 'Només el que necessites')] },
  { label: t('Plazo', 'Termini'), values: [t('Te adaptas tú al programa', 'T’adaptes tu al programa'), t('Semanas o meses', 'Setmanes o mesos'), t('Web en días; app con fecha cerrada', 'Web en dies; app amb data tancada')] },
  { label: t('Precio', 'Preu'), values: [t('Cuota por cada usuario', 'Quota per cada usuari'), t('Presupuesto alto por adelantado', 'Pressupost alt per avançat'), t('Precio fijo, sin cuotas por usuario', 'Preu fix, sense quotes per usuari')] },
  { label: t('Soporte', 'Suport'), values: [t('Tickets', 'Tiquets'), t('Variable tras la entrega', 'Variable després de l’entrega'), t('Directo por WhatsApp', 'Directe per WhatsApp')] },
];

export function Comparison() {
  return (
    <section id="por-que" className="py-20 lg:py-28">
      <div className={inner}>
        <SectionIntro eyebrow={t('Por qué Trazapp', 'Per què Trazapp')} title={t('Ventajas frente a las alternativas', 'Avantatges davant de les alternatives')} />

        {/* Escritorio: tabla real */}
        <m.div {...reveal()} className="card mt-12 hidden overflow-hidden rounded-2xl md:block">
          <table className="w-full table-fixed text-left text-[15px]">
            <caption className="sr-only">{t('Comparativa entre software estándar, agencia clásica y Trazapp', 'Comparativa entre programari estàndard, agència clàssica i Trazapp')}</caption>
            <thead>
              <tr className="border-b border-line">
                <th scope="col" className="w-[18%] p-5"><span className="sr-only">{t('Aspecto', 'Aspecte')}</span></th>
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
