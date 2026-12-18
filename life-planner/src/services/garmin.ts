// Adaptador del Garmin Forerunner 165. HOY devuelve datos SIMULADOS.
// Cuando llegue el reloj, solo hay que implementar `realGarmin` y cambiar `garmin` al final del archivo:
// la interfaz no cambia y la vista Salud no se toca. Opciones en ROADMAP.md.

export type GarminData = {
  source: 'simulado' | 'garmin';
  updatedAt: string;
  sleep: { hours: number; score: number; deep: number; light: number; rem: number; awake: number };
  restingHr: { date: string; bpm: number }[]; // últimos 14 días
  bodyBattery: { now: number; high: number; low: number; series: number[] }; // 24 valores (cada hora)
  stress: number; // 0-100
  steps: number;
  activities: { id: string; name: string; date: string; km: number; minutes: number; avgHr: number }[];
};

export interface GarminAdapter {
  fetchToday(): Promise<GarminData>;
}

// Pseudoaleatorio con semilla: los datos simulados no bailan en cada recarga.
const seeded = (seed: number) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;

const mockGarmin: GarminAdapter = {
  async fetchToday() {
    const now = new Date();
    const rnd = seeded(now.getDate() + now.getMonth() * 31);
    const day = (n: number) => new Date(now.getTime() - n * 86_400_000).toISOString().slice(0, 10);
    let bb = 35;
    const series = Array.from({ length: 24 }, (_, h) => {
      bb += h < 7 ? 8 : h < 9 ? 0 : -3 - rnd() * 3;
      return Math.round(Math.max(5, Math.min(100, bb)));
    });
    return {
      source: 'simulado',
      updatedAt: now.toISOString(),
      sleep: { hours: 7.3, score: 82, deep: 1.4, light: 3.9, rem: 1.6, awake: 0.4 },
      restingHr: Array.from({ length: 14 }, (_, i) => ({ date: day(13 - i), bpm: Math.round(52 + rnd() * 6) })),
      bodyBattery: { now: series[now.getHours()], high: Math.max(...series), low: Math.min(...series), series },
      stress: Math.round(20 + rnd() * 25),
      steps: Math.round(4000 + rnd() * 7000),
      activities: [
        { id: 'r1', name: 'Rodaje suave por el Grau', date: day(1), km: 7.2, minutes: 41, avgHr: 148 },
        { id: 'r2', name: 'Series 6×800 m', date: day(3), km: 8.1, minutes: 44, avgHr: 162 },
        { id: 'r3', name: 'Ruta en bici al Desert', date: day(6), km: 54.6, minutes: 142, avgHr: 136 },
      ],
    };
  },
};

export const garmin: GarminAdapter = mockGarmin;
