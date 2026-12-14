const test = require('node:test');
const assert = require('node:assert');
const Y = require('../sync.js');

test('first sync keeps what either side has', () => {
  const m = Y.merge(undefined,
    { vocab: { sel: [1], game: { xp: 0, best: 3 }, stats: { a: { c: 1 } } }, hw: { name: '', sheets: {} } },
    { vocab: { sel: [2], game: { xp: 50, best: 1 }, stats: { b: { c: 2 } } }, hw: { name: 'An', sheets: { t: { sel: ['p#1'] } } } });
  assert.deepStrictEqual(m, { vocab: { sel: [2, 1], game: { xp: 50, best: 3 }, stats: { a: { c: 1 }, b: { c: 2 } } }, hw: { name: 'An', sheets: { t: { sel: ['p#1'] } } } });
});
test('after a sync, edits and removals from each side both survive', () => {
  const base = { sel: [1, 2], game: { streak: 5 }, notes: { x: { tq: 'a', syn: [['u', 'v']] }, y: { tq: 'b' } } };
  const local = { sel: [2], game: { streak: 0 }, notes: { x: { tq: 'a sửa', syn: [['u', 'v']] }, y: { tq: 'b' } } };
  const remote = { sel: [1, 2, 3], game: { streak: 5 }, notes: { x: { tq: 'a', syn: [['u', 'w']] } } };
  assert.deepStrictEqual(Y.merge(base, local, remote), { sel: [2, 3], game: { streak: 0 }, notes: { x: { tq: 'a sửa', syn: [['u', 'w']] } } });
});

function world() {
  const cloud = {};
  const db = { get: async p => cloud[p.split('/')[1]] || null, set: async (p, v) => { cloud[p.split('/')[1]] = v; } };
  const device = (data, ask = () => true) => {
    const d = { data, base: null, busy: false };
    d.run = uid => Y.syncOnce({ db: { get: p => db.get(p), set: db.set }, uid, now: () => 1, ask,
      busy: () => d.busy, read: () => d.data, apply: x => { d.data = x; }, load: () => d.base, store: s => { d.base = s; } });
    return d;
  };
  return { cloud, device };
}
test('two devices converge', async () => {
  const w = world(), a = w.device({ sel: [1] }), b = w.device({ sel: [] });
  await a.run('u'); await b.run('u');
  assert.deepStrictEqual(b.data, { sel: [1] });
  b.data = { sel: [1, 9] }; await b.run('u'); await a.run('u');
  assert.deepStrictEqual(a.data, { sel: [1, 9] });
});
test('nothing is changed while the user is typing', async () => {
  const w = world(), a = w.device({ sel: [1] }), b = w.device({ sel: [2] });
  await a.run('u'); b.busy = true;
  assert.strictEqual(await b.run('u'), 'later');
  assert.deepStrictEqual(b.data, { sel: [2] });
});
test('another account on the same device is not merged without consent', async () => {
  const w = world(), a = w.device({ sel: [1] }, () => false);
  await a.run('u');
  assert.strictEqual(await a.run('other'), 'off');
  assert.strictEqual(w.cloud.other, undefined);
});
