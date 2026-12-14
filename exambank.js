/* Đổi file bộ đề người dùng tự nạp (toeic-bank) sang dạng BANK của phần Luyện đề. */
(function (root) {
  "use strict";
  const LET = "ABCD";

  /* mục đã ở sẵn dạng của Luyện đề (lấy từ kho đề) — làm sạch trước khi đưa vào trang */
  function clean(items) {
    const okQ = q => q && Array.isArray(q.o) && q.o.length === 4 && Number.isInteger(q.a) && q.a >= 0 && q.a < 4;
    const okB = b => !b || typeof b !== "object" || !("img" in b) || String(b.img).startsWith("data:image/");
    const word = x => typeof x === "number" ? x : String(x).replace(/[^\w\- ]/g, "");
    const out = [];
    for (const it of items) {
      if (!it || !it.id || ![5, 6, 7].includes(it.part)) continue;
      const qs = (it.qs || []).filter(okQ).map(q => ({ ...q, n: +q.n }));
      if (!qs.length) continue;
      /* Realtime Database bỏ mảng rỗng nên phải bù lại */
      const docs = (it.docs || []).map(d => ({ ...d, blocks: (d.blocks || []).filter(okB) }));
      out.push({ ...it, test: word(it.test), range: (it.range || [qs[0].n, qs[qs.length - 1].n]).map(Number), docs, qs });
    }
    if (!out.length) throw new Error("Bộ đề không có câu nào dùng được.");
    return out;
  }

  function toItems(data) {
    if (data && data.kind === "toeic-bank" && Array.isArray(data.items)) return clean(data.items);
    if (!data || data.kind !== "toeic-bank" || !data.tests) throw new Error("File này không phải bộ đề.");
    const name = String(data.name || "Đề đã nạp");
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, "");
    const year = (name.match(/\d{4}/) || [slug || "x"])[0];
    const out = [];
    for (const [k, t] of Object.entries(data.tests)) {
      const one = n => {
        const q = (t.q || {})[n], a = LET.indexOf((t.a || {})[n]);
        if (!q || a < 0 || !Array.isArray(q[1]) || q[1].length !== 4) return null;
        return { n: +n, q: String(q[0] || ""), o: q[1].map(String), a, e: "" };
      };
      const add = (part, from, to, docs, qs) => {
        if (qs.length) out.push({ id: `x-${slug}-t${k}-${from}`, test: `${year}-${k}`, part, range: [from, to], docs, qs, imported: name });
      };
      for (let n = 101; n <= 130; n++) add(5, n, n, [], [one(n)].filter(Boolean));
      for (const [from, to, pages] of t.g || []) {
        const qs = [];
        for (let n = from; n <= to; n++) { const q = one(n); if (q) qs.push(q); }
        const docs = (pages || [])
          .map(p => ({ p, src: String((data.pages || {})[p] || "") }))
          .filter(x => x.src.startsWith("data:image/"))
          .map(x => ({ label: `Đề bài (trang ${x.p})`, blocks: [{ img: x.src }] }));
        add(from < 147 ? 6 : 7, from, to, docs, qs);
      }
    }
    if (!out.length) throw new Error("Bộ đề không có câu nào kèm đáp án.");
    return out;
  }

  const api = { toItems };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.ExamBank = api;
})(typeof window !== "undefined" ? window : globalThis);
