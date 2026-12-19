import { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, Moon, Snowflake, Sun } from 'lucide-react';
import { useNow } from '../lib/useNow';
import { useSettings } from '../lib/settings';
import { describeWeather, fetchWeather, type Weather } from '../services/weather';

type Sky = { top: string; bottom: string; hillFar: string; hillNear: string; light: boolean; night: boolean };

// Cielo por franja horaria. Petición expresa de Pau: es el único degradado de la app (DESIGN_SYSTEM §1 lo admite por petición explícita).
function skyAt(h: number): Sky {
  if (h < 6 || h >= 21.5) return { top: '#0B1026', bottom: '#2A3B66', hillFar: '#1E2A4A', hillNear: '#141C33', light: false, night: true };
  if (h < 8) return { top: '#F6C9A8', bottom: '#FDE7C8', hillFar: '#C9A27E', hillNear: '#8C6B4F', light: true, night: false };
  if (h < 18) return { top: '#79C3EE', bottom: '#DDF1FB', hillFar: '#9BCB8F', hillNear: '#5E9C5A', light: true, night: false };
  return { top: '#3E4C7A', bottom: '#F4A26B', hillFar: '#7A5A6A', hillNear: '#44394F', light: false, night: false };
}

const greeting = (h: number) => (h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches');

/** true en pantallas de móvil (< 640 px): la cabecera se centra y el sol cambia de recorrido. */
function useNarrow() {
  const [narrow, setNarrow] = useState(() => matchMedia('(max-width: 639px)').matches);
  useEffect(() => {
    const m = matchMedia('(max-width: 639px)');
    const f = () => setNarrow(m.matches);
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, []);
  return narrow;
}

const WeatherIcon = ({ kind, night }: { kind: string; night: boolean }) => {
  const p = { size: 22, 'aria-hidden': true } as const;
  if (kind === 'sun') return night ? <Moon {...p} /> : <Sun {...p} />;
  if (kind === 'rain') return <CloudRain {...p} />;
  if (kind === 'storm') return <CloudLightning {...p} />;
  if (kind === 'snow') return <Snowflake {...p} />;
  if (kind === 'fog') return <CloudFog {...p} />;
  return <Cloud {...p} />;
};

export function SkyHeader({ children }: { children?: React.ReactNode }) {
  const now = useNow(15_000);
  const [settings] = useSettings();
  const [live, setLive] = useState<Weather | null>(null);
  const h = now.getHours() + now.getMinutes() / 60;
  const sky = skyAt(h);
  const narrow = useNarrow();

  useEffect(() => {
    if (settings.manualWeather.on) return;
    let off = false;
    const load = () => fetchWeather(settings.lat, settings.lon).then((w) => !off && setLive(w)).catch(() => {});
    load();
    const t = setInterval(load, 30 * 60_000);
    return () => { off = true; clearInterval(t); };
  }, [settings.lat, settings.lon, settings.manualWeather.on]);

  const w = settings.manualWeather.on || !live
    ? { temp: settings.manualWeather.temp, code: settings.manualWeather.code, max: null, min: null }
    : live;
  const desc = describeWeather(w.code);

  // Sol de 7 a 21 h y luna el resto, recorriendo un arco de izquierda a derecha.
  const p = sky.night ? ((h + 24 - 21.5) % 24) / 8.5 : Math.min(1, Math.max(0, (h - 6) / 15.5));
  // En móvil el sol recorre la franja baja (entre el texto y las colinas) para no tapar la hora
  const x = narrow ? 18 + p * 64 : 38 + p * 34;
  const y = narrow ? 92 - Math.sin(p * Math.PI) * 14 : 82 - Math.sin(p * Math.PI) * 62;
  const ink = sky.light ? 'text-[#18181B]' : 'text-white [text-shadow:0_1px_10px_rgb(0_0_0/0.35)]';
  const sub = sky.light ? 'text-[#18181B]/75' : 'text-white/80';

  return (
    <header
      className="relative isolate overflow-hidden rounded-3xl transition-[background] duration-[2000ms]"
      style={{ background: `linear-gradient(180deg, ${sky.top}, ${sky.bottom})` }}
    >
      {/* Ilustración ambiental */}
      <svg aria-hidden className="absolute inset-0 -z-10 size-full" viewBox="0 0 100 100" preserveAspectRatio="none">
        {sky.night &&
          Array.from({ length: 28 }, (_, i) => (
            <circle key={i} cx={(i * 37) % 100} cy={(i * 23) % 55} r={0.25 + (i % 3) * 0.12} fill="#fff"
              className="animate-twinkle" style={{ animationDelay: `${(i % 7) * 0.4}s` }} />
          ))}
      </svg>
      <div aria-hidden className="absolute -z-10 size-14 -translate-x-1/2 -translate-y-1/2 rounded-full transition-all duration-[2000ms] sm:size-20"
        style={{
          left: `${x}%`, top: `${y}%`,
          background: sky.night ? '#F1F5F9' : '#FCD34D',
          boxShadow: sky.night ? '0 0 40px 8px rgb(241 245 249 / 0.25)' : '0 0 60px 20px rgb(252 211 77 / 0.45)',
        }} />
      {!sky.night && (
        <div aria-hidden className="animate-drift absolute inset-x-0 top-[58%] -z-10 sm:top-10" style={{ animationDelay: '-30s' }}>
          <Cloud className="text-white/45" size={56} fill="currentColor" strokeWidth={0} />
        </div>
      )}
      <svg aria-hidden className="absolute inset-x-0 bottom-0 -z-10 h-24 w-full sm:h-28" viewBox="0 0 400 100" preserveAspectRatio="none">
        <path d="M0 60 Q60 20 120 50 T240 40 T400 45 V100 H0Z" fill={sky.hillFar} className="transition-[fill] duration-[2000ms]" />
        <path d="M0 80 Q80 50 170 75 T330 65 T400 70 V100 H0Z" fill={sky.hillNear} className="transition-[fill] duration-[2000ms]" />
      </svg>

      <div className="relative flex flex-col items-center gap-3 px-5 pt-6 pb-36 text-center sm:flex-row sm:items-start sm:justify-between sm:gap-6 sm:p-8 sm:pb-32 sm:text-left">
        <div className={ink}>
          <p className={`text-sm font-medium first-letter:uppercase ${sub}`}>
            {now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="mt-1 text-[clamp(1.9rem,8vw,3.25rem)] leading-[1.05] font-extrabold">
            {greeting(now.getHours())}, {settings.name}
          </h1>
        </div>
        <div className={`flex items-center gap-3 ${ink}`}>
          <div className="text-center sm:text-right">
            <p className="font-display text-4xl font-extrabold tabular-nums tracking-tight">
              {now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
            </p>
            <p className={`flex items-center justify-center gap-1.5 text-sm font-medium sm:justify-end ${sub}`}>
              <WeatherIcon kind={desc.kind} night={sky.night} />
              <span className="tabular-nums">{w.temp}°</span> · {desc.text}
              {w.max !== null && <span className="tabular-nums"> · {w.max}°/{w.min}°</span>}
            </p>
            <p className={`text-sm ${sub}`}>{settings.city}{(settings.manualWeather.on || !live) && ' · clima manual'}</p>
          </div>
          {/* En móvil el interruptor de tema va en la esquina; en pantallas grandes, junto a la hora */}
          <div className="absolute top-3 right-3 sm:static">{children}</div>
        </div>
      </div>
    </header>
  );
}
