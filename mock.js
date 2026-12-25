/* Thi thử Reading: chọn đề, làm liền một mạch theo giờ, nộp xong mới xem đáp án. */
(function (root) {
  "use strict";
  const KINDS = {
    p5: ["Part 5", { 5: 30 }],
    p56: ["Part 5 + 6", { 5: 30, 6: 16 }],
    full: ["Cả bài Reading", { 5: 30, 6: 16, 7: 54 }]
  };
  const SEC = root.ExamTimer ? root.ExamTimer.SEC : require("./examtimer.js").SEC;
  const LET = "ABCD";

  const shuffled = (a, rnd) => {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  const entries = it => it.qs.map((q, qi) => ({ it, qi, q, key: it.id + "#" + q.n, part: it.part, n: q.n }));

  /* bài đọc Part 6, 7 luôn đi nguyên bài; test rỗng = trộn mọi đề */
  function paper(bank, kind, test, rnd = Math.random) {
    const out = [];
    for (const [part, quota] of Object.entries(KINDS[kind][1])) {
      let items = bank.filter(it => it.part === +part && (!test || String(it.test) === String(test)));
      items = test ? items.slice().sort((a, b) => a.qs[0].n - b.qs[0].n) : shuffled(items, rnd);
      const got = [];
      for (const it of items) if (got.length + it.qs.length <= quota) got.push(...entries(it));
      out.push(...got);
    }
    return out;
  }
  const limit = p => p.reduce((s, e) => s + SEC[e.part], 0);

  function score(p, ans, ms) {
    const r = { n: p.length, ok: 0, blank: 0, parts: {}, wrong: [], slow: [], used: 0 };
    let total = 0;
    for (const e of p) {
      const part = r.parts[e.part] || (r.parts[e.part] = [0, 0]), a = ans[e.key], t = ms[e.key] || 0;
      part[1]++; total += t;
      if (t > SEC[e.part] * 1000) r.slow.push(e.key);
      if (a === e.q.a) { r.ok++; part[0]++; continue; }
      if (a === undefined) r.blank++;
      r.wrong.push({ key: e.key, test: String(e.it.test), pick: a === undefined ? "" : LET[a] });
    }
    r.used = Math.round(total / 1000);
    return r;
  }

  function tagCounts(sheets) {
    const c = new Map();
    for (const s of Object.values(sheets || {})) for (const n of Object.values(s.notes || {})) for (const t of n.tags || []) c.set(t, (c.get(t) || 0) + 1);
    return [...c].sort((a, b) => b[1] - a[1]);
  }

  /* ---------- giao diện ---------- */
  const KEY = "toeic-mock-v1";
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const clock = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  let pane = "doc", paneItem = null, main, ctx, run = null, loaded = false, timer = null, last = 0, pick = { kind: "p5", test: null };

  const store = () => { try { run ? localStorage.setItem(KEY, JSON.stringify(run)) : localStorage.removeItem(KEY); } catch (e) {} };
  function restore() {
    if (loaded) return;
    loaded = true;
    try { run = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
  }
  /* đề đang làm chỉ lưu khoá câu; dựng lại từ kho đề trên máy */
  function current() {
    if (!run) return null;
    const by = new Map(ctx.bank.flatMap(entries).map(e => [e.key, e]));
    const p = run.keys.map(k => by.get(k));
    return p.every(Boolean) ? p : null;
  }
  const visible = () => main && main.isConnected && main.querySelector("[data-mock]") && !document.hidden;

  /* đồng hồ chỉ chạy khi đang mở màn này; thời gian cộng vào câu đang xem */
  function tick() {
    const now = Date.now(), d = now - last;
    last = now;
    if (!visible() || !run || run.done) return;
    const k = run.keys[run.i];
    run.ms[k] = (run.ms[k] || 0) + Math.min(d, 2000);
    store();
    clocks();
  }
  function clocks() {
    const p = current(), el = main.querySelector("#mktime");
    if (!p || !el) return;
    const used = Object.values(run.ms).reduce((a, b) => a + b, 0) / 1000, left = Math.ceil(limit(p) - used), e = p[run.i];
    el.textContent = left >= 0 ? clock(left) : "+" + clock(-left);
    el.classList.toggle("over", left < 0);
    main.querySelector("#mkq").textContent = `câu này ${clock(Math.floor((run.ms[e.key] || 0) / 1000))}, mục tiêu ${clock(SEC[e.part])}`;
  }

  function render(el, c) {
    main = el; ctx = c;
    restore();
    if (!ctx.bank.length) { main.innerHTML = `<div data-mock class="card empty">Chưa có đề trên thiết bị này. Mở <b>Luyện đề</b> để nạp đề trước.</div>`; return; }
    last = Date.now();
    if (!timer) timer = setInterval(tick, 1000);
    if (!run) return setup();
    const p = current();
    if (!p) {
      main.innerHTML = `<div data-mock class="card empty">Đề đang làm dở không còn đủ câu trên thiết bị này. <button class="btn" id="mkdrop">Bỏ đề này</button></div>`;
      main.querySelector("#mkdrop").onclick = () => { run = null; store(); render(main, ctx); };
      return;
    }
    question(p);
  }

  function setup() {
    const tests = [...new Set(ctx.bank.map(i => String(i.test)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    if (pick.test === null || pick.test && !tests.includes(pick.test)) pick.test = tests[0];
    const past = Object.values(ctx.history()).sort((a, b) => b.t - a.t).slice(0, 5);
    const card = Object.entries(KINDS).map(([k, [name, quota]]) => {
      const p = paper(ctx.bank, k, pick.test, () => 0.5), want = Object.values(quota).reduce((a, b) => a + b, 0);
      return `<label class="mkkind"><input type="radio" name="mkkind" value="${k}"${pick.kind === k ? " checked" : ""}${p.length ? "" : " disabled"}><b>${name}</b><small>${p.length < want ? `${p.length}/${want} câu có sẵn` : `${want} câu`} · ${Math.round(limit(p) / 60)} phút</small></label>`;
    }).join("");
    main.innerHTML = `<div data-mock class="mock"><section class="card setup">
      <div class="mkkinds">${card}</div>
      <label class="opt">Đề <select id="mktest"><option value="">Trộn mọi đề</option>${tests.map(t => `<option value="${esc(t)}"${pick.test === t ? " selected" : ""}>Test ${esc(t)}</option>`).join("")}</select></label>
      <div><button class="btn pri" id="mkstart">Bắt đầu làm bài <kbd>↵</kbd></button></div>
      <p class="hint">Làm liền một mạch, nộp xong mới thấy đáp án. Đồng hồ dừng khi bạn rời màn này. Hết giờ vẫn làm tiếp được, phần lố được tính riêng.</p></section>
      ${past.length ? `<section class="card mkpastbox"><h3>Các lần gần đây</h3><ul class="mkpast">${past.map(h => `<li><span>${esc(new Date(h.t).toLocaleDateString("vi-VN", { day: "2-digit", month: "2-digit" }))} · ${esc(KINDS[h.kind][0])}${h.test ? " · Test " + esc(h.test) : ""}</span><b>${h.ok}/${h.n}</b><small>${clock(h.used)}</small></li>`).join("")}</ul></section>` : ""}</div>`;
    main.querySelectorAll("[name=mkkind]").forEach(r => r.onchange = () => { pick.kind = r.value; });
    main.querySelector("#mktest").onchange = e => { pick.test = e.target.value; setup(); };
    main.querySelector("#mkstart").onclick = start;
  }

  function start() {
    const p = paper(ctx.bank, pick.kind, pick.test);
    if (!p.length) { ctx.toast("Đề này chưa có câu cho phần đã chọn."); return; }
    run = { kind: pick.kind, test: pick.test, keys: p.map(e => e.key), i: 0, ans: {}, ms: {}, flag: {}, done: false };
    last = Date.now();
    store(); question(p);
    main.scrollIntoView();
  }

  function question(p) {
    const e = p[run.i], done = run.done, chosen = run.ans[e.key], docs = e.it.docs || [];
    const answered = Object.keys(run.ans).length;
    /* màn hẹp: chỉ hiện đoạn văn hoặc câu hỏi; sang bài đọc mới thì về đoạn văn */
    if (paneItem !== e.it.id) { paneItem = e.it.id; pane = "doc"; }
    const swap = docs.length ? `<div class="mkpane" role="group" aria-label="Xem">${[["doc", "Đoạn văn"], ["q", "Câu hỏi"]].map(([v, t]) => `<button class="btn sm" data-pane="${v}" aria-pressed="${pane === v}">${t}</button>`).join("")}<kbd>v</kbd></div>` : "";
    /* đề trộn đánh số liền 1, 2, 3…; số gốc chỉ còn dùng để chỉ chỗ trống trong bài đọc */
    const no = i => run.test ? p[i].n : i + 1;
    const head = done ? summary(p) : `<section class="card mkbar"><div><b id="mktime" class="mktime"></b><small id="mkq"></small></div><span>Đã tô <b>${answered}</b>/${p.length}</span><button class="btn pri" id="mksubmit">Nộp bài</button>${swap}</section>`;
    const stem = e.q.q || (e.part === 6 ? `Chọn đáp án phù hợp nhất cho chỗ trống số ${e.n}.` : "");
    const opts = e.q.o.map((o, k) => `<button class="choice${done ? (k === e.q.a ? " right" : k === chosen ? " wrong" : "") : k === chosen ? " pick" : ""}" data-k="${k}"${done ? " disabled" : ""}><span class="ltr">${LET[k]}</span><span>${esc(o)}</span></button>`).join("");
    const sheet = p.map((x, i) => {
      const a = run.ans[x.key], cls = a === undefined ? "" : !done ? " fill" : a === x.q.a ? " ok" : " no";
      return `<li class="${i === run.i ? "cur" : ""}"><button class="num" data-i="${i}" aria-label="Tới câu ${no(i)}">${no(i)}</button>${[0, 1, 2, 3].map(k => `<button class="bub${a === k ? cls : ""}" data-i="${i}" data-b="${k}" aria-label="Câu ${no(i)}, đáp án ${LET[k]}" aria-pressed="${a === k}">${LET[k]}</button>`).join("")}<span class="mk">${run.flag[x.key] ? "⚑" : done && a !== x.q.a ? "✗" : ""}</span></li>`;
    }).join("");
    const y = main.querySelector(".omr");
    const keep = y ? y.scrollTop : 0;
    main.innerHTML = `<div data-mock class="mock">${head}${done ? swap : ""}<div class="exsplit${docs.length ? " wide" : ""}"><div class="mkbody">
      <div class="mkgrid${docs.length ? " two" : ""}" data-show="${pane}">${docs.length ? `<section class="card pass">${docs.map(d => ctx.docHtml(d, [e.n], e.part)).join("")}</section>` : ""}
      <div><section class="card qcard"><div class="qh">Test ${esc(e.it.test)} · Câu ${no(run.i)}${!run.test && e.part !== 5 ? ` (số ${e.n} trong bài)` : ""} · Part ${e.part}${done ? ` · làm trong ${clock(Math.round((run.ms[e.key] || 0) / 1000))}` : ""}</div><div class="qs">${esc(stem)}</div><div class="choices">${opts}</div>
      ${done && e.q.e ? `<div class="fb ${chosen === e.q.a ? "ok" : "no"}"><b>Giải thích:</b> ${esc(e.q.e)}</div>` : ""}</section>
      <div class="exfoot"><button class="btn" id="mkprev"${run.i ? "" : " disabled"}>← Câu trước <kbd>k</kbd></button>${done ? "" : `<button class="btn" id="mkflag" aria-pressed="${!!run.flag[e.key]}">⚑ ${run.flag[e.key] ? "Bỏ cờ" : "Cắm cờ"} <kbd>f</kbd></button>`}<button class="btn${done ? "" : " pri"}" id="mknext"${run.i < p.length - 1 ? "" : " disabled"}>Câu sau <kbd>j</kbd></button></div></div></div></div>
      <aside class="card omrbox"><h2>Phiếu trả lời</h2><ol class="omr">${sheet}</ol></aside></div></div>`;
    const list = main.querySelector(".omr"), cur = list.querySelector("li.cur");
    list.scrollTop = keep;
    const top = cur.offsetTop - list.offsetTop;
    if (top < list.scrollTop || top > list.scrollTop + list.clientHeight - cur.offsetHeight) list.scrollTop = top - list.clientHeight / 3;
    main.querySelectorAll("[data-pane]").forEach(b => b.onclick = () => show(b.dataset.pane));
    main.querySelectorAll(".choice").forEach(b => b.onclick = () => answer(p, run.i, +b.dataset.k));
    main.querySelectorAll("[data-i]").forEach(b => b.onclick = () => (b.dataset.b === undefined || run.done ? move(p, +b.dataset.i) : answer(p, +b.dataset.i, +b.dataset.b)));
    const on = (id, f) => { const b = main.querySelector(id); if (b) b.onclick = f; };
    on("#mkprev", () => move(p, run.i - 1));
    on("#mknext", () => move(p, run.i + 1));
    on("#mkflag", () => flag(p));
    on("#mksubmit", () => submit(p));
    on("#mkfix", () => ctx.toHomework(run.result.wrong));
    on("#mknew", () => { run = null; store(); render(main, ctx); });
    if (!done) clocks();
  }

  function summary(p) {
    const r = run.result, lim = limit(p), num = new Map(p.map((e, i) => [e.key, [run.test ? e.n : i + 1, i]]));
    const chips = keys => keys.map(k => `<button class="btn sm" data-i="${num.get(k)[1]}">${num.get(k)[0]}</button>`).join("");
    return `<section class="card mksum"><div class="mkscore"><b>${r.ok}/${r.n}</b><span>${Math.round(r.ok / r.n * 100)}% đúng${r.blank ? ` · bỏ trống ${r.blank}` : ""}</span></div>
      <p>${Object.entries(r.parts).map(([k, [a, b]]) => `Part ${k}: <b>${a}/${b}</b>`).join(" · ")}<br>Hết <b>${clock(r.used)}</b> trên ${clock(lim)}${r.used > lim ? `, lố ${clock(r.used - lim)}` : ""}.</p>
      ${r.wrong.length ? `<div class="mkchips"><span>Câu sai</span>${chips(r.wrong.map(w => w.key))}</div>` : ""}
      ${r.slow.length ? `<div class="mkchips"><span>Câu làm quá giờ</span>${chips(r.slow)}</div>` : ""}
      <div class="hwact">${r.wrong.length ? `<button class="btn pri" id="mkfix">Chữa ${r.wrong.length} câu sai</button>` : ""}<button class="btn" id="mknew">Làm đề mới</button></div></section>`;
  }

  function show(v) {
    pane = v;
    const g = main.querySelector(".mkgrid");
    if (g) g.dataset.show = v;
    main.querySelectorAll("[data-pane]").forEach(b => b.setAttribute("aria-pressed", b.dataset.pane === v));
  }
  function answer(p, i, k) {
    if (run.done) return;
    const key = p[i].key;
    run.i = i;
    if (run.ans[key] === k) delete run.ans[key]; else run.ans[key] = k;
    store(); question(p);
  }
  function move(p, i) {
    if (i < 0 || i >= p.length) return;
    tick();
    run.i = i;
    store(); question(p);
  }
  function flag(p) {
    const k = p[run.i].key;
    if (run.flag[k]) delete run.flag[k]; else run.flag[k] = 1;
    store(); question(p);
  }
  function submit(p) {
    const blank = p.length - Object.keys(run.ans).length;
    if (blank && !confirm(`Còn ${blank} câu chưa tô. Vẫn nộp bài?`)) return;
    tick();
    run.done = true;
    run.result = score(p, run.ans, run.ms);
    run.i = 0;
    store();
    ctx.finish(p.filter(e => run.ans[e.key] !== undefined).map(e => ({ key: e.key, pick: run.ans[e.key], ok: run.ans[e.key] === e.q.a })),
      { t: Date.now(), kind: run.kind, test: run.test, ok: run.result.ok, n: run.result.n, used: run.result.used });
    question(p);
    main.scrollIntoView();
  }

  /* -> true nếu đã dùng phím */
  function key(k) {
    if (!visible()) return false;
    if (!run) { if (k === "Enter" && main.querySelector("#mkstart")) { start(); return true; } return false; }
    const p = current();
    if (!p) return false;
    const idx = { a: 0, b: 1, c: 2, d: 3, 1: 0, 2: 1, 3: 2, 4: 3 }[k.toLowerCase()];
    if (k === "j" || k === "ArrowRight") move(p, run.i + 1);
    else if (k === "k" || k === "ArrowLeft") move(p, run.i - 1);
    else if (k === "f" && !run.done) flag(p);
    else if (k === "v" && main.querySelector(".mkpane")) show(pane === "doc" ? "q" : "doc");
    else if (idx !== undefined && !run.done) answer(p, run.i, idx);
    else return false;
    return true;
  }

  const api = { paper, limit, score, tagCounts, render, key, KINDS };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.Mock = api;
})(typeof window !== "undefined" ? window : globalThis);
