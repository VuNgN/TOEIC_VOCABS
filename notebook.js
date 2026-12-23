/* Sổ của tôi: folder từ vựng riêng của từng tài khoản Google.
   Cache trên máy theo uid; đồng bộ đi cùng userdata/{uid}. */
(function (root) {
  "use strict";
  const KEY = "toeic-notebooks-v1:";
  const DAYS = [0, 1, 3, 7, 14];
  let uid = null, data = null, changed = () => {};

  const str = v => (typeof v === "string" ? v.trim() : "");
  const WORD = ["w", "pos", "q", "ipa", "vi", "ctx", "note", "fam", "ex", "ans", "fix"];
  /* file mẫu dùng cho phần hướng dẫn định dạng */
  const SAMPLE = {
    kind: "toeic-notebook", name: "Từ của tôi",
    words: [{ w: "postpone", pos: "v", q: "101", ipa: "poʊstˈpoʊn", vi: "hoãn lại", ctx: "The meeting was postponed.", note: "postpone + V-ing", fam: "postponement (n)", ex: "We had to ___ the trip.", ans: "postpone", fix: "không dùng postpone + to V" }],
    gram: [{ t: "Sau giới từ dùng V-ing", f: "giới từ + V-ing", d: "Động từ đứng sau giới từ thêm -ing.", eg: "before leaving", quiz: "Call me before ___.", opts: ["leave", "leaving"], a: 1, q: "102" }],
    para: [["put off", "postpone", "103"]]
  };
  const HELP = [["kind", "luôn là \"toeic-notebook\""], ["name", "tên folder, bắt buộc"], ["words", "danh sách từ, bắt buộc; mỗi từ cần w và vi"],
    ["w / vi", "từ / nghĩa"], ["pos, ipa", "từ loại, phiên âm (không kèm dấu /)"], ["q", "số câu trong đề"], ["ctx", "câu chứa từ"], ["note, fam, fix", "ghi chú, họ từ, lỗi cần nhớ"],
    ["ex, ans", "câu ví dụ có ___ và từ điền vào (cho trắc nghiệm điền từ)"], ["gram", "ngữ pháp, không bắt buộc; cần t, opts, a (vị trí đáp án đúng, đếm từ 0)"], ["para", "paraphrase, không bắt buộc: [cụm gốc, cách nói khác, số câu]"]];
  /* -> folder đã làm sạch, ném Error nếu file không đúng */
  function parse(o) {
    const bad = m => { throw new Error(m); };
    if (!o || o.kind !== "toeic-notebook") bad("File này không phải folder sổ tay.");
    if (!str(o.name)) bad("Folder chưa có tên.");
    if (!Array.isArray(o.words)) bad("Folder không có danh sách từ.");
    const words = o.words.map((x, i) => {
      const out = {};
      for (const k of WORD) out[k] = str(String((x && x[k]) || ""));
      if (!out.w || !out.vi) bad(`Từ thứ ${i + 1} thiếu từ hoặc nghĩa.`);
      return out;
    });
    const gram = (Array.isArray(o.gram) ? o.gram : []).filter(g => g && str(g.t) && Array.isArray(g.opts) && g.opts[g.a] !== undefined);
    const para = (Array.isArray(o.para) ? o.para : []).filter(p => Array.isArray(p) && p.length >= 2);
    return { name: str(o.name), words, gram, para };
  }

  function setUser(id) {
    uid = id || null; data = null;
    if (!uid) return;
    try { data = JSON.parse(localStorage.getItem(KEY + uid)); } catch (e) {}
    if (!data || !data.folders) data = { folders: {} };
  }
  function persist() {
    try { localStorage.setItem(KEY + uid, JSON.stringify(data)); } catch (e) {}
    changed();
  }
  const getData = () => (data ? JSON.parse(JSON.stringify(data)) : undefined);
  function setData(d) {
    if (!uid || !d) return;
    data = { folders: d.folders || {} };
    try { localStorage.setItem(KEY + uid, JSON.stringify(data)); } catch (e) {}
  }
  const findByName = name => Object.keys(data.folders).find(k => data.folders[k].name === name);
  function newId() { return "f" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
  /* nhập folder; trùng tên thì thay nội dung, giữ tiến độ ôn */
  function putFolder(f) {
    const id = findByName(f.name) || newId();
    const old = data.folders[id] || {}, has = new Set(f.words.map(w => w.w.toLowerCase()));
    const words = f.words.concat((old.words || []).filter(w => !has.has(w.w.toLowerCase())));
    data.folders[id] = Object.assign({}, f, { words, prog: old.prog || {} });
    persist();
    return id;
  }
  function addFolder(name) {
    return findByName(str(name)) || putFolder({ name: str(name), words: [], gram: [], para: [] });
  }
  function renameFolder(id, name) { if (data.folders[id] && str(name)) { data.folders[id].name = str(name); persist(); } }
  function removeFolder(id) { delete data.folders[id]; persist(); }

  /* thêm một từ (từ câu chữa sai); null nếu chưa đăng nhập, false nếu đã có */
  function addWord(name, word) {
    if (!data) return null;
    const id = addFolder(name), f = data.folders[id];
    const x = parse({ kind: "toeic-notebook", name: "x", words: [word] }).words[0];
    if (f.words.some(y => y.w.toLowerCase() === x.w.toLowerCase())) return false;
    f.words.push(x); persist();
    return true;
  }

  /* ---------- giao diện ---------- */
  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const V = { fid: null, tab: "list", q: "", cur: 0, open: new Set(), deck: null, flip: false, quiz: null, mode: "mean", g: false, help: false };
  const TABS = [["list", "Danh sách"], ["flash", "Flashcard"], ["quiz", "Trắc nghiệm"], ["gram", "Ngữ pháp"], ["para", "Paraphrase"]];
  let el = null, host = null;
  const $ = s => el.querySelector(s);
  const $$ = s => [...el.querySelectorAll(s)];
  const folder = () => data && data.folders[V.fid];
  const reset = () => Object.assign(V, { q: "", cur: 0, open: new Set(), deck: null, flip: false, quiz: null });
  const prog = w => folder().prog && folder().prog[w.w];
  const due = w => !prog(w) || prog(w).d <= Date.now();
  function grade(w, ok) {
    const f = folder(), l = ok ? Math.min(((prog(w) || {}).l || 0) + 1, 4) : 0;
    (f.prog || (f.prog = {}))[w.w] = { l, d: ok ? Date.now() + DAYS[l] * 864e5 : 0 };
    persist();
  }
  const blank = w => (w.ex && w.ex.includes("___") && w.ans ? w.ex : "");
  const details = w => [
    w.ctx && `<p>${w.ctx.startsWith("(") ? '<span class="hint">Phương án trong câu hỏi</span>' : "“" + esc(w.ctx) + "”"}</p>`,
    w.note && `<p>${esc(w.note)}</p>`,
    w.fam && `<p class="hint">${esc(w.fam)}</p>`,
    blank(w) && `<p>Ví dụ: ${esc(w.ex.replace("___", w.ans))}</p>`,
    w.fix && `<p style="color:var(--bad)">Lưu ý: ${esc(w.fix)}</p>`
  ].filter(Boolean).join("");
  const head = w => `<b style="font-size:1.15em">${esc(w.w)}</b> <span class="hint">${w.ipa ? "/" + esc(w.ipa) + "/ " : ""}${esc(w.pos)}${w.q ? " · câu " + esc(w.q) : ""}</span>`;
  const btn = (id, label, cls) => `<button class="btn sm ${cls || ""}" ${id}>${label}</button>`;

  function render(target, h) {
    el = target; if (h) host = h;
    if (!data) {
      el.innerHTML = `<div class="card nbc"><p><b>Sổ của tôi</b></p><p class="hint">Đăng nhập Google để mở các folder từ vựng của riêng bạn.</p>${host.loginHtml()}</div>`;
      host.bindLogin();
      return;
    }
    if (V.fid && !folder()) V.fid = null;
    if (!V.fid) return renderFolders();
    const f = folder();
    el.innerHTML = `<div class="card nbc"><p>${btn("data-back", "← Các folder", "ghost")} <b>${esc(f.name)}</b> <span class="hint">${f.words.length} từ · cần ôn ${f.words.filter(due).length}</span></p>
      <p>${TABS.map(([k, l]) => btn(`data-v="${k}"`, l, V.tab === k ? "pri" : "ghost")).join(" ")}</p></div>${host.syncHtml()}<div data-body></div>`;
    $("[data-back]").onclick = () => { V.fid = null; render(el); };
    $$("[data-v]").forEach(b => (b.onclick = () => { switchTab(b.dataset.v); }));
    ({ list: renderList, flash: renderFlash, quiz: renderQuiz, gram: renderGram, para: renderPara })[V.tab]($("[data-body]"));
  }
  function switchTab(t) { V.tab = t; reset(); render(el); }

  const helpHtml = () => `<p class="hint">File .json (UTF-8). Nhập trùng tên folder sẽ cập nhật folder đó.</p>
    <ul>${HELP.map(([k, v]) => `<li><b>${esc(k)}</b>: ${esc(v)}</li>`).join("")}</ul>
    <p class="hint">Ví dụ</p><pre style="overflow:auto;font-size:12px;user-select:all">${esc(JSON.stringify(SAMPLE, null, 2))}</pre>`;
  function renderFolders() {
    const ids = Object.keys(data.folders).sort((a, b) => data.folders[a].name.localeCompare(data.folders[b].name));
    el.innerHTML = `${host.syncHtml()}<div class="card nbc"><p><b>Folder của bạn</b></p>
      <p><input data-name placeholder="Tên folder mới" maxlength="60"> ${btn("data-new", "Tạo")} ${btn("data-imp", "Nhập folder từ file", "pri")}<input type="file" data-file accept=".json,application/json" hidden> ${btn(`data-help aria-expanded="${V.help}"`, "Định dạng file", "ghost")}</p>${V.help ? helpHtml() : ""}</div>` +
      (ids.length ? `<div class="shelf">${ids.map(id => {
        const f = data.folders[id], n = f.words.length, done = f.words.filter(w => f.prog && f.prog[w.w] && f.prog[w.w].l > 0).length, pct = n ? Math.round(done / n * 100) : 0;
        return `<div class="cover"><button type="button" class="book" data-open="${esc(id)}" aria-label="Mở ${esc(f.name)}"><span class="label"><b>${esc(f.name)}</b><small>${n} từ</small></span></button>
        <div class="bar"><i style="width:${pct}%"></i></div><div class="acts"><span>Đã thuộc ${pct}%</span>${btn(`data-ren="${esc(id)}"`, "Đổi tên", "ghost")}${btn(`data-del="${esc(id)}"`, "Xoá", "ghost")}</div></div>`;
      }).join("")}</div>` : '<p class="hint">Chưa có folder nào.</p>');
    $("[data-new]").onclick = () => { if (str($("[data-name]").value)) { addFolder($("[data-name]").value); render(el); } };
    $("[data-help]").onclick = () => { V.help = !V.help; render(el); };
    const file = $("[data-file]");
    $("[data-imp]").onclick = () => file.click();
    file.onchange = async () => {
      if (!file.files[0]) return;
      const owner = uid;
      try {
        const f = parse(JSON.parse(await file.files[0].text()));
        if (uid !== owner) return;
        if (findByName(f.name) && !confirm(`Đã có folder “${f.name}”. Cập nhật từ file? Tiến độ ôn và từ bạn tự thêm được giữ.`)) return;
        putFolder(f); render(el); host.toast(`Đã nhập ${f.words.length} từ vào “${f.name}”.`);
      } catch (e) { host.toast(e instanceof SyntaxError ? "File này không đọc được." : e.message); }
    };
    $$("[data-open]").forEach(b => (b.onclick = () => { V.fid = b.dataset.open; V.tab = "list"; reset(); render(el); }));
    $$("[data-ren]").forEach(b => (b.onclick = () => { const n = prompt("Tên mới", data.folders[b.dataset.ren].name); if (n) { renameFolder(b.dataset.ren, n); render(el); } }));
    $$("[data-del]").forEach(b => (b.onclick = () => { if (confirm(`Xoá folder “${data.folders[b.dataset.del].name}” ở mọi thiết bị?`)) { removeFolder(b.dataset.del); render(el); } }));
  }

  function renderList(box) {
    box.innerHTML = `<div class="card nbc"><p><input data-q placeholder="Tìm từ hoặc nghĩa ( / )" value="${esc(V.q)}"> <span class="hint">j/k chọn · Enter mở · gt đổi mục</span></p>
      <details><summary>Thêm từ</summary><p><input data-w placeholder="Từ"> <input data-vi placeholder="Nghĩa"> ${btn("data-add", "Thêm")}</p></details></div><div data-items></div>`;
    const items = box.querySelector("[data-items]");
    const draw = () => {
      const list = folder().words.filter(w => (w.w + " " + w.vi).toLowerCase().includes(V.q.toLowerCase()));
      V.cur = Math.max(0, Math.min(V.cur, list.length - 1));
      items.innerHTML = list.map((w, i) => `<details class="card nbc" data-w="${esc(w.w)}" ${V.open.has(w.w) ? "open" : ""} style="${i === V.cur ? "outline:2px solid var(--acc)" : ""}">
        <summary>${head(w)}<br>${esc(w.vi)}</summary>${details(w)}<p>${btn(`data-say="${i}"`, "🔊", "ghost")} ${btn(`data-rm="${i}"`, "Xoá từ", "ghost")}</p></details>`).join("") || '<p class="hint">Chưa có từ nào.</p>';
      items.querySelectorAll("details").forEach(d => (d.ontoggle = () => V.open[d.open ? "add" : "delete"](d.dataset.w)));
      items.querySelectorAll("[data-say]").forEach(b => (b.onclick = () => host.say(list[b.dataset.say].w)));
      items.querySelectorAll("[data-rm]").forEach(b => (b.onclick = () => {
        const w = list[b.dataset.rm];
        if (!confirm(`Xoá từ “${w.w}” khỏi folder?`)) return;
        folder().words = folder().words.filter(x => x !== w); persist(); render(el);
      }));
    };
    draw();
    box.querySelector("[data-q]").oninput = e => { V.q = e.target.value; V.cur = 0; draw(); };
    box.querySelector("[data-add]").onclick = () => {
      const w = str(box.querySelector("input[data-w]").value), vi = str(box.querySelector("[data-vi]").value);
      if (!w || !vi) return host.toast("Cần cả từ và nghĩa.");
      if (folder().words.some(x => x.w === w)) return host.toast("Từ này đã có.");
      folder().words.push(parse({ kind: "toeic-notebook", name: "x", words: [{ w, vi }] }).words[0]); persist(); render(el);
    };
  }

  const find = k => folder().words.find(w => w.w === k);
  function renderFlash(box) {
    if (!V.deck) V.deck = shuffle(folder().words.filter(due)).map(w => w.w);
    V.deck = V.deck.filter(find);
    const w = V.deck.length && find(V.deck[0]);
    if (!w) {
      box.innerHTML = `<div class="card nbc"><p>Không còn thẻ đến hạn.</p>${btn("data-all", "Ôn lại cả folder")}</div>`;
      box.querySelector("[data-all]").onclick = () => { V.deck = shuffle(folder().words).map(x => x.w); render(el); };
      return;
    }
    box.innerHTML = `<p class="hint">Còn ${V.deck.length} thẻ · Space lật · 1 quên · 2 nhớ</p><div class="card nbc" data-fc style="min-height:220px;cursor:pointer"><p>${head(w)}</p>${V.flip ? `<p><b>${esc(w.vi)}</b></p>${details(w)}` : '<p class="hint">Đoán nghĩa rồi chạm để lật</p>'}</div>
      <p>${btn("data-no", "1 · Quên", "ghost")} ${btn("data-yes", "2 · Nhớ", "pri")}</p>`;
    box.querySelector("[data-fc]").onclick = flip;
    box.querySelector("[data-no]").onclick = () => answer(false);
    box.querySelector("[data-yes]").onclick = () => answer(true);
  }
  function flip() { V.flip = !V.flip; render(el); }
  function answer(ok) {
    const k = V.deck && V.deck.shift(), w = k && find(k);
    if (!w) return;
    if (!ok) V.deck.splice(Math.min(4, V.deck.length), 0, k);
    V.flip = false; grade(w, ok); render(el);
  }

  function renderQuiz(box) {
    const words = folder().words;
    if (words.length < 4) { box.innerHTML = '<p class="hint">Cần ít nhất 4 từ để làm trắc nghiệm.</p>'; return; }
    const fill = V.mode === "fill";
    if (!V.quiz) {
      const pool = fill ? words.filter(blank) : words;
      V.quiz = { list: shuffle(pool).sort((a, b) => ((prog(a) || {}).l || 0) - ((prog(b) || {}).l || 0)).slice(0, 15).map(w => w.w), i: 0, score: 0, opts: null, done: null };
    }
    const q = V.quiz, val = x => (fill ? x.ans : x.vi), w = find(q.list[q.i]);
    const modes = `<p>${btn('data-m="mean"', "Chọn nghĩa", fill ? "ghost" : "pri")} ${btn('data-m="fill"', "Điền từ", fill ? "pri" : "ghost")}</p>`;
    if (!w) box.innerHTML = modes + `<div class="card nbc"><p>${q.list.length ? `Đúng ${q.score}/${q.list.length}` : "Folder chưa có câu điền từ."}</p>${btn("data-again", "Làm lượt mới")}</div>`;
    else {
      if (!q.opts) {
        const o = [val(w)];
        for (const x of shuffle(words).sort((a, b) => (b.pos === w.pos) - (a.pos === w.pos))) {
          const v = fill ? x.ans || x.w : x.vi;
          if (o.length < 4 && !o.some(y => y.toLowerCase() === v.toLowerCase())) o.push(v);
        }
        q.opts = shuffle(o);
      }
      const mark = o => (q.done === null ? "" : o === val(w) ? "border-color:var(--ok,#157347);font-weight:700" : o === q.done ? "border-color:var(--bad)" : "");
      box.innerHTML = modes + `<div class="card nbc"><p class="hint">Câu ${q.i + 1}/${q.list.length} · bấm 1–4</p><p style="font-size:1.15em">${fill ? esc(w.ex) : head(w)}</p>${fill ? `<p class="hint">Gợi ý: ${esc(w.vi)}</p>` : ""}
        ${q.opts.map((o, i) => `<p><button class="btn" data-o="${i}" style="width:100%;text-align:left;white-space:normal;${mark(o)}">${i + 1}. ${esc(o)}</button></p>`).join("")}
        ${q.done === null ? "" : `<p><b>${q.done === val(w) ? "Đúng" : "Sai, đáp án: " + esc(val(w))}</b></p>${details(w)}<p>${btn("data-next", "Câu tiếp (Enter)", "pri")}</p>`}</div>`;
    }
    box.querySelectorAll("[data-m]").forEach(b => (b.onclick = () => { V.mode = b.dataset.m; V.quiz = null; render(el); }));
    box.querySelectorAll("[data-o]").forEach(b => (b.onclick = () => pickOpt(+b.dataset.o)));
    const nx = box.querySelector("[data-next]"); if (nx) nx.onclick = nextQ;
    const ag = box.querySelector("[data-again]"); if (ag) ag.onclick = () => { V.quiz = null; render(el); };
  }
  function pickOpt(i) {
    const q = V.quiz, w = q && find(q.list[q.i]);
    if (!w || q.done !== null || !q.opts || q.opts[i] === undefined) return;
    q.done = q.opts[i];
    const ok = q.done === (V.mode === "fill" ? w.ans : w.vi);
    if (ok) q.score++;
    grade(w, ok); render(el);
  }
  function nextQ() { const q = V.quiz; if (!q || q.done === null) return; q.i++; q.opts = null; q.done = null; render(el); }

  function renderGram(box) {
    const g = folder().gram || [];
    box.innerHTML = g.map((x, i) => `<div class="card nbc"><p><b>${esc(x.t)}</b> <span class="hint">${x.q ? "câu " + esc(x.q) : ""}</span></p><p><mark>${esc(x.f)}</mark></p><p>${esc(x.d)}</p><p class="hint">“${esc(x.eg)}”</p><p>${esc(x.quiz)}</p>
      <p>${x.opts.map((o, j) => btn(`data-g="${i}" data-j="${j}"`, esc(o))).join(" ")}</p><p data-r></p></div>`).join("") || '<p class="hint">Folder này chưa có phần ngữ pháp.</p>';
    box.querySelectorAll("[data-g]").forEach(b => (b.onclick = () => {
      const x = g[b.dataset.g];
      b.closest(".card").querySelector("[data-r]").textContent = +b.dataset.j === +x.a ? "Đúng." : "Sai, đáp án: " + x.opts[x.a];
    }));
  }
  function renderPara(box) {
    box.innerHTML = (folder().para || []).map(p => `<details class="card nbc"><summary><b>${esc(p[0])}</b> <span class="hint">${p[2] ? "câu " + esc(p[2]) : ""}</span></summary><p><mark>${esc(p[1])}</mark></p></details>`).join("") || '<p class="hint">Folder này chưa có phần paraphrase.</p>';
  }

  /* -> true nếu đã dùng phím (chặn hành vi mặc định) */
  function key(k) {
    if (!el || !data || !folder()) return false;
    if (V.g && (k === "t" || k === "T")) {
      V.g = false;
      const i = TABS.findIndex(x => x[0] === V.tab);
      switchTab(TABS[(i + (k === "t" ? 1 : TABS.length - 1)) % TABS.length][0]);
      return true;
    }
    V.g = k === "g";
    if (V.tab === "list") {
      const items = $$("[data-items]>details");
      if (k === "/") { $("[data-q]").focus(); return true; }
      if ((k === "j" || k === "k") && items.length) {
        V.cur = Math.max(0, Math.min(items.length - 1, V.cur + (k === "j" ? 1 : -1)));
        items.forEach((d, i) => (d.style.outline = i === V.cur ? "2px solid var(--acc)" : ""));
        items[V.cur].scrollIntoView({ block: "nearest" });
        return true;
      }
      if (k === "Enter" && items[V.cur]) { items[V.cur].open = !items[V.cur].open; return true; }
    } else if (V.tab === "flash") {
      if (k === " ") { flip(); return true; }
      if (k === "1" || k === "2") { answer(k === "2"); return true; }
    } else if (V.tab === "quiz") {
      if (/^[1-4]$/.test(k)) { pickOpt(+k - 1); return true; }
      if (k === "Enter" && V.quiz && V.quiz.done !== null) { nextQ(); return true; }
    }
    return false;
  }

  const api = { SAMPLE, parse, setUser, getData, setData, addWord, addFolder, putFolder, renameFolder, removeFolder, render, key, onChange: f => (changed = f) };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.Notebook = api;
})(typeof window !== "undefined" ? window : globalThis);
