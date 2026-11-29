import type { TimeEntry } from '../types/database';

const LOCALE = 'es-ES';
const ms = (iso: string) => new Date(iso).getTime();

// --- Cálculo de jornada ---------------------------------------------------------

export function breakMs(entry: TimeEntry, now: number): number {
  return entry.time_breaks.reduce(
    (acc, b) => acc + Math.max(0, (b.ended_at ? ms(b.ended_at) : now) - ms(b.started_at)),
    0,
  );
}

export function workedMs(entry: TimeEntry, now: number): number {
  const end = entry.clock_out ? ms(entry.clock_out) : now;
  return Math.max(0, end - ms(entry.clock_in) - breakMs(entry, now));
}

export const openBreak = (entry: TimeEntry) => entry.time_breaks.find((b) => !b.ended_at) ?? null;

// --- Fechas ----------------------------------------------------------------------

export function startOfWeek(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); // lunes
  return x;
}

export const isSameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/** 'YYYY-MM-DD' → Date local (sin desfase de zona horaria). */
export function parseLocalDate(ymd: string): Date {
  const [y, m, d] = ymd.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function toLocalYMD(d: Date): string {
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

// --- Formato -----------------------------------------------------------------------

export const formatClock = (d: Date) =>
  d.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', second: '2-digit' });

export const formatTime = (iso: string) =>
  new Date(iso).toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' });

export function formatLongDate(d: Date): string {
  const s = d.toLocaleDateString(LOCALE, { weekday: 'long', day: 'numeric', month: 'long' });
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export function formatShortDay(d: Date): string {
  const s = d.toLocaleDateString(LOCALE, { weekday: 'short', day: 'numeric', month: 'short' });
  return s.charAt(0).toUpperCase() + s.slice(1).replace(/\./g, '');
}

/** Compacto para cifras grandes: "3:12 h". */
export function formatHM(totalMs: number): string {
  const totalMin = Math.floor(Math.max(0, totalMs) / 60000);
  return `${Math.floor(totalMin / 60)}:${String(totalMin % 60).padStart(2, '0')} h`;
}

/** "7 h 05 min" / "45 min" */
export function formatDuration(totalMs: number): string {
  const totalMin = Math.floor(Math.max(0, totalMs) / 60000);
  const h = Math.floor(totalMin / 60);
  const m = totalMin % 60;
  return h > 0 ? `${h} h ${String(m).padStart(2, '0')} min` : `${m} min`;
}

/** Fecha programada de un parte: "Hoy", "Mañana", "Ayer" o "Jue 3 dic". */
export function relativeDay(ymd: string, today = new Date()): string {
  const d = parseLocalDate(ymd);
  const t = new Date(today);
  t.setHours(0, 0, 0, 0);
  const diff = Math.round((d.getTime() - t.getTime()) / 86400000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Mañana';
  if (diff === -1) return 'Ayer';
  return formatShortDay(d);
}

export const formatQty = (n: number) =>
  n.toLocaleString(LOCALE, { maximumFractionDigits: 2 });

// --- Rangos para el panel ----------------------------------------------------------

export function startOfDay(d = new Date()): Date {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

export function addDays(d: Date, n: number): Date {
  const x = new Date(d);
  x.setDate(x.getDate() + n);
  return x;
}

export const startOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth(), 1);
export const endOfMonth = (d = new Date()) => new Date(d.getFullYear(), d.getMonth() + 1, 0);

/** 29/11/2026 */
export const formatDate = (d: Date) => d.toLocaleDateString(LOCALE, { day: '2-digit', month: '2-digit', year: 'numeric' });

export const formatMonth = (d: Date) => {
  const s = d.toLocaleDateString(LOCALE, { month: 'long', year: 'numeric' });
  return s.charAt(0).toUpperCase() + s.slice(1);
};

export const formatMoney = (n: number) =>
  n.toLocaleString(LOCALE, { style: 'currency', currency: 'EUR' });
