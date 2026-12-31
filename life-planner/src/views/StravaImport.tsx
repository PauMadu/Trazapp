import { useState } from 'react';
import { Camera, Check, Loader2, X } from 'lucide-react';
import { CATEGORY, exerciseTitle, fromStrava, unit, type Exercise } from '../lib/strength';
import { askImagesJson } from '../services/ai';

const SYSTEM = `Lees capturas de la app Strava con un entreno de fuerza. Devuelve SOLO JSON:
{"exercises":[{"name":"nombre tal como sale","category":"CLAVE","sets":[{"reps":10,"kg":60}]}]}
category debe ser exactamente una de estas claves: ${Object.keys(CATEGORY).join(', ')}. Si ninguna encaja, usa "".
Una serie sin peso: kg null. En cardio (correr, bici, remo ergómetro, elíptica…) no pongas kg: pon "meters" con la distancia en metros (si sale en km, conviértela). No inventes series ni ejercicios que no se vean en las capturas.`;

const toBase64 = (f: File) => new Promise<string>((ok, no) => {
  const r = new FileReader();
  r.onload = () => ok(String(r.result).split(',')[1]);
  r.onerror = () => no(r.error);
  r.readAsDataURL(f);
});

/** Lee las capturas de Strava del día elegido. Se revisa antes de guardar. */
export default function StravaImport({ replaces, onSave }: { replaces: boolean; onSave: (exercises: Exercise[]) => void }) {
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [draft, setDraft] = useState<Exercise[] | null>(null);

  const read = async (files: FileList | null) => {
    if (!files?.length) return;
    setBusy(true); setErr(''); setDraft(null);
    try {
      const images = await Promise.all([...files].map(async (f) => ({ mimeType: f.type || 'image/jpeg', data: await toBase64(f) })));
      const exercises = fromStrava(JSON.parse(await askImagesJson(SYSTEM, 'Estas son las capturas del entreno.', images)));
      if (!exercises.length) throw new Error('No he encontrado ejercicios con series en las capturas. Prueba con otras.');
      setDraft(exercises);
    } catch (e) {
      setErr(e instanceof SyntaxError ? 'La IA no ha devuelto una lectura válida. Vuelve a intentarlo.' : (e as Error).message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <label className="btn-ghost min-h-10 cursor-pointer px-3 text-sm focus-within:ring-2 focus-within:ring-primary">
        {busy ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Camera size={16} aria-hidden />} {busy ? 'Leyendo…' : 'Subir capturas de Strava'}
        <input type="file" accept="image/*" multiple disabled={busy} className="sr-only" onChange={(e) => { read(e.target.files); e.target.value = ''; }} />
      </label>
      {err && <p className="basis-full text-sm text-down" role="alert">{err}</p>}

      {draft && (
        <div className="basis-full space-y-3 rounded-xl bg-sunken p-3">
          <ul className="space-y-2 text-sm tabular-nums">
            {draft.map((e) => (
              <li key={e.key + e.name}>
                <p className="font-semibold">{exerciseTitle(e)}{e.name && e.name !== exerciseTitle(e) ? <span className="font-normal text-muted"> · {e.name}</span> : null}</p>
                <p className="text-muted">{e.sets.map(([r, kg]) => `${r || '—'}×${kg ?? '—'} ${unit(e.key)}`).join(' · ')}</p>
              </li>
            ))}
          </ul>
          {replaces && <p className="text-sm">Al guardar, sustituye los ejercicios que ya tiene este día.</p>}
          <div className="flex flex-wrap gap-2">
            <button type="button" className="btn-primary min-h-11 px-4" onClick={() => { onSave(draft); setDraft(null); }}><Check size={16} aria-hidden /> Guardar</button>
            <button type="button" className="btn-ghost min-h-11 px-4" onClick={() => setDraft(null)}><X size={16} aria-hidden /> Descartar</button>
          </div>
        </div>
      )}
    </>
  );
}
