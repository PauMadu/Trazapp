import type { GymSession } from '../data/sample';
import { withWatch, type GarminData } from './garmin';
import { usePersisted } from './store';
import { withWeights, type Weights } from './strength';

/** Los entrenos de toda la app: los apuntados a mano más los del reloj. */
export function useWorkouts() {
  const [manual, setManual] = usePersisted<GymSession[]>('gym', []);
  const [hidden, setHidden] = usePersisted<string[]>('gym-hidden', []);
  const [watch] = usePersisted<GarminData>('garmin', {});
  const [weights, setWeights] = usePersisted<Weights>('gym-kg', {});
  return {
    sessions: withWatch(manual, { ...watch, activities: withWeights(watch.activities ?? [], weights) }, hidden),
    /** Pesos puestos a mano (null = el que diga el reloj). Varios a la vez, para no pisarse. */
    setKg: (changes: Record<string, number | null>) => {
      const next = { ...weights };
      for (const [key, kg] of Object.entries(changes)) if (kg === null) delete next[key]; else next[key] = kg;
      setWeights(next);
    },
    /** Guarda una sesión nueva o editada; editar una del reloj la convierte en tuya. */
    save: (s: GymSession) => setManual(manual.some((x) => x.id === s.id) ? manual.map((x) => (x.id === s.id ? s : x)) : [...manual, s]),
    remove: (id: string) => {
      setManual(manual.filter((x) => x.id !== id));
      if (id.startsWith('g-')) setHidden([...hidden, id]);
    },
  };
}
