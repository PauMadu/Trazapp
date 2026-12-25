// Datos del reloj tal y como los escribe garmin/sync.py (clave 'garmin'). Funciones puras.
import { addDays, dayKey } from './dates.ts';

export type Sleep = { hours: number; score?: number | null; deep: number; light: number; rem: number; awake: number };
export type GarminDay = {
  date: string; steps?: number; kcal?: number; activeKcal?: number; restingHr?: number; stress?: number;
  bbHigh?: number; bbLow?: number; intensityMin?: number; sleep?: Sleep; hrv?: number; hrvStatus?: string; vo2max?: number;
};
export type Activity = { id: string; name: string; type: string; date: string; km: number; minutes: number; avgHr?: number | null; kcal?: number | null };
export type GarminData = {
  updatedAt?: string; error?: string; errorAt?: string;
  days?: GarminDay[]; now?: { bodyBattery?: number[]; hr?: number; hrAt?: string }; activities?: Activity[];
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
    .map((a) => `- Actividad ${a.date}: ${a.name}, ${a.km} km, ${a.minutes} min${a.avgHr ? `, ${a.avgHr} ppm` : ''}`);
  return ['Datos del reloj Garmin:', ...lines, ...acts];
}
