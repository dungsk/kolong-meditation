// npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../js/core.js';

test('breath follows the pattern and loops', () => {
  const box = C.PATTERNS.box.steps;
  assert.deepEqual(C.breathAt(box, 0), { label: '들이쉬고', left: 4, size: 0 });
  assert.deepEqual(C.breathAt(box, 2), { label: '들이쉬고', left: 2, size: 0.5 });
  assert.deepEqual(C.breathAt(box, 5), { label: '멈추고', left: 3, size: 1 });   // holding full
  assert.deepEqual(C.breathAt(box, 10), { label: '내쉬고', left: 2, size: 0.5 });
  assert.deepEqual(C.breathAt(box, 13), { label: '멈추고', left: 3, size: 0 });  // holding empty
  assert.deepEqual(C.breathAt(box, 16), C.breathAt(box, 0));
  const calm = C.PATTERNS.calm.steps;
  assert.equal(C.breathAt(calm, 7).label, '내쉬고');
  assert.equal(C.breathAt(calm, 7).size, 0.5);
});

test('clock', () => {
  assert.equal(C.clock(300), '5:00');
  assert.equal(C.clock(59.2), '1:00');
  assert.equal(C.clock(-3), '0:00');
});

test('bones: 5 a minute, 100 a day at most', () => {
  assert.equal(C.boneGain(0, 300), 25);
  assert.equal(C.boneGain(0, 59), 0);
  assert.equal(C.boneGain(30, 40), 5);       // partial minutes add up across sittings
  assert.equal(C.boneGain(15 * 60, 10 * 60), 25); // 75 already, capped at 100
  assert.equal(C.boneGain(20 * 60, 600), 0);
});

test('stats: today, this week, total, streak', () => {
  const s = [
    { date: '2026-12-04', sec: 300 }, { date: '2026-12-04', sec: 90 },
    { date: '2026-12-03', sec: 600 }, { date: '2026-11-29', sec: 600 },
  ];
  assert.deepEqual(C.stats(s, '2026-12-04'), { today: 6, week: 16, total: 26, n: 2, doneToday: true });
});
