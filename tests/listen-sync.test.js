const test = require('node:test');
const assert = require('node:assert');
const L = require('../listen-sync.js');

const clone = v => JSON.parse(JSON.stringify(v));
const lesson = (id, segs = { '0.00': { start: 0, end: 2 } }) => ({ id, name: id + '.mp3', created: 1, segs });

/* đám mây giả, từ chối ghi meta nếu số bản (r) không nối tiếp, giống database.rules.json */
function world() {
  const cloud = new Map();
  const db = {
    get: async p => cloud.has(p) ? clone(cloud.get(p)) : null,
    set: async (p, v) => {
      if (p.endsWith('/meta')) {
        const old = cloud.get(p);
        if (v.r !== (old ? old.r + 1 : 1)) throw new Error('PERMISSION_DENIED');
      }
      if (v === null) { for (const k of [...cloud.keys()]) if (k === p || k.startsWith(p + '/')) cloud.delete(k); }
      else cloud.set(p, clone(v));
    },
  };
  function device(ask = () => true) {
    const d = { state: { lessons: {}, cards: {} }, blobs: new Map(), base: null, during: null };
    d.add = (id, bytes = 'mp3-' + id) => { d.state.lessons[id] = lesson(id); d.blobs.set('a_' + id, new Blob([bytes], { type: 'audio/mpeg' })); };
    d.run = (uid = 'u') => L.syncOnce({
      uid, db, ask, chunk: 4,
      load: async () => d.base && clone(d.base), store: async v => { d.base = clone(v); },
      read: async () => clone(d.state), blob: async k => d.blobs.get(k) || null,
      apply: async (state, files) => { d.state = clone(state); for (const [k, b] of files) d.blobs.set(k, b); },
      progress: () => { if (d.during) { const f = d.during; d.during = null; f(); } },
    });
    return d;
  }
  return { cloud, db, device, files: () => [...cloud.keys()].filter(k => k.includes('/files/')) };
}

test('bài và file nghe sang được máy khác', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x', 'âm thanh dài hơn một khúc');
  await a.run(); await b.run();
  assert.deepStrictEqual(b.state, a.state);
  const got = b.blobs.get('a_x');
  assert.strictEqual(await got.text(), 'âm thanh dài hơn một khúc');
  assert.strictEqual(got.type, 'audio/mpeg');
});

test('chữa hai câu khác nhau ở hai máy đều được giữ', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); a.state.lessons.x.segs['3.00'] = { start: 3, end: 5 };
  await a.run(); await b.run();
  a.state.lessons.x.segs['0.00'].score = 0.5;
  b.state.lessons.x.segs['3.00'].marked = true;
  await a.run(); await b.run(); await a.run();
  assert.deepStrictEqual(a.state, b.state);
  assert.strictEqual(a.state.lessons.x.segs['0.00'].score, 0.5);
  assert.strictEqual(a.state.lessons.x.segs['3.00'].marked, true);
});

test('xoá bài thì máy kia và đám mây cũng xoá', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); await a.run(); await b.run();
  delete a.state.lessons.x;
  await a.run(); await b.run();
  assert.deepStrictEqual(b.state.lessons, {});
  assert.deepStrictEqual(w.files(), []);
});

test('câu ôn còn lại sau khi xoá bài vẫn mang theo tiếng', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); a.state.cards['x:0.00'] = { id: 'x:0.00', stage: 0 }; a.blobs.set('c_x:0_00', new Blob(['wav']));
  await a.run();
  assert.strictEqual(w.files().some(k => k.includes('/c_')), false); /* còn bài thì cắt lại được, khỏi tải */
  delete a.state.lessons.x; await a.run(); await b.run();
  assert.strictEqual(await b.blobs.get('c_x:0_00').text(), 'wav');
});

test('sửa trong lúc đang đồng bộ không bị mất', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); await a.run();
  b.add('y');
  b.during = () => { b.state.lessons.y.name = 'đổi tên'; };
  await b.run(); assert.strictEqual(b.state.lessons.y.name, 'đổi tên');
  await b.run(); await a.run();
  assert.strictEqual(a.state.lessons.y.name, 'đổi tên');
});

test('máy khác ghi chen giữa thì làm lại, không đè mất', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); b.add('y');
  const set = w.db.set; let raced = false;
  w.db.set = async (p, v) => {
    if (!raced && p.endsWith('/meta')) { raced = true; w.db.set = set; await b.run(); }
    return set(p, v);
  };
  await a.run(); await b.run();
  assert.deepStrictEqual(Object.keys(b.state.lessons).sort(), ['x', 'y']);
  assert.deepStrictEqual(Object.keys(a.state.lessons).sort(), ['x', 'y']);
});

test('thiếu file trên đám mây thì chờ, không coi là đã xoá', async () => {
  const w = world(), a = w.device(), b = w.device();
  a.add('x'); await a.run();
  const k = w.files()[0], kept = w.cloud.get(k); w.cloud.delete(k);
  await b.run();
  assert.deepStrictEqual(b.state.lessons, {});
  await b.run(); await a.run();
  assert.ok(a.state.lessons.x);
  w.cloud.set(k, kept); await b.run();
  assert.ok(b.state.lessons.x);
});

test('một file tải lên lỗi: chữ vẫn đồng bộ, lần sau tải lại', async () => {
  const w = world(), a = w.device();
  a.add('x');
  const set = w.db.set;
  w.db.set = async (p, v) => { if (p.includes('/files/')) throw new Error('quota'); return set(p, v); };
  assert.strictEqual((await a.run()).failed, 1);
  w.db.set = set;
  assert.strictEqual((await a.run()).failed, 0);
  assert.ok(w.files().length);
});

test('tài khoản khác trên cùng máy phải được đồng ý', async () => {
  const w = world(), a = w.device(() => false);
  a.add('x'); await a.run();
  assert.strictEqual((await a.run('khac')).status, 'off');
  assert.strictEqual([...w.cloud.keys()].some(k => k.includes('khac')), false);
});
