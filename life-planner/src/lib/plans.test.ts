import test from 'node:test';
import assert from 'node:assert/strict';
import { progress, type Project } from './projects.ts';
import { daysUntil, nextTrip, tripDays, type Trip } from './trips.ts';

test('progress: hitos hechos / total, y completado = 100 %', () => {
  const p: Project = { id: 'p', name: 'x', status: 'curso', milestones: [{ id: 'a', text: '', done: true }, { id: 'b', text: '', done: false }] };
  assert.equal(progress(p), 0.5);
  assert.equal(progress({ ...p, milestones: [] }), 0);
  assert.equal(progress({ ...p, status: 'completado' }), 1);
});

const trip = (id: string, start: string, end: string): Trip => ({ id, destination: id, start, end, itinerary: {}, checklist: [] });

test('nextTrip: el que está en curso o el siguiente; ignora los pasados', () => {
  const t = [trip('roma', '2027-03-01', '2027-03-05'), trip('pasado', '2026-01-01', '2026-01-03'), trip('ahora', '2026-12-18', '2026-12-22')];
  assert.equal(nextTrip(t, '2026-12-19')?.id, 'ahora');
  assert.equal(nextTrip(t, '2026-12-23')?.id, 'roma');
  assert.equal(nextTrip([t[1]], '2026-12-23'), null);
});

test('daysUntil y tripDays cruzan bien el cambio de hora y de mes', () => {
  assert.equal(daysUntil('2027-03-29', '2027-03-27'), 2);
  assert.deepEqual(tripDays(trip('x', '2027-03-30', '2027-04-02')), ['2027-03-30', '2027-03-31', '2027-04-01', '2027-04-02']);
});
