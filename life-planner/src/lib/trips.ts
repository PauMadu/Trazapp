import { addDays, dayKey, fromKey } from './dates.ts';

export type Trip = {
  id: string; destination: string; start: string; end: string; // AAAA-MM-DD
  flights?: string; lodging?: string; budget?: number; notes?: string;
  itinerary: Record<string, string>;                // día → plan
  checklist: { id: string; text: string; done: boolean }[];
};

export const DEFAULT_CHECKLIST = ['DNI / pasaporte', 'Reservas (vuelo y alojamiento)', 'Seguro de viaje', 'Cargador y adaptador', 'Tarjetas y algo de efectivo'];

/** Días que faltan para el inicio (0 = hoy, negativo = ya empezó). */
export const daysUntil = (start: string, today = dayKey()) => Math.round((fromKey(start).getTime() - fromKey(today).getTime()) / 86_400_000);

/** El viaje en curso o el siguiente que empieza; null si no hay ninguno por delante. */
export function nextTrip(trips: Trip[], today = dayKey()): Trip | null {
  return [...trips].filter((t) => t.end >= today).sort((a, b) => a.start.localeCompare(b.start))[0] ?? null;
}

/** Lista de días del viaje (máx. 60, por si las fechas están mal puestas). */
export function tripDays(t: Trip): string[] {
  const out: string[] = [];
  for (let d = fromKey(t.start); dayKey(d) <= t.end && out.length < 60; d = addDays(d, 1)) out.push(dayKey(d));
  return out;
}
