import test from 'node:test';
import assert from 'node:assert/strict';
import { average, garminLines, gymType, readiness, withWatch, lastNight, latest, series, warning, type GarminData } from './garmin.ts';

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

test('las actividades del reloj entran como entrenos sin duplicar', () => {
  const watch: GarminData = { activities: [
    { id: '1', name: 'Rodaje', type: 'running', date: '2027-01-09', km: 7, minutes: 40 },
    { id: '2', name: 'Pesas', type: 'strength_training', date: '2027-01-09', km: 0, minutes: 60 },
    { id: '3', name: 'Paseo', type: 'walking', date: '2027-01-09', km: 2, minutes: 30 },
    { id: '4', name: 'Bici', type: 'road_biking', date: '2027-01-08', km: 30, minutes: 80 },
  ] };
  const manual = [{ id: 'a', date: '2027-01-09', minutes: 0, type: 'Fuerza + cardio', muscles: ['Pecho'] }];
  assert.deepEqual(withWatch(manual, watch, ['g-4']).map((s) => s.id), ['a', 'g-1']); // pesas ya apuntadas, paseo no cuenta, bici borrada
  assert.deepEqual(withWatch([{ ...manual[0], id: 'g-1' }], watch).map((s) => s.id), ['g-1', 'g-2', 'g-4']); // editada: no se repite
  assert.equal(gymType('tennis_v2'), 'Pádel');
});

test('semáforo del día frente a lo normal de cada uno', () => {
  const base = Array.from({ length: 10 }, (_, i) => ({ date: `2027-01-${String(i + 1).padStart(2, '0')}`, hrv: 60, restingHr: 50 }));
  const day = (hrv: number, restingHr: number, hours: number) => ({ days: [...base,
    { date: '2027-01-11', hrv, restingHr, sleep: { hours, score: 80, deep: 1, light: 4, rem: 2, awake: 0 } }] });
  const at = new Date(2027, 0, 11, 8);
  assert.equal(readiness(day(61, 50, 8), at)?.level, 'go');
  assert.equal(readiness(day(50, 50, 8), at)?.level, 'easy');
  assert.equal(readiness(day(50, 58, 5), at)?.level, 'rest');
  assert.equal(readiness(data, new Date(2027, 0, 11)), null); // sin datos de hoy no opina
});
