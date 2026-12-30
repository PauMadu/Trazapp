import { useState } from 'react';
import { Camera, Check, Loader2, X } from 'lucide-react';
import type { GymSession } from '../data/sample';
import { dayKey } from '../lib/dates';
import { uid } from '../lib/store';
import { CATEGORY, exerciseTitle, fromStrava, muscleLoad } from '../lib/strength';
import { askImagesJson } from '../services/ai';
import { CardTitle } from '../components/ui';

const SYSTEM = `Lees capturas de la app Strava con un entreno de fuerza. Devuelve SOLO JSON:
{"exercises":[{"name":"nombre tal como sale","category":"CLAVE","sets":[{"reps":10,"kg":60}]}]}
category debe ser exactamente una de estas claves: ${Object.keys(CATEGORY).join(', ')}. Si ninguna encaja, usa "".
Una serie sin peso: kg null. No inventes series ni ejercicios que no se vean en las capturas.`;

const toBase64 = (f: File) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => no(r.error);
  r.readAsDataURL(f);
});

/** Importa un entreno desde capturas de Strava. Se revisa antes de guardar; luego se corrige en «Corregir». */
export default function StravaImport({ save }: { save: (s: GymSession) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [draft, setDraft] = useState<GymSession | null>(null);

  const read = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setErr(''); setDraft(null);
    try {
      const images = await Promise.all([...files].map(async (f) => ({ mimeType: f.type || 'image/jpeg', data: await toBase64(f) })));
      const exercises = fromStrava(JSON.parse(await askImagesJson(SYSTEM, 'Estas son las capturas del entreno.', images)));
      if (!exercises.length) throw new Error('No he encontrado ejercicios con series en las capturas. Prueba con otras.');
      const { muscles, load } = muscleLoad(exercises);
      setDraft({ id: uid(), date: dayKey(), minutes: 45, type: 'Fuerza', muscles, note: 'Importado de Strava', exercises, load });
    } catch (e) {
      setErr(e instanceof SyntaxError ? 'La IA no ha devuelto una lectura válida. Vuelve a intentarlo.' : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="card lg:col-span-12">
      <CardTitle icon={<Camera size={18} />} title="Importar desde Strava" />
      <p className="mb-3 text-sm text-muted">Sube las capturas de tu entreno en Strava. La IA lee los ejercicios, las repeticiones y los kilos; revísalos antes de guardar.</p>
      <input type="file" accept="image/*" multiple disabled={busy} aria-label="Capturas de Strava"
        className="field w-full" onChange={(e) => { read(e.target.files); e.target.value = ''; }} />
      {busy && <p className="mt-3 flex items-center gap-2 text-sm text-muted" role="status"><Loader2 size={16} className="animate-spin" aria-hidden /> Leyendo las capturas…</p>}
      {err && <p className="mt-3 text-sm text-down" role="alert">{err}</p>}

      {draft && (
        <div className="mt-4 space-y-3">
          <div className="grid grid-cols-2 gap-3">
            <label className="text-sm">Fecha<input type="date" className="field mt-1" value={draft.date} onChange={(e) => setDraft({ ...draft, date: e.target.value })} /></label>
            <label className="text-sm">Minutos<input type="number" min={0} className="field mt-1" value={draft.minutes} onChange={(e) => setDraft({ ...draft, minutes: Math.max(0, Number(e.target.value)) })} /></label>
          </div>
          <ul className="space-y-2 text-sm tabular-nums">
            {draft.exercises!.map((e) => (
              <li key={e.key + e.name}>
                <p className="font-semibold">{exerciseTitle(e)}{e.name && e.name !== exerciseTitle(e) ? <span className="font-normal text-muted"> · {e.name}</span> : null}</p>
                <p className="text-muted">{e.sets.map(([r, kg]) => `${r || '—'}×${kg ?? '—'}`).join(' · ')}</p>
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted">Luego, en «Gimnasio y entreno», puedes corregir cualquier cosa con «Corregir».</p>
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary min-h-11 px-4" onClick={() => { save(draft); setDraft(null); }}><Check size={16} aria-hidden /> Guardar entreno</button>
            <button type="button" className="btn-ghost min-h-11 px-4" onClick={() => setDraft(null)}><X size={16} aria-hidden /> Descartar</button>
          </div>
        </div>
      )}
    </section>
  );
}
