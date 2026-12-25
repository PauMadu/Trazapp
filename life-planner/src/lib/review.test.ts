import test from 'node:test';
import assert from 'node:assert/strict';
import { weeklyReview, type ReviewData } from './review.ts';

const data: ReviewData = {
  sessions: [{ date: '2026-12-21', minutes: 60 }, { date: '2026-12-15', minutes: 30 }, { date: '2026-12-19', minutes: 90 }],
  reading: { '2026-12-14': 15, '2026-12-22': 30 },
  focus: {},
  moods: { '2026-12-21': { m: 4 }, '2026-12-22': { m: 5 } },
  snaps: [{ date: '2026-12-13', total: 100 }, { date: '2026-12-18', total: 110 }, { date: '2026-12-22', total: 125 }],
};

test('a mitad de semana compara los mismos días de las dos semanas', () => {
  const r = weeklyReview(data, new Date(2026, 11, 22));
  assert.deepEqual([r.start, r.end, r.planDay], ['2026-12-21', '2026-12-22', '2026-12-20']);
  assert.deepEqual([r.workouts.cur, r.workouts.prev], [1, 1]);
  assert.deepEqual([r.minutes.cur, r.minutes.prev], [60, 30]); // el sábado 19 no cuenta todavía
  assert.deepEqual([r.reading.cur, r.reading.prev], [30, 15]);
  assert.deepEqual([r.mood.cur, r.mood.prev], [4.5, null]);
  assert.deepEqual([r.capital.cur, r.capital.prev], [15, 0]);
});

test('el lunes repasa la semana cerrada y el domingo apunta a su propio plan', () => {
  const lunes = weeklyReview(data, new Date(2026, 11, 21));
  assert.deepEqual([lunes.start, lunes.end, lunes.closed], ['2026-12-14', '2026-12-20', true]);
  assert.equal(lunes.minutes.cur, 120);
  assert.equal(weeklyReview(data, new Date(2026, 11, 20)).planDay, '2026-12-20');
});

test('el repaso compara el sueño, la intensidad y los pasos del reloj', () => {
  const none = { sessions: [], reading: {}, focus: {}, moods: {}, snaps: [] };
  const health = [{ date: '2026-12-14', steps: 4000 }, { date: '2026-12-21', steps: 9000, intensityMin: 30, sleep: { hours: 8 } }];
  const r = weeklyReview({ ...none, health }, new Date(2026, 11, 22));
  assert.deepEqual([r.health?.steps.cur, r.health?.steps.prev, r.health?.sleep.cur, r.health?.sleep.prev, r.health?.intensity.cur], [9000, 4000, 8, null, 30]);
  assert.equal(weeklyReview(none, new Date(2026, 11, 22)).health, null);
});
