const test = require('node:test');
const assert = require('node:assert');
const M = require('../mock.js');

const item = (id, part, testNo, nums) => ({ id, part, test: testNo, qs: nums.map(n => ({ n, a: 1, o: ['w', 'x', 'y', 'z'] })) });
const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const BANK = [
  ...range(101, 140).map(n => item('p5-' + n, 5, 1, [n])),
  ...[0, 1, 2, 3, 4].map(i => item('p6-' + i, 6, 1, range(141 + i * 4, 144 + i * 4))),
  item('p5-other', 5, 2, [101])
];
const first = () => 0.999999; /* giữ nguyên thứ tự khi xáo */

test('Part 5 paper of one test keeps question order and stops at 30', () => {
  const p = M.paper(BANK, 'p5', '1', first);
  assert.strictEqual(p.length, 30);
  assert.deepStrictEqual([p[0].n, p[29].n], [101, 130]);
  assert.ok(p.every(e => e.part === 5));
});

test('Part 5 + 6 keeps passages whole and fills each quota', () => {
  const p = M.paper(BANK, 'p56', '1', first);
  assert.strictEqual(p.filter(e => e.part === 5).length, 30);
  assert.strictEqual(p.filter(e => e.part === 6).length, 16);
  assert.strictEqual(new Set(p.filter(e => e.part === 6).map(e => e.it.id)).size, 4);
});

test('a mixed paper is shuffled, a chosen test is not mixed', () => {
  const p = M.paper(BANK, 'p5', '', () => 0);
  assert.strictEqual(p.length, 30);
  assert.strictEqual(p[0].n, 102, 'order is shuffled');
  assert.ok(M.paper(BANK, 'p5', '2', () => 0).every(e => e.it.test === 2));
});

test('time limit follows the per-part pace', () => {
  assert.strictEqual(M.limit(M.paper(BANK, 'p5', '1', first)), 600);
  assert.strictEqual(M.limit(M.paper(BANK, 'p56', '1', first)), 600 + 16 * 35);
});

test('score counts blanks as wrong and lists slow questions', () => {
  const p = M.paper(BANK, 'p5', '1', first).slice(0, 3);
  const r = M.score(p, { [p[0].key]: 1, [p[1].key]: 0 }, { [p[0].key]: 45000, [p[1].key]: 5000 });
  assert.deepStrictEqual([r.ok, r.n, r.blank], [1, 3, 1]);
  assert.deepStrictEqual(r.parts, { 5: [1, 3] });
  assert.deepStrictEqual(r.wrong.map(w => [w.key, w.pick]), [[p[1].key, 'A'], [p[2].key, '']]);
  assert.deepStrictEqual(r.slow, [p[0].key]);
  assert.strictEqual(r.used, 50);
});

test('mistake tags are counted across tests, most frequent first', () => {
  const sheets = { 1: { notes: { a: { tags: ['Giới từ', 'Đọc vội'] }, b: { tags: ['Đọc vội'] } } }, 2: { notes: { c: {} } } };
  assert.deepStrictEqual(M.tagCounts(sheets), [['Đọc vội', 2], ['Giới từ', 1]]);
});
