import { useEffect, useRef, useState } from 'react';
import { Download, Moon, RotateCcw, Sun, Upload, UserRound, CloudSun, Target, Database, CalendarDays, Cloud, Watch, ExternalLink } from 'lucide-react';
import { clearAll, exportBackup, importBackup } from '../lib/store';
import { defaultSettings, useSettings, type Settings as S } from '../lib/settings';
import { googleConfigured } from '../services/calendar';
import { CardTitle } from '../components/ui';
import { cloudConfigured, onCloud, scriptKey, signIn, signOut, type CloudState } from '../services/cloud';

function CloudSync() {
  const [st, setSt] = useState<CloudState>({ status: 'off' });
  const [err, setErr] = useState('');
  useEffect(() => onCloud(setSt), []);
  const send = async () => {
    setErr('');
    try { await signIn(); } catch (e) { setErr((e as Error).message); }
  };
  return (
    <section className="card">
      <CardTitle icon={<Cloud size={18} />} title="Sincronizar dispositivos" />
      {!cloudConfigured ? <p className="text-sm text-muted">Pendiente de configurar Firebase (ver pasos en el chat).</p>
        : st.email ? (
          <div className="space-y-3 text-sm">
            <p>Sesión: <b>{st.email}</b> · {st.status === 'ok' ? 'sincronizado' : st.status === 'error' ? `error: ${st.error}` : 'sincronizando…'}</p>
            <button className="btn-ghost" onClick={() => signOut()}>Cerrar sesión</button>
          </div>
        ) : (
          <div className="space-y-3">
            <p className="text-sm text-muted">Entra con tu cuenta de Google en cada dispositivo y tus datos se mantienen al día.</p>
            <button className="btn-primary" onClick={send}>Entrar con Google</button>
            {err && <p className="text-sm text-down">{err}</p>}
          </div>
        )}
    </section>
  );
}

function WatchKey() {
  const [msg, setMsg] = useState('');
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(await scriptKey());
      setMsg('Clave copiada. Pégala solo en el instalador de tu PC.');
    } catch (e) { setMsg((e as Error).message); }
  };
  return (
    <section className="card">
      <CardTitle icon={<Watch size={18} />} title="Reloj Garmin" />
      <p className="mb-3 text-sm text-muted">Tu PC sube los datos del reloj con esta clave. Da acceso a tus datos: no la envíes a nadie ni la pegues en un chat.</p>
      <button className="btn-ghost" onClick={copy}>Copiar clave para el PC</button>
      <p className="mb-2 mt-4 text-sm text-muted">Sin encender el PC: la nube sincroniza varias veces al día, de noche no. Para hacerlo ya, abre GitHub y pulsa «Run workflow».</p>
      <a className="btn-ghost" href="https://github.com/PauMadu/lifeplanner-garmin-sync/actions/workflows/sincronizar.yml" target="_blank" rel="noreferrer">
        <ExternalLink size={16} aria-hidden /> Sincronizar ahora</a>
      {msg && <p role="status" className="mt-2 text-sm">{msg}</p>}
    </section>
  );
}

export default function Settings({ theme, toggleTheme }: { theme: 'light' | 'dark'; toggleTheme: () => void }) {
  const [settings, setSettings] = useSettings();
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const file = useRef<HTMLInputElement>(null);
  const set = (p: Partial<S>) => setSettings({ ...settings, ...p });
  const [pasted, setPasted] = useState('');
  const paste = () => {
    try {
      importBackup(pasted);
      location.reload();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };
  const num = (v: string, fallback: number) => (Number(v) > 0 ? Number(v) : fallback);

  const download = () => {
    const url = URL.createObjectURL(new Blob([exportBackup()], { type: 'application/json' }));
    const a = Object.assign(document.createElement('a'), { href: url, download: `life-planner-${new Date().toISOString().slice(0, 10)}.json` });
    a.click();
    URL.revokeObjectURL(url);
    setMsg({ ok: true, text: 'Copia descargada.' });
  };
  const restore = async (f: File) => {
    try {
      if (!confirm('Se sustituirán todos los datos locales por los de la copia. ¿Seguir?')) return;
      importBackup(await f.text());
      location.reload();
    } catch (e) {
      setMsg({ ok: false, text: (e as Error).message });
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <section className="card">
        <CardTitle icon={<UserRound size={18} />} title="Perfil y aspecto" />
        <div className="space-y-4">
          <div><label className="label" htmlFor="s-name">Tu nombre (saludo)</label>
            <input id="s-name" className="field" value={settings.name} onChange={(e) => set({ name: e.target.value })} /></div>
          <button className="btn-ghost w-full" onClick={toggleTheme}>
            {theme === 'dark' ? <><Sun size={18} aria-hidden /> Cambiar a tema claro</> : <><Moon size={18} aria-hidden /> Cambiar a tema oscuro</>}
          </button>
        </div>
      </section>

      <section className="card">
        <CardTitle icon={<Target size={18} />} title="Metas diarias y anuales" />
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
          <div><label className="label" htmlFor="s-w">Agua (ml)</label><input id="s-w" type="number" inputMode="numeric" step={250} className="field" value={settings.waterGoal} onChange={(e) => set({ waterGoal: num(e.target.value, 2500) })} /></div>
          <div><label className="label" htmlFor="s-st">Pasos</label><input id="s-st" type="number" inputMode="numeric" step={500} className="field" value={settings.stepsGoal} onChange={(e) => set({ stepsGoal: num(e.target.value, 10000) })} /></div>
          <div><label className="label" htmlFor="s-y">Año del reto</label><input id="s-y" type="number" inputMode="numeric" className="field" value={settings.readingYear} onChange={(e) => set({ readingYear: num(e.target.value, 2027) })} /></div>
          <div><label className="label" htmlFor="s-b">Libros en el reto</label><input id="s-b" type="number" inputMode="numeric" className="field" value={settings.booksGoal} onChange={(e) => set({ booksGoal: num(e.target.value, 12) })} /></div>
        </div>
        <label className="label mt-4" htmlFor="s-h">Hábitos (uno por línea)</label>
        <textarea id="s-h" rows={4} className="field py-2" defaultValue={settings.habits.join('\n')}
          onBlur={(e) => set({ habits: e.target.value.split('\n').map((h) => h.trim()).filter(Boolean) })} />
      </section>

      <section className="card">
        <CardTitle icon={<CloudSun size={18} />} title="Clima de la cabecera" />
        <p className="mb-3 text-sm text-muted">Se consulta Open-Meteo (gratis, sin clave) con estas coordenadas. Si prefieres, fíjalo a mano.</p>
        <div className="grid grid-cols-3 gap-2">
          <div><label className="label" htmlFor="s-c">Ciudad</label><input id="s-c" className="field" value={settings.city} onChange={(e) => set({ city: e.target.value })} /></div>
          <div><label className="label" htmlFor="s-la">Latitud</label><input id="s-la" type="number" step="0.001" className="field" value={settings.lat} onChange={(e) => set({ lat: Number(e.target.value) })} /></div>
          <div><label className="label" htmlFor="s-lo">Longitud</label><input id="s-lo" type="number" step="0.001" className="field" value={settings.lon} onChange={(e) => set({ lon: Number(e.target.value) })} /></div>
        </div>
        <label className="mt-3 flex min-h-11 items-center gap-3 font-medium">
          <input type="checkbox" className="size-5 accent-[var(--color-primary)]" checked={settings.manualWeather.on} onChange={(e) => set({ manualWeather: { ...settings.manualWeather, on: e.target.checked } })} />
          Usar clima manual
        </label>
        {settings.manualWeather.on && (
          <div className="grid grid-cols-2 gap-2">
            <div><label className="label" htmlFor="s-t">Temperatura (°C)</label><input id="s-t" type="number" className="field" value={settings.manualWeather.temp} onChange={(e) => set({ manualWeather: { ...settings.manualWeather, temp: Number(e.target.value) } })} /></div>
            <div><label className="label" htmlFor="s-k">Cielo</label>
              <select id="s-k" className="field" value={settings.manualWeather.code} onChange={(e) => set({ manualWeather: { ...settings.manualWeather, code: Number(e.target.value) } })}>
                <option value={0}>Despejado</option><option value={3}>Nublado</option><option value={61}>Lluvia</option><option value={95}>Tormenta</option><option value={45}>Niebla</option><option value={71}>Nieve</option>
              </select></div>
          </div>
        )}
      </section>

      <CloudSync />
      {cloudConfigured && <WatchKey />}
      <section className="card">
        <CardTitle icon={<Database size={18} />} title="Copia de seguridad" />
        <p className="mb-3 text-sm text-muted">Todo (menos los eventos de Google Calendar) se guarda en este navegador. Exporta una copia de vez en cuando.</p>
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={download}><Download size={18} aria-hidden /> Exportar JSON</button>
          <button className="btn-ghost" onClick={() => file.current?.click()}><Upload size={18} aria-hidden /> Importar JSON</button>
          <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => e.target.files?.[0] && restore(e.target.files[0])} />
          <button className="btn-ghost text-down" onClick={() => { if (confirm('Se borrarán tus datos locales y volverán los de ejemplo. ¿Seguro?')) { clearAll(); setSettings(defaultSettings); location.reload(); } }}>
            <RotateCcw size={18} aria-hidden /> Restablecer ejemplo
          </button>
        </div>
        <details className="mt-4">
          <summary className="min-h-11 cursor-pointer py-2 font-semibold">Importar pegando el texto</summary>
          <label className="sr-only" htmlFor="s-paste">JSON de la copia</label>
          <textarea id="s-paste" rows={5} className="field py-2 font-mono text-sm" placeholder='{"app":"life-planner", …}' value={pasted} onChange={(e) => setPasted(e.target.value)} />
          <button className="btn-primary mt-2" disabled={!pasted.trim()} onClick={paste}><Upload size={18} aria-hidden /> Importar texto</button>
        </details>
        {msg && <p role="status" className={`mt-3 text-sm font-medium ${msg.ok ? 'text-up' : 'text-down'}`}>{msg.text}</p>}
      </section>

      <section className="card lg:col-span-2">
        <CardTitle icon={<CalendarDays size={18} />} title="Google Calendar" />
        <p className="text-muted">
          {googleConfigured
            ? 'ID de cliente configurado. Conecta tu cuenta desde la pestaña Agenda.'
            : 'Falta VITE_GOOGLE_CLIENT_ID en .env.local. Mientras tanto, la agenda funciona en modo local. Sigue los pasos del README.'}
        </p>
      </section>
    </div>
  );
}
