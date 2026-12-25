import type { GymSession } from '../data/sample';
import { withWatch, type GarminData } from './garmin';
import { usePersisted } from './store';

/** Los entrenos de toda la app: los apuntados a mano más los del reloj. */
export function useWorkouts() {
  const [manual, setManual] = usePersisted<GymSession[]>('gym', []);
  const [hidden, setHidden] = usePersisted<string[]>('gym-hidden', []);
  const [watch] = usePersisted<GarminData>('garmin', {});
  return {
    sessions: withWatch(manual, watch, hidden),
    /** Guarda una sesión nueva o editada; editar una del reloj la convierte en tuya. */
    save: (s: GymSession) => setManual(manual.some((x) => x.id === s.id) ? manual.map((x) => (x.id === s.id ? s : x)) : [...manual, s]),
    remove: (id: string) => {
      setManual(manual.filter((x) => x.id !== id));
      if (id.startsWith('g-')) setHidden([...hidden, id]);
    },
  };
}
