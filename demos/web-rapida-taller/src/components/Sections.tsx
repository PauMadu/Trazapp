import { useEffect, useState } from 'react';
import {
  ArrowRight, BadgeEuro, CalendarCheck, CreditCard, ExternalLink, MapPin, MessageCircle, Navigation, Phone,
  ShieldCheck, Star, Truck, Wrench,
} from 'lucide-react';
import { BUSINESS, HOURS, TRAZAPP } from '../config';
import { SERVICES, euros, fromPrice, type Service } from '../pricing';
import { openStatus, todayIndex } from '../lib/hours';
import { Logo, MapArt, Tyre } from './Art';

const waBase = `https://wa.me/${BUSINESS.whatsapp}`;
const inner = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const lift = 'transition-all duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0';

// --- Barra de demo (Trazapp) -------------------------------------------------------

export function DemoBar() {
  if (!TRAZAPP.show) return null;
  return (
    <div className="bg-ink text-sm text-white/80">
      <p className={`${inner} flex flex-wrap items-center justify-center gap-x-3 py-0.5 text-center`}>
        <span>
          Demo de Web Rápida creada con <strong className="font-semibold text-white">Trazapp</strong> ({TRAZAPP.price}) · negocio ficticio
        </span>
        <a href={TRAZAPP.url} className="inline-flex min-h-11 items-center gap-1 font-semibold text-primary hover:underline">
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
    <header className="sticky top-0 z-40 border-b border-line bg-surface/95 backdrop-blur">
      <div className={`${inner} flex h-16 items-center gap-6`}>
        <a href="#inicio" aria-label={`${BUSINESS.name}, inicio`} className="flex min-h-11 items-center">
          <Logo name={BUSINESS.name} />
        </a>
        <nav className="ml-auto hidden items-center gap-6 text-[15px] font-medium md:flex" aria-label="Secciones">
          {NAV.map(([href, label]) => (
            <a key={href} href={href} className="text-muted hover:text-ink">{label}</a>
          ))}
        </nav>
        <a
          href={`tel:${BUSINESS.phoneTel}`}
          className={`ml-auto flex min-h-11 items-center gap-2 rounded-lg bg-ink px-4 text-[15px] font-semibold whitespace-nowrap text-white hover:bg-ink/85 md:ml-0 ${lift}`}
        >
          <Phone className="size-4 text-primary" aria-hidden /> {BUSINESS.phoneDisplay}
        </a>
      </div>
    </header>
  );
}

// --- Servicios (bento) -------------------------------------------------------------------

function ServiceCell({ s, featured, wide, onPick }: { s: Service; featured?: boolean; wide?: boolean; onPick: (id: string) => void }) {
  const Icon = s.icon;
  return (
    <button
      type="button"
      onClick={() => onPick(s.id)}
      className={`group relative flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface p-6 text-left hover:border-ink/25 hover:shadow-sm ${lift} ${
        featured ? 'sm:col-span-2 lg:row-span-2 lg:p-8' : ''
      } ${wide ? 'sm:col-span-2 lg:col-span-4' : ''}`}
    >
      <span className="grid size-11 place-items-center rounded-lg bg-primary-soft text-ink">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className={`mt-4 font-display font-bold tracking-tight ${featured ? 'text-2xl lg:text-3xl' : 'text-lg'}`}>{s.name}</span>
      <span className={`mt-1.5 text-[15px] leading-relaxed text-muted ${featured ? 'max-w-sm' : ''}`}>{s.description}</span>
      {featured && (
        <span className="pointer-events-none absolute -right-16 -bottom-20 hidden size-72 opacity-95 lg:block" aria-hidden>
          <Tyre />
        </span>
      )}
      <span className="mt-auto flex items-end justify-between gap-3 pt-6">
        <span>
          <span className="block text-sm text-muted">Desde</span>
          <span className={`font-display font-extrabold tracking-tight tabular-nums ${featured ? 'text-4xl' : 'text-2xl'}`}>{euros(fromPrice(s))}</span>
        </span>
        <span className="inline-flex min-h-11 items-center gap-1 rounded-lg px-1 text-[15px] font-semibold group-hover:underline">
          Calcular <ArrowRight className="size-4" aria-hidden />
        </span>
      </span>
    </button>
  );
}

export function Services({ onPick }: { onPick: (id: string) => void }) {
  const [main, ...rest] = SERVICES;
  return (
    <section id="servicios" className="py-16 lg:py-24">
      <div className={inner}>
        <div className="max-w-2xl">
          <h2 className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold">Lo que hacemos cada día</h2>
          <p className="mt-3 text-lg text-muted">Precios con IVA y mano de obra incluida. Toca un servicio para calcular el tuyo.</p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[minmax(210px,auto)]">
          <ServiceCell s={main} featured onPick={onPick} />
          {rest.map((s, i) => (
            <ServiceCell key={s.id} s={s} wide={i === rest.length - 1} onPick={onPick} />
          ))}
        </div>
      </div>
    </section>
  );
}

// --- Por qué elegirnos (asimétrico) ------------------------------------------------------

const REASONS = [
  { icon: CalendarCheck, title: 'Cita en 24 horas', text: 'Y la mayoría de trabajos, listos el mismo día.' },
  { icon: ShieldCheck, title: '2 años de garantía', text: 'En piezas y mano de obra, por escrito en tu factura.' },
  { icon: Truck, title: 'Te recogemos el coche por 15 €', text: `En ${BUSINESS.serviceArea}.` },
  { icon: Wrench, title: 'Te enseñamos las piezas cambiadas', text: 'Sin tecnicismos: ves qué se ha cambiado y por qué.' },
  { icon: CreditCard, title: 'Tarjeta, Bizum o efectivo', text: 'Factura al momento, también por email.' },
];

export function WhyUs() {
  return (
    <section className="border-y border-line bg-surface py-16 lg:py-24" aria-labelledby="why-title">
      <div className={`${inner} grid grid-cols-1 gap-12 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <div>
          <h2 id="why-title" className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold">Por qué volver a Garbí</h2>
          <div className="mt-8 rounded-2xl border border-line bg-canvas p-6">
            <BadgeEuro className="size-7 text-accent-ink" aria-hidden />
            <p className="mt-3 font-display text-4xl font-extrabold tracking-tight">0 sorpresas</p>
            <p className="mt-2 text-[16px] leading-relaxed text-muted">
              El precio se cierra antes de empezar. Si al desmontar aparece algo más, te llamamos y decides tú.
            </p>
          </div>
        </div>
        <ul className="grid grid-cols-1 content-start gap-x-10 gap-y-8 sm:grid-cols-2">
          {REASONS.map((r) => (
            <li key={r.title} className="flex gap-4">
              <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-primary-soft">
                <r.icon className="size-5 text-ink" aria-hidden />
              </span>
              <div className="min-w-0">
                <h3 className="text-lg font-bold">{r.title}</h3>
                <p className="mt-1 text-[15px] leading-relaxed text-muted">{r.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

// --- Opiniones (una destacada + dos secundarias) ----------------------------------------------

const REVIEWS = [
  { name: 'Marta S.', car: 'Renault Clio', text: 'Calculé el precio de los neumáticos en la web, pedí cita por WhatsApp y me cobraron exactamente eso. En una hora estaba fuera.' },
  { name: 'Josep V.', car: 'Ford Transit', text: 'Me recogieron la furgoneta en el almacén de Almassora y me la devolvieron con la pre-ITV hecha.' },
  { name: 'Lucía R.', car: 'Kia Sportage', text: 'Me enseñaron las pastillas gastadas antes de cambiarlas y el precio no subió ni un euro.' },
];

function Stars({ value, className = 'size-5' }: { value: number; className?: string }) {
  return (
    <span className="flex" role="img" aria-label={`${String(value).replace('.', ',')} de 5 estrellas`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star key={i} className={`${className} ${i < Math.round(value) ? 'fill-primary text-primary' : 'text-line'}`} aria-hidden />
      ))}
    </span>
  );
}

export function Reviews() {
  const [main, ...rest] = REVIEWS;
  return (
    <section id="opiniones" className="py-16 lg:py-24">
      <div className={inner}>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <h2 className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold">Lo que dicen de nosotros</h2>
          <div className="flex items-center gap-4">
            <p className="font-display text-5xl font-extrabold tracking-tight">{String(BUSINESS.rating.value).replace('.', ',')}</p>
            <div>
              <Stars value={BUSINESS.rating.value} />
              <p className="mt-1 text-[15px] text-muted">{BUSINESS.rating.count} reseñas en Google</p>
            </div>
          </div>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <figure className={`flex flex-col rounded-2xl border border-line bg-surface p-8 ${lift} hover:shadow-sm`}>
            <Stars value={5} className="size-5" />
            <blockquote className="mt-4 flex-1 font-display text-2xl leading-snug font-semibold tracking-tight">«{main.text}»</blockquote>
            <figcaption className="mt-6 text-[15px]">
              <strong className="font-semibold">{main.name}</strong> <span className="text-muted">· {main.car}</span>
            </figcaption>
          </figure>
          <div className="grid grid-cols-1 gap-4">
            {rest.map((r) => (
              <figure key={r.name} className={`rounded-2xl border border-line bg-surface p-6 ${lift} hover:shadow-sm`}>
                <Stars value={5} className="size-4" />
                <blockquote className="mt-3 text-[16px] leading-relaxed">«{r.text}»</blockquote>
                <figcaption className="mt-3 text-[15px]">
                  <strong className="font-semibold">{r.name}</strong> <span className="text-muted">· {r.car}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
        <p className="mt-4 text-sm text-muted">Reseñas y valoración de ejemplo (negocio ficticio).</p>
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
    <section id="ubicacion" className="border-t border-line bg-surface py-16 lg:py-24">
      <div className={inner}>
        <h2 className="text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold">Dónde estamos</h2>
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="min-w-0 overflow-hidden rounded-2xl border border-line">
            <div className="relative h-64 sm:h-80">
              <MapArt />
            </div>
            <div className="flex flex-wrap items-center gap-4 border-t border-line p-5">
              <div className="min-w-0 flex-1">
                <p className="flex items-center gap-2 font-semibold"><MapPin className="size-5 shrink-0 text-accent-ink" aria-hidden /> {BUSINESS.address}</p>
                <p className="mt-0.5 pl-7 text-muted">{BUSINESS.postalCity}</p>
              </div>
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(BUSINESS.mapsQuery)}`}
                target="_blank"
                rel="noopener noreferrer"
                className={`flex min-h-11 items-center gap-2 rounded-lg bg-ink px-5 font-semibold text-white hover:bg-ink/85 ${lift}`}
              >
                <Navigation className="size-4 text-primary" aria-hidden /> Cómo llegar
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-line bg-canvas p-6">
            <p className={`inline-flex items-center gap-2 rounded-lg px-3 py-1.5 text-[15px] font-semibold ${status.open ? 'bg-emerald-50 text-emerald-800' : 'bg-surface text-muted'}`}>
              <span className={`size-2.5 rounded-full ${status.open ? 'bg-emerald-600 motion-safe:animate-pulse' : 'bg-zinc-400'}`} aria-hidden />
              {status.text}
            </p>
            <table className="mt-5 w-full text-[15px]">
              <caption className="sr-only">Horario de apertura</caption>
              <tbody className="divide-y divide-line">
                {order.map((d) => {
                  const h = HOURS[d];
                  const isToday = d === today;
                  return (
                    <tr key={h.day} className={isToday ? 'font-semibold' : ''}>
                      <th scope="row" className={`py-2.5 pr-4 text-left font-[inherit] ${isToday ? '' : 'text-muted'}`}>
                        {h.day}
                        {isToday && <span className="ml-2 rounded-md bg-primary px-1.5 py-0.5 text-sm font-semibold text-ink">Hoy</span>}
                      </th>
                      <td className="py-2.5 text-right tabular-nums">
                        {h.slots.length ? h.slots.map(([a, b]) => <span key={a} className="block sm:inline sm:not-first:before:content-['_·_']">{a}–{b}</span>) : <span className="text-muted">Cerrado</span>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            <div className="mt-5 grid grid-cols-1 gap-2 sm:grid-cols-2">
              <a href={`tel:${BUSINESS.phoneTel}`} className={`flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface font-semibold hover:border-ink/30 ${lift}`}>
                <Phone className="size-4" aria-hidden /> {BUSINESS.phoneDisplay}
              </a>
              <a href={waBase} target="_blank" rel="noopener noreferrer" className={`flex min-h-12 items-center justify-center gap-2 rounded-lg bg-wa font-semibold text-white hover:bg-wa-hover ${lift}`}>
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
    <footer className="border-t border-line bg-canvas pt-12 pb-28 text-[15px] text-muted md:pb-12">
      <div className={`${inner} grid grid-cols-1 gap-8 sm:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]`}>
        <div>
          <Logo name={BUSINESS.name} />
          <p className="mt-4 max-w-md">
            {BUSINESS.kind} en {BUSINESS.city}. {BUSINESS.address}, {BUSINESS.postalCity}.
          </p>
          <p className="mt-2">{BUSINESS.phoneDisplay} · {BUSINESS.email}</p>
        </div>
        <div className="sm:text-right">
          <p className="flex flex-wrap gap-x-4 sm:justify-end">
            <a href="#inicio" className="inline-flex min-h-11 items-center hover:text-ink">Aviso legal</a>
            <a href="#inicio" className="inline-flex min-h-11 items-center hover:text-ink">Privacidad</a>
            <a href="#inicio" className="inline-flex min-h-11 items-center hover:text-ink">Cookies</a>
          </p>
          <p className="mt-2 text-sm">
            Web creada con{' '}
            <a href={TRAZAPP.url} className="inline-flex min-h-11 items-center gap-1 font-semibold text-ink hover:underline">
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
    <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-line bg-surface/95 p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur md:hidden">
      <a href="#presupuesto" className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary font-semibold text-ink">
        <BadgeEuro className="size-5" aria-hidden /> Presupuesto
      </a>
      <a href={waBase} target="_blank" rel="noopener noreferrer" className="flex min-h-12 items-center justify-center gap-2 rounded-lg bg-wa font-semibold text-white">
        <MessageCircle className="size-5" aria-hidden /> WhatsApp
      </a>
    </div>
  );
}
