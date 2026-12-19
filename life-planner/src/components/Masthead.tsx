import { useEffect, useState } from 'react';
import { Cloud, CloudFog, CloudLightning, CloudRain, Moon, Snowflake, Sun, Sunset } from 'lucide-react';
import { useNow } from '../lib/useNow';
import { useSettings } from '../lib/settings';
import { describeWeather, fetchWeather, type Weather } from '../services/weather';

type Phase = 'dia' | 'atardecer' | 'noche';
const phaseAt = (h: number): Phase => (h >= 6 && h < 18 ? 'dia' : h >= 18 && h < 21 ? 'atardecer' : 'noche');
const PHASES: { id: Phase; label: string; icon: typeof Sun }[] = [
  { id: 'dia', label: 'Día', icon: Sun }, { id: 'atardecer', label: 'Atardecer', icon: Sunset }, { id: 'noche', label: 'Noche', icon: Moon },
];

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

// Fondos por franja. Día y atardecer usan los tokens del tema; la noche fija su propia paleta y textos claros.
const BG: Record<Phase, string> = {
  dia: 'linear-gradient(100deg, var(--color-surface) 0%, color-mix(in oklab, var(--color-accent) 12%, var(--color-surface)) 55%, color-mix(in oklab, var(--color-accent) 34%, var(--color-surface)) 100%)',
  atardecer: 'linear-gradient(100deg, var(--color-surface) 0%, color-mix(in oklab, #B5705A 30%, var(--color-surface)) 55%, color-mix(in oklab, var(--color-wine) 62%, #B09A7A) 100%)',
  noche: 'radial-gradient(ellipse 70% 60% at 85% 105%, rgb(92 26 36 / 0.55), transparent 70%), linear-gradient(100deg, #0E0E10 0%, #14131A 55%, #1B1519 100%)',
};
const NIGHT_VARS = { '--color-ink': '#F2F1EE', '--color-muted': '#B9B6AF', '--color-accent-ink': '#CDB892', '--color-line': 'rgb(255 255 255 / 0.12)' } as React.CSSProperties;
const STARS: [number, number, number, number][] = [[250, 30, 1.2, 0], [300, 62, 1, 1.4], [340, 24, 1.4, 0.7], [372, 78, 1, 2.1], [230, 96, 1, 1.1], [286, 108, 1.2, 2.6], [330, 130, 1, 0.4], [380, 40, 1.2, 1.8]];

/** Escena ambiental: sol, atardecer o noche con luna, estrellas y el cohete. Solo transform y opacity. */
function Scene({ phase, launchKey }: { phase: Phase; launchKey: number }) {
  const gold = phase === 'dia' ? '#B09A7A' : '#D9B77A';
  return (
    <svg aria-hidden viewBox="0 0 400 240" preserveAspectRatio="xMaxYMid meet" className="pointer-events-none absolute inset-y-0 right-0 h-full w-full opacity-50 sm:w-[62%] sm:opacity-100"
      fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round">
      {phase !== 'noche' && (
        <>
          <g className={phase === 'dia' ? 'scene-sun-rise' : 'scene-sun-set'} style={{ color: gold }} transform-origin="0 0">
            <g transform={phase === 'dia' ? 'translate(300 70)' : 'translate(300 168)'}>
              <circle className="scene-breathe" r="40" fill={gold} fillOpacity="0.14" stroke="none" />
              <circle r="17" fill={gold} fillOpacity="0.1" />
              {phase === 'dia' && Array.from({ length: 12 }, (_, i) => (
                <line key={i} x1="0" y1="-27" x2="0" y2="-33" transform={`rotate(${i * 30})`} />
              ))}
            </g>
          </g>
          {phase === 'atardecer' && <line x1="150" y1="196" x2="400" y2="196" style={{ color: '#5C1A24' }} strokeOpacity="0.5" />}
          <g className="scene-cloud" style={{ color: phase === 'dia' ? '#B09A7A' : '#7A6648' }} strokeOpacity="0.55">
            <path d="M200 150h46M214 144h26" /><path d="M330 40h40M342 34h18" />
          </g>
        </>
      )}
      {phase === 'noche' && (
        <g style={{ color: '#D8CDB8' }}>
          <circle cx="300" cy="66" r="44" fill="#D8CDB8" fillOpacity="0.07" stroke="none" className="scene-breathe" />
          <path d="M312 44a24 24 0 1 0 0 44a19 19 0 0 1 0-44z" fill="#D8CDB8" fillOpacity="0.12" />
          {STARS.map(([x, y, r, d]) => (
            <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="currentColor" stroke="none" className="animate-twinkle" style={{ animationDelay: `${d}s`, animationDuration: `${2.4 + d}s` }} />
          ))}
          {/* Cohete: flota en reposo y despega hacia la luna al pasar el ratón o tocar */}
          <g transform="translate(352 196) rotate(-32)">
            <g className="rocket-float">
              <g key={launchKey} className={launchKey ? 'rocket-launch' : ''}>
                <line className={launchKey ? 'rocket-trail' : ''} x1="0" y1="26" x2="0" y2="78" strokeDasharray="2 5" strokeOpacity="0" style={launchKey ? { strokeOpacity: 0.7 } : undefined} />
                <path d="M0 -26C9 -14 9 6 5 22H-5C-9 6 -9 -14 0 -26Z" fill="#14131A" />
                <circle cy="-6" r="3.5" />
                <path d="M-6 12L-14 26L-6 22M6 12L14 26L6 22" fill="#14131A" />
                <path d="M0 24v9" style={{ color: '#D9B77A' }} />
              </g>
            </g>
          </g>
        </g>
      )}
    </svg>
  );
}

/** Banner de saludo con escena según la hora, texto a la izquierda y selector discreto de franja para previsualizar. */
export function Masthead() {
  const now = useNow(15_000);
  const [settings] = useSettings();
  const [live, setLive] = useState<Weather | null>(null);
  const [preview, setPreview] = useState<Phase | null>(null);
  const [launch, setLaunch] = useState({ key: 0, at: 0 });
  const hour = now.getHours();
  const phase = preview ?? phaseAt(hour);
  const night = phase === 'noche';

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
  // Un solo despegue a la vez (dura 2,8 s)
  const fire = () => night && Date.now() - launch.at > 2900 && setLaunch((l) => ({ key: l.key + 1, at: Date.now() }));

  return (
    <header onPointerEnter={fire} onClick={fire} style={{ background: BG[phase], ...(night ? NIGHT_VARS : {}) }}
      className="relative isolate overflow-hidden rounded-xl border border-line px-5 pt-6 pb-6 text-ink transition-[background] duration-700 sm:px-8 sm:pt-10 sm:pb-8">
      <Scene phase={phase} launchKey={launch.key} />
      <div role="group" aria-label="Previsualizar la franja del día" className="absolute top-3 right-3 z-20 flex gap-0.5 rounded-full border border-line bg-surface/60 p-0.5 opacity-60 backdrop-blur transition-opacity hover:opacity-100 focus-within:opacity-100">
        {PHASES.map(({ id, label, icon: Icon }) => (
          <button key={id} title={label} aria-label={label} aria-pressed={phase === id} onClick={(e) => { e.stopPropagation(); setPreview(preview === id || id === phaseAt(hour) ? null : id); }}
            className={`grid size-8 place-items-center rounded-full transition-colors ${phase === id ? 'bg-wine text-white' : 'text-muted hover:text-ink'}`}>
            <Icon size={14} aria-hidden />
          </button>
        ))}
      </div>
      <div className="relative z-10 sm:max-w-[60%]">
        <p className="text-sm text-muted first-letter:uppercase">
          {now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </p>
        <h1 className="mt-2 text-[clamp(2.5rem,9vw,5rem)] leading-[0.98]">
          {greeting(hour)}, <span className="text-accent-ink italic">{settings.name}</span>
        </h1>
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-4">
          <p className="text-3xl font-light tracking-tight tabular-nums">
            {now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}
          </p>
          <div className="min-w-0 text-sm text-muted">
            <p className="flex items-center gap-1.5 text-ink">
              <WeatherIcon kind={desc.kind} night={hour < 6 || hour >= 21} />
              <span className="tabular-nums">{w.temp}°</span><span className="truncate">· {desc.text}</span>
            </p>
            <p className="truncate">
              {settings.city}
              {w.max !== null && <span className="tabular-nums"> · {w.max}°/{w.min}°</span>}
              {(settings.manualWeather.on || !live) && ' · manual'}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
}
