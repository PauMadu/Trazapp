import assert from 'node:assert/strict';
import { test } from 'node:test';
import { withWatch } from './garmin.ts';
import { recovery } from './recovery.ts';
import { isRecord, lastTime, muscleLoad, nextTarget, progress, weightKey, withWeights, type Exercise } from './strength.ts';

const squat: Exercise = { key: 'SQUAT/A', name: 'A', m: ['Piernas'], s: ['Core'], sets: [[5, 80], [5, null], [5, 80], [5, 80]] };
const act = { id: '1', name: 'Fuerza', type: 'strength_training', date: '2027-01-04', km: 0, minutes: 45, exercises: [squat] };

test('series: músculos, carga y descanso', () => {
  assert.deepEqual(muscleLoad([squat]), { muscles: ['Piernas', 'Core'], load: { Piernas: 1, Core: 0.5 } });
  const [s] = withWatch([], { activities: [act] });
  assert.deepEqual(s.muscles, ['Piernas', 'Core']);
  assert.equal(recovery('Piernas', [s], '2027-01-04')?.total, 3);
});

test('una sesión tuya del mismo día recibe las series y conserva tus músculos', () => {
  const mine = { id: 'x', date: '2027-01-04', minutes: 40, type: 'Fuerza', muscles: ['Glúteos'] };
  const all = withWatch([mine], { activities: [act] });
  assert.equal(all.length, 1);
  assert.deepEqual([all[0].muscles, all[0].garminId], [['Glúteos'], '1']);
});

test('peso a mano y progresión', () => {
  const [a] = withWeights([act], { [weightKey('1', 'SQUAT/A', 1)]: 90 });
  assert.deepEqual(progress([a], 'SQUAT/A'), [{ date: '2027-01-04', top: 90, orm: 105, volume: 1650 }]);
});

test('última vez, récord y objetivo', () => {
  const day = (date: string, sets: [number, number | null][]) => ({ date, exercises: [{ ...squat, sets }] });
  const past = [day('2027-01-04', [[10, 80], [10, 80]]), day('2027-01-11', [[9, 85], [8, 85]])];
  assert.deepEqual(lastTime(past, 'SQUAT/A', '2027-01-11'), [[10, 80], [10, 80]]);
  assert.equal(isRecord(past, 'SQUAT/A', '2027-01-11'), true);
  assert.equal(isRecord(past, 'SQUAT/A', '2027-01-04'), false);
  assert.deepEqual(nextTarget(past, 'SQUAT/A'), { kg: 85, reps: 9 });
  assert.deepEqual(nextTarget(past.slice(0, 1), 'SQUAT/A'), { kg: 82.5, reps: 8 });
  assert.equal(nextTarget([], 'SQUAT/A'), null);
});
