import { m } from 'framer-motion';
import { Code2, Cpu, GraduationCap, MessageCircle } from 'lucide-react';
import { LANG } from '../lib/lang';
import { reveal } from '../lib/motion';
import { h2, inner } from './ui';

// Sin nombre ni foto (la marca va por delante), pero con la formación real de quien hace el trabajo.
const T = {
  es: {
    eyebrow: 'Detrás de Trazapp',
    title: 'Formación técnica de verdad, trato directo',
    text: 'Trazapp no es una agencia con intermediarios ni una plantilla genérica. Lo desarrolla un técnico superior en Desarrollo de Aplicaciones Web con formación en Ingeniería en Inteligencia Robótica, con un compromiso sencillo: que tu herramienta funcione el primer día y siga funcionando.',
    items: [
      { Icon: GraduationCap, title: 'Técnico Superior en Desarrollo de Aplicaciones Web', text: 'Formación específica en webs y aplicaciones: diseño, programación y bases de datos.' },
      { Icon: Cpu, title: 'Ingeniería en Inteligencia Robótica · Universitat Jaume I', text: 'Rigor de ingeniería: software probado, seguro y pensado para durar.' },
      { Icon: Code2, title: 'Código propio, sin constructores de plantillas', text: 'Cada app y cada web se programan a medida con tecnología actual (React y TypeScript).' },
      { Icon: MessageCircle, title: 'Trato directo desde Castelló', text: 'Hablas siempre con quien desarrolla tu proyecto, sin centralitas ni intermediarios.' },
    ],
  },
  va: {
    eyebrow: 'Darrere de Trazapp',
    title: 'Formació tècnica de veritat, tracte directe',
    text: 'Trazapp no és una agència amb intermediaris ni una plantilla genèrica. El desenvolupa un tècnic superior en Desenvolupament d’Aplicacions Web amb formació en Enginyeria en Intel·ligència Robòtica, amb un compromís senzill: que la teua eina funcione el primer dia i continue funcionant.',
    items: [
      { Icon: GraduationCap, title: 'Tècnic Superior en Desenvolupament d’Aplicacions Web', text: 'Formació específica en webs i aplicacions: disseny, programació i bases de dades.' },
      { Icon: Cpu, title: 'Enginyeria en Intel·ligència Robòtica · Universitat Jaume I', text: 'Rigor d’enginyeria: programari provat, segur i pensat per a durar.' },
      { Icon: Code2, title: 'Codi propi, sense constructors de plantilles', text: 'Cada app i cada web es programen a mida amb tecnologia actual (React i TypeScript).' },
      { Icon: MessageCircle, title: 'Tracte directe des de Castelló', text: 'Parles sempre amb qui desenvolupa el teu projecte, sense centraletes ni intermediaris.' },
    ],
  },
}[LANG];

export function About() {
  return (
    <section id="quien" className="bg-forest py-20 text-white lg:py-28">
      <div className={`${inner} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] lg:gap-16`}>
        <m.div {...reveal()} className="lg:self-center">
          <p className="text-sm font-semibold text-mint">{T.eyebrow}</p>
          <h2 className={`mt-3 ${h2}`}>{T.title}</h2>
          <p className="mt-5 max-w-[40ch] text-lg leading-relaxed text-white/75">{T.text}</p>
        </m.div>
        <m.ul {...reveal(0.1)} className="min-w-0 divide-y divide-white/10 rounded-2xl border border-white/10 bg-forest-2">
          {T.items.map(({ Icon, title, text }) => (
            <li key={title} className="flex gap-4 p-5 sm:p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5 text-mint">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="text-[17px] leading-snug font-bold">{title}</h3>
                <p className="mt-1 text-[16px] leading-relaxed text-white/70">{text}</p>
              </div>
            </li>
          ))}
        </m.ul>
      </div>
    </section>
  );
}
