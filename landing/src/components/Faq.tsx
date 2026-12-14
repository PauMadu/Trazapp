import { useId, useState } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { Plus } from 'lucide-react';
import { FAQ, FAQ_VA } from '../config';
import { LANG } from '../lib/lang';
import { EASE, reveal } from '../lib/motion';
import { h2, inner } from './ui';

function Item({ q, a, open, onToggle }: { q: string; a: string; open: boolean; onToggle: () => void }) {
  const id = useId();
  return (
    <div className="border-b border-line last:border-b-0">
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="flex min-h-16 w-full items-center justify-between gap-4 py-4 text-left text-[17px] leading-snug font-semibold hover:text-primary"
        >
          {q}
          <span className="grid size-8 shrink-0 place-items-center rounded-lg border border-line bg-white">
            <m.span animate={{ rotate: open ? 45 : 0 }} transition={{ duration: 0.3, ease: EASE }} className="grid place-items-center">
              <Plus className="size-4" aria-hidden />
            </m.span>
          </span>
        </button>
      </h3>
      <AnimatePresence initial={false}>
        {open && (
          <m.div
            id={id}
            role="region"
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: EASE }}
            className="overflow-hidden"
          >
            <p className="max-w-[60ch] pb-5 text-[16px] leading-relaxed text-muted">{a}</p>
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

const va = LANG === 'va';

export function Faq() {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <section id="faq" className="py-20 lg:py-28">
      <div className={`${inner} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <m.div {...reveal()}>
          <h2 className={h2}>{va ? 'Preguntes freqüents' : 'Preguntas frecuentes'}</h2>
          <p className="mt-4 max-w-sm text-lg text-muted">
            {va
              ? 'El que ens pregunten abans de començar. Hi falta la teua? Escriu-nos per WhatsApp.'
              : 'Lo que nos preguntan antes de empezar. ¿Falta la tuya? Escríbenos por WhatsApp.'}
          </p>
        </m.div>
        <m.div {...reveal(0.1)} className="card min-w-0 rounded-2xl px-5 sm:px-7">
          {(va ? FAQ_VA : FAQ).map((f, i) => (
            <Item key={f.q} q={f.q} a={f.a} open={open === i} onToggle={() => setOpen(open === i ? null : i)} />
          ))}
        </m.div>
      </div>
    </section>
  );
}
