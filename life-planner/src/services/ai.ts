// Gemini a través de Firebase AI Logic: la clave de Gemini se queda en Google, no en la web.
// App Check (reCAPTCHA Enterprise) asegura que las peticiones salen de esta app. Plan Spark: sin cobros.
import { toAction, type Action } from '../lib/actions';
import { firebaseApp } from './cloud';

const SITE_KEY = import.meta.env.VITE_APPCHECK_KEY as string | undefined; // pública por diseño

// Primero el ligero, que tiene muchas más preguntas gratis al día; el otro (20 al día) queda de reserva.
const MODELS = ['gemini-3.5-flash-lite', 'gemini-3.6-flash'];

export type Turn = { role: 'user' | 'model'; text: string };

let ready: Promise<{ ai: import('firebase/ai').AI; lib: typeof import('firebase/ai') }> | null = null;
const setup = () => (ready ??= (async () => {
  const [app, lib, check] = await Promise.all([firebaseApp(), import('firebase/ai'), import('firebase/app-check')]);
  if (SITE_KEY) check.initializeAppCheck(app, { provider: new check.ReCaptchaEnterpriseProvider(SITE_KEY), isTokenAutoRefreshEnabled: true });
  return { lib, ai: lib.getAI(app, { backend: new lib.GoogleAIBackend() }) };
})().catch((e) => { ready = null; throw e; }));

async function firstThatWorks<T>(run: (model: string) => Promise<T>): Promise<T> {
  let failure: unknown;
  for (const name of MODELS) {
    try { return await run(name); } catch (e) { failure = e; }
  }
  throw explain(failure);
}

/** Lo que puede proponer añadir; la app pide confirmación antes de hacerlo. */
const tools = ({ Schema }: typeof import('firebase/ai')) => [{ functionDeclarations: [
  { name: 'add_task', description: 'Propone añadir una tarea a la agenda.', parameters: Schema.object({ properties: {
    text: Schema.string(), group: Schema.enumString({ enum: ['hoy', 'semana', 'pendiente'] }) } }) },
  { name: 'add_event', description: 'Propone un evento con hora en el calendario.', parameters: Schema.object({ properties: {
    title: Schema.string(), date: Schema.string({ description: 'AAAA-MM-DD' }), start: Schema.string({ description: 'HH:MM' }), end: Schema.string({ description: 'HH:MM' }) },
    optionalProperties: ['end'] }) },
] }];

/** Una respuesta completa en JSON (para el entrenador de examen). */
export async function askJson(system: string, prompt: string): Promise<string> {
  const { ai, lib } = await setup();
  return firstThatWorks(async (name) => {
    const model = lib.getGenerativeModel(ai, { model: name, systemInstruction: system, generationConfig: { responseMimeType: 'application/json' } });
    return (await model.generateContent(prompt)).response.text();
  });
}

/** Lee capturas (imágenes en base64) y responde en JSON. Pensado para las pantallas de Strava. */
export async function askImagesJson(system: string, prompt: string, images: { mimeType: string; data: string }[]): Promise<string> {
  const { ai, lib } = await setup();
  return firstThatWorks(async (name) => {
    const model = lib.getGenerativeModel(ai, { model: name, systemInstruction: system, generationConfig: { responseMimeType: 'application/json' } });
    return (await model.generateContent([prompt, ...images.map((i) => ({ type: 'inlineData' as const, inlineData: i }))])).response.text();
  });
}

/** Responde en directo: llama a `onText` con el texto acumulado. Si un modelo falla o se agota, prueba con el siguiente. */
export async function ask(system: string, history: Turn[], prompt: string, onText: (t: string) => void): Promise<{ text: string; actions: Action[] }> {
  const { ai, lib } = await setup();
  const contents = [...history, { role: 'user' as const, text: prompt }].map((t) => ({ role: t.role, parts: [{ type: 'text' as const, text: t.text }] }));
  return firstThatWorks(async (name) => {
    const model = lib.getGenerativeModel(ai, { model: name, systemInstruction: system, tools: tools(lib) });
    const { stream } = await model.generateContentStream({ contents });
    let text = '';
    const actions: Action[] = [];
    for await (const chunk of stream) {
      text += chunk.text(); onText(text);
      for (const c of chunk.functionCalls() ?? []) { const x = toAction(c.name, c.args); if (x) actions.push(x); }
    }
    if (!text && !actions.length) throw new Error('Gemini no devolvió respuesta. Prueba a preguntarlo de otra forma.');
    return { text, actions };
  });
}

/** Traduce los errores habituales a qué hay que hacer. */
function explain(e: unknown): Error {
  const m = (e as Error).message;
  if (/429|quota|exhausted/i.test(m)) return new Error('Has agotado las preguntas gratuitas por ahora. Se renuevan solas; prueba más tarde o mañana.');
  if (/app.?check|403|permission|api-not-enabled|not been used|disabled/i.test(m)) return new Error('La IA aún no está activada en Firebase (AI Logic y App Check). Mira los pasos en el README.');
  if (/fetch|network|offline/i.test(m)) return new Error('Sin conexión con Gemini. Comprueba internet.');
  return new Error(m.slice(0, 200));
}
