/** Músculos que se marcan solos al elegir estos deportes (los de fuerza se eligen a mano). Grupos principales, no todos los implicados. */
export const PRESET: Record<string, string[]> = {
  Running: ['Piernas', 'Glúteos', 'Core'],
  Pádel: ['Piernas', 'Glúteos', 'Core', 'Hombros'],
  Ciclismo: ['Piernas', 'Glúteos', 'Core'],
  Movilidad: ['Espalda', 'Hombros', 'Glúteos', 'Core'],
};

/** Los músculos de una sesión; si no se anotó ninguno, los del deporte (así también cuentan las sesiones antiguas). */
export const musclesOf = (s: { type: string; muscles: string[] }) => (s.muscles.length ? s.muscles : PRESET[s.type] ?? []);

/** Músculos del formulario al cambiar de tipo: los del deporte nuevo, y si venían del anterior sin tocar, se limpian. */
export function onTypeChange(prev: string, next: string, current: string[]): string[] {
  if (PRESET[next]) return PRESET[next];
  const p = PRESET[prev];
  return p && p.length === current.length && p.every((m) => current.includes(m)) ? [] : current;
}
