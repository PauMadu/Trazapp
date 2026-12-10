import { useState, type ReactNode } from 'react';
import { AnimatePresence, m } from 'framer-motion';
import { ArrowRight, Check, Clock3, Disc3, Droplet, Globe, LayoutDashboard, MessageCircle, ScanLine, CarFront } from 'lucide-react';
import appPanel from '../assets/app-panel.webp';
import { DEMO_APP_URL, DEMO_WEB_URL, MINI_CALC, MSG, PRICES } from '../config';
import { EASE, reveal } from '../lib/motion';
import { euro, wa } from '../lib/whatsapp';
import { ActionLink, SectionIntro, inner } from './ui';
import { Qr } from './Qr';

/** Mockup con perspectiva 3D suave que se endereza al entrar en pantalla. */
function Tilted({ children, side }: { children: ReactNode; side: 'left' | 'right' }) {
  return (
    <div className="[perspective:1400px]">
      <m.div
        initial={{ opacity: 0, rotateX: 10, rotateY: side === 'right' ? -14 : 14, y: 30 }}
        whileInView={{ opacity: 1, rotateX: 0, rotateY: 0, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 1.1, ease: EASE }}
        style={{ transformStyle: 'preserve-3d' }}
      >
        {children}
      </m.div>
    </div>
  );
}

function Checklist({ items }: { items: ReactNode[] }) {
  return (
    <ul className="mt-6 space-y-3">
      {items.map((i, k) => (
        <li key={k} className="flex gap-3 text-[16px] leading-snug">
          <span className="mt-0.5 grid size-5 shrink-0 place-items-center rounded-md bg-brand-soft">
            <Check className="size-3.5 text-primary" strokeWidth={3} aria-hidden />
          </span>
          <span>{i}</span>
        </li>
      ))}
    </ul>
  );
}

function Price({ value, note }: { value: string; note: ReactNode }) {
  return (
    <div className="mt-8 flex flex-wrap items-baseline gap-x-3 gap-y-1 border-t border-line pt-5">
      <p className="font-display text-[2.5rem] leading-none font-extrabold tracking-[-0.03em]">{value}</p>
      <p className="text-[15px] text-muted">{note}</p>
    </div>
  );
}

function BrowserBar({ host }: { host: string }) {
  return (
    <div className="flex items-center gap-1.5 border-b border-line bg-canvas px-3 py-2">
      <span className="size-2.5 rounded-full bg-zinc-300" />
      <span className="size-2.5 rounded-full bg-zinc-300" />
      <span className="size-2.5 rounded-full bg-zinc-300" />
      <span className="ml-2 min-w-0 flex-1 truncate rounded-md bg-white px-2 py-0.5 text-sm text-muted">{host}</span>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
//  Línea 1 · App de gestión
// ---------------------------------------------------------------------------------------------

function AppMockup() {
  return (
    <Tilted side="right">
      <div className="card overflow-hidden rounded-2xl">
        <BrowserBar host="reformas-castellon.trazapp.es/panel" />
        <img src={appPanel} alt="Panel del gerente: quién trabaja ahora, partes de trabajo y alertas de stock" width={1600} height={1000} loading="lazy" className="block h-auto w-full" />
      </div>
    </Tilted>
  );
}

function TryOnPhone() {
  return (
    <div className="mt-6 flex items-center gap-4 rounded-xl border border-line bg-white p-4">
      <Qr value={DEMO_APP_URL} title="Código QR de la demo de la app de gestión" className="size-24 shrink-0 rounded-md sm:size-28" />
      <div className="min-w-0">
        <p className="flex items-center gap-2 font-semibold"><ScanLine className="size-5 text-primary" aria-hidden /> Pruébalo en tu móvil</p>
        <p className="mt-1 text-[15px] leading-snug text-muted">Escanea con la cámara y ficha como lo haría tu equipo en la obra.</p>
        <a href={DEMO_APP_URL} target="_blank" rel="noopener noreferrer" className="mt-1 inline-flex min-h-11 items-center gap-1 text-[15px] font-semibold text-primary hover:underline">
          o ábrela aquí <ArrowRight className="size-4" aria-hidden />
        </a>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------------------------
//  Línea 2 · Web rápida: mini-calculadora de Neumáticos Garbí
// ---------------------------------------------------------------------------------------------

const CALC_ICONS = { tyres: Disc3, oil: Droplet, brakes: CarFront } as const;

function MiniCalc() {
  const [id, setId] = useState<(typeof MINI_CALC)[number]['id']>('tyres');
  const item = MINI_CALC.find((i) => i.id === id) ?? MINI_CALC[0];
  return (
    <Tilted side="left">
      <div className="card overflow-hidden rounded-2xl">
        <BrowserBar host="neumaticosgarbi.es" />
        <div className="bg-[#18181B] px-5 py-4 text-white">
          <p className="font-display text-lg font-extrabold tracking-[-0.03em]">Neumáticos Garbí<span className="text-[#FFC20E]">.</span></p>
          <p className="text-sm text-white/70">Taller en Castelló · cita en el día</p>
        </div>
        <div className="p-5">
          <p className="font-semibold">Presupuesto al instante</p>
          <div className="mt-3 grid grid-cols-3 gap-2" role="group" aria-label="Servicio">
            {MINI_CALC.map((s) => {
              const on = s.id === id;
              const Icon = CALC_ICONS[s.id];
              return (
                <m.button
                  key={s.id}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setId(s.id)}
                  whileTap={{ scale: 0.97 }}
                  className={`flex min-h-[4.5rem] flex-col items-start justify-between gap-1 rounded-lg border px-2.5 py-2 text-left text-[15px] font-semibold transition-colors ${
                    on ? 'border-[#18181B] bg-[#18181B] text-white' : 'border-line bg-canvas hover:border-zinc-300'
                  }`}
                >
                  <Icon className={`size-5 ${on ? 'text-[#FFC20E]' : 'text-muted'}`} aria-hidden />
                  {s.label}
                </m.button>
              );
            })}
          </div>
          <div className="mt-4 rounded-xl border border-line bg-canvas p-4">
            <p className="text-sm text-muted">Precio estimado · IVA incluido</p>
            <div className="h-12 overflow-hidden">
              <AnimatePresence mode="popLayout" initial={false}>
                <m.p
                  key={item.id}
                  initial={{ y: 28, opacity: 0 }}
                  animate={{ y: 0, opacity: 1 }}
                  exit={{ y: -28, opacity: 0 }}
                  transition={{ duration: 0.35, ease: EASE }}
                  className="font-display text-[2.5rem] leading-[1.2] font-extrabold tracking-[-0.03em] tabular-nums"
                  aria-live="polite"
                  data-testid="mini-calc-price"
                >
                  {euro(item.price)}
                </m.p>
              </AnimatePresence>
            </div>
            <p className="mt-1 text-sm text-muted">{item.detail}</p>
          </div>
          <a
            href={DEMO_WEB_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-4 flex min-h-12 items-center justify-center gap-2 rounded-lg bg-[#FFC20E] px-4 font-bold text-[#18181B] transition-colors hover:bg-[#F2B200]"
          >
            Abrir la calculadora completa <ArrowRight className="size-5" aria-hidden />
          </a>
          <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-sm text-muted"><Clock3 className="size-4 shrink-0" aria-hidden /> Allí el cliente pide cita por WhatsApp con todo detallado</p>
        </div>
      </div>
    </Tilted>
  );
}

// ---------------------------------------------------------------------------------------------

function Row({ info, mock, flip = false }: { info: ReactNode; mock: ReactNode; flip?: boolean }) {
  return (
    <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-2 lg:gap-16">
      <m.div {...reveal()} className={`min-w-0 ${flip ? 'lg:order-2' : ''}`}>{info}</m.div>
      <div className={`min-w-0 ${flip ? 'lg:order-1' : ''}`}>{mock}</div>
    </div>
  );
}

export function Solutions() {
  return (
    <section id="soluciones" className="overflow-x-clip py-20 lg:py-28">
      <div className={inner}>
        <SectionIntro
          title="Dos soluciones, cero complicaciones"
          text="Prueba cada demo como si fuera tuya, sin registrarte: son las mismas que adaptamos con tu logo, tus colores y tus datos."
        />

        <div className="mt-14 space-y-24 lg:mt-20 lg:space-y-32">
          <Row
            info={
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-accent-ink"><LayoutDashboard className="size-4" aria-hidden /> Línea 1</p>
                <h3 className="mt-2 text-[1.75rem] leading-tight font-extrabold sm:text-[2rem]">Apps de Gestión y Proyectos a Medida</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">Para quién es:</strong> empresas con equipo, talleres, reformas, comercios o cualquier
                  proyecto personal que necesite una app propia con usuarios y datos.
                </p>
                <Checklist
                  items={[
                    'Control horario: fichaje desde el móvil',
                    <><strong className="font-semibold">Registro horario válido para inspección laboral</strong> (exportable en 1 clic)</>,
                    'Partes de trabajo',
                    'Gestión de inventario y pedidos',
                    'O el desarrollo de tu idea personal a medida, con tu logo y colores',
                  ]}
                />
                <Price value={`Desde ${PRICES.app.setup} €`} note={<>puesta en marcha <strong className="font-semibold text-ink">+ {PRICES.app.monthly} €/mes</strong> (nube, copias de seguridad y soporte), sin permanencia</>} />
                <div className="mt-6 flex flex-wrap gap-3">
                  <ActionLink href={DEMO_APP_URL} external>Probar Demo App de Gestión <ArrowRight className="size-5" aria-hidden /></ActionLink>
                  <a href={wa(MSG.app)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-1.5 px-2 text-[15px] font-semibold text-muted hover:text-ink">
                    <MessageCircle className="size-4 text-primary" aria-hidden /> Pedir presupuesto
                  </a>
                </div>
                <TryOnPhone />
              </>
            }
            mock={<AppMockup />}
          />

          <Row
            flip
            info={
              <>
                <p className="flex items-center gap-2 text-sm font-semibold text-accent-ink"><Globe className="size-4" aria-hidden /> Línea 2</p>
                <h3 className="mt-2 text-[1.75rem] leading-tight font-extrabold sm:text-[2rem]">Webs Rápidas y Funcionales</h3>
                <p className="mt-3 text-[16px] leading-relaxed text-muted">
                  <strong className="font-semibold text-ink">Para quién es:</strong> negocios locales, autónomos, eventos o proyectos personales que aún
                  no tienen web o tienen una anticuada.
                </p>
                <Checklist
                  items={[
                    'Diseño moderno adaptado al móvil',
                    'Botón directo a WhatsApp, mapa y galería',
                    'Minifuncionalidad a elegir: calculadora de presupuestos, catálogo, reservas simples o carta digital',
                    'Alojamiento en la nube con SSL incluido',
                  ]}
                />
                <Price value={`Desde ${PRICES.web.setup} €`} note="pago único, sin cuotas obligatorias" />
                <div className="mt-6 flex flex-wrap gap-3">
                  <ActionLink href={DEMO_WEB_URL} external>Probar Demo Web + Calculadora <ArrowRight className="size-5" aria-hidden /></ActionLink>
                  <a href={wa(MSG.web)} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-12 items-center gap-1.5 px-2 text-[15px] font-semibold text-muted hover:text-ink">
                    <MessageCircle className="size-4 text-primary" aria-hidden /> Pedir presupuesto
                  </a>
                </div>
                <p className="mt-6 text-[15px] text-muted">Toca los servicios de la calculadora: así responde la web de tu cliente.</p>
              </>
            }
            mock={<MiniCalc />}
          />
        </div>
      </div>
    </section>
  );
}
