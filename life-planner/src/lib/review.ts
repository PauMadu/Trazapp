import { addDays, dayKey, fromKey, startOfWeek } from './dates.ts';

export type ReviewData = {
  sessions: { date: string; minutes: number }[];
  reading: Record<string, number>;
  focus: Record<string, number>;
  moods: Record<string, { m: number }>;
  snaps: { date: string; total: number }[];
  health?: { date: string; steps?: number; intensityMin?: number; sleep?: { hours: number } }[]; // reloj
};
export type Stat = { cur: number | null; prev: number | null; daily: number[]; prevDaily: number[] };

const sum = (a: number[]) => a.reduce((s, x) => s + x, 0);

/**
 * Semana en curso hasta hoy frente a los mismos días de la anterior (comparación justa).
 * El lunes se repasa la semana recién cerrada, entera.
 */
export function weeklyReview(d: ReviewData, today: Date) {
  const monday = startOfWeek(today);
  const closed = dayKey(today) === dayKey(monday);
  const start = closed ? addDays(monday, -7) : monday;
  const days = closed ? 7 : ((today.getDay() + 6) % 7) + 1;
  const keys = (from: Date) => Array.from({ length: 7 }, (_, i) => dayKey(addDays(from, i)));
  const cur = keys(start);
  const prev = keys(addDays(start, -7));

  const stat = (value: (k: string) => number, total: (v: number[]) => number | null = sum): Stat => {
    const daily = cur.map((k, i) => (i < days ? value(k) : 0));
    const prevDaily = prev.map(value);
    return { cur: total(daily.slice(0, days)), prev: total(prevDaily.slice(0, days)), daily, prevDaily };
  };
  const average = (v: number[]) => { const x = v.filter((n) => n > 0); return x.length ? sum(x) / x.length : null; };
  const on = (k: string) => d.sessions.filter((s) => s.date === k);

  // Capital: cambio entre la última foto anterior a la semana y la última de esos días.
  const snaps = [...d.snaps].sort((a, b) => a.date.localeCompare(b.date));
  const lastUpTo = (k: string) => snaps.filter((s) => s.date <= k).at(-1)?.total;
  const change = (from: string) => {
    const a = lastUpTo(dayKey(addDays(fromKey(from), -1)));
    const b = lastUpTo(dayKey(addDays(fromKey(from), days - 1)));
    return a === undefined || b === undefined ? null : Math.round((b - a) * 100) / 100;
  };

  const watch = new Map((d.health ?? []).map((h) => [h.date, h]));

  return {
    start: cur[0],
    health: watch.size ? {
      sleep: stat((k) => watch.get(k)?.sleep?.hours ?? 0, average),
      intensity: stat((k) => watch.get(k)?.intensityMin ?? 0),
      steps: stat((k) => watch.get(k)?.steps ?? 0, average),
    } : null,
    end: cur[days - 1],
    closed,
    /** Último domingo (hoy incluido): el día en que Claude escribe el plan de la semana. */
    planDay: dayKey(addDays(today, -today.getDay())),
    workouts: stat((k) => on(k).length),
    minutes: stat((k) => sum(on(k).map((s) => s.minutes))),
    reading: stat((k) => d.reading[k] ?? 0),
    focus: stat((k) => d.focus[k] ?? 0),
    mood: stat((k) => d.moods[k]?.m ?? 0, average),
    capital: { cur: change(cur[0]), prev: change(prev[0]), daily: [], prevDaily: [] } as Stat,
  };
}
