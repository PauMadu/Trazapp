// Entrenador de examen: validar lo que devuelve la IA y decidir cuándo repasar cada fallo. Funciones puras.
import { addDays, dayKey } from './dates.ts';

export type Question = { q: string; options: string[]; answer: number; why: string; subject: string; source: string };
export type Fail = Question & { step: number; due: string };

/** Días hasta el siguiente repaso: tras fallar, 1; cada acierto lo aleja. Superado el último, se da por aprendido. */
const GAPS = [1, 3, 7];

/** La IA es una entrada no fiable: solo pasan las preguntas completas. `sources[n-1]` es el fragmento n. */
export function parseQuiz(json: string, subject: string, sources: string[]): Question[] {
  let list: unknown;
  try { list = JSON.parse(json.replace(/^\s*```(?:json)?|```\s*$/g, '')); } catch { return []; }
  if (!Array.isArray(list)) return [];
  const str = (v: unknown): v is string => typeof v === 'string' && !!v.trim();
  return list.flatMap((x: Record<string, unknown>) =>
    x && str(x.q) && Array.isArray(x.options) && x.options.length === 4 && x.options.every(str) && [0, 1, 2, 3].includes(x.answer as number)
      ? [{ q: x.q, options: x.options as string[], answer: x.answer as number, why: str(x.why) ? x.why : '', subject, source: sources[(x.source as number) - 1] ?? '' }]
      : []);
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
