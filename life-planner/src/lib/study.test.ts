import test from 'node:test';
import assert from 'node:assert/strict';
import { colorOfTitle, daysTo, fmtDur, levelOf, loadByDay, splitTitle, studyActive, subjectsOf, tally } from './study.ts';

const ev = (id: string, title: string, s: string, e: string) => ({ id, title, start: `2026-12-28T${s}:00`, end: `2026-12-28T${e}:00` });

test('subjectsOf reconoce el prefijo y los bloques compartidos', () => {
  assert.deepEqual(subjectsOf('HCI · Teoría T1-2'), ['HCI']);
  assert.deepEqual(subjectsOf('AA y BigData · Cierre').sort(), ['AA', 'BigData']);
  assert.deepEqual(subjectsOf('RI · Problemas'), ['RI']);
  assert.deepEqual(subjectsOf('Solucionar Revolut'), []);
  assert.deepEqual(subjectsOf('Revolut · Solucionar'), []); // «ri» dentro de otra palabra no cuenta
});

test('splitTitle y colores', () => {
  assert.deepEqual(splitTitle('HCI · Test parcial (T1-4)'), { head: 'HCI', topic: 'Test parcial (T1-4)' });
  assert.equal(colorOfTitle('Paseo · desconexión'), 'var(--s-rest)');
  assert.equal(colorOfTitle('Dientes'), undefined);
});

test('tally reparte los bloques compartidos y cuenta solo los hechos', () => {
  const evs = [ev('a', 'HCI · Teoría', '09:00', '10:45'), ev('b', 'AA y BigData · Cierre', '17:00', '19:00'), ev('c', 'Paseo · desconexión', '21:00', '22:00')];
  const t = tally(evs, { a: true });
  assert.equal(t.HCI.planned, 105);
  assert.equal(t.HCI.done, 105);
  assert.equal(t.AA.planned, 60);
  assert.equal(t.BigData.done, 0);
});

test('loadByDay suma solo estudio y levelOf clasifica', () => {
  const evs = [ev('a', 'HCI · Teoría', '09:00', '12:00'), ev('b', 'RI · Problemas', '16:00', '17:30'), ev('c', 'Paseo · desconexión', '21:00', '22:00')];
  assert.equal(loadByDay(evs)['2026-12-28'], 4.5);
  assert.equal(levelOf(4.5), 'ligero');
  assert.equal(levelOf(5), 'intenso');
  assert.equal(levelOf(7.25), 'muy cargado');
});

test('fmtDur, daysTo y studyActive', () => {
  assert.equal(fmtDur(105), '1 h 45 min');
  assert.equal(fmtDur(120), '2 h');
  assert.equal(fmtDur(40), '40 min');
  assert.equal(daysTo('2027-01-03', new Date(2026, 11, 28, 15)), 6);
  assert.equal(studyActive(new Date(2027, 0, 20, 23)), true);
  assert.equal(studyActive(new Date(2027, 0, 21, 8)), false);
});
