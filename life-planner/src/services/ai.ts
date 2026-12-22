// Gemini a través de Firebase AI Logic: la clave de Gemini se queda en Google, no en la web.
// App Check (reCAPTCHA Enterprise) asegura que las peticiones salen de esta app. Plan Spark: sin cobros.
import { firebaseApp } from './cloud';

const SITE_KEY = import.meta.env.VITE_APPCHECK_KEY as string | undefined; // pública por diseño

// El modelo ligero tiene más preguntas gratis al día; el otro explica mejor.
export const MODELS = { fast: 'gemini-3.5-flash-lite', best: 'gemini-3.6-flash' } as const;

export type Turn = { role: 'user' | 'model'; text: string };

let ready: Promise<{ ai: import('firebase/ai').AI; lib: typeof import('firebase/ai') }> | null = null;
const setup = () => (ready ??= (async () => {
  const [app, lib, check] = await Promise.all([firebaseApp(), import('firebase/ai'), import('firebase/app-check')]);
  if (SITE_KEY) check.initializeAppCheck(app, { provider: new check.ReCaptchaEnterpriseProvider(SITE_KEY), isTokenAutoRefreshEnabled: true });
  return { lib, ai: lib.getAI(app, { backend: new lib.GoogleAIBackend() }) };
})().catch((e) => { ready = null; throw e; }));

/** Responde en directo: llama a `onText` con el texto acumulado. Si el modelo bueno falla, reintenta con el ligero. */
export async function ask(system: string, history: Turn[], prompt: string, study: boolean, onText: (t: string) => void): Promise<string> {
  const { ai, lib } = await setup();
  const contents = [...history, { role: 'user' as const, text: prompt }].map((t) => ({ role: t.role, parts: [{ type: 'text' as const, text: t.text }] }));
  const run = async (name: string) => {
    const model = lib.getGenerativeModel(ai, { model: name, systemInstruction: system });
    const { stream } = await model.generateContentStream({ contents });
    let text = '';
    for await (const chunk of stream) { text += chunk.text(); onText(text); }
    if (!text) throw new Error('Gemini no devolvió respuesta. Prueba a preguntarlo de otra forma.');
    return text;
  };
  try {
    return await run(study ? MODELS.best : MODELS.fast);
  } catch (e) {
    if (!study) throw explain(e);
    return run(MODELS.fast).catch((err) => { throw explain(err); });
  }
}

/** Traduce los errores habituales a qué hay que hacer. */
function explain(e: unknown): Error {
  const m = (e as Error).message;
  if (/429|quota|exhausted/i.test(m)) return new Error('Has agotado las preguntas gratuitas por ahora. Se renuevan solas; prueba más tarde o mañana.');
  if (/app.?check|403|permission|api-not-enabled|not been used|disabled/i.test(m)) return new Error('La IA aún no está activada en Firebase (AI Logic y App Check). Mira los pasos en el README.');
  if (/fetch|network|offline/i.test(m)) return new Error('Sin conexión con Gemini. Comprueba internet.');
  return new Error(m.slice(0, 200));
}
