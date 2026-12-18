import { test } from 'node:test';
import assert from 'node:assert/strict';
import { investmentSummary, valueOf, yearlyInterest } from './money.ts';

const acc = (p: object) => ({ id: 'x', name: 'x', type: 'banco', balance: 0, ...p }) as never;

test('valueOf usa unidades × precio si hay unidades', () => {
  assert.equal(valueOf(acc({ balance: 5 })), 5);
  assert.ok(Math.abs(valueOf(acc({ units: 0.5, price: 100 })) - 50) < 1e-9);
});

test('investmentSummary ignora cuentas sin coste', () => {
  const s = investmentSummary([acc({ balance: 110, invested: 100 }), acc({ balance: 9999 })]);
  assert.deepEqual([s.invested, s.value, s.gain], [100, 110, 10]);
  assert.ok(Math.abs(s.pct - 10) < 1e-9);
  assert.equal(investmentSummary([]).pct, 0);
});

test('yearlyInterest', () => {
  assert.ok(Math.abs(yearlyInterest(acc({ balance: 1000, rate: 2.5 })) - 25) < 1e-9);
  assert.equal(yearlyInterest(acc({ balance: 1000 })), 0);
});
