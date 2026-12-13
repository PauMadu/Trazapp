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
      <div className={inner}>
        {/* Forma propia: cabecera a lo ancho + rejilla 2 × 2 (Process y FAQ, que vienen después, usan 2/3 en columnas). */}
        <SectionIntro dark eyebrow={T.eyebrow} title={T.title} text={T.text} />
        <ul className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {T.items.map(({ Icon, title, text }, i) => (
            <m.li key={title} {...reveal(i * 0.06)} className="flex min-w-0 gap-4 rounded-2xl border border-white/10 bg-forest-2 p-5 sm:p-6">
              <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-white/5 text-mint">
                <Icon className="size-5" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="text-[17px] leading-snug font-bold">{title}</h3>
                <p className="mt-1 text-[16px] leading-relaxed text-white/70">{text}</p>
              </div>
            </m.li>
          ))}
        </ul>
      </div>
    </section>
  );
}
