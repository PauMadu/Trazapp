import { m } from 'framer-motion';
import { Code2, Cpu, GraduationCap, MessageCircle } from 'lucide-react';
import { LANG } from '../lib/lang';
import { reveal } from '../lib/motion';
import { SectionIntro, inner } from './ui';

// Sin nombre ni foto (la marca va por delante), pero con la formación real de quien hace el trabajo.
const T = {
  es: {
    eyebrow: 'Detrás de Trazapp',
    title: 'Formación técnica de verdad, trato directo',
    text: 'Sin agencias ni intermediarios: hablas siempre con quien programa tu app o tu web.',
    items: [
      { Icon: Cpu, title: 'Graduado en Ingeniería en Inteligencia Robótica (UJI)' },
      { Icon: GraduationCap, title: 'Técnico Superior en Desarrollo de Aplicaciones Web' },
      { Icon: Code2, title: 'Código propio, sin plantillas' },
      { Icon: MessageCircle, title: 'Trato directo desde Castelló' },
    ],
  },
  va: {
    eyebrow: 'Darrere de Trazapp',
    title: 'Formació tècnica de veritat, tracte directe',
    text: 'Sense agències ni intermediaris: parles sempre amb qui programa la teua app o la teua web.',
    items: [
      { Icon: Cpu, title: 'Graduat en Enginyeria en Intel·ligència Robòtica (UJI)' },
      { Icon: GraduationCap, title: 'Tècnic Superior en Desenvolupament d’Aplicacions Web' },
      { Icon: Code2, title: 'Codi propi, sense plantilles' },
      { Icon: MessageCircle, title: 'Tracte directe des de Castelló' },
    ],
  },
}[LANG];

export function About() {
  return (
    <section id="quien" className="bg-forest py-20 text-white lg:py-28">
      <div className={inner}>
        {/* Forma propia: cabecera a lo ancho + rejilla 2 × 2 (la FAQ, que viene después, usa 2/3 en columnas). */}
        <SectionIntro dark eyebrow={T.eyebrow} title={T.title} text={T.text} />
        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {T.items.map(({ Icon, title }, i) => (
            <m.li key={title} {...reveal(i * 0.06)} className="flex min-w-0 items-center gap-4 rounded-2xl border border-white/10 bg-forest-2 p-5">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5 text-mint">
                <Icon className="size-5" aria-hidden />
              </span>
              <p className="min-w-0 text-[17px] leading-snug font-semibold">{title}</p>
            </m.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
