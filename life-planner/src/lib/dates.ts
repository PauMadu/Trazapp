// Utilidades de fecha sin dependencias. Las claves de día son 'YYYY-MM-DD' en hora local.

export const DAY_MS = 86_400_000;

export function dayKey(d: Date = new Date()): string {
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}

export function fromKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function addDays(d: Date, n: number): Date {
  const r = new Date(d);
  r.setDate(r.getDate() + n);
  return r;
}

/** Lunes 00:00 de la semana de `d`. */
export function startOfWeek(d: Date): Date {
  const r = new Date(d.getFullYear(), d.getMonth(), d.getDate());
  return addDays(r, -((r.getDay() + 6) % 7));
}

/** Días que faltan hasta la próxima vez que se cumpla `mmdd` ('MM-DD'). 0 = hoy. */
export function daysUntilYearly(mmdd: string, now: Date = new Date()): number {
  const [m, d] = mmdd.split('-').map(Number);
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  let next = new Date(now.getFullYear(), m - 1, d);
  if (next < today) next = new Date(now.getFullYear() + 1, m - 1, d);
  return Math.round((next.getTime() - today.getTime()) / DAY_MS);
}

/** Semanas consecutivas (hasta la actual, o la anterior si esta aún está vacía) con al menos una fecha. */
export function streakWeeks(dates: string[], now: Date = new Date()): number {
  const weeks = new Set(dates.map((k) => dayKey(startOfWeek(fromKey(k)))));
  let w = startOfWeek(now);
  if (!weeks.has(dayKey(w))) w = addDays(w, -7);
  let n = 0;
  while (weeks.has(dayKey(w))) {
    n++;
    w = addDays(w, -7);
  }
  return n;
}

/** Ajusta minutos a la rejilla `step` y los limita a [min, max]. */
export function snapMinutes(min: number, step: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, Math.round(min / step) * step));
}

export const fmtTime = (d: Date) => d.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
export const fmtEuro = (n: number) =>
  n.toLocaleString('es-ES', { style: 'currency', currency: 'EUR', maximumFractionDigits: n % 1 ? 2 : 0 });
