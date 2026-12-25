// Modo panel (?kiosk=1): pantalla fija para la tablet. Solo lectura y agua; sin datos de dinero.
import { useEffect, useState } from 'react';
import { Droplet, Minus, Plus, Moon } from 'lucide-react';
import { dayKey, fromKey, addDays } from '../lib/dates';
import { ADVICE, readiness, type GarminData } from '../lib/garmin';
import { useNow } from '../lib/useNow';
import { emptyDay, useDayLogs, useSettings } from '../lib/settings';
import { usePersisted } from '../lib/store';
import { fetchWeather, describeWeather, type Weather } from '../services/weather';
import { googleCalendar, googleConnected, type CalEvent } from '../services/calendar';

export default function Panel() {
  const now = useNow(15_000);
  const [settings] = useSettings();
  const [logs, setLogs] = useDayLogs();
  const [garmin] = usePersisted<GarminData>('garmin', {});
  const [weather, setWeather] = useState<Weather | null>(null);
  const [next, setNext] = useState<CalEvent | null>(null);
  const [night, setNight] = useState(false);
  const k = dayKey(now);
  const water = logs[k]?.water ?? 0;
  const ready = readiness(garmin, now);

  // La tablet se queda encendida mientras esté el panel (si el navegador lo permite).
  useEffect(() => {
    let lock: { release(): Promise<void> } | null = null;
    const take = () => navigator.wakeLock?.request('screen').then((l) => { lock = l; }).catch(() => {});
    take();
    const again = () => document.visibilityState === 'visible' && take();
    document.addEventListener('visibilitychange', again);
    return () => { document.removeEventListener('visibilitychange', again); lock?.release().catch(() => {}); };
  }, []);

  useEffect(() => {
    const load = () => fetchWeather(settings.lat, settings.lon).then(setWeather).catch(() => {});
    load();
    const t = setInterval(load, 30 * 60_000);
    return () => clearInterval(t);
  }, [settings.lat, settings.lon]);

  useEffect(() => {
    if (!googleConnected()) return;
    const from = new Date(), to = addDays(fromKey(k), 1);
    googleCalendar.list(from, to).then(({ events }) => {
      setNext(events.filter((e) => !e.allDay && new Date(e.start) > new Date()).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null);
    }, () => {});
  }, [k]);

  const add = (ml: number) => setLogs((l) => ({ ...l, [k]: { ...emptyDay, ...l[k], water: Math.max(0, (l[k]?.water ?? 0) + ml) } }));
  const time = now.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
  const date = now.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  const w = weather && describeWeather(weather.code);

  if (night) return (
    <div onClick={() => setNight(false)} className="fixed inset-0 grid place-items-center bg-black text-[#5a5550]">
      <p className="font-display text-[28vw] leading-none tabular-nums">{time}</p>
    </div>
  );

  return (
    <div className="min-h-dvh bg-canvas px-6 py-6 text-ink">
      <header className="flex items-end justify-between gap-4">
        <div>
          <p className="font-display text-[clamp(4rem,14vw,9rem)] leading-none tabular-nums">{time}</p>
          <p className="mt-2 text-xl text-muted">{date}</p>
        </div>
        <div className="text-right">
          {weather && <p className="text-4xl tabular-nums">{Math.round(weather.temp)} °C</p>}
          {w && <p className="text-muted">{settings.city} · {w.text}</p>}
        </div>
      </header>

      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <section className="card">
          <p className="text-sm text-muted">Cómo estás hoy</p>
          {ready ? (<>
            <p className="mt-1 font-display text-3xl leading-tight">{ADVICE[ready.level].title}</p>
            <p className="mt-1 text-muted">{ADVICE[ready.level].text}</p>
          </>) : <p className="mt-1 text-muted">Sin datos del reloj todavía.</p>}
        </section>

        <section className="card">
          <p className="text-sm text-muted">Próximo en el calendario</p>
          {next ? (<>
            <p className="mt-1 font-display text-3xl leading-tight">{next.title}</p>
            <p className="mt-1 text-muted tabular-nums">{new Date(next.start).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' })}</p>
          </>) : <p className="mt-1 text-muted">{googleConnected() ? 'Nada más por hoy.' : 'Conecta Google Calendar en Plan.'}</p>}
        </section>

        <section className="card">
          <p className="flex items-center gap-2 text-sm text-muted"><Droplet size={16} aria-hidden /> Agua</p>
          <p className="mt-1 font-display text-5xl tabular-nums">{water} <span className="text-2xl text-muted">/ {settings.waterGoal} ml</span></p>
          <div className="mt-4 flex gap-3">
            <button className="btn-ghost min-h-16 flex-1 text-xl" onClick={() => add(-250)} aria-label="Quitar 250 ml"><Minus size={24} aria-hidden /></button>
            <button className="btn-primary min-h-16 flex-1 text-xl" onClick={() => add(250)}><Plus size={24} aria-hidden /> 250 ml</button>
          </div>
        </section>
      </div>

      <button onClick={() => setNight(true)} aria-label="Modo noche" className="fixed bottom-2 right-2 grid size-9 place-items-center rounded-md text-muted opacity-30 hover:opacity-100">
        <Moon size={16} aria-hidden />
      </button>
    </div>
  );
}
