import { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, Moon, Snowflake, Sun } from 'lucide-react';
import { useNow } from '../lib/useNow';
import { useSettings } from '../lib/settings';
import { describeWeather, fetchWeather, type Weather } from '../services/weather';

const greeting = (h: number) => (h >= 6 && h < 14 ? 'Buenos días' : h >= 14 && h < 21 ? 'Buenas tardes' : 'Buenas noches');

const WeatherIcon = ({ kind, night }: { kind: string; night: boolean }) => {
  const p = { size: 20, 'aria-hidden': true } as const;
  if (kind === 'sun') return night ? <Moon {...p} /> : <Sun {...p} />;
  if (kind === 'rain') return <CloudRain {...p} />;
  if (kind === 'storm') return <CloudLightning {...p} />;
  if (kind === 'snow') return <Snowflake {...p} />;
  if (kind === 'fog') return <CloudFog {...p} />;
  return <Cloud {...p} />;
};

/** Cabecera editorial: saludo en serif, regla fina y, debajo, hora, clima y el interruptor de tema. */
export function Masthead({ children }: { children?: React.ReactNode }) {
  const now = useNow(15_000);
  const [settings] = useSettings();
  const [live, setLive] = useState<Weather | null>(null);
  const hour = now.getHours();
  const night = hour < 6 || hour >= 21;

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

  return (
    <header className="px-1 pt-8 pb-8 sm:px-3 sm:pt-14 sm:pb-12">
      <p className="text-sm text-muted first-letter:uppercase">
        {now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
      </p>
      <h1 className="mt-2 text-[clamp(2.75rem,10vw,5.5rem)] leading-[0.98]">
        {greeting(hour)}, <span className="text-accent-ink italic">{settings.name}</span>
      </h1>
      <div className="mt-8 flex items-center justify-between gap-4 border-t border-line pt-5">
        <div className="flex min-w-0 items-center gap-x-6 gap-y-1">
          <p className="text-3xl font-light tracking-tight tabular-nums">
            {now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <div className="min-w-0 text-sm text-muted">
            <p className="flex items-center gap-1.5 text-ink">
              <WeatherIcon kind={desc.kind} night={night} />
              <span className="tabular-nums">{w.temp}°</span><span className="truncate">· {desc.text}</span>
            </p>
            <p className="truncate">
              {settings.city}
              {w.max !== null && <span className="tabular-nums"> · {w.max}°/{w.min}°</span>}
              {(settings.manualWeather.on || !live) && ' · manual'}
            </p>
          </div>
        </div>
        {children}
      </div>
    </header>
  );
}
