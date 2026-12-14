const test = require('node:test');
const assert = require('node:assert');
const C = require('../bankcloud.js');

function db() {
  const root = {};
  const walk = (p, make) => { const k = p.split('/'); const last = k.pop(); let o = root;
    for (const x of k) { if (!o[x]) { if (!make) return [{}, last]; o[x] = {}; } o = o[x]; } return [o, last]; };
  return { root, get: async p => { const [o, k] = walk(p); return o[k] === undefined ? null : structuredClone(o[k]); },
    set: async (p, v) => { const [o, k] = walk(p, true); if (v === null) delete o[k]; else o[k] = structuredClone(v); } };
}
const ITEMS = [{ id: 'a', qs: [{ n: 1 }, { n: 2 }] }, { id: 'b', qs: [{ n: 3 }] }];

test('email becomes a database key', () => {
  assert.strictEqual(C.emailKey(' Vu.Ng@Gmail.com '), 'vu,ng@gmail,com');
  assert.strictEqual(C.emailKey('not an email'), null);
  assert.strictEqual(C.emailKey('a/b@x.com'), null);
});
test('publish then fetch returns the same items across several chunks', async () => {
  const d = db();
  await C.publish(d, ITEMS, 111, null, 10);
  assert.ok(Object.keys(d.root.exambank.data[111]).length > 3);
  assert.deepStrictEqual(d.root.exambank.meta, { v: 111, n: d.root.exambank.data[111].length || Object.keys(d.root.exambank.data[111]).length, q: 3 });
  const got = await C.fetchBank(d, null);
  assert.deepStrictEqual(got, { v: 111, data: { kind: 'toeic-bank', items: ITEMS } });
});
test('fetch does nothing when the cached version is current', async () => {
  const d = db(); await C.publish(d, ITEMS, 5);
  assert.strictEqual(await C.fetchBank(d, 5), 'same');
});
test('fetch reports an empty store', async () => {
  assert.strictEqual(await C.fetchBank(db(), null), null);
});
test('a new publish removes the previous version', async () => {
  const d = db(); await C.publish(d, ITEMS, 1); await C.publish(d, ITEMS, 2, 1);
  assert.deepStrictEqual(Object.keys(d.root.exambank.data), ['2']);
});
