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

const gutter = 'px-[max(5vw,16px)]';
const inner = 'mx-auto w-full max-w-[1180px]';

export default function App() {
  return (
    <>
      <Navbar />
      <main>
        <Hero />
        <Solutions />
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

function Logo({ light = false }: { light?: boolean }) {
  return (
    <span className={`font-display text-2xl font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>
      Trazapp<span className="text-brand">.</span>
    </span>
  );
}

function WhatsAppButton({ text, size = 'md', children }: { text: string; size?: 'sm' | 'md' | 'lg'; children: ReactNode }) {
  const sz = { sm: 'h-10 px-4 text-[15px]', md: 'h-12 px-5 text-base', lg: 'h-16 px-8 text-lg' }[size];
  return (
    <a
      href={wa(text)}
      target="_blank"
      rel="noopener noreferrer"
      className={`inline-flex items-center justify-center gap-2 rounded-full bg-wa font-semibold whitespace-nowrap text-white transition hover:bg-wa-deep ${sz}`}
    >
      <MessageCircle className={size === 'lg' ? 'size-6' : 'size-5'} aria-hidden />
      {children}
    </a>
  );
}

/** Marco de navegador para capturas de escritorio. */
function BrowserFrame({ src, alt, url, className = '' }: { src: string; alt: string; url: string; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-xl bg-white shadow-2xl ring-1 shadow-black/15 ring-black/10 ${className}`}>
      <div className="flex items-center gap-1.5 border-b border-black/5 bg-mist px-3 py-2">
        <span className="size-2.5 rounded-full bg-[#ff5f57]" />
        <span className="size-2.5 rounded-full bg-[#febc2e]" />
        <span className="size-2.5 rounded-full bg-[#28c840]" />
        <span className="ml-3 flex min-w-0 flex-1 items-center gap-1.5 truncate rounded-md bg-white px-2 py-0.5 text-[11px] text-slate-500">
          <Lock className="size-3 shrink-0" aria-hidden /> {url}
        </span>
      </div>
      <img src={src} alt={alt} className="block w-full" loading="lazy" />
    </figure>
  );
}

/** Marco de móvil para capturas verticales. */
function PhoneFrame({ src, alt, className = '' }: { src: string; alt: string; className?: string }) {
  return (
    <figure className={`overflow-hidden rounded-[2rem] border-[6px] border-ink bg-ink shadow-2xl shadow-black/25 ${className}`}>
      <img src={src} alt={alt} className="block w-full rounded-[1.6rem]" loading="lazy" />
    </figure>
  );
}

// --- 1 · Navbar -----------------------------------------------------------------------

function Navbar() {
  return (
    <header className={`sticky top-0 z-40 border-b border-black/5 bg-white/90 backdrop-blur ${gutter}`}>
      <div className={`${inner} flex h-16 items-center gap-6`}>
        <a href="#inicio" aria-label="Trazapp, inicio"><Logo /></a>
        <nav className="ml-auto hidden items-center gap-6 text-[15px] font-medium text-slate-600 md:flex" aria-label="Secciones">
          <a href="#soluciones" className="hover:text-ink">Soluciones y precios</a>
          <a href="#video" className="hover:text-ink">Vídeo</a>
          {REAL_PROJECTS.some((p) => p.url && p.description) && <a href="#proyectos" className="hover:text-ink">Proyectos</a>}
          <a href="#como-trabajamos" className="hover:text-ink">Cómo trabajamos</a>
        </nav>
        <span className="ml-auto md:ml-0">
          <WhatsAppButton text={MSG.general} size="sm">
            <span className="hidden sm:inline">Hablar por WhatsApp</span>
            <span className="sm:hidden">WhatsApp</span>
          </WhatsAppButton>
        </span>
      </div>
    </header>
  );
}

// --- 2 · Hero --------------------------------------------------------------------------

function Hero() {
  return (
    <section id="inicio" className={`relative overflow-hidden pt-12 pb-16 sm:pt-16 lg:pb-24 ${gutter}`}>
      <div className={`${inner} grid grid-cols-1 items-center gap-12 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,1fr)]`}>
        <div>
          <h1 className="font-display text-[clamp(38px,5.4vw,64px)] leading-[1.04] font-bold tracking-[-0.02em]">
            Digitaliza tu negocio o lanza tu proyecto sin complicaciones técnicas.
          </h1>
          <p className="mt-6 max-w-[34em] text-lg leading-relaxed text-slate-600">
            Creamos tu app de gestión a medida (fichaje, partes de trabajo, stock o ideas propias) o tu página web
            profesional lista para funcionar en días, con tu logo y sin que tengas que pelearte con la tecnología.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <a
              href="#soluciones"
              className="inline-flex h-12 items-center justify-center gap-2 rounded-full bg-ink px-6 font-semibold text-white transition hover:bg-black"
            >
              Ver Demos Interactivas <ArrowDown className="size-5" aria-hidden />
            </a>
            <WhatsAppButton text={MSG.general}>Hablar por WhatsApp</WhatsAppButton>
          </div>
          <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-slate-600">
            <li className="flex items-center gap-2"><Palette className="size-4 text-brand" aria-hidden /> Con tu logo y tus colores</li>
            <li className="flex items-center gap-2"><Lock className="size-4 text-brand" aria-hidden /> HTTPS incluido</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-brand" aria-hidden /> Datos en la UE (RGPD)</li>
          </ul>
        </div>

        {/* Las dos líneas de producto, con capturas reales de las demos */}
        <div className="relative mx-auto w-full max-w-[600px] pb-10 sm:pb-14 lg:max-w-none">
          <div className="absolute inset-x-[8%] top-[10%] bottom-0 -z-10 rounded-[3rem] bg-brand-soft" aria-hidden />
          <BrowserFrame src={webTaller} alt="Web rápida de un taller con calculadora de presupuesto" url="tunegocio.trazapp.es" className="ml-[12%]" />
          <PhoneFrame src={appFichar} alt="App de fichaje en el móvil del trabajador" className="absolute bottom-0 left-0 w-[34%]" />
          <span className="absolute right-2 bottom-2 rounded-full bg-white px-3 py-1.5 text-xs font-semibold shadow-md ring-1 ring-black/5 sm:text-sm">
            Capturas reales de las demos
          </span>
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
  price: ReactNode;
  priceNote: ReactNode;
  demoUrl: string;
  demoLabel: string;
  waText: string;
  media: ReactNode;
}

function SolutionCard(p: SolutionProps) {
  return (
    <article className="flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-black/10">
      <div className="relative h-60 overflow-hidden bg-mist sm:h-72">{p.media}</div>
      <div className="flex flex-1 flex-col p-6 sm:p-8">
        <p className="flex items-center gap-2 text-sm font-semibold text-brand-deep">{p.icon} {p.tag}</p>
        <h3 className="mt-2 font-display text-[28px] leading-tight font-bold tracking-[-0.01em]">{p.title}</h3>

        <h4 className="mt-6 text-sm font-semibold text-slate-500">Para quién es</h4>
        <p className="mt-1 text-[16px] leading-relaxed text-slate-700">{p.forWho}</p>

        <h4 className="mt-5 text-sm font-semibold text-slate-500">Incluye</h4>
        <ul className="mt-2 space-y-2">
          {p.includes.map((i) => (
            <li key={i} className="flex gap-2.5 text-[16px] leading-snug text-slate-700">
              <Check className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span>{i}</span>
            </li>
          ))}
        </ul>

        <div className="mt-auto pt-7">
          <div className="rounded-2xl bg-mist p-5">
            <p className="font-display text-4xl font-bold tracking-[-0.02em]">{p.price}</p>
            <p className="mt-1 text-[15px] text-slate-600">{p.priceNote}</p>
          </div>
          <a
            href={p.demoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-14 items-center justify-center gap-2 rounded-full bg-brand-deep px-6 py-3 text-center text-[17px] leading-tight font-semibold text-white transition hover:bg-brand"
          >
            {p.demoLabel} <ArrowRight className="size-5" aria-hidden />
          </a>
          <a
            href={wa(p.waText)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-3 flex items-center justify-center gap-1.5 text-[15px] font-medium text-slate-600 hover:text-ink"
          >
            <MessageCircle className="size-4 text-wa" aria-hidden /> o pide tu presupuesto por WhatsApp
          </a>
        </div>
      </div>
    </article>
  );
}

function Solutions() {
  return (
    <section id="soluciones" className={`bg-mist py-20 sm:py-24 ${gutter}`}>
      <div className={inner}>
        <div className="max-w-2xl">
          <h2 className="font-display text-[clamp(32px,4vw,46px)] leading-[1.08] font-bold tracking-[-0.02em]">
            Dos soluciones, cero complicaciones
          </h2>
          <p className="mt-4 text-lg text-slate-600">
            Prueba cada demo como si fuera tuya: son las mismas que adaptamos con tu logo, tus colores y tus datos.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-6 lg:grid-cols-2">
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
            price={<>Desde 490 €</>}
            priceNote={<>puesta en marcha <strong className="font-semibold text-ink">+ 59 €/mes</strong> (nube, copias de seguridad y soporte)</>}
            demoUrl={DEMO_APP_URL}
            demoLabel="Probar Demo App de Gestión"
            waText={MSG.app}
            media={
              <>
                <img src={appPanel} alt="Panel del gerente: quién trabaja ahora, partes y alertas de stock" className="absolute top-6 left-6 w-[115%] max-w-none rounded-lg shadow-xl ring-1 ring-black/10" loading="lazy" />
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
            price={<>Desde 250 €</>}
            priceNote={<>pago único, sin cuotas obligatorias · dominio <span className="whitespace-nowrap">.com/.es</span> opcional por 12 €/año</>}
            demoUrl={DEMO_WEB_URL}
            demoLabel="Probar Demo Web + Calculadora"
            waText={MSG.web}
            media={
              <>
                <img src={webTaller} alt="Web de un taller con su calculadora de presupuesto" className="absolute top-6 left-6 w-[115%] max-w-none rounded-lg shadow-xl ring-1 ring-black/10" loading="lazy" />
                <PhoneFrame src={webCalcMovil} alt="" className="absolute right-6 -bottom-24 w-[30%] min-w-28" />
              </>
            }
          />
        </div>

        {/* Política de alojamiento y dominio: sin costes ocultos */}
        <div className="mt-8 grid grid-cols-1 gap-4 rounded-3xl bg-white p-6 ring-1 ring-black/10 sm:grid-cols-3 sm:p-8">
          {[
            { icon: Server, title: 'Alojamiento incluido', text: 'En la nube de Google (Firebase), con certificado SSL/HTTPS.' },
            { icon: Globe, title: 'Subdominio gratis', text: 'Tu proyecto en tunegocio.trazapp.es desde el primer día.' },
            { icon: ShieldCheck, title: 'Dominio propio, a precio de coste', text: '.es o .com por ~12 €/año, a tu nombre. Sin cuotas escondidas.' },
          ].map((f) => (
            <div key={f.title} className="flex gap-3">
              <f.icon className="mt-0.5 size-6 shrink-0 text-brand" aria-hidden />
              <div>
                <p className="font-semibold">{f.title}</p>
                <p className="mt-0.5 text-[15px] text-slate-600">{f.text}</p>
              </div>
            </div>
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
    <section id="video" className={`py-20 sm:py-24 ${gutter}`}>
      <div className={`${inner} grid grid-cols-1 items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]`}>
        <div>
          <p className="text-sm font-semibold text-brand-deep">Vídeo · 60 segundos</p>
          <h2 className="mt-2 font-display text-[clamp(30px,3.6vw,42px)] leading-[1.1] font-bold tracking-[-0.02em]">
            Mira en 1 minuto cómo funcionan por dentro una web y una app creadas con Trazapp
          </h2>
          <p className="mt-4 text-lg text-slate-600">Las dos demos, tal cual: la web rápida con su calculadora y la app de gestión con vista de trabajador y panel de gerente.</p>
          <ul className="mt-6 space-y-3 text-[16px] text-slate-700">
            <li className="flex gap-3"><Globe className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">Web:</strong> el cliente calcula su presupuesto y te escribe por WhatsApp con todo detallado.</span></li>
            <li className="flex gap-3"><Smartphone className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">App:</strong> el trabajador ficha y apunta el material desde el móvil.</span></li>
            <li className="flex gap-3"><LayoutDashboard className="mt-0.5 size-5 shrink-0 text-brand" aria-hidden /> <span><strong className="font-semibold">App:</strong> el gerente ve quién trabaja y exporta el registro horario.</span></li>
          </ul>
        </div>

        <div className="relative aspect-video overflow-hidden rounded-3xl bg-ink shadow-2xl ring-1 ring-black/10">
          {playing && video ? (
            video.kind === 'youtube' ? (
              <iframe
                src={video.src}
                title="Demo de Trazapp en 60 segundos"
                allow="autoplay; encrypted-media; picture-in-picture"
                allowFullScreen
                className="absolute inset-0 size-full"
              />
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
              <img src={appFichar} alt="" className="absolute right-[7%] -bottom-[30%] w-[24%] rounded-2xl border-4 border-ink opacity-90" />
              <span className="absolute inset-0 bg-gradient-to-t from-ink/80 via-ink/20 to-transparent" />
              <span className="absolute top-1/2 left-1/2 grid size-20 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-white text-ink shadow-xl transition group-hover:scale-105 sm:size-24">
                <Play className="ml-1 size-9 fill-current" aria-hidden />
              </span>
              <span className="absolute bottom-5 left-6 text-[15px] font-semibold text-white">
                {playing && !video ? 'El vídeo llega muy pronto. Mientras, prueba la demo tú mismo.' : 'Web rápida y app de gestión · 1 min'}
              </span>
            </button>
          )}
          {playing && !video && (
            <a
              href={DEMO_APP_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="absolute right-5 bottom-4 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-4 text-sm font-semibold text-ink"
            >
              Abrir demo <ArrowRight className="size-4" aria-hidden />
            </a>
          )}
        </div>
      </div>
    </section>
  );
}

// --- Proyectos reales (aparece cuando hay alguno completo) ---------------------------------

function RealProjects() {
  const projects = REAL_PROJECTS.filter((p) => p.url && p.description);
  if (!projects.length) return null;
  return (
    <section id="proyectos" className={`bg-mist py-20 sm:py-24 ${gutter}`}>
      <div className={inner}>
        <h2 className="font-display text-[clamp(30px,3.6vw,42px)] leading-[1.1] font-bold tracking-[-0.02em]">Proyectos reales</h2>
        <p className="mt-3 text-lg text-slate-600">Además de las demos, esto ya está funcionando.</p>
        <div className="mt-10 grid grid-cols-1 gap-6 lg:grid-cols-2">
          {projects.map((p) => (
            <a
              key={p.url}
              href={p.url}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex flex-col overflow-hidden rounded-3xl bg-white ring-1 ring-black/10 transition hover:ring-black/25"
            >
              {p.shots && (
                <span className="relative flex h-64 items-end justify-center gap-4 overflow-hidden bg-[#f0e6d2] px-6 pt-6 sm:h-72">
                  {p.shots.desktop && (
                    <img src={p.shots.desktop} alt={`Captura de ${p.name}`} className="w-full self-start rounded-lg shadow-xl ring-1 ring-black/10" loading="lazy" />
                  )}
                  {p.shots.phones?.map((src, i) => (
                    <img
                      key={src}
                      src={src}
                      alt={i === 0 ? `Capturas de ${p.name}` : ''}
                      className={`w-[38%] max-w-48 rounded-t-[1.6rem] border-x-[5px] border-t-[5px] border-ink shadow-xl ${i === 1 ? 'translate-y-6' : ''}`}
                      loading="lazy"
                    />
                  ))}
                </span>
              )}
              <span className="flex flex-1 flex-col p-6 sm:p-8">
                <span className="text-sm font-semibold text-brand-deep">{p.kind}</span>
                <span className="mt-1 font-display text-2xl font-bold">{p.name}</span>
                <span className="mt-2 flex-1 text-[16px] leading-relaxed text-slate-600">{p.description}</span>
                <span className="mt-5 inline-flex items-center gap-1.5 text-[15px] font-semibold">
                  Visitar {new URL(p.url).host} <ArrowRight className="size-4 transition group-hover:translate-x-0.5" aria-hidden />
                </span>
              </span>
            </a>
          ))}
        </div>
      </div>
    </section>
  );
}

// --- 5 · Cómo trabajamos ---------------------------------------------------------------

const STEPS = [
  { title: 'Nos cuentas qué necesitas por WhatsApp en 2 minutos.', text: 'Sin reuniones largas ni formularios: un audio o cuatro líneas bastan.' },
  { title: 'Te enseñamos una propuesta funcional adaptada.', text: 'No un PDF: una versión que puedes tocar, con tu caso concreto.' },
  { title: 'La estrenas con tu logo y lista para usar en días.', text: 'Publicada con HTTPS y con nosotros detrás si necesitas cambios.' },
];

function HowWeWork() {
  return (
    <section id="como-trabajamos" className={`py-20 sm:py-24 ${gutter}`}>
      <div className={inner}>
        <h2 className="font-display text-[clamp(32px,4vw,46px)] leading-[1.08] font-bold tracking-[-0.02em]">¿Cómo trabajamos?</h2>
        <ol className="mt-12 grid grid-cols-1 gap-10 md:grid-cols-3 md:gap-8">
          {STEPS.map((s, i) => (
            <li key={s.title} className="relative">
              {i < STEPS.length - 1 && <span className="absolute top-7 left-16 hidden h-px w-[calc(100%-3rem)] bg-black/15 md:block" aria-hidden />}
              <span className="relative grid size-14 place-items-center rounded-2xl bg-ink font-display text-2xl font-bold text-white">
                {i + 1}
              </span>
              <p className="mt-5 text-xl leading-snug font-semibold">{s.title}</p>
              <p className="mt-2 text-[16px] text-slate-600">{s.text}</p>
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
    <section className={`bg-ink py-20 text-white sm:py-28 ${gutter}`}>
      <div className={`${inner} text-center`}>
        <p className="mx-auto max-w-3xl font-display text-[clamp(28px,3.8vw,44px)] leading-[1.15] font-bold tracking-[-0.02em]">
          Cuéntame qué necesitas por WhatsApp en 2 minutos y te digo cómo lo resolvemos y cuánto cuesta exactamente.
        </p>
        <div className="mt-10">
          <WhatsAppButton text={MSG.general} size="lg">Hablar por WhatsApp</WhatsAppButton>
        </div>
      </div>
    </section>
  );
}

function Footer() {
  return (
    <footer className={`border-t border-white/10 bg-ink py-10 text-[15px] text-white/60 ${gutter}`}>
      <div className={`${inner} flex flex-wrap items-center justify-between gap-6`}>
        <div>
          <Logo light />
          <p className="mt-1">Apps de gestión y webs rápidas · Castellón</p>
        </div>
        <nav className="flex flex-wrap gap-x-6 gap-y-2" aria-label="Enlaces">
          <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">Demo app de gestión</a>
          <a href={DEMO_WEB_URL} target="_blank" rel="noopener noreferrer" className="hover:text-white">Demo web rápida</a>
          <a href={wa(MSG.general)} target="_blank" rel="noopener noreferrer" className="hover:text-white">WhatsApp</a>
        </nav>
        <p className="w-full text-sm text-white/40">© {new Date().getFullYear()} Trazapp</p>
      </div>
    </footer>
  );
}
