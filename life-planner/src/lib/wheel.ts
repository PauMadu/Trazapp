// Ruleta ponderada: cada porción mide según su peso y la flecha está arriba (0°), girando en sentido horario.

/** Ángulos [inicio, fin) de cada porción en grados. */
export function slices(weights: number[]): [number, number][] {
  const total = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return weights.map((w) => {
    const s = acc;
    acc += (w / total) * 360;
    return [s, acc];
  });
}

/** Índice elegido al azar según los pesos. `r` en [0, 1). */
export function pick(weights: number[], r: number): number {
  const total = weights.reduce((a, b) => a + b, 0);
  let t = r * total;
  for (let i = 0; i < weights.length; i++) if ((t -= weights[i]) < 0) return i;
  return weights.length - 1;
}

/** Rotación final (siempre mayor que `current` + `turns` vueltas) que deja el centro de la porción `i` bajo la flecha. */
export function spinTo(current: number, slice: [number, number], turns = 5): number {
  const mid = (slice[0] + slice[1]) / 2;
  const target = (360 - mid) % 360;
  const base = current + turns * 360;
  return base + ((target - (base % 360) + 360) % 360);
}
