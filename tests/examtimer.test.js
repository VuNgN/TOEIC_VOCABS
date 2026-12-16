const test = require('node:test');
const assert = require('node:assert');
const T = require('../examtimer.js');

test('seconds per question: Part 5 = 20, Part 6 = 35, Part 7 = 60', () => {
  assert.strictEqual(T.limit(5, 1), 20);
  assert.strictEqual(T.limit(6, 1), 35);
  assert.strictEqual(T.limit(7, 1), 60);
});
test('a whole passage gets the sum of its questions', () => {
  assert.strictEqual(T.limit(6, 4), 140);
  assert.strictEqual(T.limit(7, 5), 300);
});
test('a full test fits in 75 minutes, Part 5 + 6 in 20', () => {
  assert.ok(T.limit(5, 30) + T.limit(6, 16) <= 20 * 60);
  assert.ok(T.limit(5, 30) + T.limit(6, 16) + T.limit(7, 54) <= 75 * 60);
});
test('the clock counts down, then counts how far over you are', () => {
  assert.deepStrictEqual(T.view(20, 0), { text: '0:20', state: '' });
  assert.deepStrictEqual(T.view(20, 14900), { text: '0:06', state: '' });
  assert.deepStrictEqual(T.view(20, 15000), { text: '0:05', state: 'low' });
  assert.deepStrictEqual(T.view(20, 20000), { text: '+0:00', state: 'over' });
  assert.deepStrictEqual(T.view(20, 32500), { text: '+0:12', state: 'over' });
  assert.deepStrictEqual(T.view(140, 0), { text: '2:20', state: '' });
});
test('the result compares time used with the limit', () => {
  assert.strictEqual(T.result(20, 14200), '⏱ 0:14 / 0:20 · Kịp giờ, dư 0:06');
  assert.strictEqual(T.result(35, 47900), '⏱ 0:47 / 0:35 · Lố 0:12');
});
