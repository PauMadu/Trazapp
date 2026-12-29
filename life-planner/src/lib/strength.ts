// Series de fuerza del reloj: músculos, carga, pesos puestos a mano y progresión. Funciones puras.
export type Exercise = { key: string; name: string; m: string[]; s: string[]; sets: [number, number | null][] };
export type Weights = Record<string, number>;

export const weightKey = (activityId: string, exercise: string, set: number) => `${activityId}|${exercise}|${set}`;

/**
 * Músculos trabajados y cuánto. Cada serie suma 1 al principal y 0,5 al secundario; con menos de 1 no cuenta.
 * Menos de 3 series descansa la mitad y a partir de 10, vez y media. Orientativo, como REST_DAYS.
 */
export function muscleLoad(exercises: Exercise[]): { muscles: string[]; load: Record<string, number> } {
  const sets: Record<string, number> = {};
  for (const e of exercises) {
    for (const m of e.m) sets[m] = (sets[m] ?? 0) + e.sets.length;
    for (const m of e.s) sets[m] = (sets[m] ?? 0) + e.sets.length / 2;
  }
  const muscles = Object.keys(sets).filter((m) => sets[m] >= 1);
  return { muscles, load: Object.fromEntries(muscles.map((m) => [m, sets[m] < 3 ? 0.5 : sets[m] >= 10 ? 1.5 : 1])) };
}

export function withWeights<A extends { id: string; exercises?: Exercise[] }>(activities: A[], weights: Weights): A[] {
  return activities.map((a) => a.exercises && {
    ...a,
    exercises: a.exercises.map((e) => ({ ...e, sets: e.sets.map(([r, kg], i): [number, number | null] => [r, weights[weightKey(a.id, e.key, i)] ?? kg]) })),
  } || a);
}

/** Por día: peso máximo, 1RM estimada (Epley, fiable hasta unas 12 repeticiones) y volumen (kg × repeticiones). */
export function progress(sessions: { date: string; exercises?: Exercise[] }[], key: string) {
  const days = new Map<string, { date: string; top: number; orm: number; volume: number }>();
  for (const s of sessions) {
    for (const [reps, kg] of s.exercises?.find((e) => e.key === key)?.sets ?? []) {
      if (!kg || !reps) continue;
      const d = days.get(s.date) ?? { date: s.date, top: 0, orm: 0, volume: 0 };
      days.set(s.date, { date: s.date, top: Math.max(d.top, kg), orm: Math.max(d.orm, Math.round(kg * (1 + Math.min(reps, 12) / 30))), volume: d.volume + kg * reps });
    }
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

const CATEGORY: Record<string, string> = {
  BENCH_PRESS: 'Press de banca', CALF_RAISE: 'Gemelos', CARDIO: 'Cardio', CARRY: 'Cargas', CHOP: 'Leñador', CORE: 'Core', CRUNCH: 'Abdominales',
  CURL: 'Curl de bíceps', DEADLIFT: 'Peso muerto', FLYE: 'Aperturas', HIP_RAISE: 'Elevación de cadera', HIP_STABILITY: 'Estabilidad de cadera',
  HIP_SWING: 'Balanceo de cadera', HYPEREXTENSION: 'Hiperextensiones', LATERAL_RAISE: 'Elevaciones laterales', LEG_CURL: 'Curl femoral',
  LEG_RAISE: 'Elevación de piernas', LUNGE: 'Zancadas', OLYMPIC_LIFT: 'Halterofilia', PLANK: 'Plancha', PLYO: 'Pliometría', PULL_UP: 'Dominadas y jalones',
  PUSH_UP: 'Flexiones', ROW: 'Remo', SHOULDER_PRESS: 'Press de hombro', SHOULDER_STABILITY: 'Estabilidad de hombro', SHRUG: 'Encogimientos',
  SIT_UP: 'Abdominales', SQUAT: 'Sentadilla', TOTAL_BODY: 'Cuerpo entero', TRICEPS_EXTENSION: 'Extensión de tríceps', WARM_UP: 'Calentamiento',
};

export const exerciseTitle = (e: Exercise) => CATEGORY[e.key.split('/')[0]] ?? (e.name || 'Sin identificar');
