/* Ôn lại câu Reading đã sai: làm lại mà không thấy đáp án, lịch 1, 3, 7 ngày như phần nghe. */
(function (root) {
  "use strict";
  const DAY = 864e5, STEPS = [1, 3, 7], LET = "ABCD";

  function wrong(redo, key, now) { redo[key] = { stage: 0, due: now + STEPS[0] * DAY, done: false }; }
  function answer(redo, key, ok, now) {
    if (!ok) return wrong(redo, key, now);
    const stage = (redo[key] ? redo[key].stage : 0) + 1, done = stage >= STEPS.length;
    redo[key] = { stage, done, due: done ? 0 : now + STEPS[stage] * DAY };
  }
  /* câu đến hạn; câu sai có từ trước (chưa có lịch, lần gần nhất vẫn sai) coi như đến hạn */
  function queue(stats, redo, has, now) {
    const due = Object.keys(redo).filter(k => !redo[k].done && redo[k].due <= now).sort((a, b) => redo[a].due - redo[b].due);
    const old = Object.keys(stats).filter(k => !redo[k] && stats[k].x > 0 && stats[k].last === false);
    return due.concat(old).filter(has);
  }
  const next = (redo, has) => Math.min(...Object.keys(redo).filter(k => !redo[k].done && has(k)).map(k => redo[k].due));

  /* ---------- giao diện ---------- */
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  let main, ctx, cur = null;

  const index = () => new Map(ctx.bank.flatMap(it => it.qs.map(q => [it.id + "#" + q.n, { it, q }])));

  function render(el, c) {
    main = el; ctx = c;
    if (!ctx.bank.length) { main.innerHTML = `<div data-redo class="card empty">Chưa có đề trên thiết bị này. Mở <b>Luyện đề</b> để nạp đề trước.</div>`; return; }
    const by = index(), list = queue(ctx.stats, ctx.redo, k => by.has(k), Date.now());
    /* đang xem kết quả thì giữ câu đó lại, kể cả khi nó đã rời hàng đợi */
    if (!cur || cur.pick === null && !list.includes(cur.key) || !by.has(cur.key)) cur = list.length ? { key: list[0], pick: null } : null;
    if (!cur) {
      const t = next(ctx.redo, k => by.has(k));
      main.innerHTML = `<div data-redo class="card empty"><b>Không còn câu đọc nào đến hạn.</b><p class="hint">${isFinite(t) ? "Đợt tới: " + new Date(t).toLocaleDateString("vi-VN") + "." : "Câu làm sai ở Luyện đề hoặc Thi thử sẽ hẹn quay lại đây."}</p></div>`;
      return;
    }
    const { it, q } = by.get(cur.key), done = cur.pick !== null, docs = it.docs || [];
    const left = list.filter(k => k !== cur.key).length;
    const stem = q.q || (it.part === 6 ? `Chọn đáp án phù hợp nhất cho chỗ trống số ${q.n}.` : "");
    const opts = q.o.map((o, k) => `<button class="choice${done ? (k === q.a ? " right" : k === cur.pick ? " wrong" : "") : ""}" data-k="${k}"${done ? " disabled" : ""}><span class="ltr">${LET[k]}</span><span>${esc(o)}</span></button>`).join("");
    const r = ctx.redo[cur.key];
    const when = !done ? "" : r.done ? "Đúng đủ 3 lần, câu này ra khỏi danh sách." : `Hẹn lại ngày ${new Date(r.due).toLocaleDateString("vi-VN")}.`;
    main.innerHTML = `<div data-redo class="mock"><p class="hint">Còn ${left} câu đến hạn sau câu này.</p>
      <div class="mkgrid${docs.length ? " two" : ""}">${docs.length ? `<section class="card pass">${docs.map(d => ctx.docHtml(d, [q.n], it.part)).join("")}</section>` : ""}
      <div><section class="card qcard"><div class="qh">Test ${esc(it.test)} · Câu ${q.n} · Part ${it.part}</div><div class="qs">${esc(stem)}</div><div class="choices">${opts}</div>
      ${done ? `<div class="fb ${cur.pick === q.a ? "ok" : "no"}"><b>${cur.pick === q.a ? "Đúng." : "Chưa đúng."}</b> ${when}${q.e ? `<br>${esc(q.e)}` : ""}</div>` : ""}</section>
      ${done ? `<div class="exfoot"><button class="btn pri" id="rdnext">Câu tiếp <kbd>j</kbd></button></div>` : ""}</div></div></div>`;
    main.querySelectorAll(".choice").forEach(b => b.onclick = () => pickOption(+b.dataset.k));
    const n = main.querySelector("#rdnext");
    if (n) n.onclick = forward;
  }
  function pickOption(k) {
    if (!cur || cur.pick !== null) return;
    const { q } = index().get(cur.key);
    cur.pick = k;
    ctx.record(cur.key, k === q.a);
    render(main, ctx);
  }
  function forward() { cur = null; render(main, ctx); main.scrollIntoView(); }

  function key(k) {
    if (!main || !main.isConnected || !main.querySelector("[data-redo]") || !cur) return false;
    const idx = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[k.toLowerCase()];
    if (idx !== undefined && cur.pick === null) pickOption(idx);
    else if (cur.pick !== null && (k === "j" || k === "Enter" || k === "ArrowRight")) forward();
    else return false;
    return true;
  }

  const api = { wrong, answer, queue, next, render, key };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Redo = api;
})(typeof window !== "undefined" ? window : globalThis);
