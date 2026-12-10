import { useEffect, type ReactNode } from 'react';
import { ArrowLeft } from 'lucide-react';
import { LEGAL, MSG, SITE_URL } from '../config';
import { ActionLink, Logo, WhatsAppButton, inner } from './ui';

export const LEGAL_PAGES = {
  '/aviso-legal': {
    title: 'Aviso legal',
    description: 'Quién está detrás de Trazapp, condiciones de uso de la web y datos de contacto del titular.',
  },
  '/privacidad': {
    title: 'Política de privacidad',
    description: 'Qué datos trata Trazapp cuando visitas la web o escribes por WhatsApp o email, y cómo ejercer tus derechos.',
  },
} as const;
export type LegalPath = keyof typeof LEGAL_PAGES;

const Mail = () => (
  <a href={`mailto:${LEGAL.email}`} className="font-semibold text-primary underline-offset-2 hover:underline">
    {LEGAL.email}
  </a>
);

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="mt-3 space-y-3 text-[16px] leading-relaxed [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">{children}</div>
    </section>
  );
}

function Titular() {
  return (
    <ul>
      <li>Titular: {LEGAL.titular}</li>
      <li>NIF: {LEGAL.nif}</li>
      {LEGAL.domicilio && <li>Domicilio: {LEGAL.domicilio}</li>}
      <li>Email: <Mail /></li>
    </ul>
  );
}

function AvisoLegal() {
  return (
    <>
      <Section title="1. Quién está detrás de esta web">
        <p>En cumplimiento del artículo 10 de la Ley 34/2002, de servicios de la sociedad de la información (LSSI), te informamos de que esta web es de:</p>
        <Titular />
        <p>Actividad: diseño y desarrollo de aplicaciones de gestión y páginas web para negocios y proyectos.</p>
      </Section>
      <Section title="2. Uso de la web">
        <p>Esta web sirve para dar a conocer los servicios de Trazapp. Al navegar por ella aceptas usarla de buena fe y sin dañarla ni intentar acceder a partes no públicas.</p>
        <p>Los precios que aparecen son orientativos. El presupuesto definitivo, con los impuestos que correspondan, se entrega por escrito antes de empezar cualquier trabajo.</p>
      </Section>
      <Section title="3. Las demos son ficticias">
        <p>«Reformas Castellón S.L.», «Neumáticos Garbí» y las personas que aparecen en las demos son inventadas. Sirven solo para enseñar cómo funcionan la app y la web. Lo que escribas en ellas se queda en tu navegador y no se envía a ningún servidor.</p>
      </Section>
      <Section title="4. Propiedad intelectual">
        <p>Los textos, el diseño, el código y las imágenes de esta web son de su titular, salvo que se indique lo contrario. No se pueden copiar ni reutilizar con fines comerciales sin permiso.</p>
        <p>Los nombres, logotipos y capturas de los proyectos reales pertenecen a sus respectivos dueños y se muestran como ejemplo de trabajos realizados.</p>
      </Section>
      <Section title="5. Enlaces a otras webs">
        <p>Esta web enlaza con otras páginas, como WhatsApp o los proyectos reales. No somos responsables de su contenido ni de cómo tratan tus datos: consulta sus propias condiciones.</p>
      </Section>
      <Section title="6. Responsabilidad">
        <p>Trabajamos para que la información sea correcta y la web esté siempre disponible, pero no podemos garantizar que no haya errores o cortes puntuales.</p>
      </Section>
      <Section title="7. Ley aplicable">
        <p>Esta web se rige por la ley española. Para cualquier conflicto, los juzgados de {LEGAL.ciudad}, salvo que la normativa de consumidores te dé derecho a acudir a los de tu domicilio.</p>
      </Section>
    </>
  );
}

function Privacidad() {
  return (
    <>
      <Section title="1. Responsable del tratamiento">
        <Titular />
      </Section>
      <Section title="2. Qué datos tratamos y para qué">
        <p><strong>Si nos escribes por WhatsApp o email</strong>: tu nombre, teléfono o email y lo que nos cuentes. Los usamos solo para responderte y prepararte un presupuesto.</p>
        <ul>
          <li>Base legal: aplicar medidas precontractuales que tú nos pides (art. 6.1.b del RGPD).</li>
          <li>Plazo: mientras hablemos y, si no llegamos a trabajar juntos, como máximo un año. Si se firma un encargo, el tiempo que exija la ley (por ejemplo, la fiscal).</li>
        </ul>
        <p><strong>Al visitar la web</strong>: el servidor registra datos técnicos como tu dirección IP, el navegador y la fecha de la visita. Se usan solo para que la web funcione y para protegerla de ataques.</p>
        <ul>
          <li>Base legal: interés legítimo en la seguridad de la web (art. 6.1.f del RGPD).</li>
          <li>Plazo: el tiempo limitado que fija el proveedor de hosting.</li>
        </ul>
        <p>No usamos tus datos para enviarte publicidad ni tomamos decisiones automatizadas sobre ti.</p>
      </Section>
      <Section title="3. Quién más ve tus datos">
        <p>No vendemos ni cedemos tus datos. Solo intervienen estos proveedores:</p>
        <ul>
          <li><strong>Google Ireland Ltd. (Firebase Hosting)</strong>: aloja la web y trata los datos técnicos por cuenta nuestra. Puede haber transferencias a EE. UU. amparadas en el Marco de Privacidad de Datos UE-EE. UU. y en cláusulas contractuales tipo.</li>
          <li><strong>WhatsApp (Meta)</strong>: si nos escribes por WhatsApp, Meta trata la conversación según su propia política de privacidad.</li>
        </ul>
      </Section>
      <Section title="4. Cookies">
        <p>Esta web <strong>no usa cookies</strong>, ni analítica, ni herramientas de seguimiento. Las fuentes y el vídeo se sirven desde nuestro propio servidor, sin terceros. Por eso no te pedimos que aceptes nada.</p>
      </Section>
      <Section title="5. Tus derechos">
        <p>Puedes pedir en cualquier momento acceder a tus datos, corregirlos, borrarlos, oponerte a su uso, limitarlo o llevártelos a otro servicio. Escríbenos a <Mail /> y te responderemos en un plazo máximo de un mes.</p>
        <p>Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (<a href="https://www.aepd.es" target="_blank" rel="noopener noreferrer" className="font-semibold text-primary underline-offset-2 hover:underline">aepd.es</a>).</p>
      </Section>
      <Section title="6. Menores">
        <p>Esta web está dirigida a negocios y profesionales. Si eres menor de 14 años, no nos envíes datos personales.</p>
      </Section>
      <Section title="7. Cambios">
        <p>Si cambiamos esta política, publicaremos aquí la nueva versión con su fecha.</p>
      </Section>
    </>
  );
}

/** Cabecera de las páginas sueltas (legales y 404): logo, volver y WhatsApp siempre a mano. */
function PageHeader() {
  return (
    <header className="border-b border-line bg-white">
      <div className={`${inner} flex min-h-16 items-center gap-4`}>
        <a href="/" aria-label="Trazapp, volver al inicio" className="mr-auto"><Logo /></a>
        <a href="/" className="hidden min-h-11 items-center gap-1.5 text-[15px] font-semibold text-muted hover:text-ink sm:inline-flex">
          <ArrowLeft className="size-4" aria-hidden /> Volver a la web
        </a>
        <WhatsAppButton text={MSG.general} className="min-h-11 shrink-0 px-4 text-[15px] whitespace-nowrap">
          <span className="hidden sm:inline">Hablar por WhatsApp</span>
          <span className="sm:hidden">WhatsApp</span>
        </WhatsAppButton>
      </div>
    </header>
  );
}

export function LegalPage({ path }: { path: LegalPath }) {
  const { title, description } = LEGAL_PAGES[path];
  useEffect(() => {
    document.title = `${title} · Trazapp`;
    document.querySelector('meta[name=description]')?.setAttribute('content', description);
    document.querySelector('link[rel=canonical]')?.setAttribute('href', SITE_URL + path);
  }, [title, description, path]);

  return (
    <>
      <PageHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-12 pb-20 sm:px-6">
        <h1 className="text-[clamp(2rem,4.5vw,2.75rem)] leading-tight font-extrabold">{title}</h1>
        <p className="mt-3 text-[15px] text-muted">Última actualización: {LEGAL.actualizado}</p>
        {path === '/aviso-legal' ? <AvisoLegal /> : <Privacidad />}
      </main>
    </>
  );
}

/** Se sirve desde 404.html: Firebase lo entrega con código 404 real en cualquier dirección que no exista. */
export function NotFoundPage() {
  return (
    <>
      <PageHeader />
      <main className="mx-auto w-full max-w-3xl px-4 pt-16 pb-24 sm:px-6">
        <p className="font-display text-[15px] font-bold tracking-wide text-accent-ink uppercase">Error 404</p>
        <h1 className="mt-3 text-[clamp(2rem,4.5vw,2.75rem)] leading-tight font-extrabold">Esta página no existe</h1>
        <p className="mt-4 max-w-[36em] text-lg leading-relaxed text-muted">
          Puede que el enlace esté mal escrito o que la página ya no exista. Desde aquí puedes volver al inicio o probar las demos.
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <ActionLink href="/">Ir al inicio</ActionLink>
          <ActionLink href="/#soluciones" variant="secondary">Ver las demos</ActionLink>
        </div>
        <nav aria-label="Más páginas" className="mt-10 flex flex-wrap gap-x-6 text-[15px] text-muted">
          <a href="/#faq" className="inline-flex min-h-11 items-center hover:text-ink">Preguntas frecuentes</a>
          <a href="/aviso-legal" className="inline-flex min-h-11 items-center hover:text-ink">Aviso legal</a>
          <a href="/privacidad" className="inline-flex min-h-11 items-center hover:text-ink">Privacidad</a>
        </nav>
      </main>
    </>
  );
}
