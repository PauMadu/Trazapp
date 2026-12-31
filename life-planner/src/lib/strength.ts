// Series de fuerza del reloj: músculos, carga, pesos puestos a mano y progresión. Funciones puras.
export type Exercise = { key: string; name: string; m: string[]; s: string[]; sets: [number, number | null][] };
export type Weights = Record<string, number>;

export const weightKey = (activityId: string, exercise: string, set: number) => `${activityId}|${exercise}|${set}`;

export function setsPerMuscle(exercises: Exercise[]): Record<string, number> {
  const sets: Record<string, number> = {};
  for (const e of exercises) {
    for (const m of e.m) sets[m] = (sets[m] ?? 0) + e.sets.length;
    for (const m of e.s) sets[m] = (sets[m] ?? 0) + e.sets.length / 2;
  }
  return sets;
}

/**
 * Músculos trabajados y cuánto. Cada serie suma 1 al principal y 0,5 al secundario; con menos de 1 no cuenta.
 * Menos de 3 series descansa la mitad y a partir de 10, vez y media. Orientativo, como REST_DAYS.
 */
export function muscleLoad(exercises: Exercise[]): { muscles: string[]; load: Record<string, number> } {
  const sets = setsPerMuscle(exercises);
  const muscles = Object.keys(sets).filter((m) => sets[m] >= 1);
  return { muscles, load: Object.fromEntries(muscles.map((m) => [m, sets[m] < 3 ? 0.5 : sets[m] >= 10 ? 1.5 : 1])) };
}

export function withWeights<A extends { id: string; exercises?: Exercise[] }>(activities: A[], weights: Weights): A[] {
  return activities.map((a) => a.exercises && {
    ...a,
    exercises: a.exercises.map((e) => ({ ...e, sets: e.sets.map(([r, kg], i): [number, number | null] => [r, weights[weightKey(a.id, e.key, i)] ?? kg]) })),
  } || a);
}

/** Lo que has corregido a mano (ejercicios, repeticiones, kilos) manda sobre lo que diga el reloj. */
export type Edits = Record<string, Exercise[]>;

export function corrected<D extends { activities?: { id: string; exercises?: Exercise[] }[] }>(data: D, weights: Weights, edits: Edits): D {
  return data.activities ? { ...data, activities: withWeights(data.activities, weights).map((a) => (edits[a.id] ? { ...a, exercises: edits[a.id] } : a)) } : data;
}

/** Cambia el ejercicio de la posición i conservando sus series; si ese ejercicio ya estaba, las junta. */
export function replaceExercise(list: Exercise[], i: number, to: Omit<Exercise, 'sets'>): Exercise[] {
  const j = list.findIndex((e, n) => n !== i && e.key === to.key);
  if (j < 0) return list.map((e, n) => (n === i ? { ...to, sets: e.sets } : e));
  return list.map((e, n) => (n === j ? { ...e, sets: [...e.sets, ...list[i].sets] } : e)).filter((_, n) => n !== i);
}

// Para corregir a un ejercicio que el reloj nunca te ha detectado: categoría → principales y apoyo.
const PRESETS: Record<string, [string[], string[]]> = {
  BENCH_PRESS: [['Pecho'], ['Tríceps', 'Hombros']], FLYE: [['Pecho'], ['Hombros']], PUSH_UP: [['Pecho'], ['Tríceps', 'Core']],
  SHOULDER_PRESS: [['Hombros'], ['Tríceps']], LATERAL_RAISE: [['Hombros'], []], PULL_UP: [['Espalda'], ['Bíceps']], ROW: [['Espalda'], ['Bíceps']],
  SHRUG: [['Espalda'], []], CURL: [['Bíceps'], []], TRICEPS_EXTENSION: [['Tríceps'], []], CRUNCH: [['Core'], []], PLANK: [['Core'], []],
  LEG_RAISE: [['Core'], []], SQUAT: [['Piernas'], ['Glúteos', 'Core']], LUNGE: [['Piernas'], ['Glúteos']], DEADLIFT: [['Glúteos', 'Piernas'], ['Espalda']],
  CARDIO: [[], []], LEG_CURL: [['Piernas'], []], CALF_RAISE: [['Piernas'], []], HIP_RAISE: [['Glúteos'], ['Piernas']],
};

/** Los que ya has hecho (con su clave real, para no partir la progresión) y después los genéricos que falten. */
export function choices(done: Exercise[]): Omit<Exercise, 'sets'>[] {
  const seen = [...new Map(done.map((e) => [e.key, e])).values()];
  const categories = new Set(seen.map((e) => e.key.split('/')[0]));
  return [...seen.map(({ key, name, m, s }) => ({ key, name, m, s })),
    ...Object.entries(PRESETS).filter(([c]) => !categories.has(c)).map(([c, [m, s]]) => ({ key: `${c}/`, name: '', m, s }))];
}

// En cardio el segundo número de cada serie son metros, no kilos (como en Strava): queda fuera de récords y progresión.
const DISTANCE = ['CARDIO', 'RUN', 'RUN_INDOOR', 'BIKE_OUTDOOR', 'INDOOR_BIKE', 'INDOOR_ROW', 'ELLIPTICAL', 'FLOOR_CLIMB', 'STAIR_STEPPER'];
export const isCardio = (key: string) => DISTANCE.includes(key.split('/')[0]);
export const unit = (key: string) => (isCardio(key) ? 'm' : 'kg');

/** Por día: peso máximo, 1RM estimada (Epley, fiable hasta unas 12 repeticiones) y volumen (kg × repeticiones). */
export function progress(sessions: { date: string; exercises?: Exercise[] }[], key: string) {
  const days = new Map<string, { date: string; top: number; orm: number; volume: number }>();
  for (const s of isCardio(key) ? [] : sessions) {
    for (const [reps, kg] of s.exercises?.find((e) => e.key === key)?.sets ?? []) {
      if (!kg || !reps) continue;
      const d = days.get(s.date) ?? { date: s.date, top: 0, orm: 0, volume: 0 };
      days.set(s.date, { date: s.date, top: Math.max(d.top, kg), orm: Math.max(d.orm, Math.round(kg * (1 + Math.min(reps, 12) / 30))), volume: d.volume + kg * reps });
    }
  }
  return [...days.values()].sort((a, b) => a.date.localeCompare(b.date));
}

type Past = { date: string; exercises?: Exercise[] };

/** Las series de la vez anterior a `date` en que hiciste el ejercicio con algún peso apuntado. */
export function lastTime(sessions: Past[], key: string, date: string): [number, number | null][] | undefined {
  return sessions.filter((s) => s.date < date).sort((a, b) => b.date.localeCompare(a.date))
    .map((s) => s.exercises?.find((e) => e.key === key)?.sets)
    .find((sets) => sets?.some(([, kg]) => kg));
}

/** Récord: ese día levantaste más peso que en cualquier día anterior (el primero no cuenta). */
export function isRecord(sessions: Past[], key: string, date: string): boolean {
  const days = progress(sessions, key);
  const today = days.find((d) => d.date === date);
  const before = days.filter((d) => d.date < date);
  return !!today && before.length > 0 && today.top > Math.max(...before.map((d) => d.top));
}

/**
 * Doble progresión con tu último día: si todas las series con el peso máximo llegaron a 10 repeticiones, sube 2,5 kg;
 * si no, repite el peso y busca una repetición más. Orientativo: manda la técnica.
 */
export function nextTarget(sessions: Past[], key: string): { kg: number; reps: number } | null {
  const sets = isCardio(key) ? undefined : lastTime(sessions, key, '9999');
  const done = (sets ?? []).filter((s): s is [number, number] => !!s[0] && !!s[1]);
  if (!done.length) return null;
  const kg = Math.max(...done.map((s) => s[1]));
  const reps = Math.min(...done.filter((s) => s[1] === kg).map((s) => s[0]));
  return reps >= 10 ? { kg: kg + 2.5, reps: 8 } : { kg, reps: reps + 1 };
}

export const CATEGORY: Record<string, string> = {
  BENCH_PRESS: 'Press de banca', CALF_RAISE: 'Gemelos', CARDIO: 'Cardio', RUN: 'Carrera', RUN_INDOOR: 'Cinta de correr', BIKE_OUTDOOR: 'Bici', INDOOR_BIKE: 'Bici estática',
  INDOOR_ROW: 'Remo ergómetro', ELLIPTICAL: 'Elíptica', FLOOR_CLIMB: 'Subir escaleras', STAIR_STEPPER: 'Escaladora', CARRY: 'Cargas', CHOP: 'Leñador', CORE: 'Core', CRUNCH: 'Abdominales',
  CURL: 'Curl de bíceps', DEADLIFT: 'Peso muerto', FLYE: 'Aperturas', HIP_RAISE: 'Elevación de cadera', HIP_STABILITY: 'Estabilidad de cadera',
  HIP_SWING: 'Balanceo de cadera', HYPEREXTENSION: 'Hiperextensiones', LATERAL_RAISE: 'Elevaciones laterales', LEG_CURL: 'Curl femoral',
  LEG_RAISE: 'Elevación de piernas', LUNGE: 'Zancadas', OLYMPIC_LIFT: 'Halterofilia', PLANK: 'Plancha', PLYO: 'Pliometría', PULL_UP: 'Dominadas y jalones',
  PUSH_UP: 'Flexiones', ROW: 'Remo', SHOULDER_PRESS: 'Press de hombro', SHOULDER_STABILITY: 'Estabilidad de hombro', SHRUG: 'Encogimientos',
  SIT_UP: 'Abdominales', SQUAT: 'Sentadilla', TOTAL_BODY: 'Cuerpo entero', TRICEPS_EXTENSION: 'Extensión de tríceps', WARM_UP: 'Calentamiento',
};

export const exerciseTitle = (e: Omit<Exercise, 'sets'>) => CATEGORY[e.key.split('/')[0]] ?? (e.name || 'Sin identificar');

export const presetFor = (category: string) => {
  const [m, s] = PRESETS[category] ?? [[], []];
  return { m, s };
};

/** Lo que devuelve la IA al leer capturas de Strava → series de la app. Las claves no reconocidas quedan como «Sin identificar». */
export function fromStrava(raw: unknown): Exercise[] {
  const list = (raw as { exercises?: unknown })?.exercises;
  if (!Array.isArray(list)) return [];
  return list.flatMap((e): Exercise[] => {
    if (!e || typeof e !== 'object' || !Array.isArray((e as { sets?: unknown }).sets)) return [];
    const x = e as { name?: unknown; category?: unknown; sets: { reps?: unknown; kg?: unknown; meters?: unknown }[] };
    const name = String(x.name ?? '').slice(0, 80);
    const category = typeof x.category === 'string' && CATEGORY[x.category] ? x.category : 'UNKNOWN';
    const sets = x.sets.map((s): [number, number | null] => {
      const value = Number(isCardio(category) ? s.meters ?? s.kg : s.kg);
      return [Math.max(0, Math.round(Number(s.reps)) || 0), value > 0 ? value : null];
    });
    return sets.length ? [{ key: `${category}/${category === 'UNKNOWN' ? name : ''}`, name, ...presetFor(category), sets }] : [];
  });
}
