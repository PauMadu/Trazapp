import { usePersisted } from './store';
import { sampleHabits } from '../data/sample';

export type Settings = {
  name: string;
  waterGoal: number;  // ml
  stepsGoal: number;
  booksGoal: number;
  readingYear: number; // año del reto de lectura
  habits: string[];
  city: string;
  lat: number;
  lon: number;
  manualWeather: { on: boolean; temp: number; code: number };
};

export const defaultSettings: Settings = {
  name: 'Pau',
  waterGoal: 2500,
  stepsGoal: 10000,
  booksGoal: 12,
  readingYear: 2027,
  habits: sampleHabits,
  city: 'Castelló',
  lat: 39.986,
  lon: -0.051,
  manualWeather: { on: false, temp: 18, code: 1 },
};

export function useSettings() {
  const [stored, set] = usePersisted<Settings>('settings', defaultSettings);
  return [{ ...defaultSettings, ...stored }, set] as const; // campos nuevos no rompen ajustes ya guardados
}

export type DayLog = { water: number; steps: number; habits: string[] };
export const emptyDay: DayLog = { water: 0, steps: 0, habits: [] };
export const useDayLogs = () => usePersisted<Record<string, DayLog>>('day-logs', {});
