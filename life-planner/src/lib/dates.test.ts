import { test } from 'node:test';
import assert from 'node:assert/strict';
import { dayKey, startOfWeek, daysUntilYearly, streakWeeks, snapMinutes, fromKey } from './dates.ts';

test('startOfWeek devuelve el lunes', () => {
  assert.equal(dayKey(startOfWeek(new Date(2026, 11, 20))), '2026-12-14'); // domingo
  assert.equal(dayKey(startOfWeek(new Date(2026, 11, 14))), '2026-12-14'); // lunes
});

test('daysUntilYearly cruza de año', () => {
  const now = new Date(2026, 11, 18, 15);
  assert.equal(daysUntilYearly('12-18', now), 0);
  assert.equal(daysUntilYearly('12-25', now), 7);
  assert.equal(daysUntilYearly('01-01', now), 14);
});

test('streakWeeks cuenta semanas seguidas y tolera la semana actual vacía', () => {
  const now = new Date(2026, 11, 18);
  assert.equal(streakWeeks(['2026-12-16', '2026-12-08', '2026-12-01'], now), 3);
  assert.equal(streakWeeks(['2026-12-08', '2026-12-01'], now), 2);
  assert.equal(streakWeeks(['2026-12-01'], now), 0);
});

test('snapMinutes redondea y limita', () => {
  assert.equal(snapMinutes(127, 15, 0, 1440), 120);
  assert.equal(snapMinutes(-30, 15, 0, 1440), 0);
  assert.equal(snapMinutes(1500, 15, 0, 1425), 1425);
});

test('fromKey es inverso de dayKey', () => {
  assert.equal(dayKey(fromKey('2026-03-05')), '2026-03-05');
});
