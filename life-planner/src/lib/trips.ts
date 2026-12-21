import { addDays, dayKey, fromKey } from './dates.ts';

/** Una propuesta de destino para comparar (precios por persona, en €). */
export type TripOption = {
  id: string; name: string; start: string; end: string;
  p4: number; p6?: number; score?: number; tag?: string; // p4/p6: viajando 4 o 6; score: sobre 35
  summary: string; pros: string[]; cons: string[]; pdf?: string;
};

export type Trip = {
  id: string; destination: string; start: string; end: string; // AAAA-MM-DD
  flights?: string; lodging?: string; budget?: number; notes?: string;
  itinerary: Record<string, string>;                // día → plan
  checklist: { id: string; text: string; done: boolean }[];
  tbd?: boolean;                                    // fechas aún sin decidir: no se muestran ni cuentan atrás
  options?: TripOption[]; chosen?: string;          // propuestas a comparar y la elegida
  links?: { label: string; url: string }[];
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

/** Primer día y último día entre todas las propuestas; null si no hay. */
export function optionsSpan(t: Trip): [string, string] | null {
  const o = t.options ?? [];
  return o.length ? [o.map((x) => x.start).sort()[0], o.map((x) => x.end).sort().at(-1)!] : null;
}
