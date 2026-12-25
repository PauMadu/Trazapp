// Entrenador de examen: validar lo que devuelve la IA y decidir cuándo repasar cada fallo. Funciones puras.
import { addDays, dayKey } from './dates.ts';

export type Question = { q: string; options: string[]; answer: number; why: string; subject: string; topic: string; source: string };
/** De dónde sale cada fragmento que se envía a la IA. */
export type Source = { topic: string; source: string };
export type Fail = Question & { step: number; due: string };

/** Días hasta el siguiente repaso: tras fallar, 1; cada acierto lo aleja. Superado el último, se da por aprendido. */
const GAPS = [1, 3, 7];

const str = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
const fourOptions = (v: unknown): v is string[] => Array.isArray(v) && v.length === 4 && v.every(str);

/** La IA es una entrada no fiable: solo pasan las preguntas completas. `sources[n-1]` es el fragmento n. */
export function parseQuiz(json: string, subject: string, sources: Source[]): Question[] {
  let list: unknown;
  try { list = JSON.parse(json.replace(/^\s*```(?:json)?|```\s*$/g, '')); } catch { return []; }
  if (!Array.isArray(list)) return [];
  return list.flatMap((x: Record<string, unknown>) =>
    x && str(x.q) && fourOptions(x.options) && [0, 1, 2, 3].includes(x.answer as number)
      ? [{ q: x.q, options: x.options, answer: x.answer as number, why: str(x.why) ? x.why : '', subject, ...(sources[(x.source as number) - 1] ?? { topic: 'Otros', source: '' }) }]
      : []);
}

/** Banco de preguntas propio (archivo «*.preguntas.json»): en él la primera opción es la correcta. */
export function parseBank(json: string): Question[] {
  let list: unknown;
  try { list = (JSON.parse(json) as { preguntas?: unknown }).preguntas; } catch { return []; }
  if (!Array.isArray(list)) return [];
  return list.flatMap((x: Record<string, unknown>) => x && str(x.q) && fourOptions(x.options) && str(x.subject) && str(x.topic)
    ? [{ q: x.q, options: x.options, answer: 0, why: str(x.why) ? x.why : '', subject: x.subject, topic: x.topic, source: '' }]
    : []);
}

/** Baraja las opciones conservando cuál es la correcta. */
export function shuffled(q: Question): Question {
  const order = sample([0, 1, 2, 3], 4);
  return { ...q, options: order.map((i) => q.options[i]), answer: order.indexOf(q.answer) };
}

/** Aciertos y total por tema de lo respondido, el peor primero. */
export function byTopic(questions: Question[], answers: number[]): [string, number, number][] {
  const out: Record<string, [number, number]> = {};
  answers.forEach((a, i) => {
    const t = (out[questions[i].topic] ??= [0, 0]);
    t[1]++; if (a === questions[i].answer) t[0]++;
  });
  return Object.entries(out).map(([k, [ok, n]]): [string, number, number] => [k, ok, n]).sort((a, b) => a[1] / a[2] - b[1] / b[2]);
}

/** Actualiza la lista de fallos tras responder una pregunta. */
export function review(fails: Fail[], q: Question, correct: boolean, now = new Date()): Fail[] {
  const old = fails.find((f) => f.q === q.q);
  const rest = fails.filter((f) => f.q !== q.q);
  if (correct && !old) return fails;
  const step = correct ? old!.step + 1 : 0;
  return step >= GAPS.length ? rest : [...rest, { ...q, step, due: dayKey(addDays(now, GAPS[step])) }];
}

export const dueFails = (fails: Fail[], now = new Date()) => fails.filter((f) => f.due <= dayKey(now));

/** Unos cuantos elementos al azar, sin repetir. */
export function sample<T>(list: T[], n: number): T[] {
  const pool = [...list];
  return Array.from({ length: Math.min(n, pool.length) }, () => pool.splice(Math.floor(Math.random() * pool.length), 1)[0]);
}

/** Las diapositivas repiten los apuntes: no entran al examen, salvo que sea lo único que hay. */
export function withoutSlides<T extends { name: string }>(files: T[]): T[] {
  const notes = files.filter((f) => !/(^|\/)diapositivas\//i.test(f.name));
  return notes.length ? notes : files;
}
