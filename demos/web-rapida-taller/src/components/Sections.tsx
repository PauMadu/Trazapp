import { useEffect, useState } from 'react';
import {
  ArrowRight, BadgeEuro, CalendarCheck, CreditCard, ExternalLink, MapPin, MessageCircle, Navigation, Phone,
  ShieldCheck, Star, Truck, Wrench,
} from 'lucide-react';
import { BUSINESS, HOURS, TRAZAPP } from '../config';
import { SERVICES, euros, fromPrice } from '../pricing';
import { openStatus, todayIndex } from '../lib/hours';
import { Logo, MapArt } from './Art';

const waBase = `https://wa.me/${BUSINESS.whatsapp}`;
const gutter = 'px-[max(5vw,16px)]';
const inner = 'mx-auto w-full max-w-[1200px]';

// --- Barra de demo (Trazapp) -------------------------------------------------------

export function DemoBar() {
  if (!TRAZAPP.show) return null;
  return (
    <div className={`bg-black text-[13px] text-white/75 ${gutter}`}>
      <p className={`${inner} flex flex-wrap items-center justify-center gap-x-2 py-2 text-center`}>
        <span>
          Demo de Web Rápida creada con <strong className="font-semibold text-white">Trazapp</strong> ({TRAZAPP.price}) · negocio ficticio
        </span>
        <a href={TRAZAPP.url} className="inline-flex items-center gap-1 font-semibold text-signal hover:underline">
          Volver a Trazapp <ArrowRight className="size-3.5" aria-hidden />
        </a>
      </p>
    </div>
  );
}

// --- Cabecera --------------------------------------------------------------------------

const NAV = [
  ['#servicios', 'Servicios'],
  ['#presupuesto', 'Presupuesto'],
  ['#opiniones', 'Opiniones'],
  ['#ubicacion', 'Dónde estamos'],
] as const;

export function Header() {
  return (
    <header className={`sticky top-0 z-40 border-b border-black/5 bg-white/95 backdrop-blur ${gutter}`}>
      <div className={`${inner} flex h-16 items-center gap-6`}>
        <a href="#inicio" aria-label={`${BUSINESS.name}, inicio`}>
          <Logo name={BUSINESS.name} />
        </a>
        <nav className="ml-auto hidden items-center gap-6 text-[15px] font-semibold md:flex" aria-label="Secciones">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="text-slate-600 hover:text-asphalt">{label}</a>
          ))}
        </nav>
        <a
          href={`tel:${BUSINESS.phoneTel}`}
          className="ml-auto flex h-11 items-center gap-2 rounded-full bg-asphalt px-4 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-asphalt-2 md:ml-0"
        >
          <Phone className="size-4 text-signal" aria-hidden /> {BUSINESS.phoneDisplay}
        </a>
      </div>
    </header>
  );
}

// --- Servicios ----------------------------------------------------------------------------

export function Services({ onPick }: { onPick: (id: string) => void }) {
  return (
    <section id="servicios" className={`py-16 sm:py-20 ${gutter}`}>
      <div className={inner}>
        <div className="max-w-2xl">
          <h2 className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">Lo que hacemos cada día</h2>
          <p className="mt-3 text-lg text-slate-600">Precios con IVA, mano de obra incluida. Toca un servicio para calcular el tuyo.</p>
        </div>
        <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {SERVICES.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.id}
                type="button"
                onClick={() => onPick(s.id)}
                className="group flex flex-col rounded-2xl border border-slate-200 p-6 text-left transition hover:border-asphalt hover:shadow-lg"
              >
                <span className="grid size-12 place-items-center rounded-xl bg-asphalt text-signal">
                  <Icon className="size-6" aria-hidden />
                </span>
                <span className="mt-4 text-xl font-bold">{s.name}</span>
                <span className="mt-1 flex-1 text-[15px] text-slate-600">{s.description}</span>
                <span className="mt-5 flex items-end justify-between gap-3 border-t border-slate-100 pt-4">
                  <span>
                    <span className="block text-xs font-semibold text-slate-500">Desde</span>
                    <span className="font-display text-3xl leading-none font-bold">{euros(fromPrice(s))}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-[15px] font-semibold text-asphalt group-hover:underline">
                    Calcular <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// --- Por qué elegirnos ----------------------------------------------------------------------

const REASONS = [
  { icon: BadgeEuro, big: '0 sorpresas', title: 'Precio cerrado antes de empezar', text: 'Si al desmontar aparece algo más, te llamamos y decides tú.' },
  { icon: CalendarCheck, big: '24 h', title: 'Cita en un día', text: 'Y la mayoría de trabajos, listos el mismo día.' },
  { icon: ShieldCheck, big: '2 años', title: 'Garantía en todo', text: 'Piezas y mano de obra, por escrito en tu factura.' },
  { icon: Truck, big: '15 €', title: 'Te recogemos el coche', text: `En ${BUSINESS.serviceArea}, y te lo devolvemos listo.` },
  { icon: Wrench, big: '25 años', title: 'Mecánicos de la zona', text: 'Te enseñamos las piezas cambiadas, sin tecnicismos.' },
  { icon: CreditCard, big: 'Bizum', title: 'Paga como prefieras', text: 'Tarjeta, Bizum o efectivo. Factura al momento.' },
];

export function WhyUs() {
  return (
    <section className={`bg-asphalt py-16 text-white sm:py-20 ${gutter}`} aria-labelledby="why-title">
      <div className={inner}>
        <h2 id="why-title" className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">Por qué volver a Garbí</h2>
        <div className="road-dash mt-5 h-1.5 w-full max-w-md opacity-90" aria-hidden />
        <div className="mt-10 grid gap-x-8 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
          {REASONS.map((r) => (
            <div key={r.title} className="flex gap-4">
              <r.icon className="mt-1 size-7 shrink-0 text-signal" aria-hidden />
              <div>
                <p className="font-display text-4xl leading-none font-bold text-signal">{r.big}</p>
                <h3 className="mt-2 text-lg font-bold">{r.title}</h3>
                <p className="mt-1 text-[15px] text-white/70">{r.text}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- Opiniones ----------------------------------------------------------------------------

const REVIEWS = [
  { name: 'Marta S.', car: 'Renault Clio', text: 'Calculé el precio de los neumáticos en la web, pedí cita por WhatsApp y me cobraron exactamente eso. En una hora estaba fuera.' },
  { name: 'Josep V.', car: 'Ford Transit', text: 'Me recogieron la furgoneta en el almacén de Almassora y me la devolvieron con la pre-ITV hecha. Así da gusto.' },
  { name: 'Lucía R.', car: 'Kia Sportage', text: 'Me enseñaron las pastillas gastadas antes de cambiarlas y el precio no subió ni un euro. Ya tengo taller.' },
];

function Stars({ value, className = 'size-5' }: { value: number; className?: string }) {
  return (
    <span className="flex" aria-label={`${String(value).replace('.', ',')} de 5 estrellas`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`${className} ${i < Math.round(value) ? 'fill-signal text-signal' : 'text-slate-300'}`} aria-hidden />
      ))}
    </span>
  );
}

export function Reviews() {
  return (
    <section id="opiniones" className={`bg-concrete py-16 sm:py-20 ${gutter}`}>
      <div className={`${inner} grid gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)]`}>
        <div>
          <h2 className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">Lo que dicen</h2>
          <p className="mt-6 font-display text-7xl leading-none font-bold">{String(BUSINESS.rating.value).replace('.', ',')}</p>
          <div className="mt-2"><Stars value={BUSINESS.rating.value} className="size-6" /></div>
          <p className="mt-2 text-slate-600">{BUSINESS.rating.count} reseñas en Google</p>
          <p className="mt-4 text-xs text-slate-500">Reseñas y valoración de ejemplo (negocio ficticio).</p>
        </div>
        <div className="grid gap-4 md:grid-cols-3">
          {REVIEWS.map((r) => (
            <figure key={r.name} className="flex flex-col rounded-2xl bg-white p-6 shadow-sm">
              <Stars value={5} className="size-4" />
              <blockquote className="mt-3 flex-1 text-[16px] leading-relaxed">«{r.text}»</blockquote>
              <figcaption className="mt-4 text-sm">
                <strong className="font-semibold">{r.name}</strong> <span className="text-slate-500">· {r.car}</span>
              </figcaption>
            </figure>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- Ubicación y horario ---------------------------------------------------------------------

export function Location() {
  const [status, setStatus] = useState(() => openStatus());
  useEffect(() => {
    const id = setInterval(() => setStatus(openStatus()), 60_000);
    return () => clearInterval(id);
  }, []);
  const today = todayIndex();
  const order = [1, 2, 3, 4, 5, 6, 0]; // lunes primero

  return (
    <section id="ubicacion" className={`py-16 sm:py-20 ${gutter}`}>
      <div className={inner}>
        <h2 className="font-display text-4xl leading-none font-bold uppercase sm:text-5xl">Dónde estamos</h2>
        <div className="mt-10 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="overflow-hidden rounded-2xl border border-slate-200">
            <div className="relative h-64 sm:h-80">
              <MapArt />
            </div>
            <div className="flex flex-wrap items-center gap-4 p-5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-bold"><MapPin className="size-5 text-signal-deep" aria-hidden /> {BUSINESS.address}</p>
                <p className="mt-0.5 pl-7 text-slate-600">{BUSINESS.postalCity}</p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="flex h-11 items-center gap-2 rounded-full bg-asphalt px-5 font-semibold text-white hover:bg-asphalt-2"
              >
                <Navigation className="size-4 text-signal" aria-hidden /> Cómo llegar
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-slate-200 p-6">
            <p
              className={`inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-sm font-semibold ${status.open ? 'bg-emerald-50 text-emerald-800' : 'bg-slate-100 text-slate-700'}`}
            >
              <span className={`size-2.5 rounded-full ${status.open ? 'animate-pulse bg-emerald-500' : 'bg-slate-400'}`} aria-hidden />
              {status.text}
            </p>
            <table className="mt-5 w-full text-[15px]">
              <caption className="sr-only">Horario de apertura</caption>
              <tbody>
                {order.map((d) => {
                  const h = HOURS[d];
                  const isToday = d === today;
                  return (
                    <tr key={h.day} className={isToday ? 'font-bold' : ''}>
                      <th scope="row" className={`py-2 pr-4 text-left font-[inherit] ${isToday ? '' : 'text-slate-600'}`}>
                        {h.day}
                        {isToday && <span className="ml-2 rounded bg-signal px-1.5 py-0.5 text-xs font-bold text-asphalt">Hoy</span>}
                      </th>
                      <td className="py-2 text-right tabular-nums">
                        {h.slots.length ? h.slots.map(([a, b]) => `${a}–${b}`).join(' · ') : <span className="text-slate-400">Cerrado</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <a href={`tel:${BUSINESS.phoneTel}`} className="flex h-12 items-center justify-center gap-2 rounded-xl border-2 border-asphalt font-semibold hover:bg-concrete">
                <Phone className="size-4" aria-hidden /> {BUSINESS.phoneDisplay}
              </a>
              <a href={waBase} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-wa font-semibold text-white hover:brightness-110">
                <MessageCircle className="size-4" aria-hidden /> WhatsApp
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

// --- Pie --------------------------------------------------------------------------------------

export function Footer() {
  return (
    <footer className={`bg-asphalt pt-12 pb-28 text-white/70 md:pb-12 ${gutter}`}>
      <div className={`${inner} grid gap-8 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]`}>
        <div>
          <Logo name={BUSINESS.name} dark />
          <p className="mt-4 max-w-md text-[15px]">
            {BUSINESS.kind} en {BUSINESS.city}. {BUSINESS.address}, {BUSINESS.postalCity}.
          </p>
          <p className="mt-2 text-[15px]">
            {BUSINESS.phoneDisplay} · {BUSINESS.email}
          </p>
        </div>
        <div className="text-[15px] sm:text-right">
          <p className="space-x-4">
            <a href="#inicio" className="hover:text-white">Aviso legal</a>
            <a href="#inicio" className="hover:text-white">Privacidad</a>
            <a href="#inicio" className="hover:text-white">Cookies</a>
          </p>
          <p className="mt-4 text-sm">
            Web creada con{' '}
            <a href={TRAZAPP.url} className="inline-flex items-center gap-1 font-semibold text-signal hover:underline">
              Trazapp <ExternalLink className="size-3" aria-hidden />
            </a>
          </p>
        </div>
      </div>
    </footer>
  );
}

// --- Barra fija inferior (móvil) ------------------------------------------------------------------

export function MobileBar() {
  return (
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-black/10 bg-white/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <a href="#presupuesto" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-asphalt font-semibold text-white">
        <BadgeEuro className="size-5 text-signal" aria-hidden /> Presupuesto
      </a>
      <a href={waBase} target="_blank" rel="noopener noreferrer" className="flex h-12 items-center justify-center gap-2 rounded-xl bg-wa font-semibold text-white">
        <MessageCircle className="size-5" aria-hidden /> WhatsApp
      </a>
    </div>
  );
}
