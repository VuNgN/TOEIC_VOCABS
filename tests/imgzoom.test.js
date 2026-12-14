const test = require('node:test');
const assert = require('node:assert');
const Z = require('../imgzoom.js');

test('zoom moves in quarter steps between 100% and 400%', () => {
  assert.strictEqual(Z.step(100, 1), 125);
  assert.strictEqual(Z.step(100, -1), 100);
  assert.strictEqual(Z.step(400, 1), 400);
  assert.strictEqual(Z.step(160, -1), 150);
});
test('the middle of the view stays in the middle', () => {
  assert.strictEqual(Z.anchor(0, 400, 100, 200), 200);
  assert.strictEqual(Z.anchor(200, 400, 200, 100), 0);
});
