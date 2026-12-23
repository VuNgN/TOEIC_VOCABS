const test = require("node:test"), assert = require("node:assert");
const mem = {};
global.localStorage = { getItem: k => (k in mem ? mem[k] : null), setItem: (k, v) => { mem[k] = String(v); } };
const N = require("../notebook.js"), { merge } = require("../sync.js");
const file = { kind: "toeic-notebook", name: "ETS2023-01", words: [{ w: "inform", vi: "thông báo" }] };

test("file sai định dạng bị từ chối", () => {
  for (const bad of [null, {}, { kind: "toeic-notebook", name: "x", words: [{ w: "a" }] }, { ...file, name: " " }])
    assert.throws(() => N.parse(bad));
});
test("đăng xuất thì không có dữ liệu, mỗi tài khoản một sổ", () => {
  N.setUser(null); assert.equal(N.getData(), undefined);
  N.setUser("a"); N.putFolder(N.parse(file));
  N.setUser("b"); assert.deepEqual(N.getData().folders, {});
  N.setUser("a"); assert.equal(Object.values(N.getData().folders)[0].name, "ETS2023-01");
});
test("nhập lại cùng tên giữ tiến độ, đổi tên và xoá được", () => {
  N.setUser("c"); const id = N.putFolder(N.parse(file));
  const d = N.getData(); d.folders[id].prog = { inform: { l: 2, d: 5 } }; N.setData(d);
  assert.equal(N.putFolder(N.parse(file)), id);
  assert.equal(N.getData().folders[id].prog.inform.l, 2);
  N.renameFolder(id, "Đề 1"); assert.equal(N.getData().folders[id].name, "Đề 1");
  N.removeFolder(id); assert.deepEqual(N.getData().folders, {});
});
test("folder đã xoá không sống lại khi trộn", () => {
  const base = { nb: { folders: { x: { name: "x", words: [] } } } };
  assert.deepEqual(merge(base, { nb: { folders: {} } }, base).nb.folders, {});
});
test('a word from a mistake goes into the named folder once', () => {
  const NB = require('../notebook.js');
  NB.setUser('u-add');
  assert.strictEqual(NB.addWord('Sổ lỗi sai', { w: 'before', vi: 'trước khi', note: 'before + V-ing' }), true);
  assert.strictEqual(NB.addWord('Sổ lỗi sai', { w: 'Before', vi: 'trước khi' }), false);
  const f = Object.values(NB.getData().folders).find(x => x.name === 'Sổ lỗi sai');
  assert.deepStrictEqual(f.words.map(w => [w.w, w.vi, w.note]), [['before', 'trước khi', 'before + V-ing']]);
  NB.setUser(null);
  assert.strictEqual(NB.addWord('Sổ lỗi sai', { w: 'x', vi: 'y' }), null);
});
test("giữ phiên âm; nhập lại không mất từ tự thêm", () => {
  N.setUser("ipa");
  const id = N.putFolder(N.parse({ ...file, words: [{ w: "inform", vi: "thông báo", ipa: "ɪnˈfɔːrm" }] }));
  assert.equal(N.getData().folders[id].words[0].ipa, "ɪnˈfɔːrm");
  N.addWord("ETS2023-01", { w: "extra", vi: "thêm" });
  N.putFolder(N.parse(file));
  assert.deepEqual(N.getData().folders[id].words.map(w => w.w), ["inform", "extra"]);
});
test("file mẫu trong hướng dẫn nhập được, không rơi trường nào", () => {
  const f = N.parse(JSON.parse(JSON.stringify(N.SAMPLE)));
  assert.deepEqual(f.words[0], N.SAMPLE.words[0]);
  assert.equal(f.gram.length, N.SAMPLE.gram.length);
  assert.equal(f.para.length, N.SAMPLE.para.length);
});
