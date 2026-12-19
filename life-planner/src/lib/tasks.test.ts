import test from 'node:test';
import assert from 'node:assert/strict';
import { moveTask, parseTasks, toMarkdown, type Task } from './tasks.ts';

let n = 0;
const id = () => `t${++n}`;

test('parseTasks quita viñetas y casillas, y detecta las hechas', () => {
  const r = parseTasks('• Comprar pan\n- [x] Llamar al banco\n☐ Estudiar\n1. Gym\n\n  ☑ Pagar luz', 'hoy', id);
  assert.deepEqual(r.map((t) => [t.text, t.done]), [['Comprar pan', false], ['Llamar al banco', true], ['Estudiar', false], ['Gym', false], ['Pagar luz', true]]);
  assert.ok(r.every((t) => t.group === 'hoy'));
});

test('exportar e importar es un viaje de ida y vuelta (notas incluidas fuera de las tareas)', () => {
  const tasks: Task[] = [
    { id: 'a', text: 'Uno', done: false, group: 'hoy' },
    { id: 'b', text: 'Dos', done: true, group: 'pendiente' },
  ];
  const md = toMarkdown(tasks, 'Mis notas\n- [ ] no soy tarea');
  const back = parseTasks(md, 'semana', id);
  assert.deepEqual(back.map((t) => [t.text, t.done, t.group]), [['Uno', false, 'hoy'], ['Dos', true, 'pendiente']]);
});

test('moveTask intercambia solo con tareas del mismo grupo', () => {
  const t: Task[] = [
    { id: 'a', text: '', done: false, group: 'hoy' },
    { id: 'x', text: '', done: false, group: 'semana' },
    { id: 'b', text: '', done: false, group: 'hoy' },
  ];
  assert.deepEqual(moveTask(t, 'b', -1).map((x) => x.id), ['b', 'x', 'a']);
  assert.equal(moveTask(t, 'a', -1), t);
});

test('parseTasks no recorta decimales ni pierde líneas con #', () => {
  const r = parseTasks('- 1.5 L de leche\n#compras\n2.000 € alquiler', 'hoy', id);
  assert.deepEqual(r.map((t) => t.text), ['1.5 L de leche', '#compras', '2.000 € alquiler']);
});

test('parseTasks: encabezados de Samsung Notes por secciones', () => {
  const r = parseTasks('## Hoy\n- Revisar presupuesto\n## Esta semana\n- Confirmar hotel', 'pendiente', id);
  assert.deepEqual(r.map((t) => [t.text, t.group]), [['Revisar presupuesto', 'hoy'], ['Confirmar hotel', 'semana']]);
});
