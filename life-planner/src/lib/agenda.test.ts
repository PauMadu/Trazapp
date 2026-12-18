import { test } from 'node:test';
import assert from 'node:assert/strict';
import { layoutLanes } from './agenda.ts';

test('eventos sin solape ocupan un carril', () => {
  const r = layoutLanes([{ id: 'a', start: 60, end: 120 }, { id: 'b', start: 120, end: 180 }]);
  assert.deepEqual(r.get('a'), { lane: 0, lanes: 1 });
  assert.deepEqual(r.get('b'), { lane: 0, lanes: 1 });
});

test('solapes se reparten y reutilizan carriles', () => {
  const r = layoutLanes([
    { id: 'a', start: 60, end: 180 },
    { id: 'b', start: 90, end: 120 },
    { id: 'c', start: 130, end: 150 },
    { id: 'd', start: 300, end: 360 },
  ]);
  assert.deepEqual(r.get('a'), { lane: 0, lanes: 2 });
  assert.deepEqual(r.get('b'), { lane: 1, lanes: 2 });
  assert.deepEqual(r.get('c'), { lane: 1, lanes: 2 });
  assert.deepEqual(r.get('d'), { lane: 0, lanes: 1 });
});
