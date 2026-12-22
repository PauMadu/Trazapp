import test from 'node:test';
import assert from 'node:assert/strict';
import { applyPlans, axisTicks, investmentSummary, planPeriod, valueOf, yearlyInterest } from './money.ts';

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

test('planPeriod: el periodo cambia el día 16', () => {
  assert.equal(planPeriod(new Date(2026, 11, 15)), '2026-11');
  assert.equal(planPeriod(new Date(2026, 11, 16)), '2026-12');
  assert.equal(planPeriod(new Date(2027, 0, 3)), '2026-12');
});

test('applyPlans: aporta los meses pendientes y los resta de la cuenta', () => {
  const base = [
    { id: 'tr', name: 'TR', type: 'banco', balance: 1000, rate: 2 },
    { id: 'f', name: 'Fondo', type: 'indexados', balance: 100, invested: 90, monthly: 50, lastPlan: '2026-12' },
  ] as Parameters<typeof applyPlans>[0];
  assert.equal(applyPlans(base, new Date(2027, 0, 10)), base); // aún no es 16 de enero
  const r = applyPlans(base, new Date(2027, 1, 20)); // 16 ene y 16 feb
  assert.equal(r[1].balance, 200);
  assert.equal(r[1].invested, 190);
  assert.equal(r[0].balance, 900);
  assert.equal(r[1].lastPlan, '2027-02');
});

test('applyPlans: sin lastPlan solo marca el periodo', () => {
  const base = [{ id: 'f', name: 'F', type: 'indexados', balance: 10, monthly: 5 }] as Parameters<typeof applyPlans>[0];
  const r = applyPlans(base, new Date(2026, 11, 19));
  assert.equal(r[0].balance, 10);
  assert.equal(r[0].lastPlan, '2026-12');
});

test('axisTicks da cifras redondas que envuelven los datos, también si no cambian', () => {
  assert.deepEqual(axisTicks(10120, 10610), [10000, 10200, 10400, 10600, 10800]);
  const flat = axisTicks(500, 500);
  assert.ok(flat.length >= 2 && flat[0] <= 500 && flat.at(-1)! >= 500);
  assert.deepEqual(axisTicks(0, 0), [0, 0.5]);
});
