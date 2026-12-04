import { useCallback, useRef, useState } from 'react';
import { CalendarCheck, Phone, ShieldCheck, Star } from 'lucide-react';
import { BUSINESS } from './config';
import { Tyre } from './components/Art';
import { Calculator } from './components/Calculator';
import { DemoBar, Footer, Header, Location, MobileBar, Reviews, Services, WhyUs } from './components/Sections';

export default function App() {
  const [serviceId, setServiceId] = useState('tyres');
  const [spin, setSpin] = useState(0);
  const lastPrice = useRef<number | null>(null);

  // La rueda da media vuelta cada vez que cambia el presupuesto (única animación con intención).
  const onPriceChange = useCallback((p: number) => {
    if (lastPrice.current !== null && lastPrice.current !== p) setSpin((s) => s + (p > lastPrice.current! ? 140 : -140));
    lastPrice.current = p;
  }, []);

  const pickService = (id: string) => {
    setServiceId(id);
    document.getElementById('presupuesto')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div id="inicio">
      <DemoBar />
      <Header />
      <main>
        {/* Hero asimétrico 60/40 sobre rejilla de puntos al 3 % */}
        <section className="dot-grid relative border-b border-line">
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-10 px-4 pt-10 pb-14 sm:px-6 sm:pt-14 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:gap-12 lg:pb-20">
            <div className="flex min-w-0 flex-col lg:sticky lg:top-24 lg:self-start">
              <p className="flex items-center gap-2 text-[15px] font-semibold text-muted">
                <span className="size-2.5 rounded-full bg-primary" aria-hidden />
                {BUSINESS.kind} en {BUSINESS.city}
              </p>
              <h1 className="mt-4 text-[clamp(2.25rem,5vw,3.75rem)] leading-[1.05] font-extrabold">
                Sabes lo que pagas antes de entrar al taller
              </h1>
              <p className="mt-5 max-w-[34em] text-lg leading-relaxed text-muted">
                Neumáticos, aceite, frenos y pre-ITV con precio cerrado. Calcula el tuyo en diez segundos y pide cita por WhatsApp.
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#presupuesto"
                  className="inline-flex min-h-12 items-center justify-center rounded-lg bg-primary px-6 font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover motion-reduce:transition-none motion-reduce:hover:translate-y-0 lg:hidden"
                >
                  Calcular mi presupuesto
                </a>
                <a
                  href={`tel:${BUSINESS.phoneTel}`}
                  className="inline-flex min-h-12 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 font-semibold transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/30 motion-reduce:transition-none motion-reduce:hover:translate-y-0"
                >
                  <Phone className="size-4" aria-hidden /> Llamar al {BUSINESS.phoneDisplay}
                </a>
              </div>
              <ul className="mt-7 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-muted">
                <li className="flex items-center gap-2"><Star className="size-4 fill-primary text-primary" aria-hidden /> {String(BUSINESS.rating.value).replace('.', ',')} en Google</li>
                <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-ink" aria-hidden /> Cita en 24 h</li>
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-ink" aria-hidden /> 2 años de garantía</li>
              </ul>
              {/* Rueda sobre la carretera (escritorio) */}
              <div className="relative mt-10 hidden h-[19rem] overflow-hidden lg:block" aria-hidden>
                <div className="road-dash absolute inset-x-0 bottom-8 h-1.5" />
                <Tyre spin={spin} className="absolute bottom-3 left-6 size-[17rem]" />
              </div>
            </div>
            <div id="presupuesto" className="min-w-0 scroll-mt-20">
              <Calculator serviceId={serviceId} onServiceChange={setServiceId} onPriceChange={onPriceChange} />
            </div>
          </div>
        </section>

        <Services onPick={pickService} />
        <WhyUs />
        <Reviews />
        <Location />
      </main>
      <Footer />
      <MobileBar />
    </div>
  );
}
