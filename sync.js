/* Đồng bộ tiến độ học và ghi chú Bài tập giữa các thiết bị: userdata/{uid} = {j: JSON, t}.
   Trộn ba chiều (bản đồng bộ lần trước, máy này, trên mạng) để sửa/xoá ở hai nơi đều được giữ. */
(function (root) {
  "use strict";
  const SETS = new Set(["sel", "known", "star"]); /* danh sách không thứ tự: thêm/bớt từng phần tử */
  const same = (a, b) => {
    if (a === b) return true;
    if (!a || !b || typeof a !== "object" || typeof b !== "object" || Array.isArray(a) !== Array.isArray(b)) return false;
    const k = Object.keys(a);
    return k.length === Object.keys(b).length && k.every(x => same(a[x], b[x]));
  };
  const isObj = v => !!v && typeof v === "object" && !Array.isArray(v);

  function merge(base, local, remote, key, parent) {
    if (same(local, remote)) return local;
    if (base !== undefined) {
      if (same(local, base)) return remote;
      if (same(remote, base)) return local;
    }
    if (local === undefined || local === null) return remote;
    if (remote === undefined || remote === null) return local;
    if (Array.isArray(local) && Array.isArray(remote)) {
      if (SETS.has(key) || parent === "seen") {
        const b = Array.isArray(base) ? base : [];
        const gone = new Set(b.filter(x => !local.includes(x) || !remote.includes(x)));
        return [...new Set([...remote, ...local])].filter(x => !gone.has(x));
      }
      const b = Array.isArray(base) ? base : [];
      return Array.from({ length: Math.max(local.length, remote.length) }, (_, i) => merge(b[i], local[i], remote[i]));
    }
    if (isObj(local) && isObj(remote)) {
      const out = {};
      for (const k of new Set([...Object.keys(remote), ...Object.keys(local)])) {
        const v = merge(isObj(base) ? base[k] : undefined, local[k], remote[k], k, key);
        if (v !== undefined) out[k] = v;
      }
      return out;
    }
    if (typeof local === "number" && typeof remote === "number") return Math.max(local, remote);
    if (typeof local === "boolean") return local || remote;
    return local === "" ? remote : local;
  }

  /* -> "ok" đã khớp · "later" đang gõ, để sau · "off" người dùng không muốn gộp vào tài khoản này */
  async function syncOnce(o) {
    let saved = o.load();
    if (saved && saved.uid !== o.uid) {
      if (!o.ask()) return "off";
      saved = null;
    }
    const got = await o.db.get(`userdata/${o.uid}`);
    if (o.busy()) return "later";
    const remote = got && got.j ? JSON.parse(got.j) : null;
    const local = JSON.parse(JSON.stringify(o.read()));
    const merged = remote ? merge(saved ? saved.base : undefined, local, remote) : local;
    if (!same(merged, local)) o.apply(JSON.parse(JSON.stringify(merged)));
    if (!remote || !same(merged, remote)) await o.db.set(`userdata/${o.uid}`, { j: JSON.stringify(merged), t: o.now() });
    o.store({ uid: o.uid, base: merged });
    return "ok";
  }

  const api = { merge, syncOnce };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Sync = api;
})(typeof window !== "undefined" ? window : globalThis);
