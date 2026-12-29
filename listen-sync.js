/* Đồng bộ phần Chữa đề nghe giữa các thiết bị.
   listen/{uid}/meta = {j: JSON {lessons, cards, files}, r: số bản}; listen/{uid}/files/{khoá}/{i} = khúc base64.
   Chữ được trộn ba chiều như sync.js. File nghe tải lên trước, meta ghi sau, nên máy đọc không thấy bài thiếu file. */
(function (root) {
  "use strict";
  const merge = root.Sync ? root.Sync.merge : require("./sync.js").merge;
  const CHUNK = 786432; /* byte mỗi khúc (chia hết cho 3), thành 1.048.576 ký tự base64 */

  const audioKey = id => "a_" + id;
  const cardKey = id => "c_" + id.replace(/[.#$\[\]\/]/g, "_");
  /* câu ôn mà bài (hoặc câu) gốc không còn thì phải mang theo tiếng riêng */
  const orphan = (id, lessons) => {
    const at = id.lastIndexOf(":"), l = lessons[id.slice(0, at)];
    return !l || !l.segs[id.slice(at + 1)];
  };
  const needed = s => [
    ...Object.keys(s.lessons).map(audioKey),
    ...Object.keys(s.cards).filter(id => orphan(id, s.lessons)).map(cardKey)];
  const blank = () => ({ lessons: {}, cards: {} });
  const same = (a, b) => JSON.stringify(sorted(a)) === JSON.stringify(sorted(b));
  const sorted = v => !v || typeof v !== "object" || Array.isArray(v) ? v
    : Object.fromEntries(Object.keys(v).sort().map(k => [k, sorted(v[k])]));
  const mix = (base, local, remote) => {
    const m = merge(base, local, remote);
    return { lessons: m.lessons || {}, cards: m.cards || {} };
  };

  const toB64 = async blob => {
    const u = new Uint8Array(await blob.arrayBuffer());
    let s = "";
    for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000));
    return btoa(s);
  };
  const fromB64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));

  async function upload(db, path, blob, size) {
    const n = Math.max(1, Math.ceil(blob.size / size));
    for (let i = 0; i < n; i++) await db.set(`${path}/${i}`, await toB64(blob.slice(i * size, (i + 1) * size)));
    return { n, type: blob.type };
  }
  async function download(db, path, info) {
    const parts = [];
    for (let i = 0; i < info.n; i++) {
      const s = await db.get(`${path}/${i}`);
      if (typeof s !== "string") return null;
      parts.push(fromB64(s));
    }
    return new Blob(parts, { type: info.type });
  }

  /* o = {uid, db, load, store, read, blob, apply, ask, progress}
     -> {status: "ok"|"off"|"later", failed: số file chưa tải lên được} */
  async function syncOnce(o) {
    let saved = await o.load();
    if (saved && saved.uid !== o.uid) {
      if (!o.ask()) return { status: "off", failed: 0 };
      saved = null;
    }
    const root_ = `listen/${o.uid}`, size = o.chunk || CHUNK, progress = o.progress || (() => {});
    const base = saved ? saved.base : undefined;

    let local, remote, merged, files, failed;
    for (let attempt = 1; ; attempt++) {
      const got = await o.db.get(`${root_}/meta`);
      remote = got ? JSON.parse(got.j) : null;
      local = await o.read();
      merged = remote ? mix(base, local, remote) : local;
      files = Object.assign({}, remote && remote.files);
      failed = 0;

      const need = needed(merged), up = [];
      for (const k of need) if (!files[k]) { const b = await o.blob(k); if (b) up.push([k, b]); }
      for (let i = 0; i < up.length; i++) {
        progress(`Đang tải file lên ${i + 1}/${up.length}…`);
        try { files[up[i][0]] = await upload(o.db, `${root_}/files/${up[i][0]}`, up[i][1], size); }
        catch (e) { failed++; }
      }
      const gone = Object.keys(files).filter(k => !need.includes(k));
      for (const k of gone) delete files[k];

      const next = { lessons: merged.lessons, cards: merged.cards, files };
      if (remote && same(next, remote)) break;
      try {
        await o.db.set(`${root_}/meta`, { j: JSON.stringify(next), r: (got ? got.r : 0) + 1 });
      } catch (e) {
        const now = await o.db.get(`${root_}/meta`);
        if (attempt < 3 && now && now.r !== (got ? got.r : 0)) continue; /* máy khác vừa ghi */
        throw e;
      }
      for (const k of gone) await o.db.set(`${root_}/files/${k}`, null);
      break;
    }

    /* tải file máy này chưa có; bài nào chưa tải được thì để lần sau, không tính là đã đồng bộ */
    const incoming = new Map(), skip = { lessons: [], cards: [] };
    const want = [];
    for (const id of Object.keys(merged.lessons))
      if (!local.lessons[id]) want.push(["lessons", id, audioKey(id)]);
    for (const id of Object.keys(merged.cards))
      if (!local.cards[id] && orphan(id, merged.lessons)) want.push(["cards", id, cardKey(id)]);
    for (let i = 0; i < want.length; i++) {
      const [kind, id, k] = want[i];
      progress(`Đang tải file về ${i + 1}/${want.length}…`);
      const blob = files[k] && await download(o.db, `${root_}/files/${k}`, files[k]);
      if (blob) incoming.set(k, blob); else skip[kind].push(id);
    }
    const have = JSON.parse(JSON.stringify(merged));
    for (const kind of ["lessons", "cards"]) for (const id of skip[kind]) delete have[kind][id];
    for (const id of Object.keys(have.cards)) if (!local.cards[id] && skip.lessons.includes(id.slice(0, id.lastIndexOf(":")))) delete have.cards[id];

    /* sửa trên máy trong lúc đang tải vẫn được giữ, lượt sau đẩy lên */
    const now = await o.read();
    const final = same(now, local) ? have : mix(local, now, have);
    if (incoming.size || !same(final, now)) {
      if ((await o.apply(final, incoming)) === false) return { status: "later", failed };
    }
    await o.store({ uid: o.uid, base: have });
    return { status: "ok", failed };
  }

  const api = { syncOnce, orphan, audioKey, cardKey, blank };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ListenSync = api;
})(typeof window !== "undefined" ? window : globalThis);
