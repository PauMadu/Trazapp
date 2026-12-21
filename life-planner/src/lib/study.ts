import { DAY_MS, dayKey, fromKey } from './dates.ts';

// Modo exámenes: temporal. Se apaga solo el día siguiente a STUDY_END; para alargarlo basta cambiar la fecha.
export const STUDY_START = '2026-12-21';
export const STUDY_END = '2027-01-03';
export const studyActive = (now: Date = new Date()) => dayKey(now) <= STUDY_END;

export type Subject = 'HCI' | 'BigData' | 'AA' | 'RI';

// Exámenes (todos a las 15:00). Se pueden cambiar en la tarjeta «Asignaturas».
export const EXAMS: Partial<Record<Subject, string>> = { AA: '2027-01-11', BigData: '2027-01-15', HCI: '2027-01-18', RI: '2027-01-20' };
export const EXAM_TIME = '15:00';
/** La cuenta atrás sigue hasta el último examen, aunque el horario detallado acabe el 3 de enero. */
export const examsActive = (now: Date = new Date()) => dayKey(now) <= '2027-01-20';
// Los colores son variables CSS (index.css): cada tema tiene su variante con contraste suficiente.
export const SUBJECTS: { id: Subject; color: string }[] = [
  { id: 'HCI', color: 'var(--s-hci)' },
  { id: 'BigData', color: 'var(--s-bigdata)' },
  { id: 'AA', color: 'var(--s-aa)' },
  { id: 'RI', color: 'var(--s-ri)' },
];
export const REST_COLOR = 'var(--s-rest)';

type Ev = { id: string; title: string; start: string; end: string; allDay?: boolean };

/** «HCI · Teoría T1-2» → ['HCI'];  «AA y BigData · Cierre» → ['AA','BigData'];  sin « · » → []. */
export function subjectsOf(title: string): Subject[] {
  if (!title.includes('·')) return [];
  const head = title.split('·')[0].toLowerCase();
  return SUBJECTS.filter((s) => new RegExp(`(^|[^a-z])${s.id.toLowerCase()}([^a-z]|$)`).test(head)).map((s) => s.id);
}

/** Separa «Asignatura · tema». Si no hay « · », todo es tema. */
export function splitTitle(title: string): { head: string; topic: string } {
  const i = title.indexOf('·');
  return i < 0 ? { head: '', topic: title } : { head: title.slice(0, i).trim(), topic: title.slice(i + 1).trim() };
}

export const isRest = (title: string) => /^paseo\b/i.test(title);

export function colorOfTitle(title: string): string | undefined {
  const s = subjectsOf(title)[0];
  if (s) return SUBJECTS.find((x) => x.id === s)!.color;
  return isRest(title) ? REST_COLOR : undefined;
}

export const minutesOf = (e: Ev) => Math.max(0, (new Date(e.end).getTime() - new Date(e.start).getTime()) / 60_000);
export const isStudy = (e: Ev) => !e.allDay && subjectsOf(e.title).length > 0;

export type Tally = Record<Subject, { planned: number; done: number }>;
/** Minutos planificados y hechos (bloques marcados) por asignatura. Un bloque compartido se reparte a partes iguales. */
export function tally(events: Ev[], done: Record<string, boolean>): Tally {
  const t = Object.fromEntries(SUBJECTS.map((s) => [s.id, { planned: 0, done: 0 }])) as Tally;
  for (const e of events) {
    if (e.allDay) continue;
    const subs = subjectsOf(e.title);
    const share = minutesOf(e) / (subs.length || 1);
    for (const s of subs) {
      t[s].planned += share;
      if (done[e.id]) t[s].done += share;
    }
  }
  return t;
}

/** Horas de estudio por día ('YYYY-MM-DD'). */
export function loadByDay(events: Ev[]): Record<string, number> {
  const out: Record<string, number> = {};
  for (const e of events) if (isStudy(e)) out[dayKey(new Date(e.start))] = (out[dayKey(new Date(e.start))] ?? 0) + minutesOf(e) / 60;
  return out;
}

export type Level = 'ligero' | 'intenso' | 'muy cargado';
export const levelOf = (hours: number): Level => (hours > 7 ? 'muy cargado' : hours >= 5 ? 'intenso' : 'ligero');

export const fmtDur = (min: number) => {
  const m = Math.round(min);
  const h = Math.floor(m / 60);
  return h && m % 60 ? `${h} h ${m % 60} min` : h ? `${h} h` : `${m} min`;
};

/** Días que faltan hasta `key` (0 = hoy, negativo = pasado). */
export const daysTo = (key: string, now: Date = new Date()) => Math.round((fromKey(key).getTime() - fromKey(dayKey(now)).getTime()) / DAY_MS);
