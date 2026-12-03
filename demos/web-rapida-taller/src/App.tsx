import { useCallback, useRef, useState } from 'react';
import { CalendarCheck, ShieldCheck, Star } from 'lucide-react';
import { BUSINESS } from './config';
import { Tyre } from './components/Art';
import { Calculator } from './components/Calculator';
import { DemoBar, Footer, Header, Location, MobileBar, Reviews, Services, WhyUs } from './components/Sections';

export default function App() {
  const [serviceId, setServiceId] = useState('tyres');
  const [spin, setSpin] = useState(0);
  const lastPrice = useRef<number | null>(null);

  // La rueda da media vuelta cada vez que cambia el presupuesto.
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
        {/* Portada: titular + calculadora (la minifuncionalidad es el gancho) */}
        <section className="relative overflow-hidden bg-asphalt px-[max(5vw,16px)] pt-10 pb-12 text-white sm:pt-14 lg:pb-16">
          <div className="mx-auto grid w-full max-w-[1200px] grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,480px)] lg:gap-14">
            {/* En escritorio el titular y la rueda se quedan fijos mientras se usa la calculadora */}
            <div className="flex flex-col lg:sticky lg:top-24 lg:self-start">
              <p className="text-[15px] font-semibold text-signal">{BUSINESS.kind} en {BUSINESS.city}</p>
              <h1 className="mt-3 font-display text-[clamp(44px,7vw,84px)] leading-[0.95] font-bold tracking-tight uppercase">
                Sabes lo que pagas antes de entrar
              </h1>
              <p className="mt-5 max-w-xl text-lg text-white/75">
                Neumáticos, aceite, frenos y pre-ITV con precio cerrado. Calcula el tuyo en diez segundos y pide cita por WhatsApp.
              </p>
              <ul className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-[15px] text-white/85">
                <li className="flex items-center gap-2"><Star className="size-4 fill-signal text-signal" aria-hidden /> {String(BUSINESS.rating.value).replace('.', ',')} en Google</li>
                <li className="flex items-center gap-2"><CalendarCheck className="size-4 text-signal" aria-hidden /> Cita en 24 h</li>
                <li className="flex items-center gap-2"><ShieldCheck className="size-4 text-signal" aria-hidden /> 2 años de garantía</li>
              </ul>
              {/* Rueda sobre la carretera (escritorio): gira cuando cambia el presupuesto */}
              <div className="relative mt-10 hidden h-[21rem] overflow-hidden lg:block" aria-hidden>
                <div className="road-dash absolute inset-x-0 bottom-8 h-1.5" />
                <Tyre spin={spin} className="absolute bottom-3 left-10 size-[19rem] drop-shadow-2xl" />
              </div>
            </div>
            <div id="presupuesto" className="scroll-mt-20">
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
