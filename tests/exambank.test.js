const test = require('node:test');
const assert = require('node:assert');
const { toItems } = require('../exambank.js');

const BANK = { kind: 'toeic-bank', name: 'ETS 2023', tests: { 2: {
  q: { 101: ['Stem one ----.', ['a', 'b', 'c', 'd']], 131: ['', ['e', 'f', 'g', 'h']], 132: ['', ['i', 'j', 'k', 'l']] },
  a: { 101: 'C', 131: 'A', 132: 'D' },
  g: [[131, 132, [23]]],
} }, pages: { 23: 'data:image/jpeg;base64,AAAA' } };

test('Part 5 becomes one item per question', () => {
  const [it] = toItems(BANK);
  assert.deepStrictEqual(it, { id: 'x-ets2023-t2-101', test: '2023-2', part: 5, range: [101, 101], docs: [],
    qs: [{ n: 101, q: 'Stem one ----.', o: ['a', 'b', 'c', 'd'], a: 2, e: '' }], imported: 'ETS 2023' });
});
test('Part 6 group keeps its questions and page images', () => {
  const it = toItems(BANK)[1];
  assert.strictEqual(it.part, 6);
  assert.deepStrictEqual(it.range, [131, 132]);
  assert.deepStrictEqual(it.qs.map(q => [q.n, q.a]), [[131, 0], [132, 3]]);
  assert.deepStrictEqual(it.docs, [{ label: 'Đề bài (trang 23)', blocks: [{ img: 'data:image/jpeg;base64,AAAA' }] }]);
});
test('questions without an answer are left out', () => {
  const b = structuredClone(BANK);
  delete b.tests[2].a[101]; delete b.tests[2].a[131]; delete b.tests[2].a[132];
  assert.throws(() => toItems(b), /đáp án/);
});
test('other files are rejected', () => {
  assert.throws(() => toItems({ foo: 1 }), /không phải/);
  assert.throws(() => toItems(null), /không phải/);
});
test('only data: images are accepted', () => {
  const b = structuredClone(BANK); b.pages[23] = 'https://example.com/x.jpg';
  assert.deepStrictEqual(toItems(b)[1].docs, []);
});

const ITEM = { id: 't1-101', test: 1, part: 5, range: [101, 101], docs: [], qs: [{ n: 101, q: 's', o: ['a', 'b', 'c', 'd'], a: 0, e: 'vì' }] };
test('a packed bank of ready items keeps ids, order and explanations', () => {
  const x = toItems(BANK)[0];
  assert.deepStrictEqual(toItems({ kind: 'toeic-bank', items: [ITEM, x] }), [ITEM, x]);
});
test('packed items are cleaned before use', () => {
  const [it] = toItems({ kind: 'toeic-bank', items: [{ ...ITEM, test: '<img>1', docs: [{ label: 'd', blocks: [{ img: 'http://e/x' }, 'text'] }] }] });
  assert.strictEqual(it.test, 'img1');
  assert.deepStrictEqual(it.docs[0].blocks, ['text']);
  assert.throws(() => toItems({ kind: 'toeic-bank', items: [{ ...ITEM, qs: [{ n: 1, o: ['a'], a: 0 }] }] }), /câu nào/);
});
