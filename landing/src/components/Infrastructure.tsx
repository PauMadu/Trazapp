import { m } from 'framer-motion';
import { PRICES } from '../config';
import { EASE } from '../lib/motion';
import { inner, h2 } from './ui';

/* Micro-ilustraciones vectoriales: trazos finos, un acento por dibujo, reaccionan al hover del bloque. */
function LockArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-32 w-auto sm:h-36" aria-hidden>
      <rect x="20" y="22" width="160" height="76" rx="10" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
      <rect x="20" y="22" width="160" height="18" rx="10" fill="#F7F8F7" />
      <rect x="44" y="27" width="112" height="8" rx="4" fill="#fff" stroke="#E5E7EB" />
      <g className="origin-[56px_31px] transition-transform duration-500 group-hover:scale-125">
        <rect x="51" y="29" width="10" height="7" rx="1.5" fill="#047857" />
        <path d="M53 29v-2.5a3 3 0 0 1 6 0V29" fill="none" stroke="#047857" strokeWidth="1.6" />
      </g>
      <rect x="66" y="29.5" width="60" height="3" rx="1.5" fill="#D1D5DB" />
      <rect x="36" y="54" width="70" height="8" rx="4" fill="#111827" />
      <rect x="36" y="68" width="110" height="5" rx="2.5" fill="#E5E7EB" />
      <rect x="36" y="78" width="90" height="5" rx="2.5" fill="#E5E7EB" />
      <circle cx="160" cy="80" r="11" fill="#ECFDF5" className="transition-transform duration-500 group-hover:-translate-y-1" />
      <path d="m155 80 3.5 3.5 6.5-7" fill="none" stroke="#047857" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="transition-transform duration-500 group-hover:-translate-y-1" />
    </svg>
  );
}

function DomainArt() {
  return (
    <svg viewBox="0 0 200 120" className="h-32 w-auto sm:h-36" aria-hidden>
      <rect x="18" y="44" width="164" height="34" rx="8" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
      <text x="32" y="66" fontFamily="DM Sans Variable, DM Sans, sans-serif" fontSize="14" fill="#4B5563">tunegocio</text>
      <text x="101" y="66" fontFamily="DM Sans Variable, DM Sans, sans-serif" fontSize="14" fontWeight="700" fill="#047857" className="transition-opacity duration-300 group-hover:opacity-0">.trazapp.es</text>
      <text x="101" y="66" fontFamily="DM Sans Variable, DM Sans, sans-serif" fontSize="14" fontWeight="700" fill="#B45309" className="opacity-0 transition-opacity duration-300 group-hover:opacity-100">.es</text>
      <path d="M100 30v-8M88 33l-4-6M112 33l4-6" stroke="#D97706" strokeWidth="2" strokeLinecap="round" className="opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
    </svg>
  );
}

function EuArt() {
  const stars = Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    return { x: 100 + Math.cos(a) * 30, y: 60 + Math.sin(a) * 30 };
  });
  return (
    <svg viewBox="0 0 200 120" className="h-32 w-auto sm:h-36" aria-hidden>
      <path d="M100 18 140 32v26c0 24-17 38-40 46-23-8-40-22-40-46V32Z" fill="#fff" stroke="#E5E7EB" strokeWidth="2" />
      <g className="origin-[100px_60px] transition-transform duration-[1200ms] ease-out group-hover:rotate-[30deg]">
        {stars.map((s, i) => <circle key={i} cx={s.x} cy={s.y} r="2.6" fill="#D97706" />)}
      </g>
      <rect x="90" y="56" width="20" height="16" rx="3" fill="#047857" />
      <path d="M94 56v-5a6 6 0 0 1 12 0v5" fill="none" stroke="#047857" strokeWidth="2.4" />
    </svg>
  );
}

const ITEMS = [
  {
    title: 'Alojamiento con HTTPS incluido',
    text: 'Publicamos tu web o tu app en la nube de Google (Firebase Hosting), con certificado SSL, sin que contrates ni configures nada. Desde el primer día en tunegocio.trazapp.es, gratis.',
    art: <LockArt />,
    span: 'md:col-span-2 lg:col-span-1',
  },
  {
    title: 'Dominio propio, opcional',
    text: `.es o .com por ${PRICES.domain} €/año, a tu nombre y a precio de coste. Sin cuotas escondidas.`,
    art: <DomainArt />,
    span: '',
  },
  {
    title: 'Datos en la UE (RGPD)',
    text: 'Las apps guardan los datos en servidores europeos, cada empresa ve solo lo suyo y con permisos distintos para gerente y trabajadores.',
    art: <EuArt />,
    span: '',
  },
];

export function Infrastructure() {
  return (
    <section id="infraestructura" className="pb-20 lg:pb-28">
      <div className={inner}>
        <m.h2
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.75, ease: EASE }}
          className={`${h2} max-w-2xl`}
        >
          Todo lo técnico, resuelto y a tu nombre
        </m.h2>
        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-[minmax(0,6fr)_minmax(0,5fr)_minmax(0,5fr)]">
          {ITEMS.map((it, i) => (
            <m.article
              key={it.title}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.7, ease: EASE, delay: i * 0.08 }}
              whileHover={{ y: -4 }}
              className={`card group flex min-w-0 flex-col rounded-2xl p-6 transition-shadow hover:shadow-[0_18px_40px_-20px_rgb(7_36_27/0.35)] sm:p-7 ${it.span}`}
            >
              <div className={`flex items-center rounded-xl bg-canvas ${i === 0 ? 'justify-center py-8' : 'justify-start px-2 py-5'}`}>{it.art}</div>
              <h3 className={`mt-5 font-extrabold ${i === 0 ? 'text-2xl' : 'text-xl'}`}>{it.title}</h3>
              <p className="mt-2 text-[16px] leading-relaxed text-muted">{it.text}</p>
            </m.article>
          ))}
        </div>
      </div>
    </section>
  );
}
