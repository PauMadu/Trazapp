import type { GymSession } from '../data/sample';
import { withWatch, type GarminData } from './garmin';
import { usePersisted } from './store';
import { corrected, muscleLoad, type Edits, type Exercise, type Weights } from './strength';

/** Los entrenos de toda la app: los apuntados a mano más los del reloj. */
export function useWorkouts() {
  const [manual, setManual] = usePersisted<GymSession[]>('gym', []);
  const [hidden, setHidden] = usePersisted<string[]>('gym-hidden', []);
  const [watch] = usePersisted<GarminData>('garmin', {});
  const [weights, setWeights] = usePersisted<Weights>('gym-kg', {}); // kilos apuntados antes de existir 'gym-edit'
  const [edits, setEdits] = usePersisted<Edits>('gym-edit', {});
  return {
    sessions: withWatch(manual, corrected(watch, weights, edits), hidden),
    edited: (activityId: string) => activityId in edits || Object.keys(weights).some((k) => k.startsWith(`${activityId}|`)),
    /** Guarda las series corregidas de una actividad; null = volver a lo que diga el reloj. */
    setExercises: (activityId: string, exercises: Exercise[] | null) => {
      // Entrenos importados a mano (Strava): sus series viven en la propia sesión.
      if (manual.some((x) => x.id === activityId)) {
        setManual(manual.map((x) => (x.id === activityId ? { ...x, exercises: exercises ?? [], ...(exercises ? muscleLoad(exercises) : {}) } : x)));
        return;
      }
      const next = { ...edits };
      if (exercises) next[activityId] = exercises;
      else {
        delete next[activityId];
        setWeights(Object.fromEntries(Object.entries(weights).filter(([k]) => !k.startsWith(`${activityId}|`))));
      }
      setEdits(next);
    },
    /** Guarda una sesión nueva o editada; editar una del reloj la convierte en tuya. */
    save: (s: GymSession) => setManual(manual.some((x) => x.id === s.id) ? manual.map((x) => (x.id === s.id ? s : x)) : [...manual, s]),
    remove: (id: string) => {
      setManual(manual.filter((x) => x.id !== id));
      if (id.startsWith('g-')) setHidden([...hidden, id]);
    },
  };
}
