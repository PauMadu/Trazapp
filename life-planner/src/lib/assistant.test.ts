import test from 'node:test';
import assert from 'node:assert/strict';
import { chunkPages, guessSubject, search, subjectsIn } from './apuntes.ts';
import { buildPrompt, needs, panelSummary, type Panel } from './assistant.ts';

test('trocea por páginas sin perder el final', () => {
  const c = chunkPages('AA - Tema 3.pdf', 'AA', ['', 'x'.repeat(2500)], 1000, 100);
  assert.deepEqual(c.map((x) => [x.page, x.text.length]), [[2, 1000], [2, 1000], [2, 700]]);
});

test('encuentra el fragmento por tema, asignatura y sin tildes', () => {
  const chunks = [
    ...chunkPages('AA - Tema 3.pdf', 'AA', ['La regresión logística clasifica; la regresión lineal predice valores.']),
    ...chunkPages('AA - Tema 1.pdf', 'AA', ['Introducción al aprendizaje supervisado.']),
    ...chunkPages('BigData - Tema 3.pdf', 'BigData', ['Kafka particiona los topics; la regresion no aparece aquí.']),
  ];
  const hits = search(chunks, 'En AA, explícame la regresion logistica del tema 3');
  assert.equal(hits[0].doc, 'AA - Tema 3.pdf');
  assert.ok(hits.every((h) => h.subject === 'AA'));
  assert.deepEqual(search(chunks, 'zzzz'), []);
  assert.equal(guessSubject('T2_Big_Data.pdf'), 'BigData');
  assert.equal(guessSubject('Resumen.pdf'), '');
  assert.deepEqual(subjectsIn('la comida de Maria'), []);
});

test('en auto solo envía lo necesario', () => {
  assert.deepEqual(needs('auto', '¿Qué tareas tengo para hoy?'), { panel: true, notes: false });
  assert.deepEqual(needs('auto', 'Explícame la entropía'), { panel: false, notes: true });
  assert.deepEqual(needs('auto', 'hola'), { panel: true, notes: true });
});

test('el resumen da totales de capital, nunca cuentas', () => {
  const empty: Panel = { tasks: [], events: null, projects: [], trips: [], gym: [], days: {}, accounts: [], snaps: [], jars: [], exams: {}, books: [], reading: {}, goals: [], dates: [] };
  const s = panelSummary({ ...empty, accounts: [{ id: '1', name: 'Banco Secreto', type: 'banco', balance: 1000 }] }, new Date(2026, 11, 22, 10));
  assert.match(s, /Total: 1000 €/);
  assert.doesNotMatch(s, /Secreto/);
  assert.match(s, /Reloj Garmin: sin datos/);
  assert.match(buildPrompt('q', null, []), /no se ha encontrado nada/);
});
