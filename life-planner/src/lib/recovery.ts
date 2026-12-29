import { addDays, dayKey, fromKey } from './dates.ts';
import { musclesOf } from './muscles.ts';

/**
 * Días hasta volver a cargar un músculo tras una sesión de fuerza. Estimación: la evidencia respalda 48–72 h para el mismo
 * músculo (más si se entrena al fallo o con multiarticulares pesados), pero no hay tablas fiables por músculo.
 * Músculos pequeños, extremo bajo; piernas, extremo alto. Se cuenta desde el día de la sesión.
 */
export const REST_DAYS: Record<string, number> = { Pecho: 2, Espalda: 2, Hombros: 2, Bíceps: 1, Tríceps: 1, Core: 1, Glúteos: 2, Piernas: 3 };

/** Cuánto fatiga cada tipo de sesión frente a una de fuerza (1). Los deportes, la mitad; la movilidad no pide descanso. */
export const LOAD: Record<string, number> = { Fuerza: 1, 'Fuerza + cardio': 1, Running: 0.5, Pádel: 0.5, Ciclismo: 0.5, Movilidad: 0 };

type Sess = { date: string; type: string; muscles: string[]; load?: Record<string, number> };

/** Estado de recuperación de un músculo: null si nunca se ha trabajado; `left` = días de descanso que quedan (≤ 0: listo). */
export function recovery(m: string, sessions: Sess[], today = dayKey()): { ready: string; left: number; total: number } | null {
  let best: { ready: string; total: number } | null = null;
  for (const s of sessions) {
    if (s.date > today || !musclesOf(s).includes(m)) continue;
    const total = Math.ceil((REST_DAYS[m] ?? 2) * (LOAD[s.type] ?? 0.5) * (s.load?.[m] ?? 1));
    const ready = dayKey(addDays(fromKey(s.date), total));
    if (!best || ready > best.ready) best = { ready, total };
  }
  return best && { ...best, left: Math.round((fromKey(best.ready).getTime() - fromKey(today).getTime()) / 86_400_000) };
}
