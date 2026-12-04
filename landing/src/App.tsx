import { useState, type ReactNode } from 'react';
import {
  ArrowDown, ArrowRight, Check, Globe, LayoutDashboard, Lock, MessageCircle, Palette, Play, Server, ShieldCheck,
  Smartphone,
} from 'lucide-react';
import appFichar from './assets/app-fichar.webp';
import appPanel from './assets/app-panel.webp';
import webTaller from './assets/web-taller.webp';
import webCalcMovil from './assets/web-calc-movil.webp';
import dfWeb from './assets/df-web.webp';
import dfAppPractica from './assets/df-app-practica.webp';
import dfAppAgenda from './assets/df-app-agenda.webp';

// =============================================================================
//  ENLACES Y DATOS EDITABLES · pega aquí las URLs de Firebase Hosting
// =============================================================================

/** Demo #1 · App de gestión (fichaje, partes, stock + panel de gerente). */
export const DEMO_APP_URL = 'https://claude.ai/artifact/UQk8TpsfJYRQcQtiKJQobT'; // ← p. ej. https://demo-app.trazapp.es

/** Demo #2 · Web rápida con calculadora de presupuesto. */
export const DEMO_WEB_URL = 'https://claude.ai/artifact/6mFKsx1VjDQpHQDTQJseNC'; // ← p. ej. https://demo-web.trazapp.es

/**
 * Tu WhatsApp en formato internacional sin "+" ni espacios (p. ej. '34600111222').
 * Vacío: WhatsApp se abre con el mensaje escrito y la persona elige el chat.
 */
export const WHATSAPP_NUMBER = '';

/**
 * Vídeo de 60 s. Acepta un enlace de YouTube (watch, youtu.be o shorts) o un
 * .mp4 subido a /public (p. ej. '/demo-trazapp.mp4'). Vacío = portada con play.
 */
export const VIDEO_URL = 'demo-trazapp.mp4'; // grabación real de las dos demos (public/), 60 s

/**
 * Proyectos reales. Cada tarjeta aparece SOLO cuando tiene `url` y `description`:
 * así nunca se publica un hueco «por rellenar». `shots` son capturas de src/assets.
 */
export const REAL_PROJECTS: RealProject[] = [
  {
    name: 'Desperta, Ferro!',
    kind: 'Web corporativa',
    description:
      'Web trilingüe (valenciano, castellano e inglés) de una sección de tambores y bombos de Castelló: noticias, agenda de actuaciones, galería, merchandising, contacto e inscripciones a su escuela.',
    url: 'https://despertaferro-cs.web.app/',
    shots: { desktop: dfWeb },
  },
  {
    name: "L'Escoleta DF!",
    kind: 'App a medida',
    description:
      'App de la escuela de percusión para familias y alumnos: próxima clase y aviso de ausencia, práctica en casa con metrónomo y repertorio, agenda, avisos y cuotas, y un camino de recompensas con «ferros», rangos y cofres que engancha a los más pequeños.',
    url: 'https://df-escoleta.web.app/',
    shots: { phones: [dfAppPractica, dfAppAgenda] },
  },
];

// =============================================================================

interface RealProject {
  name: string;
  kind: string;
  description: string;
  url: string;
  shots?: { desktop?: string; phones?: string[] };
}

const MSG = {
  general: 'Hola, he visto Trazapp y me gustaría contarte lo que necesito.',
  app: 'Hola, he visto Trazapp. Me interesa una app de gestión a medida para mi negocio o proyecto.',
  web: 'Hola, he visto Trazapp. Me interesa una web rápida para mi negocio.',
};
const wa = (text: string) => `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(text)}`;

// Constantes de diseño (DESIGN_SYSTEM.md)
const inner = 'mx-auto w-full max-w-6xl px-4 sm:px-6';
const lift = 'transition-all duration-200 hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0';
const h2 = 'text-[clamp(1.75rem,3.5vw,2.5rem)] leading-tight font-bold';
const btnPrimary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-semibold text-white hover:bg-primary-hover ${lift}`;
const btnSecondary = `inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 font-semibold text-ink hover:border-ink/30 ${lift}`;

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Solutions />
        <Included />
        <VideoDemo />
        <RealProjects />
        <HowWeWork />
        <Closing />
      </main>
      <Footer />
    </>
  );
}

// --- Piezas comunes ----------------------------------------------------------------

function Logo() {
  return (
    <span className="font-display text-2xl font-extrabold tracking-tight text-ink">
      Trazapp<span className="text-accent">.</span>
    </span>
  );
}

function WhatsAppLink({ text, className = '', children }: { text: string; className?: string; children: ReactNode }) {
  return (
    <a href={wa(text)} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} ${className}`}>
      <MessageCircle className="size-5" aria-hidden />
      {children}
    </a>
  );
}

function BrowserFrame({ src, alt, url, className = '' }: { src: string; alt: string; url: string; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-xl border border-line bg-surface shadow-sm ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-line px-3 py-2">
        <span className="size-2.5 rounded-full bg-zinc-300" />
        <span className="size-2.5 rounded-full bg-zinc-300" />
        <span className="size-2.5 rounded-full bg-zinc-300" />
        <span className="ml-3 flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-canvas px-2 py-0.5 text-sm text-muted">
          <Lock className="size-3.5 shrink-0" aria-hidden /> {url}
        </span>
      </div>
      <img src={src} alt={alt} width={1600} height={1000} className="block h-auto w-full" />
    </figure>
  );
}

function PhoneFrame({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-[1.75rem] border-[5px] border-ink bg-ink shadow-sm ${className}`}>
      <img src={src} alt={alt} width={780} height={1328} className="block h-auto w-full rounded-[1.4rem]" loading="lazy" />
    </figure>
  );
}

// --- 1 · Navbar -----------------------------------------------------------------------

function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-line bg-surface/90 backdrop-blur">
      <div className={`${inner} flex h-16 items-center gap-6`}>
        <a href="#inicio" aria-label="Trazapp, inicio" className="flex min-h-11 items-center"><Logo /></a>
        <nav className="ml-auto hidden items-center gap-6 text-[15px] font-medium text-muted md:flex" aria-label="Secciones">
          <a href="#soluciones" className="hover:text-ink">Soluciones y precios</a>
          <a href="#video" className="hover:text-ink">Vídeo</a>
          {REAL_PROJECTS.some((p) => p.url && p.description) && <a href="#proyectos" className="hover:text-ink">Proyectos</a>}
          <a href="#como-trabajamos" className="hover:text-ink">Cómo trabajamos</a>
        </nav>
        <WhatsAppLink text={MSG.general} className="ml-auto min-h-11 px-4 text-[15px] md:ml-0">
          <span className="hidden sm:inline">Hablar por WhatsApp</span>
          <span className="sm:hidden">WhatsApp</span>
        </WhatsAppLink>
      </div>
    </header>
  );
}

// --- 2 · Hero 60/40 --------------------------------------------------------------------

function Hero() {
  return (
    <section id="inicio" className="dot-grid border-b border-line">
      <div className={`${inner} grid grid-cols-1 items-center gap-12 py-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-24`}>
        <div className="min-w-0">
          <p className="flex items-center gap-2 text-[15px] font-semibold text-muted">
            <span className="size-2 rounded-full bg-accent" aria-hidden /> Apps de gestión y webs rápidas · Castellón
          </p>
          <h1 className="mt-4 text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.05] font-extrabold">
            Digitaliza tu negocio o lanza tu proyecto sin complicaciones técnicas.
          </h1>
          <p className="mt-6 max-w-[38em] text-lg leading-relaxed text-muted">
            Creamos tu app de gestión a medida (fichaje, partes de trabajo, stock o ideas propias) o tu página web
            profesional lista para funcionar en días, con tu logo y sin que tengas que pelearte con la tecnología.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a href="#soluciones" className={btnSecondary}>
              Ver Demos Interactivas <ArrowDown className="size-5" aria-hidden />
            </a>
            <WhatsAppLink text={MSG.general}>Hablar por WhatsApp</WhatsAppLink>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted">
            <li className="flex items-center gap-2"><Palette className="size-4 text-accent" aria-hidden /> Con tu logo y tus colores</li>
            <li className="flex items-center gap-2"><Lock className="size-4 text-accent" aria-hidden /> HTTPS incluido</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-accent" aria-hidden /> Datos en la UE (RGPD)</li>
          </ul>
        </div>

        {/* 40 %: las dos líneas de producto con capturas reales */}
        <div className="relative mx-auto w-full max-w-[520px] pb-12 lg:max-w-none">
          <BrowserFrame src={webTaller} alt="Web rápida de un taller con calculadora de presupuesto" url="tunegocio.trazapp.es" className="ml-[14%]" />
          <PhoneFrame src={appFichar} alt="App de fichaje en el móvil del trabajador" className="absolute bottom-0 left-0 w-[36%]" />
          <p className="absolute right-0 bottom-0 rounded-lg border border-line bg-surface px-3 py-1.5 text-sm font-medium text-muted">
            Capturas reales de las demos
          </p>
        </div>
      </div>
    </section>
  );
}

// --- 3 · Dos soluciones ---------------------------------------------------------------

interface SolutionProps {
  tag: string;
  icon: ReactNode;
  title: string;
  forWho: string;
  includes: string[];
  price: string;
  priceNote: ReactNode;
  demoUrl: string;
  demoLabel: string;
  waText: string;
  media: ReactNode;
}

function SolutionCard(p: SolutionProps) {
  return (
    <article className={`flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:shadow-sm ${lift}`}>
      <div className="relative h-56 overflow-hidden border-b border-line bg-canvas sm:h-64">{p.media}</div>
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-accent-ink">{p.icon} {p.tag}</p>
        <h3 className="mt-2 text-2xl leading-tight font-bold sm:text-[1.75rem]">{p.title}</h3>

        <h4 className="mt-6 text-sm font-semibold text-muted">Para quién es</h4>
        <p className="mt-1 text-[16px] leading-relaxed">{p.forWho}</p>

        <h4 className="mt-5 text-sm font-semibold text-muted">Incluye</h4>
        <ul className="mt-2 space-y-2">
          {p.includes.map((i) => (
            <li key={i} className="flex gap-2.5 text-[16px] leading-snug">
              <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden /> <span>{i}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-8">
          <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-5">
            <p className="font-display text-4xl font-extrabold tracking-tight">{p.price}</p>
            <p className="text-[15px] text-muted">{p.priceNote}</p>
          </div>
          <a href={p.demoUrl} target="_blank" rel="noopener noreferrer" className={`${btnPrimary} mt-5 w-full min-h-14 text-[17px]`}>
            {p.demoLabel} <ArrowRight className="size-5" aria-hidden />
          </a>
          <a
            href={wa(p.waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-2 flex min-h-11 items-center justify-center gap-1.5 text-[15px] font-medium text-muted hover:text-ink"
          >
            <MessageCircle className="size-4 text-primary" aria-hidden /> o pide tu presupuesto por WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}

function Solutions() {
  return (
    <section id="soluciones" className="py-16 lg:py-24">
      <div className={inner}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end">
          <h2 className={h2}>Dos soluciones, cero complicaciones</h2>
          <p className="text-lg text-muted">
            Prueba cada demo como si fuera tuya: son las mismas que adaptamos con tu logo, tus colores y tus datos.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          <SolutionCard
            tag="Línea 1"
            icon={<LayoutDashboard className="size-4" aria-hidden />}
            title="Apps de Gestión y Proyectos a Medida"
            forWho="Empresas con equipo, talleres, reformas, comercios o cualquier proyecto personal que necesite una app propia con usuarios y datos."
            includes={[
              'Control horario: fichaje desde el móvil',
              'Partes de trabajo',
              'Gestión de inventario y pedidos',
              'O el desarrollo de tu idea personal a medida, con tu logo y colores',
            ]}
            price="Desde 490 €"
            priceNote={<>puesta en marcha <strong className="font-semibold text-ink">+ 59 €/mes</strong> (nube, copias de seguridad y soporte)</>}
            demoUrl={DEMO_APP_URL}
            demoLabel="Probar Demo App de Gestión"
            waText={MSG.app}
            media={
              <>
                <img src={appPanel} alt="Panel del gerente: quién trabaja ahora, partes y alertas de stock" width={1600} height={1000} className="absolute top-6 left-6 w-[118%] max-w-none rounded-lg border border-line" loading="lazy" />
                <PhoneFrame src={appFichar} alt="" className="absolute right-6 -bottom-24 w-[30%] min-w-28" />
              </>
            }
          />
          <SolutionCard
            tag="Línea 2"
            icon={<Globe className="size-4" aria-hidden />}
            title="Webs Rápidas y Funcionales"
            forWho="Negocios locales, autónomos, eventos o proyectos personales que aún no tienen web o tienen una anticuada."
            includes={[
              'Diseño moderno adaptado al móvil',
              'Botón directo a WhatsApp, mapa y galería',
              'Minifuncionalidad a elegir: calculadora de presupuestos, catálogo, reservas simples o carta digital',
              'Alojamiento en la nube con SSL incluido',
            ]}
            price="Desde 250 €"
            priceNote={<>pago único, sin cuotas obligatorias · dominio <span className="whitespace-nowrap">.com/.es</span> opcional por 12 €/año</>}
            demoUrl={DEMO_WEB_URL}
            demoLabel="Probar Demo Web + Calculadora"
            waText={MSG.web}
            media={
              <>
                <img src={webTaller} alt="Web de un taller con su calculadora de presupuesto" width={1600} height={1000} className="absolute top-6 left-6 w-[118%] max-w-none rounded-lg border border-line" loading="lazy" />
                <PhoneFrame src={webCalcMovil} alt="" className="absolute right-6 -bottom-24 w-[30%] min-w-28" />
              </>
            }
          />
        </div>
      </div>
    </section>
  );
}

// --- Incluido siempre (bento) -------------------------------------------------------------

function Included() {
  const small = [
    { icon: Globe, title: 'Subdominio gratis', text: 'Tu proyecto en tunegocio.trazapp.es desde el primer día.' },
    { icon: Palette, title: 'Tu marca', text: 'Logo, colores y textos de tu negocio, no una plantilla.' },
    { icon: ShieldCheck, title: 'Datos en la UE', text: 'Las apps guardan los datos en servidores europeos (RGPD).' },
    { icon: Smartphone, title: 'Pensado para el móvil', text: 'Botones grandes y rápidos, también con guantes en la obra.' },
  ];
  return (
    <section className="border-y border-line bg-surface py-16 lg:py-24" aria-labelledby="incluido">
      <div className={inner}>
        <h2 id="incluido" className={h2}>Incluido siempre, sin letra pequeña</h2>
        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[minmax(170px,auto)]">
          <article className={`flex flex-col rounded-2xl border border-line bg-canvas p-6 sm:col-span-2 lg:row-span-2 lg:p-8 hover:shadow-sm ${lift}`}>
            <Server className="size-7 text-accent" aria-hidden />
            <h3 className="mt-4 text-2xl font-bold">Alojamiento con HTTPS incluido</h3>
            <p className="mt-2 max-w-md text-[16px] leading-relaxed text-muted">
              Publicamos tu web o tu app en la nube de Google (Firebase Hosting), con certificado SSL y copias, sin que
              tengas que contratar ni configurar nada.
            </p>
            <div className="mt-auto rounded-xl border border-line bg-surface p-5">
              <p className="text-sm font-semibold text-accent-ink">¿Dominio propio?</p>
              <p className="mt-1 text-[16px] leading-relaxed">
                <strong className="font-semibold">.es o .com por ~12 €/año</strong>, a tu nombre y a precio de coste. Sin
                cuotas escondidas en los proyectos de pago único.
              </p>
            </div>
          </article>
          {small.map((f) => (
            <article key={f.title} className={`rounded-2xl border border-line bg-canvas p-6 hover:shadow-sm ${lift}`}>
              <f.icon className="size-6 text-accent" aria-hidden />
              <h3 className="mt-3 text-lg font-bold">{f.title}</h3>
              <p className="mt-1 text-[15px] leading-relaxed text-muted">{f.text}</p>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- 4 · Vídeo -------------------------------------------------------------------------

function videoEmbed(url: string): { kind: 'youtube' | 'file'; src: string } | null {
  if (!url) return null;
  const yt = url.match(/(?:youtube\.com\/(?:watch\?v=|shorts\/|embed\/)|youtu\.be\/)([\w-]{11})/);
  if (yt) return { kind: 'youtube', src: `https://www.youtube-nocookie.com/embed/${yt[1]}?autoplay=1&rel=0` };
  return { kind: 'file', src: url };
}

function VideoDemo() {
  const [playing, setPlaying] = useState(false);
  const video = videoEmbed(VIDEO_URL);

  return (
    <section id="video" className="py-16 lg:py-24">
      <div className={`${inner} grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <div className="min-w-0">
          <p className="text-sm font-semibold text-accent-ink">Vídeo · 60 segundos</p>
          <h2 className={`mt-2 ${h2}`}>Mira en 1 minuto cómo funcionan por dentro una web y una app creadas con Trazapp</h2>
          <ul className="mt-6 space-y-4 text-[16px]">
            <li className="flex gap-3"><Globe className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden /> <span><strong className="font-semibold">Web:</strong> el cliente calcula su presupuesto y te escribe por WhatsApp con todo detallado.</span></li>
            <li className="flex gap-3"><Smartphone className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden /> <span><strong className="font-semibold">App:</strong> el trabajador ficha y apunta el material desde el móvil.</span></li>
            <li className="flex gap-3"><LayoutDashboard className="mt-0.5 size-5 shrink-0 text-accent" aria-hidden /> <span><strong className="font-semibold">App:</strong> el gerente ve quién trabaja y exporta el registro horario.</span></li>
          </ul>
        </div>

        <div className="relative aspect-video min-w-0 overflow-hidden rounded-2xl border border-line bg-ink">
          {playing && video ? (
            video.kind === 'youtube' ? (
              <iframe src={video.src} title="Demo de Trazapp en 60 segundos" allow="autoplay; encrypted-media; picture-in-picture" allowFullScreen className="absolute inset-0 size-full" />
            ) : (
              <video src={video.src} controls autoPlay playsInline className="absolute inset-0 size-full bg-black" />
            )
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              className="group absolute inset-0 size-full text-left"
              aria-label={video ? 'Reproducir vídeo de la demo' : 'Vídeo de la demo (próximamente)'}
            >
              <img src={webTaller} alt="" className="absolute inset-0 size-full object-cover object-left-top opacity-50" />
              <img src={appFichar} alt="" className="absolute right-[7%] -bottom-[30%] w-[24%] rounded-2xl border-4 border-ink" />
              <span className="absolute inset-0 bg-ink/40" />
              <span className="absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-surface text-ink transition-transform duration-200 group-hover:scale-105 motion-reduce:transition-none sm:size-24">
                <Play className="ml-1 size-9 fill-current" aria-hidden />
              </span>
              <span className="absolute bottom-4 left-5 rounded-lg bg-ink/80 px-3 py-1.5 text-[15px] font-semibold text-white">
                {playing && !video ? 'El vídeo llega muy pronto. Mientras, prueba la demo tú mismo.' : 'Web rápida y app de gestión · 1 min'}
              </span>
            </button>
          )}
          {playing && !video && (
            <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className={`${btnSecondary} absolute right-4 bottom-4 min-h-11`}>
              Abrir demo <ArrowRight className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

// --- Proyectos reales ---------------------------------------------------------------------

function RealProjects() {
  const projects = REAL_PROJECTS.filter((p) => p.url && p.description);
  if (!projects.length) return null;
  return (
    <section id="proyectos" className="border-y border-line bg-surface py-16 lg:py-24">
      <div className={inner}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:items-end">
          <h2 className={h2}>Proyectos reales</h2>
          <p className="text-lg text-muted">Además de las demos, esto ya está funcionando.</p>
        </div>
        <div className="mt-10 grid grid-cols-1 gap-4 lg:grid-cols-2">
          {projects.map((p) => (
            <a
              key={p.url}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className={`group flex min-w-0 flex-col overflow-hidden rounded-2xl border border-line bg-surface hover:border-ink/25 hover:shadow-sm ${lift}`}
            >
              {p.shots && (
                <span className="relative flex h-64 items-end justify-center gap-4 overflow-hidden border-b border-line bg-[#F0E6D2] px-6 pt-6 sm:h-72">
                  {p.shots.desktop && (
                    <img src={p.shots.desktop} alt={`Captura de ${p.name}`} width={1600} height={1000} className="h-auto w-full self-start rounded-lg border border-black/10" loading="lazy" />
                  )}
                  {p.shots.phones?.map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt={i === 0 ? `Capturas de ${p.name}` : ''}
                      width={780}
                      height={1328}
                      className={`h-auto w-[38%] max-w-48 rounded-t-[1.6rem] border-x-[5px] border-t-[5px] border-ink ${i === 1 ? 'translate-y-6' : ''}`}
                      loading="lazy"
                    />
                  ))}
                </span>
              )}
              <span className="flex flex-1 flex-col p-6 sm:p-8">
                <span className="text-sm font-semibold text-accent-ink">{p.kind}</span>
                <span className="mt-1 font-display text-2xl font-bold tracking-tight">{p.name}</span>
                <span className="mt-2 flex-1 text-[16px] leading-relaxed text-muted">{p.description}</span>
                <span className="mt-5 inline-flex min-h-11 items-center gap-1.5 text-[15px] font-semibold text-primary">
                  Visitar {new URL(p.url).host} <ArrowRight className="size-4" aria-hidden />
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- 5 · Cómo trabajamos (asimétrico) ---------------------------------------------------

const STEPS = [
  { title: 'Nos cuentas qué necesitas por WhatsApp en 2 minutos.', text: 'Sin reuniones largas ni formularios: un audio o cuatro líneas bastan.' },
  { title: 'Te enseñamos una propuesta funcional adaptada.', text: 'No un PDF: una versión que puedes tocar, con tu caso concreto.' },
  { title: 'La estrenas con tu logo y lista para usar en días.', text: 'Publicada con HTTPS y con nosotros detrás si necesitas cambios.' },
];

function HowWeWork() {
  return (
    <section id="como-trabajamos" className="py-16 lg:py-24">
      <div className={`${inner} grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]`}>
        <div>
          <h2 className={h2}>¿Cómo trabajamos?</h2>
          <p className="mt-4 max-w-sm text-lg text-muted">Tres pasos, sin tecnicismos y con un precio cerrado antes de empezar.</p>
        </div>
        <ol className="divide-y divide-line rounded-2xl border border-line bg-surface">
          {STEPS.map((s, i) => (
            <li key={s.title} className="flex gap-5 p-6 sm:p-8">
              <span className="grid size-12 shrink-0 place-items-center rounded-lg bg-ink font-display text-xl font-extrabold text-white">{i + 1}</span>
              <div className="min-w-0">
                <h3 className="text-xl leading-snug font-bold">{s.title}</h3>
                <p className="mt-1.5 text-[16px] text-muted">{s.text}</p>
              </div>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}

// --- 6 · Cierre y pie ---------------------------------------------------------------------

function Closing() {
  return (
    <section className="pb-16 lg:pb-24">
      <div className={inner}>
        <div className="dot-grid rounded-2xl border border-line bg-surface px-6 py-14 text-center sm:px-12 lg:py-20">
          <p className="mx-auto max-w-3xl font-display text-[clamp(1.75rem,3.6vw,2.5rem)] leading-tight font-bold tracking-tight">
            Cuéntame qué necesitas por WhatsApp en 2 minutos y te digo cómo lo resolvemos y cuánto cuesta exactamente.
          </p>
          <WhatsAppLink text={MSG.general} className="mt-10 min-h-14 px-8 text-lg">Hablar por WhatsApp</WhatsAppLink>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className="border-t border-line bg-canvas py-10 text-[15px] text-muted">
      <div className={`${inner} flex flex-wrap items-center justify-between gap-6`}>
        <div>
          <Logo />
          <p className="mt-1">Apps de gestión y webs rápidas · Castellón</p>
        </div>
        <nav className="flex flex-wrap gap-x-6" aria-label="Enlaces">
          <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">Demo app de gestión</a>
          <a href={DEMO_WEB_URL} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">Demo web rápida</a>
          <a href={wa(MSG.general)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center hover:text-ink">WhatsApp</a>
        </nav>
        <p className="w-full text-sm">© {new Date().getFullYear()} Trazapp</p>
      </div>
    </footer>
  );
}
