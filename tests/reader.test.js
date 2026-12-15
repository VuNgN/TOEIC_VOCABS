const test = require('node:test');
const assert = require('node:assert');
const R = require('../reader.js');

test('zoom moves in quarter steps between 50% and 400%', () => {
  assert.strictEqual(R.step(100, 1), 125);
  assert.strictEqual(R.step(100, -1), 75);
  assert.strictEqual(R.step(50, -1), 50);
  assert.strictEqual(R.step(400, 1), 400);
  assert.strictEqual(R.step(160, -1), 150);
});
test('the middle of the view stays in the middle', () => {
  assert.strictEqual(R.anchor(0, 400, 100, 200), 200);
  assert.strictEqual(R.anchor(200, 400, 200, 100), 0);
});
test('the question column keeps the passage readable', () => {
  assert.strictEqual(R.side(420, 1400), 420);
  assert.strictEqual(R.side(100, 1400), 300);
  assert.strictEqual(R.side(1200, 1000), 550);
});
