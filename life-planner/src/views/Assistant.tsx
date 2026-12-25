import { withWatch } from '../lib/garmin';
import { useEffect, useRef, useState } from 'react';
import { BookOpen, CalendarPlus, Check, FileUp, FolderSync, ListPlus, Sunrise, Mic, Send, Square, Trash2, Volume2, VolumeX } from 'lucide-react';
import { Segmented, SlideOver } from '../components/ui';
import type { Action } from '../lib/actions';
import { briefing } from '../lib/briefing';
import { guessSubject, search, type Chunk } from '../lib/apuntes';
import { buildPrompt, citation, needs, panelSummary, SYSTEM, type Mode, type Panel } from '../lib/assistant';
import { addDays, dayKey, fromKey } from '../lib/dates';
import { useSettings } from '../lib/settings';
import { readPersisted, uid, usePersisted } from '../lib/store';
import type { Task } from '../lib/tasks';
import { EXAMS, SUBJECTS, type Subject } from '../lib/study';
import { ask, type Turn } from '../services/ai';
import { listDocs, readFile, removeDoc, saveDoc, type Doc } from '../services/apuntes';
import { connectGoogle, googleCalendar, googleConnected } from '../services/calendar';
import { onCloud, type CloudState } from '../services/cloud';
import { syncDrive } from '../services/drive';
import { describeWeather, fetchWeather } from '../services/weather';
import { Quiz } from './Quiz';

type Msg = Turn & { sources?: Chunk[]; error?: boolean; actions?: Action[] };

// Dictado del navegador (Chrome). No está en los tipos de TypeScript.
type Recognition = { lang: string; interimResults: boolean; start(): void; stop(): void; onresult: ((e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null; onend: (() => void) | null; onerror: ((e: { error: string }) => void) | null };
const Speech = (window as unknown as { SpeechRecognition?: new () => Recognition; webkitSpeechRecognition?: new () => Recognition });
const Recognizer = Speech.SpeechRecognition ?? Speech.webkitSpeechRecognition;

const speak = (text: string) => {
  speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text.replace(/\[\d+\]/g, ''));
  u.lang = 'es-ES';
  speechSynthesis.speak(u);
};

async function readPanel(): Promise<Panel> {
  const now = new Date();
  let events: Panel['events'] = null;
  if (googleConnected()) {
    const today = fromKey(dayKey(now));
    events = await googleCalendar.list(today, addDays(today, 7)).then((r) => r.events, () => null);
  }
  return {
    events,
    tasks: readPersisted('tasks', []), projects: readPersisted('projects', []), trips: readPersisted('trips', []),
    gym: withWatch(readPersisted('gym', []), readPersisted('garmin', {}), readPersisted('gym-hidden', [])), days: readPersisted('day-logs', {}), accounts: readPersisted('accounts', []),
    snaps: readPersisted('net-worth', []), jars: readPersisted('jars', []),
    exams: { ...EXAMS, ...readPersisted('study-exams', {}) },
    books: readPersisted('books', []), reading: readPersisted('reading-log', {}),
    goals: readPersisted('goals', []), dates: readPersisted('dates', []), garmin: readPersisted('garmin', {}),
  };
}

const EXAMPLES = ['¿Qué tengo pendiente hoy?', '¿Cómo va mi semana?', 'Explícame un concepto del tema 3 de AA', 'Hazme 2 preguntas tipo test de BigData'];

export default function Assistant({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [cloud, setCloud] = useState<CloudState>({ status: 'off' });
  const [view, setView] = useState<'chat' | 'test' | 'apuntes'>('chat');
  const [settings] = useSettings();
  const [mode, setMode] = usePersisted<Mode>('ai-mode', 'auto');
  const [aloud, setAloud] = usePersisted('ai-aloud', false);
  const [msgs, setMsgs] = useState<Msg[]>([]);
  const [docs, setDocs] = useState<Doc[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [listening, setListening] = useState(false);
  const [note, setNote] = useState('');
  const mic = useRef<Recognition | null>(null);
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => onCloud(setCloud), []);
  useEffect(() => { listDocs().then(setDocs, (e) => setNote((e as Error).message)); }, []);
  useEffect(() => { if (!open) { speechSynthesis?.cancel(); mic.current?.stop(); } }, [open]);
  useEffect(() => { end.current?.scrollIntoView({ block: 'end' }); }, [msgs, open, view]);

  const send = async (question: string) => {
    const q = question.trim();
    if (!q || busy) return;
    setDraft(''); setNote(''); setBusy(true);
    speechSynthesis?.cancel();
    const history = msgs.filter((m) => !m.error).slice(-6).map(({ role, text }) => ({ role, text }));
    const want = needs(mode, q);
    // Una repregunta («¿y la segunda?») no trae palabras que buscar: se usa también la pregunta anterior
    const before = history.filter((t) => t.role === 'user').at(-1)?.text ?? '';
    const chunks = docs.flatMap((d) => d.chunks);
    let hits = want.notes ? search(chunks, q) : null;
    if (hits && !hits.length && before) hits = search(chunks, `${before} ${q}`);
    const reply = (m: Msg) => setMsgs((all) => [...all.slice(0, -1), m]);
    setMsgs((all) => [...all, { role: 'user', text: q }, { role: 'model', text: '' }]);
    try {
      const panel = want.panel ? panelSummary(await readPanel()) : null;
      const { text, actions } = await ask(SYSTEM, history, buildPrompt(q, panel, hits), (t) => reply({ role: 'model', text: t }));
      const answer = text || 'Revisa y confirma:';
      const cited = hits?.filter((_, i) => answer.includes(`[${i + 1}]`));
      // Se conserva la numeración: la fuente [n] es la n-ésima
      reply({ role: 'model', text: answer, sources: cited?.length ? hits! : undefined, actions });
      if (aloud) speak(answer);
    } catch (e) {
      reply({ role: 'model', text: (e as Error).message, error: true });
    } finally {
      setBusy(false);
    }
  };

  const today = async () => {
    if (busy) return;
    setBusy(true); setNote('');
    speechSynthesis?.cancel();
    const [panel, w] = await Promise.all([readPanel(), fetchWeather(settings.lat, settings.lon).catch(() => null)]);
    const text = briefing(panel, settings.name, w && { ...w, text: describeWeather(w.code).text });
    setMsgs((all) => [...all, { role: 'user', text: 'Resumen de hoy' }, { role: 'model', text }]);
    speak(text);
    setBusy(false);
  };

  const listen = () => {
    if (listening) return mic.current?.stop();
    if (!Recognizer) return setNote('Este navegador no permite dictar. Usa Chrome.');
    speechSynthesis?.cancel();
    const r = new Recognizer();
    let heard = '';
    r.lang = 'es-ES'; r.interimResults = true;
    r.onresult = (e) => { heard = Array.from(e.results, (x) => x[0].transcript).join(''); setDraft(heard); };
    r.onerror = (e) => setNote(e.error === 'not-allowed' ? 'Da permiso al micrófono para poder hablar.' : 'No te he oído bien. Prueba otra vez.');
    r.onend = () => { setListening(false); mic.current = null; if (heard) send(heard); };
    mic.current = r;
    setListening(true); setNote('');
    r.start();
  };

  const signedIn = !!cloud.email;

  return (
    <SlideOver open={open} onClose={onClose} title="Asistente" closeLabel="Cerrar" subtitle={docs.length ? `${docs.length} ${docs.length === 1 ? 'archivo de apuntes' : 'archivos de apuntes'} en este dispositivo` : 'Sin apuntes cargados en este dispositivo'}>
      <div className="flex min-h-full flex-col gap-6">
        <Segmented label="Vista del asistente" value={view} onChange={setView} options={[{ value: 'chat', label: 'Conversación' }, { value: 'test', label: 'Examinarse' }, { value: 'apuntes', label: 'Apuntes' }]} />

        {view === 'apuntes' ? <Library docs={docs} setDocs={setDocs} /> : !signedIn ? (
          <p className="card text-sm text-muted">Para usar el asistente, entra con tu cuenta de Google en Ajustes → Sincronizar dispositivos.</p>
        ) : (
          view === 'test' ? <Quiz docs={docs} /> : <>
            <div className="flex flex-1 flex-col gap-4" aria-live="polite">
              <button className="btn-ghost self-start" disabled={busy} onClick={today}><Sunrise size={18} aria-hidden /> Resumen de hoy en voz alta</button>
              {!msgs.length && (
                <div>
                  <p className="font-display text-3xl">¿En qué te ayudo?</p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {EXAMPLES.map((x) => <button key={x} className="btn-ghost text-left text-sm" onClick={() => send(x)}>{x}</button>)}
                  </div>
                </div>
              )}
              {msgs.map((m, i) => m.role === 'user' ? (
                <p key={i} className="ml-auto max-w-[85%] rounded-xl bg-wine px-4 py-2.5 whitespace-pre-wrap text-white">{m.text}</p>
              ) : (
                <div key={i} className="max-w-full">
                  <p className={`leading-7 whitespace-pre-wrap ${m.error ? 'text-down' : ''}`}>{m.text || <span className="animate-pulse text-muted">Pensando…</span>}</p>
                  {m.sources && (
                    <ul className="mt-3 space-y-1 border-l-2 border-accent pl-3 text-sm text-muted">
                      {m.sources.map((s, n) => m.text.includes(`[${n + 1}]`) && <li key={n}>[{n + 1}] {citation(s)}</li>)}
                    </ul>
                  )}
                  {m.actions?.map((a, n) => <Proposal key={n} action={a} />)}
                </div>
              ))}
              <div ref={end} />
            </div>

            <div className="sticky -bottom-8 -mb-8 space-y-3 border-t border-line bg-canvas pt-4 pb-6">
              {note && <p role="status" className="text-sm text-down">{note}</p>}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Segmented label="Qué puede consultar" value={mode} onChange={setMode} options={[{ value: 'auto', label: 'Auto' }, { value: 'panel', label: 'Mi panel' }, { value: 'estudio', label: 'Estudio' }]} />
                <button className="icon-btn" aria-pressed={aloud} aria-label="Leer las respuestas en voz alta" title={aloud ? 'Voz activada' : 'Voz desactivada'}
                  onClick={() => { speechSynthesis?.cancel(); setAloud(!aloud); }}>
                  {aloud ? <Volume2 size={20} className="text-wine" /> : <VolumeX size={20} />}
                </button>
              </div>
              <form className="flex items-center gap-2" onSubmit={(e) => { e.preventDefault(); send(draft); }}>
                <button type="button" onClick={listen} aria-pressed={listening} aria-label={listening ? 'Dejar de escuchar' : 'Hablar'}
                  className={`grid size-11 shrink-0 place-items-center rounded-full border transition-colors ${listening ? 'animate-pulse border-wine bg-wine text-white' : 'border-line bg-surface hover:border-wine hover:text-wine'}`}>
                  {listening ? <Square size={16} /> : <Mic size={18} />}
                </button>
                <input aria-label="Tu pregunta" className="field min-w-0 flex-1" placeholder={listening ? 'Te escucho…' : 'Escribe o habla'} value={draft} onChange={(e) => setDraft(e.target.value)} />
                <button type="submit" className="btn-primary size-11 shrink-0 !px-0" aria-label="Enviar" disabled={busy || !draft.trim()}><Send size={18} aria-hidden /></button>
              </form>
            </div>
          </>
        )}
      </div>
    </SlideOver>
  );
}

// Fuera del componente: al cambiar de pestaña no debe volver a ofrecer lo ya añadido
const resolved = new WeakMap<Action, 'done' | 'no'>();

function Proposal({ action }: { action: Action }) {
  const [, setTasks] = usePersisted<Task[]>('tasks', []);
  const [state, setState] = useState<'ask' | 'busy' | 'done' | 'no'>(resolved.get(action) ?? 'ask');
  const [error, setError] = useState('');
  const label = action.kind === 'task'
    ? `Tarea (${action.group}): ${action.text}`
    : `Evento: ${action.title}, ${new Date(action.start).toLocaleString('es-ES', { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}`;

  const add = async () => {
    setState('busy'); setError('');
    try {
      if (action.kind === 'task') setTasks((t) => [...t, { id: uid(), text: action.text, group: action.group, done: false }]);
      else {
        if (!googleConnected()) await connectGoogle();
        await googleCalendar.create({ title: action.title, start: action.start, end: action.end });
      }
      resolved.set(action, 'done'); setState('done');
    } catch (e) { setError((e as Error).message); setState('ask'); }
  };

  return (
    <div className="card mt-3">
      <p className="flex items-center gap-2 font-medium">{action.kind === 'task' ? <ListPlus size={18} aria-hidden /> : <CalendarPlus size={18} aria-hidden />} {label}</p>
      {state === 'done' ? <p role="status" className="mt-2 flex items-center gap-1 text-sm text-accent-ink"><Check size={16} aria-hidden /> Añadido</p>
        : state === 'no' ? <p role="status" className="mt-2 text-sm text-muted">Descartado</p> : (
          <div className="mt-3 flex gap-2">
            <button className="btn-primary" disabled={state === 'busy'} onClick={add}>Añadir</button>
            <button className="btn-ghost" disabled={state === 'busy'} onClick={() => { resolved.set(action, 'no'); setState('no'); }}>Descartar</button>
          </div>
        )}
      {error && <p role="status" className="mt-2 text-sm text-down">{error}</p>}
    </div>
  );
}

function Library({ docs, setDocs }: { docs: Doc[]; setDocs: (d: Doc[]) => void }) {
  const [status, setStatus] = useState('');
  const [working, setWorking] = useState(false);
  const input = useRef<HTMLInputElement>(null);
  const [folder, setFolder] = usePersisted('drive-folder', '');

  const sync = async () => {
    setWorking(true);
    try {
      const result = await syncDrive(folder, setStatus);
      setStatus(result);
    } catch (e) { setStatus((e as Error).message); }
    setDocs(await listDocs().catch(() => docs));
    setWorking(false);
  };

  const add = async (files: File[]) => {
    setWorking(true);
    const failed: string[] = [];
    for (const [i, f] of files.entries()) {
      setStatus(`Leyendo ${i + 1} de ${files.length}: ${f.name}`);
      try { await saveDoc(await readFile(f, guessSubject(f.name))); } catch (e) { failed.push(`${f.name}: ${(e as Error).message}`); }
    }
    setDocs(await listDocs().catch(() => docs));
    setStatus(failed.length ? `No se pudieron leer: ${failed.join(' · ')}` : 'Apuntes guardados en este dispositivo.');
    setWorking(false);
  };

  return (
    <section className="space-y-4">
      <p className="text-sm text-muted">Añade tus PDF con texto seleccionable. Se quedan en este dispositivo; a Gemini solo viajan los fragmentos que responden a tu pregunta.</p>
      <form className="flex flex-wrap items-center gap-2" onSubmit={(e) => { e.preventDefault(); sync(); }}>
        <input aria-label="Enlace de la carpeta de Drive" className="field min-w-0 flex-1" placeholder="Enlace de tu carpeta" value={folder} onChange={(e) => setFolder(e.target.value)} />
        <button type="submit" className="btn-primary" disabled={working || !folder.trim()}><FolderSync size={18} aria-hidden /> Sincronizar</button>
      </form>
      <input ref={input} type="file" accept="application/pdf,.pdf,.json" multiple className="sr-only" aria-label="Archivos de apuntes"
        onChange={(e) => { const f = [...(e.target.files ?? [])]; e.target.value = ''; if (f.length) add(f); }} />
      <button className="btn-ghost" disabled={working} onClick={() => input.current?.click()}><FileUp size={18} aria-hidden /> Añadir PDF a mano</button>
      {status && <p role="status" className="text-sm font-medium text-accent-ink">{status}</p>}
      {!docs.length ? <p className="card text-sm text-muted"><BookOpen size={18} aria-hidden className="mb-2" />Todavía no hay apuntes.</p> : (
        <ul>
          {docs.map((d) => (
            <li key={d.name} className="flex flex-wrap items-center gap-2 border-b border-line py-2">
              <span className="min-w-0 flex-1 break-words">{d.name}<span className="block text-sm text-muted tabular-nums">{d.questions ? `${d.questions.length} preguntas` : `${d.pages} págs.`}</span></span>
              {!d.questions && <select aria-label={`Asignatura de ${d.name}`} className="field !w-auto" value={d.subject} onChange={async (e) => {
                const subject = e.target.value as Subject | '';
                const next = { ...d, subject, chunks: d.chunks.map((c) => ({ ...c, subject })) };
                await saveDoc(next);
                setDocs(docs.map((x) => (x.name === d.name ? next : x)));
              }}>
                <option value="">Sin asignatura</option>
                {SUBJECTS.map((s) => <option key={s.id} value={s.id}>{s.id}</option>)}
              </select>}
              <button className="icon-btn text-down" aria-label={`Borrar ${d.name}`} onClick={async () => { await removeDoc(d.name); setDocs(docs.filter((x) => x.name !== d.name)); }}><Trash2 size={18} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
