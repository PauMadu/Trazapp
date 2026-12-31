// Datos del reloj tal y como los escribe garmin/sync.py (clave 'garmin'). Funciones puras.
import type { GymSession } from '../data/sample';
import { addDays, dayKey } from './dates.ts';
import { PRESET } from './muscles.ts';
import { exerciseTitle, muscleLoad, unit, type Exercise } from './strength.ts';

export type Sleep = { hours: number; score?: number | null; deep: number; light: number; rem: number; awake: number };
export type GarminDay = {
  date: string; steps?: number; kcal?: number; activeKcal?: number; restingHr?: number; stress?: number;
  bbHigh?: number; bbLow?: number; intensityMin?: number; sleep?: Sleep; hrv?: number; hrvStatus?: string; vo2max?: number;
  spo2?: { avg?: number; low?: number };
};
export type Activity = { id: string; name: string; type: string; date: string; km: number; minutes: number; avgHr?: number | null; kcal?: number | null; exercises?: Exercise[] };
export type GarminData = {
  updatedAt?: string; error?: string; errorAt?: string;
  days?: GarminDay[]; now?: { bodyBattery?: number[]; bodyBatteryAt?: string[]; hr?: number; hrAt?: string }; activities?: Activity[];
};

type Numeric = 'steps' | 'kcal' | 'activeKcal' | 'restingHr' | 'stress' | 'hrv' | 'vo2max' | 'intensityMin' | 'bbHigh';

/** El último día que trae ese dato (el de hoy puede estar a medias). */
export function latest<K extends keyof GarminDay>(data: GarminData, key: K): (GarminDay & Required<Pick<GarminDay, K>>) | undefined {
  return (data.days ?? []).findLast((d) => d[key] != null) as never;
}

/** Los últimos n días naturales, con huecos donde no haya dato. */
export function series(data: GarminData, key: Numeric, n = 30, now = new Date()): { date: string; v: number | null }[] {
  const byDate = new Map((data.days ?? []).map((d) => [d.date, d]));
  return Array.from({ length: n }, (_, i) => {
    const date = dayKey(addDays(now, i - n + 1));
    return { date, v: byDate.get(date)?.[key] ?? null };
  });
}

/** Media de los últimos 7 días con dato. */
export function average(data: GarminData, key: Numeric, now = new Date()): number | null {
  const vals = series(data, key, 7, now).flatMap((p) => (p.v === null ? [] : [p.v]));
  return vals.length ? Math.round(vals.reduce((a, b) => a + b, 0) / vals.length) : null;
}

/** Aviso si el último intento falló o los datos tienen más de 36 horas. */
export function warning(data: GarminData, now = new Date()): string {
  if (data.error) return `La última sincronización falló: ${data.error}`;
  if (data.updatedAt && now.getTime() - Date.parse(data.updatedAt) > 36 * 3_600_000) return 'Hace más de un día que el PC no sincroniza el reloj.';
  return '';
}

/** Sueño de la noche que acaba hoy, si ya está. */
export const lastNight = (data: GarminData, now = new Date()) => (data.days ?? []).find((d) => d.date === dayKey(now))?.sleep;

export function garminLines(data: GarminData | null | undefined, now = new Date()): string[] {
  if (!data?.days?.length) return ['Reloj Garmin: sin datos en este dispositivo.'];
  const lines = data.days.slice(-7).map((d) => `- ${d.date}: ${[
    d.sleep && `sueño ${d.sleep.hours} h${d.sleep.score ? ` (nota ${d.sleep.score})` : ''}`,
    d.restingHr && `FC reposo ${d.restingHr}`, d.hrv && `VFC ${d.hrv} ms`, d.stress != null && `estrés ${d.stress}`,
    d.bbHigh != null && `Body Battery ${d.bbLow ?? '?'}–${d.bbHigh}`, d.steps != null && `${d.steps} pasos`,
  ].filter(Boolean).join(', ')}`);
  const acts = (data.activities ?? []).filter((a) => a.date >= dayKey(addDays(now, -14)))
    .map((a) => `- Actividad ${a.date}: ${a.name}, ${a.km} km, ${a.minutes} min${a.avgHr ? `, ${a.avgHr} ppm` : ''}${(a.exercises ?? []).map((e) => `; ${exerciseTitle(e)} ${e.sets.map(([r, kg]) => (kg ? `${r}×${kg} ${unit(e.key)}` : `${r} rep`)).join(', ')}`).join('')}`);
  const r = readiness(data, now);
  return ['Datos del reloj Garmin:', ...(r ? [`Semáforo de hoy: ${ADVICE[r.level].title}. ${r.reasons.join('. ')}.`] : []), ...lines, ...acts];
}

// ------------------------------------------------------------- Entrenos automáticos

/** Tipo de sesión para una actividad del reloj; null = no cuenta como entreno (caminar). */
export function gymType(key: string): string | null {
  if (/walk/.test(key)) return null;
  if (/run/.test(key)) return 'Running';
  if (/cycl|biking|ride|bmx/.test(key)) return 'Ciclismo';
  if (/padel|paddel|tennis|pickleball/.test(key)) return 'Pádel'; // «Tenis» sirve si el reloj no tiene perfil de pádel
  if (/strength/.test(key)) return 'Fuerza';
  if (/hiit|cardio|elliptical|stair|rowing/.test(key)) return 'Fuerza + cardio';
  if (/yoga|pilates|mobility|stretch|breath/.test(key)) return 'Movilidad';
  return 'Otro';
}

const family = (type: string) => type.replace(' + cardio', '');

/**
 * Sesiones apuntadas a mano + actividades del reloj, sin duplicar: si el mismo día ya hay una a mano del mismo tipo
 * (o es la versión editada de esa actividad), manda la tuya. `hidden` son las que has borrado.
 */
export function withWatch(manual: GymSession[], data: GarminData, hidden: string[] = []): GymSession[] {
  const free = [...manual];
  const sets = new Map<string, Partial<GymSession>>(); // series del reloj que se añaden a una sesión tuya
  const auto = (data.activities ?? []).flatMap((a): GymSession[] => {
    const id = `g-${a.id}`, type = gymType(a.type);
    if (!type || !a.date || a.minutes < 10 || hidden.includes(id)) return [];
    const { muscles, load } = muscleLoad(a.exercises ?? []);
    const extra = a.exercises?.length ? { garminId: a.id, exercises: a.exercises, load } : {};
    const mine = (s: GymSession) => sets.set(s.id, { ...extra, muscles: s.muscles.length ? s.muscles : muscles });
    const edited = manual.find((s) => s.id === id);
    if (edited) { if (extra.exercises) mine(edited); return []; }
    const twin = free.findIndex((s) => !s.id.startsWith('g-') && s.date === a.date && family(s.type) === family(type));
    if (twin >= 0) { if (extra.exercises) mine(free[twin]); free.splice(twin, 1); return []; }
    return [{ id, date: a.date, minutes: a.minutes, type, muscles: muscles.length ? muscles : PRESET[type] ?? [], note: a.name, watch: true, ...extra }];
  });
  return [...manual.map((s) => ({ ...s, ...sets.get(s.id) })), ...auto];
}

// ------------------------------------------------------------- Semáforo del día

export type Readiness = { level: 'go' | 'easy' | 'rest'; reasons: string[]; baselineDays: number };

const BASELINE_MIN = 7;

/**
 * Compara el sueño, la VFC y el pulso en reposo de hoy con tus 28 días anteriores. Cada señal suma 0 (normal),
 * 1 (algo peor) o 2 (claramente peor). Orientativo: los umbrales son prudentes, no clínicos.
 */
export function readiness(data: GarminData, now = new Date()): Readiness | null {
  const today = (data.days ?? []).find((d) => d.date === dayKey(now));
  if (!today) return null;
  const past = (key: 'hrv' | 'restingHr') => series(data, key, 29, now).slice(0, -1).flatMap((p) => (p.v === null ? [] : [p.v]));
  const mean = (v: number[]) => v.reduce((a, b) => a + b, 0) / v.length;
  const points: number[] = [], reasons: string[] = [];
  const add = (p: number, text: string) => { points.push(p); reasons.push(text); };

  const s = today.sleep;
  if (s) {
    const p = s.hours < 6 || (s.score ?? 100) < 60 ? 2 : s.hours < 7 || (s.score ?? 100) < 75 ? 1 : 0;
    add(p, `${['Has dormido bien', 'Sueño justo', 'Has dormido poco o mal'][p]}: ${s.hours.toLocaleString('es-ES')} h${s.score ? `, nota ${s.score}` : ''}`);
  }
  const hrv = past('hrv');
  if (today.hrv != null && hrv.length >= BASELINE_MIN) {
    const m = mean(hrv), sd = Math.max(3, Math.sqrt(mean(hrv.map((v) => (v - m) ** 2))));
    const z = (today.hrv - m) / sd;
    const p = z < -1.5 ? 2 : z < -0.75 ? 1 : 0;
    add(p, `VFC ${['en tu rango', 'algo baja', 'muy baja'][p]}: ${today.hrv} ms (lo normal en ti, ${Math.round(m)})`);
  }
  const hr = past('restingHr');
  if (today.restingHr != null && hr.length >= BASELINE_MIN) {
    const m = mean(hr), diff = today.restingHr - m;
    const p = diff >= 7 ? 2 : diff >= 4 ? 1 : 0;
    add(p, `Pulso en reposo ${['normal', 'algo alto', 'muy alto'][p]}: ${today.restingHr} ppm (lo normal en ti, ${Math.round(m)})`);
  }
  if (!points.length) return null;
  const total = points.reduce((a, b) => a + b, 0);
  const level = total >= 4 ? 'rest' : total >= 2 || points.includes(2) ? 'easy' : 'go';
  return { level, reasons, baselineDays: Math.max(hrv.length, hr.length) };
}

export const ADVICE = {
  go: { title: 'Hoy puedes apretar', text: 'Buen día para series, fuerza pesada o el bloque de estudio más difícil.' },
  easy: { title: 'Hoy, ve suave', text: 'Rodaje fácil o técnica, y el estudio en bloques cortos con descansos.' },
  rest: { title: 'Hoy toca descansar', text: 'Paseo o movilidad, repaso ligero y a la cama pronto.' },
} as const;
export const CALIBRATION_DAYS = BASELINE_MIN;
