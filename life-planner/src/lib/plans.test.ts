import test from 'node:test';
import assert from 'node:assert/strict';
import { progress, type Project } from './projects.ts';
import { daysUntil, nextTrip, optionsSpan, tripDays, type Trip } from './trips.ts';
import { musclesOf, onTypeChange } from './muscles.ts';
import { recovery } from './recovery.ts';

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

test('optionsSpan: del primer inicio al último fin de las propuestas', () => {
  const o = (start: string, end: string) => ({ id: start, name: start, start, end, p4: 1, summary: '', pros: [], cons: [] });
  assert.deepEqual(optionsSpan({ ...trip('x', '2027-03-01', '2027-03-04'), options: [o('2027-09-01', '2027-09-05'), o('2027-03-01', '2027-03-04')] }), ['2027-03-01', '2027-09-05']);
  assert.equal(optionsSpan({ ...trip('x', '2027-03-01', '2027-03-04'), options: [] }), null);
});

test('músculos: el deporte rellena solo y la fuerza no pisa lo elegido a mano', () => {
  assert.deepEqual(onTypeChange('Fuerza', 'Running', []), ['Piernas', 'Glúteos', 'Core']);
  assert.deepEqual(onTypeChange('Running', 'Fuerza', ['Piernas', 'Glúteos', 'Core']), []);   // venían del deporte: se limpian
  assert.deepEqual(onTypeChange('Running', 'Fuerza', ['Pecho']), ['Pecho']);                  // tocados a mano: se respetan
  assert.deepEqual(musclesOf({ type: 'Ciclismo', muscles: [] }), ['Piernas', 'Glúteos', 'Core']);
  assert.deepEqual(musclesOf({ type: 'Fuerza', muscles: [] }), []);
  assert.deepEqual(musclesOf({ type: 'Pádel', muscles: ['Core'] }), ['Core']);
});

test('recuperación: días de descanso por músculo y tipo de sesión', () => {
  const s = (date: string, type: string, muscles: string[]) => ({ date, type, muscles });
  assert.equal(recovery('Bíceps', [s('2026-12-21', 'Fuerza', ['Bíceps'])], '2026-12-21')?.left, 1);
  assert.equal(recovery('Bíceps', [s('2026-12-21', 'Fuerza', ['Bíceps'])], '2026-12-22')?.left, 0);
  assert.equal(recovery('Piernas', [s('2026-12-21', 'Fuerza', ['Piernas'])], '2026-12-21')?.left, 3);
  assert.equal(recovery('Piernas', [s('2026-12-21', 'Running', [])], '2026-12-21')?.left, 2);          // deporte: la mitad, redondeado arriba
  assert.equal(recovery('Core', [s('2026-12-21', 'Movilidad', [])], '2026-12-21')?.left, 0);           // la movilidad no fatiga
  assert.equal(recovery('Piernas', [s('2026-12-19', 'Fuerza', ['Piernas']), s('2026-12-21', 'Pádel', [])], '2026-12-21')?.ready, '2026-12-23'); // manda la sesión que acaba más tarde
  assert.equal(recovery('Pecho', [s('2026-12-21', 'Fuerza', ['Pecho'])], '2026-12-20'), null);          // futuras no cuentan
});
