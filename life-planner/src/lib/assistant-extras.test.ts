import test from 'node:test';
import assert from 'node:assert/strict';
import { toAction } from './actions.ts';
import type { Panel } from './assistant.ts';
import { briefing } from './briefing.ts';
import { dueFails, parseQuiz, review, type Fail } from './quiz.ts';

test('el test de la IA se valida y conserva la fuente', () => {
  const ok = { q: '¿Qué es Kafka?', options: ['a', 'b', 'c', 'd'], answer: 1, why: 'x', source: 2 };
  const got = parseQuiz('```json\n' + JSON.stringify([ok, { ...ok, answer: 7 }, { ...ok, options: ['a'] }, null]) + '\n```', 'BigData', ['uno', 'dos']);
  assert.equal(got.length, 1);
  assert.equal(got[0].source, 'dos');
  assert.deepEqual(parseQuiz('no es json', 'AA', []), []);
});

test('un fallo vuelve a 1, 3 y 7 días y luego se da por aprendido', () => {
  const q = { q: 'p', options: ['a', 'b', 'c', 'd'], answer: 0, why: '', subject: 'AA', source: '' };
  const day = new Date('2027-01-01T10:00');
  assert.deepEqual(review([], q, true, day), []);
  let f: Fail[] = review([], q, false, day);
  assert.equal(f[0].due, '2027-01-02');
  assert.equal(dueFails(f, day).length, 0);
  f = review(f, q, true, day); assert.equal(f[0].due, '2027-01-04');
  f = review(f, q, true, day); assert.equal(f[0].due, '2027-01-08');
  assert.deepEqual(review(f, q, true, day), []);
  assert.equal(review(f, q, false, day)[0].step, 0);
});

test('solo se aceptan acciones completas', () => {
  assert.deepEqual(toAction('add_task', { text: ' Entregar IoT ', group: 'otro' }), { kind: 'task', text: 'Entregar IoT', group: 'pendiente' });
  assert.equal(toAction('add_task', { text: '' }), null);
  assert.equal(toAction('add_event', { title: 'x', date: 'viernes', start: '10:00' }), null);
  assert.equal(toAction('delete_all', {}), null);
  const e = toAction('add_event', { title: 'Tutoría', date: '2027-01-08', start: '10:00', end: '09:00' });
  assert.ok(e?.kind === 'event' && Date.parse(e.end) - Date.parse(e.start) === 3_600_000);
});

test('el resumen dice lo que queda hoy y el próximo examen', () => {
  const now = new Date('2027-01-09T12:00');
  const p = {
    tasks: [{ id: '1', text: 'Entregar IoT', done: false, group: 'hoy' }, { id: '2', text: 'Otra', done: false, group: 'pendiente' }],
    events: [{ title: 'Pasado', start: '2027-01-09T08:00', end: '2027-01-09T09:00' }, { title: 'Pádel', start: '2027-01-09T16:00', end: '2027-01-09T17:00' }],
    exams: { AA: '2027-01-11' },
  } as unknown as Panel;
  const t = briefing(p, 'Pau', null, now);
  assert.match(t, /Te queda 1 evento: a las 16:00, Pádel/);
  assert.match(t, /Para hoy: Entregar IoT\./);
  assert.match(t, /Faltan 2 días para el examen de AA/);
  assert.doesNotMatch(t, /Pasado|Otra/);
});
