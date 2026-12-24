const test = require('node:test');
const assert = require('node:assert');
const H = require('../homework.js');

const q = n => ({ n, q: `Question ${n} <b>`, o: ['alpha', 'beta', 'gamma', 'delta'], a: 1, e: '' });
const BANK = [
  { id: 'p7', test: '2023-2', part: 7, range: [147, 148], docs: [{ label: 'E-mail', blocks: ['Dear <all>'] }], qs: [q(147), q(148)] },
  { id: 'p5', test: '2023-2', part: 5, range: [101, 101], docs: [], qs: [q(101)] },
  { id: 'other', test: 1, part: 5, range: [101, 101], docs: [], qs: [q(101)] },
];
test('questions of one test, ordered by part then number', () => {
  assert.deepStrictEqual(H.questions(BANK, '2023-2').map(x => x.key), ['p5#101', 'p7#147', 'p7#148']);
});
test('only picked questions, grouped by part and passage', () => {
  const g = H.grouped(BANK, '2023-2', ['p7#148', 'p5#101', 'gone#1']);
  assert.deepStrictEqual(g.map(p => [p.part, p.groups.map(x => [x.item.id, x.list.map(e => e.q.n)])]), [[5, [['p5', [101]]]], [7, [['p7', [148]]]]]);
});
const sheet = { sel: ['p5#101', 'p7#147', 'p7#148'], notes: {
  'p5#101': { pick: 'A', note: 'chia thì <sai>', tq: 'Dịch câu' },
  'p7#147': { syn: [['alpha', 'first'], ['', '']], to: ['một', '', '', ''], spoken: true },
}, passages: { p7: 'Kính gửi' } };
test('report has each part, the passage once, notes and marks, all escaped', () => {
  const h = H.report(BANK, '2023-2', sheet, { name: 'An & Bình', cls: '', date: '14/12/2026' });
  assert.ok(h.indexOf('Part 5') < h.indexOf('Part 7'));
  assert.ok(!h.includes('Part 6'));
  assert.strictEqual(h.split('Dear &lt;all&gt;').length, 2);
  for (const s of ['An &amp; Bình', 'chia thì &lt;sai&gt;', 'Dịch câu', 'alpha', 'first', 'một', 'Kính gửi', 'Đã dịch to', '14/12/2026']) assert.ok(h.includes(s), s);
  assert.ok(!h.includes('<b>') || !h.includes('Question 101 <b>'));
  assert.ok(/class="right"[^>]*>.*?\(B\)/.test(h) && /class="wrong"[^>]*>.*?\(A\)/.test(h));
  assert.strictEqual(h.split('class="syn"').length, 2);
});
test('unfinished questions are those without any note', () => {
  assert.deepStrictEqual(H.unfinished(BANK, '2023-2', sheet), [148]);
});
test('quick entry reads numbers with the answer that was chosen', () => {
  assert.deepStrictEqual(H.parseQuick('102a, 105 C\n131:b 147 200-d'), [[102, 'A'], [105, 'C'], [131, 'B'], [147, ''], [200, 'D']]);
  assert.deepStrictEqual(H.parseQuick('102a 102b'), [[102, 'B']]);
  assert.deepStrictEqual(H.parseQuick('12 abc 1020 201'), []);
});
test('report states the chosen and the correct answer', () => {
  const h = H.report(BANK, '2023-2', sheet, { name: '', cls: '', date: '' });
  assert.ok(h.includes('Em chọn <b>A</b> · Đáp án đúng <b>B</b>'));
});
test('pages: five Part 5 questions each, one passage each for Part 6 and 7', () => {
  const five = { id: 'many', test: 'x', part: 5, range: [101, 101], docs: [], qs: [] };
  const items = [101, 102, 103, 104, 105, 106, 107].map(n => ({ ...five, id: 'i' + n, qs: [q(n)] }));
  const pass = (id, a) => ({ id, test: 'x', part: 7, range: [a, a + 1], docs: [], qs: [q(a), q(a + 1)] });
  const bank = [...items, pass('a', 147), pass('b', 149)];
  const p = H.paginate(H.grouped(bank, 'x', H.questions(bank, 'x').map(e => e.key)));
  assert.deepStrictEqual(p.map(x => [x.part, x.groups.flatMap(g => g.list.map(e => e.q.n))]),
    [[5, [101, 102, 103, 104, 105]], [5, [106, 107]], [7, [147, 148]], [7, [149, 150]]]);
  assert.deepStrictEqual(H.paginate([]), []);
});
test('mistake tags count as a note and reach the report', () => {
  const s = { sel: ['p5#101'], notes: { 'p5#101': { tags: ['Giới từ', 'Đọc vội'] } }, passages: {} };
  assert.deepStrictEqual(H.unfinished(BANK, '2023-2', s), []);
  assert.ok(H.report(BANK, '2023-2', s, { name: '', cls: '', date: '' }).includes('Giới từ, Đọc vội'));
});
test('wrong answers from a mock exam are added once with the chosen letter', () => {
  H.setData({ name: '', cls: '', sheets: {} });
  H.addWrong([{ test: '1', key: 'a#101', pick: 'C' }, { test: '1', key: 'a#102', pick: '' }]);
  H.addWrong([{ test: '1', key: 'a#101', pick: 'C' }]);
  const s = H.getData().sheets['1'];
  assert.deepStrictEqual(s.sel, ['a#101', 'a#102']);
  assert.strictEqual(s.notes['a#101'].pick, 'C');
});
