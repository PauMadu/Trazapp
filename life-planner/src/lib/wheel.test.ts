import { test } from 'node:test';
import assert from 'node:assert/strict';
import { pick, slices, spinTo } from './wheel.ts';

test('slices reparte 360° según pesos', () => {
  assert.deepEqual(slices([1, 1, 2]), [[0, 90], [90, 180], [180, 360]]);
});

test('pick respeta los pesos', () => {
  assert.equal(pick([1, 1, 2], 0), 0);
  assert.equal(pick([1, 1, 2], 0.3), 1);
  assert.equal(pick([1, 1, 2], 0.99), 2);
});

test('spinTo deja el centro de la porción bajo la flecha', () => {
  for (const current of [0, 123, 2000]) {
    const sl: [number, number] = [90, 180];
    const r = spinTo(current, sl);
    assert.ok(r >= current + 5 * 360);
    // La porción gira r grados: su centro (135°) acaba en (135 + r) mod 360 = 0
    assert.equal((135 + r) % 360, 0);
  }
});
