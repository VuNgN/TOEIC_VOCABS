/* Tab "Bài tập": chọn câu làm sai, tự ghi chú theo yêu cầu của cô giáo, xuất PDF để nộp.
   Part 5, 6: ghi lỗi ngữ pháp + dịch lại câu. Part 7: từ đồng nghĩa đáp án ↔ dẫn chứng + dịch câu hỏi, đáp án, bài đọc. */
(function (root) {
  "use strict";
  const LET = "ABCD", KEY = "toeic-homework-v1";
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);
  const testName = t => `Test ${t}`;

  function questions(bank, test) {
    const out = [];
    for (const item of bank) if (String(item.test) === String(test))
      for (const q of item.qs) out.push({ key: item.id + "#" + q.n, item, q });
    return out.sort((a, b) => a.item.part - b.item.part || a.q.n - b.q.n);
  }
  function grouped(bank, test, sel) {
    const want = new Set(sel), parts = [];
    for (const e of questions(bank, test)) {
      if (!want.has(e.key)) continue;
      let p = parts[parts.length - 1];
      if (!p || p.part !== e.item.part) parts.push(p = { part: e.item.part, groups: [] });
      let g = p.groups[p.groups.length - 1];
      if (!g || g.item !== e.item) p.groups.push(g = { item: e.item, list: [] });
      g.list.push(e);
    }
    return parts;
  }
  /* mỗi trang: 5 câu Part 5, hoặc một bài đọc Part 6/7 cùng các câu đã chọn của bài */
  function paginate(parts, size = 5) {
    const out = [];
    for (const p of parts) {
      if (p.part !== 5) { for (const g of p.groups) out.push({ part: p.part, groups: [g] }); continue; }
      for (let i = 0; i < p.groups.length; i += size) out.push({ part: 5, groups: p.groups.slice(i, i + size) });
    }
    return out;
  }
  const numsOf = pg => pg.groups.flatMap(g => g.list.map(e => e.q.n));

  const filled = v => Array.isArray(v) ? v.some(filled) : typeof v === "string" ? v.trim() !== "" : v === true;
  const written = n => !!n && ["note", "tags", "sent", "tq", "to", "syn", "spoken"].some(k => filled(n[k]));
  function unfinished(bank, test, sheet) {
    return grouped(bank, test, sheet.sel).flatMap(p => p.groups.flatMap(g => g.list))
      .filter(e => !written(sheet.notes[e.key])).map(e => e.q.n);
  }

  const TAGS = ["Giới từ", "Liên từ", "Từ loại", "Thì", "Từ vựng", "Đọc vội"];
  const TAGS7 = ["Từ đồng nghĩa", "Suy luận", "Từ vựng", "Đọc vội"];
  const why = n => [(n.tags || []).join(", "), (n.note || "").trim()].filter(Boolean).join(" — ");

  /* "102a 105 c 131:b" -> [[102,"A"],[105,"C"],[131,"B"]]; không ghi chữ thì để trống */
  function parseQuick(text) {
    const got = new Map();
    for (const m of String(text).matchAll(/(?<![\w])(1\d\d|200)(?:\s*[:.=\-]?\s*([a-d])(?![\w]))?(?![\d])/gi))
      got.set(+m[1], m[2] ? m[2].toUpperCase() : "");
    return [...got];
  }

  function passageHTML(item) {
    return item.docs.map(d => `<div class="doc"><div class="dl">${esc(d.label)}</div>${d.blocks.map(b => {
      if (typeof b === "string") return `<p>${esc(b).replace(/\n/g, "<br>")}</p>`;
      if (b.img) return `<img src="${esc(b.img)}" alt="${esc(d.label)}">`;
      const rows = b.hdr || b.table || [];
      return `${b.title ? `<p><b>${esc(b.title)}</b></p>` : ""}<table>${rows.map(r => `<tr>${r.map(c => `<td>${esc(c)}</td>`).join("")}</tr>`).join("")}</table>`;
    }).join("")}</div>`).join("");
  }
  const line = (label, text) => filled(text || "") ? `<div class="ln"><span class="lb">${label}</span><span>${esc(text.trim()).replace(/\n/g, "<br>")}</span></div>` : "";

  function cardHTML(e, n, part) {
    const opts = e.q.o.map((o, i) => {
      const right = i === e.q.a, wrong = !right && n.pick === LET[i];
      const tr = part === 7 && n.to && n.to[i] ? `<div class="tr">→ ${esc(n.to[i])}</div>` : "";
      const mine = n.pick === LET[i] ? " <em>✗ em chọn</em>" : "";
      return `<li class="${right ? "right" : wrong ? "wrong" : ""}"><b>(${LET[i]})</b> ${esc(o)}${right ? ` <em>✓ đáp án đúng${mine ? " · em chọn" : ""}</em>` : mine}${tr}</li>`;
    }).join("");
    const syn = (n.syn || []).filter(r => filled(r));
    const vs = n.pick ? `<span class="vs">Em chọn <b>${esc(n.pick)}</b> · Đáp án đúng <b>${LET[e.q.a]}</b></span>` : "";
    return `<article><h4>Câu ${e.q.n}${vs}</h4>${e.q.q ? `<div class="stem">${esc(e.q.q)}</div>` : ""}<ul>${opts}</ul>
      ${line("Câu trong bài", n.sent)}${line(part === 7 ? "Dịch câu hỏi" : "Dịch câu", n.tq)}${line(part === 7 ? "Ghi chú" : "Lỗi ngữ pháp", why(n))}
      ${syn.length ? `<table class="syn"><tr><th>Trong đáp án / câu hỏi</th><th>Dẫn chứng trong bài đọc</th></tr>${syn.map(r => `<tr><td>${esc(r[0])}</td><td>${esc(r[1])}</td></tr>`).join("")}</table>` : ""}
      ${n.spoken ? `<div class="spoken">☑ Đã dịch to</div>` : ""}</article>`;
  }

  function report(bank, test, sheet, who) {
    const parts = grouped(bank, test, sheet.sel);
    const sum = parts.map(p => `<tr><th>Part ${p.part}</th><td>${p.groups.flatMap(g => g.list).map(e => e.q.n).join(", ")}</td><td>${p.groups.reduce((s, g) => s + g.list.length, 0)} câu</td></tr>`).join("");
    return `<header><h1>Chữa bài Reading — ${esc(testName(test))}</h1>
      <div class="who">${who.name ? `Học viên: <b>${esc(who.name)}</b>` : ""}${who.cls ? ` · Lớp: <b>${esc(who.cls)}</b>` : ""} · Ngày: ${esc(who.date)}</div>
      <table class="sum">${sum}</table></header>` + parts.map(p => `<section><h2>Part ${p.part}</h2>${p.groups.map(g => {
      const tp = (sheet.passages || {})[g.item.id] || "";
      const pass = g.item.part === 5 ? "" : `<div class="pass"><h3>Bài đọc — câu ${g.item.range.join("–")}</h3>${passageHTML(g.item)}${line("Dịch bài đọc", tp)}</div>`;
      return pass + g.list.map(e => cardHTML(e, sheet.notes[e.key] || {}, p.part)).join("");
    }).join("")}</section>`).join("");
  }

  /* ---------- giao diện ---------- */
  let data = null, ctx = null, main = null, tabs = {}, page = 0, pageTest = null, showPick = null, goKey = null, total = 0, at5 = 0;
  function load() {
    if (data) return data;
    try { data = JSON.parse(localStorage.getItem(KEY)); } catch (e) {}
    return data = Object.assign({ name: "", cls: "", test: "", sheets: {} }, data);
  }
  let timer, changed = () => {};
  function save() {
    changed();
    clearTimeout(timer);
    timer = setTimeout(() => { try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { ctx && ctx.toast("Không lưu được ghi chú trên trình duyệt này."); } }, 250);
  }
  const sheetOf = t => data.sheets[t] || (data.sheets[t] = { sel: [], notes: {}, passages: {} });

  const area = (attrs, val, ph, rows) => `<textarea ${attrs} rows="${rows || 2}" placeholder="${esc(ph)}">${esc(val || "")}</textarea>`;
  function editor(e, n, part) {
    const k = `data-k="${esc(e.key)}"`;
    const syn = (n.syn && n.syn.length ? n.syn : [["", ""]]);
    return `<section class="card qcard hwq"><div class="qh">Câu ${e.q.n} · Part ${part}<button class="btn sm ghost" data-drop="${esc(e.key)}">Bỏ câu này</button></div>
      ${e.q.q ? `<div class="qs">${esc(e.q.q)}</div>` : ""}
      <div class="hwmine"><b>Em đã chọn:</b>${[...LET].map(x => `<button ${k} data-pick="${x}" aria-pressed="${n.pick === x}">${x}</button>`).join("")}<span>Đáp án đúng: <b>${LET[e.q.a]}</b></span></div>
      <div class="hwopts">${e.q.o.map((o, i) => `<button class="choice${i === e.q.a ? " right" : n.pick === LET[i] ? " wrong" : ""}" ${k} data-pick="${LET[i]}"><span class="ltr">${LET[i]}</span><span>${esc(o)}</span></button>`).join("")}</div>
      ${part === 6 ? area(`${k} data-f="sent"`, n.sent, "Câu chứa chỗ trống (chép từ bài)") : ""}
      <h3 class="hwwhy">Vì sao mình sai?</h3>
      ${area(`${k} data-f="note"`, n.note, part === 7 ? "Hiểu nhầm ở đâu" : "Sai ở đâu, điểm ngữ pháp nào", 3)}
      <div class="hwtags">${(part === 7 ? TAGS7 : TAGS).map(t => `<button type="button" ${k} data-tag="${t}" aria-pressed="${(n.tags || []).includes(t)}">${t}</button>`).join("")}</div>
      ${part === 7 ? `<label class="hwl">Từ đồng nghĩa: đáp án ↔ dẫn chứng</label>${syn.map((r, i) => `<div class="hwsyn"><input ${k} data-syn="${i}" data-c="0" value="${esc(r[0])}" placeholder="Trong đáp án"><span>↔</span><input ${k} data-syn="${i}" data-c="1" value="${esc(r[1])}" placeholder="Trong bài đọc"></div>`).join("")}<button class="btn sm ghost" data-addsyn="${esc(e.key)}">+ Thêm cặp từ</button>
        <label class="hwl">Dịch câu hỏi và đáp án</label>${area(`${k} data-f="tq"`, n.tq, "Dịch câu hỏi")}${e.q.o.map((o, i) => `<div class="hwto"><b>${LET[i]}</b><input ${k} data-to="${i}" value="${esc((n.to || [])[i] || "")}" placeholder="Dịch đáp án ${LET[i]}"></div>`).join("")}`
      : `<label class="hwl">Dịch câu</label>${area(`${k} data-f="tq"`, n.tq, "Dịch lại cả câu")}`}
      <label class="opt hwsp"><input type="checkbox" ${k} data-f="spoken"${n.spoken ? " checked" : ""}> Đã dịch to</label>
      <div class="hwact"><button type="button" class="btn pri" data-next="${esc(e.key)}">Lưu và sang câu sau <kbd>j</kbd></button><button type="button" class="btn" data-word="${esc(e.key)}">Thêm vào sổ <kbd>a</kbd></button></div></section>`;
  }

  /* Part 6, 7: bài đọc bên trái, mỗi lần một câu (hoặc phần dịch bài) bên phải */
  function reading(cur, test, sheet) {
    const g = cur.groups[0], id = g.item.id;
    const at = tabs[id] === "doc" || g.list.some(e => e.key === tabs[id]) ? tabs[id] : g.list[0].key;
    tabs[id] = at;
    const tab = (v, text) => `<button data-qt="${esc(v)}" aria-pressed="${v === at}">${text}</button>`;
    const turnBtn = (to, text, name) => `<button data-go="${to}" aria-label="${name}" title="${name}"${to >= 0 && to < total ? "" : " disabled"}>${text}</button>`;
    const e = g.list.find(x => x.key === at);
    return `<div class="exgrid two" data-rd="hw:${esc(test)}:${esc(id)}" data-rdq="hw:${esc(test)}:${esc(id)}:${esc(at)}">
      <section class="card pass"><div class="qh">Part ${cur.part} · câu ${g.item.range.join("–")}</div>${g.item.docs.map(d => ctx.docHtml(d, g.list.map(x => x.q.n), cur.part)).join("")}</section>
      <div><nav class="hwqbar" aria-label="Câu của bài này">${turnBtn(page - 1, "‹", "Bài trước")}<span>${g.list.map(x => tab(x.key, x.q.n + (written(sheet.notes[x.key]) ? " ✓" : ""))).join("")}${tab("doc", "Dịch bài" + (filled(sheet.passages[id] || "") ? " ✓" : ""))}</span>${turnBtn(page + 1, "›", "Bài sau")}</nav>
      ${e ? editor(e, sheet.notes[e.key] || {}, cur.part) : `<section class="card qcard"><label class="hwl">Dịch bài đọc</label>${area(`data-pass="${esc(id)}"`, sheet.passages[id], "Dịch toàn bộ bài đọc", 18)}</section>`}</div></div>`;
  }

  /* cho phần đồng bộ: đọc, thay dữ liệu, và được báo khi có sửa */
  const getData = () => { const { test, ...rest } = load(); return rest; };
  function setData(d) {
    data = Object.assign({ name: "", cls: "", sheets: {} }, d, { test: load().test });
    for (const s of Object.values(data.sheets)) { s.sel = s.sel || []; s.notes = s.notes || {}; s.passages = s.passages || {}; }
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {}
  }
  const onChange = f => { changed = f; };

  function render(el, context) {
    main = el; ctx = context; load();
    const bank = ctx.bank;
    if (!bank.length) {
      main.innerHTML = `<div class="ex-wrap"><div class="card empty">Chưa có đề trên thiết bị này.<p><button class="btn pri" id="hwkho">Mở Kho đề để tải đề</button></p></div></div>`;
      main.querySelector("#hwkho").onclick = ctx.openKho;
      return;
    }
    const tests = [...new Set(bank.map(i => String(i.test)))].sort((a, b) => a.localeCompare(b, undefined, { numeric: true }));
    const test = tests.includes(data.test) ? data.test : tests[0];
    data.test = test;
    const sheet = sheetOf(test), sel = new Set(sheet.sel), all = questions(bank, test), parts = grouped(bank, test, sheet.sel);
    const pages = paginate(parts);
    if (pageTest !== test) { pageTest = test; page = 0; at5 = 0; }
    if (goKey) {
      const i = pages.findIndex(pg => pg.groups.some(g => g.list.some(e => e.key === goKey)));
      if (i >= 0) { page = i; if (pages[i].part !== 5) tabs[pages[i].groups[0].item.id] = goKey; }
      goKey = null;
    }
    total = pages.length;
    page = Math.max(0, Math.min(page, total - 1));
    const cur = pages[page];
    const pager = total > 1 ? `<nav class="hwpager" aria-label="Trang chữa bài"><button data-go="${page - 1}"${page ? "" : " disabled"}>‹ Trước</button>${pages.map((pg, i) => {
      const n = numsOf(pg), done = pg.groups.every(g => g.list.every(e => written(sheet.notes[e.key])));
      return `<button data-go="${i}" aria-current="${i === page}" title="Part ${pg.part}: câu ${n.join(", ")}"><small>P${pg.part}</small> ${n[0]}${n.length > 1 ? "–" + n[n.length - 1] : ""}${done ? " ✓" : ""}</button>`;
    }).join("")}<button data-go="${page + 1}"${page < total - 1 ? "" : " disabled"}>Sau ›</button></nav>` : "";
    const count = parts.reduce((s, p) => s + p.groups.reduce((a, g) => a + g.list.length, 0), 0);
    const wrong = all.filter(e => { const s = ctx.stats[e.key]; return s && s.last === false; });
    main.innerHTML = `<div class="ex-wrap hw"><section class="card hwhead">
        <div id="syncline">${ctx.syncHtml()}</div>
        <div class="hwrow"><label>Bộ đề <select id="hwtest">${tests.map(t => `<option value="${esc(t)}"${t === test ? " selected" : ""}>${esc(testName(t))}</option>`).join("")}</select></label>
          <label>Họ tên <input id="hwname" value="${esc(data.name)}"></label><label>Lớp <input id="hwcls" value="${esc(data.cls)}"></label></div>
        <details id="hwpick"${(showPick == null ? true : showPick) ? " open" : ""}><summary>Chọn các câu làm sai</summary>
        <div class="hwquick"><input id="hwq" placeholder="Nhập nhanh số câu và đáp án em đã chọn, vd: 102a 105c 131b" autocomplete="off"><button class="btn sm pri" id="hwadd">Thêm (Enter)</button></div>
        <p class="hint">Hoặc bấm vào số câu bên dưới rồi chọn đáp án ở từng câu.</p>
        ${[5, 6, 7].map(p => { const l = all.filter(e => e.item.part === p); return l.length ? `<div class="hwpart"><b>Part ${p}</b><div class="hwnums">${l.map(e => `<button data-n="${esc(e.key)}" aria-pressed="${sel.has(e.key)}">${e.q.n}${sel.has(e.key) && (sheet.notes[e.key] || {}).pick ? `<small>${esc(sheet.notes[e.key].pick)}</small>` : ""}</button>`).join("")}</div></div>` : ""; }).join("")}
        </details>
        <div class="hwrow"><span>Đã chọn <b>${count}</b> câu</span>${count ? `<button class="btn sm ghost" id="hwclear">Bỏ chọn hết</button>` : ""}</div>
      </section>
      ${cur ? `<div id="hwlist">${pager}${cur.part === 5
        ? `<h2 class="hwh">Part 5</h2>${cur.groups.map(g => g.list.map(e => editor(e, sheet.notes[e.key] || {}, 5)).join("")).join("")}`
        : reading(cur, test, sheet)}${pager}</div>` : ""}
      <div class="exfoot"><button class="btn pri" id="hwpdf"${count ? "" : " disabled"}>Xuất PDF</button></div>
      <p class="hint">Ghi chú được tự lưu trên trình duyệt này.${wrong.length ? ` <button class="btn sm ghost" id="hwwrong">Thêm ${wrong.length} câu đang sai trong Luyện đề</button>` : ""}</p>
      <p class="hint">Phím tắt khi không gõ chữ: <kbd>h</kbd>/<kbd>l</kbd> trang trước/sau · <kbd>j</kbd>/<kbd>k</kbd> câu sau/trước · <kbd>i</kbd> viết ghi chú · <kbd>a</kbd> thêm vào sổ · <kbd>f</kbd> tập trung · <kbd>g</kbd> lên đầu · <kbd>G</kbd> xuống cuối.</p>
      <div class="hwjump"><button id="hwtop" aria-label="Lên đầu" title="Lên đầu (g)">↑</button><button id="hwend" aria-label="Xuống cuối" title="Xuống cuối (G)">↓</button></div></div>`;
    ctx.bindSync();
    bind(test, sheet);
  }

  function bind(test, sheet) {
    const $ = s => main.querySelector(s), each = (s, f) => main.querySelectorAll(s).forEach(f);
    const again = () => { save(); render(main, ctx); };
    const note = k => sheet.notes[k] || (sheet.notes[k] = {});
    $("#hwtest").onchange = e => { data.test = e.target.value; again(); };
    $("#hwname").oninput = e => { data.name = e.target.value; save(); };
    $("#hwcls").oninput = e => { data.cls = e.target.value; save(); };
    const toggle = k => { const i = sheet.sel.indexOf(k); if (i < 0) { sheet.sel.push(k); goKey = k; } else sheet.sel.splice(i, 1); again(); };
    each("[data-n]", b => b.onclick = () => toggle(b.dataset.n));
    each("[data-drop]", b => b.onclick = () => toggle(b.dataset.drop)); /* ghi chú vẫn giữ, chọn lại là thấy */
    if ($("#hwclear")) $("#hwclear").onclick = () => { if (confirm("Bỏ chọn tất cả câu? Ghi chú vẫn được giữ.")) { sheet.sel = []; again(); } };
    const addQuick = () => {
      const typed = parseQuick($("#hwq").value);
      if (!typed.length) { ctx.toast("Nhập số câu, vd: 102a 105c"); return; }
      const byN = new Map(questions(ctx.bank, test).map(e => [e.q.n, e.key])), miss = [];
      for (const [n, pick] of typed) {
        const k = byN.get(n);
        if (!k) { miss.push(n); continue; }
        if (!sheet.sel.includes(k)) sheet.sel.push(k);
        if (pick) note(k).pick = pick;
        if (!goKey) goKey = k;
      }
      again();
      if (miss.length) ctx.toast(`Bộ đề này không có câu ${miss.join(", ")}.`);
      main.querySelector("#hwq").focus();
    };
    $("#hwadd").onclick = addQuick;
    $("#hwq").onkeydown = e => { if (e.key === "Enter") { e.preventDefault(); addQuick(); } };
    if ($("#hwwrong")) $("#hwwrong").onclick = () => {
      for (const e of questions(ctx.bank, test)) { const s = ctx.stats[e.key]; if (s && s.last === false && !sheet.sel.includes(e.key)) sheet.sel.push(e.key); }
      again();
    };
    each("[data-pick]", b => b.onclick = () => { const n = note(b.dataset.k); n.pick = n.pick === b.dataset.pick ? "" : b.dataset.pick; again(); });
    each("[data-f]", el => el.oninput = el.onchange = () => { note(el.dataset.k)[el.dataset.f] = el.type === "checkbox" ? el.checked : el.value; save(); });
    each("[data-to]", el => el.oninput = () => { const n = note(el.dataset.k); (n.to || (n.to = ["", "", "", ""]))[+el.dataset.to] = el.value; save(); });
    each("[data-syn]", el => el.oninput = () => {
      const n = note(el.dataset.k), s = n.syn || (n.syn = []);
      for (let i = 0; i <= +el.dataset.syn; i++) if (!s[i]) s[i] = ["", ""];
      s[+el.dataset.syn][+el.dataset.c] = el.value; save();
    });
    each("[data-addsyn]", b => b.onclick = () => { const n = note(b.dataset.addsyn); if (!n.syn || !n.syn.length) n.syn = [["", ""]]; n.syn.push(["", ""]); again(); });
    each("[data-pass]", el => el.oninput = () => { sheet.passages[el.dataset.pass] = el.value; save(); });
    $("#hwpick").ontoggle = e => { showPick = e.target.open; };
    each("[data-go]", b => b.onclick = () => turn(+b.dataset.go));
    each("[data-tag]", b => b.onclick = () => {
      const n = note(b.dataset.k), t = n.tags || (n.tags = []), i = t.indexOf(b.dataset.tag);
      if (i < 0) t.push(b.dataset.tag); else t.splice(i, 1);
      again();
    });
    const cards = [...main.querySelectorAll(".hwq")];
    cards.forEach((c, i) => { c.addEventListener("focusin", () => mark(i)); c.addEventListener("pointerdown", () => mark(i)); });
    mark(Math.min(at5, Math.max(0, cards.length - 1)));
    each("[data-next]", b => b.onclick = () => { mark(cards.indexOf(b.closest(".hwq"))); next(1); });
    each("[data-word]", b => b.onclick = () => {
      const e = questions(ctx.bank, test).find(x => x.key === b.dataset.word);
      ctx.addWord(e, sheet.notes[e.key] || {});
    });
    each("[data-qt]", b => b.onclick = () => showTab(b.dataset.qt));
    $("#hwtop").onclick = () => key("g");
    $("#hwend").onclick = () => key("G");
    if ($("#hwpdf")) $("#hwpdf").onclick = () => exportPDF(test, sheet);
  }

  /* Part 5 có nhiều câu một trang: j/k di chuyển con trỏ giữa các câu */
  function mark(i) {
    const cards = main.querySelectorAll(".hwq");
    at5 = i;
    cards.forEach((c, j) => c.classList.toggle("cur", cards.length > 1 && j === i));
  }
  function next(d) {
    if (main.querySelector("[data-qt]")) {
      if (!step(d)) turn(page + d);
      return;
    }
    const cards = main.querySelectorAll(".hwq"), i = at5 + d;
    if (cards[i]) { mark(i); cards[i].scrollIntoView({ block: "start", behavior: "smooth" }); return; }
    if (page + d < 0 || page + d >= total) return;
    at5 = d > 0 ? 0 : 99; turn(page + d);
  }
  function turn(i) {
    if (i < 0 || i >= total) return;
    page = i; render(main, ctx);
    const l = main.querySelector(".exgrid.two") || main.querySelector("#hwlist");
    if (l) l.scrollIntoView();
  }
  function showTab(v) {
    const b = main.querySelector("[data-qt]"), g = b && b.closest(".exgrid");
    if (!g) return;
    tabs[g.dataset.rd.split(":").slice(2).join(":")] = v;
    render(main, ctx);
  }
  function step(d) {
    const all = [...main.querySelectorAll("[data-qt]")], i = all.findIndex(b => b.getAttribute("aria-pressed") === "true") + d;
    if (!all[i]) return false;
    showTab(all[i].dataset.qt);
    return true;
  }
  function key(k) {
    if (!main) return false;
    if (k === "h" || k === "ArrowLeft") turn(page - 1);
    else if (k === "l" || k === "ArrowRight") turn(page + 1);
    else if (k === "j" || k === "k") next(k === "j" ? 1 : -1);
    else if (k === "a" || k === "i") {
      const c = main.querySelectorAll(".hwq")[at5] || main.querySelector(".hwq");
      if (!c) return false;
      if (k === "a") c.querySelector("[data-word]").click(); else c.querySelector('[data-f="note"]').focus();
    }
    else if (k === "g") window.scrollTo({ top: 0 });
    else if (k === "G") window.scrollTo({ top: document.documentElement.scrollHeight });
    else return false;
    return true;
  }

  async function exportPDF(test, sheet) {
    const noPick = grouped(ctx.bank, test, sheet.sel).flatMap(p => p.groups.flatMap(g => g.list)).filter(e => !(sheet.notes[e.key] || {}).pick).map(e => e.q.n);
    if (noPick.length && !confirm(`Còn ${noPick.length} câu chưa chọn đáp án em đã chọn (${noPick.join(", ")}). Vẫn xuất PDF?`)) return;
    const todo = unfinished(ctx.bank, test, sheet);
    if (todo.length && !confirm(`Còn ${todo.length} câu chưa ghi chú (${todo.join(", ")}). Vẫn xuất PDF?`)) return;
    let box = document.getElementById("hwreport");
    if (!box) { box = document.createElement("div"); box.id = "hwreport"; document.body.appendChild(box); }
    box.innerHTML = report(ctx.bank, test, sheet, { name: data.name.trim(), cls: data.cls.trim(), date: new Date().toLocaleDateString("vi-VN") });
    await Promise.all([...box.querySelectorAll("img")].map(i => i.decode().catch(() => {})));
    const old = document.title;
    document.title = ["Chua bai", testName(test), data.name.trim()].filter(Boolean).join(" - ").replace(/[\\/:*?"<>|]/g, "-");
    document.body.classList.add("hwprinting");
    window.addEventListener("afterprint", () => { document.title = old; document.body.classList.remove("hwprinting"); }, { once: true });
    window.print();
  }

  /* bộ đề đầu tiên còn câu sai chưa ghi chú, cho màn Hôm nay */
  function pending(bank) {
    const d = load();
    for (const [test, sheet] of Object.entries(d.sheets)) {
      const nums = unfinished(bank, test, sheet);
      if (nums.length) return { test, n: nums.length };
    }
    return null;
  }
  const open = test => { load().test = test; };
  /* câu sai từ Thi thử: đưa vào phiếu chữa của đúng đề, giữ ghi chú đã có */
  function addWrong(list) {
    const d = load();
    for (const { test, key, pick } of list) {
      const s = d.sheets[test] || (d.sheets[test] = { sel: [], notes: {}, passages: {} });
      if (!s.sel.includes(key)) s.sel.push(key);
      if (pick) (s.notes[key] || (s.notes[key] = {})).pick = pick;
    }
    save();
  }

  const api = { addWrong, pending, open, questions, grouped, paginate, unfinished, parseQuick, report, render, key, getData, setData, onChange };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Homework = api;
})(typeof window !== "undefined" ? window : globalThis);
