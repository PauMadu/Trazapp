import test from 'node:test';
import assert from 'node:assert/strict';
import { average, garminLines, lastNight, latest, series, warning, type GarminData } from './garmin.ts';

const now = new Date(2027, 0, 10, 12);
const data: GarminData = {
  updatedAt: now.toISOString(),
  days: [
    { date: '2027-01-08', restingHr: 52, steps: 1000 },
    { date: '2027-01-10', steps: 3000, sleep: { hours: 7.5, score: 80, deep: 1, light: 4, rem: 2, awake: 0.5 } },
  ],
};

test('datos del reloj: último dato, huecos, medias y avisos', () => {
  assert.equal(latest(data, 'restingHr')?.restingHr, 52);
  assert.deepEqual(series(data, 'steps', 3, now).map((p) => p.v), [1000, null, 3000]);
  assert.equal(average(data, 'steps', now), 2000);
  assert.equal(average(data, 'hrv', now), null);
  assert.equal(lastNight(data, now)?.hours, 7.5);
  assert.equal(warning(data, now), '');
  assert.match(warning({ updatedAt: '2027-01-08T00:00:00Z' }, now), /Hace más/);
  assert.match(warning({ error: 'x' }, now), /falló: x/);
  assert.match(garminLines(data, now).join('\n'), /sueño 7.5 h \(nota 80\), 3000 pasos/);
  assert.match(garminLines(null)[0], /sin datos/);
});
