/* Kho đề trên Realtime Database: chỉ tài khoản được cấp quyền đọc được (xem database.rules.json).
   db = { get(path) -> giá trị | null, set(path, value) } */
(function (root) {
  "use strict";
  const CHUNK = 1000000; /* mỗi lần ghi của Realtime Database bị giới hạn dung lượng */

  function emailKey(email) {
    const e = String(email || "").trim().toLowerCase();
    return /^[^\s@#$\[\]\/]+@[^\s@#$\[\]\/]+\.[a-z]+$/.test(e) ? e.replace(/\./g, ",") : null;
  }

  /* meta được ghi sau cùng: đang tải lên dở thì người đọc vẫn thấy bản cũ */
  async function publish(db, items, v, oldV, size = CHUNK, progress) {
    const text = JSON.stringify({ kind: "toeic-bank", items });
    const n = Math.ceil(text.length / size);
    for (let i = 0; i < n; i++) {
      await db.set(`exambank/data/${v}/${i}`, text.slice(i * size, (i + 1) * size));
      if (progress) progress(i + 1, n);
    }
    await db.set("exambank/meta", { v, n, q: items.reduce((s, it) => s + it.qs.length, 0) });
    if (oldV && oldV !== v) await db.set(`exambank/data/${oldV}`, null);
  }

  /* -> null: kho trống · "same": bản đã lưu còn mới · {v, data}: bản tải về */
  async function fetchBank(db, haveV, progress) {
    const meta = await db.get("exambank/meta");
    if (!meta) return null;
    if (meta.v === haveV) return "same";
    let text = "";
    for (let i = 0; i < meta.n; i++) {
      const part = await db.get(`exambank/data/${meta.v}/${i}`);
      if (typeof part !== "string") throw new Error("Kho đề bị thiếu dữ liệu.");
      text += part;
      if (progress) progress(i + 1, meta.n);
    }
    return { v: meta.v, data: JSON.parse(text) };
  }

  const api = { emailKey, publish, fetchBank };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.BankCloud = api;
})(typeof window !== "undefined" ? window : globalThis);
