/* Khung Vở Nháp: mục lục, thanh dưới (điện thoại), thanh trạng thái kiểu Vim, bảng lệnh ":" và phím "g". */
(function (root) {
  "use strict";
  const GROUPS = [
    { id: "today", name: "Hôm nay", path: "hôm-nay", items: [] },
    { id: "vocab", name: "Từ vựng", path: "từ-vựng", items: [["list", "Kho từ", "kho-từ"], ["nb", "Sổ của tôi", "sổ"]] },
    { id: "read", name: "Đọc", path: "đọc", items: [["exam", "Luyện đề", "luyện-đề"], ["mock", "Thi thử", "thi-thử"], ["redo", "Ôn lại", "ôn-lại"], ["hw", "Chữa bài", "chữa-bài"]] },
    { id: "hear", name: "Nghe", path: "nghe", items: [["listen", "Chữa đề nghe", "chữa-đề"], ["review", "Ôn câu sai", "ôn-câu-sai"]] }
  ];
  /* route -> [tiêu đề, mô tả, nhóm, đường dẫn] */
  const ROUTES = {
    today: ["Hôm nay", "", "today", "hôm-nay"],
    list: ["Kho từ", "", "vocab", "từ-vựng/kho-từ"],
    flash: ["Ôn thẻ", "Lật thẻ và tự chấm mức nhớ.", "vocab", "từ-vựng/ôn-thẻ"],
    quiz: ["Trắc nghiệm", "Chọn nghĩa, điền từ, gõ từ.", "vocab", "từ-vựng/trắc-nghiệm"],
    nb: ["Sổ của tôi", "Mỗi sổ là một cuốn vở, ôn riêng từng cuốn.", "vocab", "từ-vựng/sổ"],
    exam: ["Luyện đề", "Part 5, 6, 7.", "read", "đọc/luyện-đề"],
    redo: ["Ôn lại", "Làm lại câu đọc đã sai, chưa thấy đáp án.", "read", "đọc/ôn-lại"],
    mock: ["Thi thử", "Làm liền một mạch theo giờ thi.", "read", "đọc/thi-thử"],
    hw: ["Chữa bài", "Chọn câu sai, ghi lại vì sao sai.", "read", "đọc/chữa-bài"],
    listen: ["Chữa đề nghe", "Nghe rồi tự chép lại.", "hear", "nghe/chữa-đề"],
    review: ["Ôn câu sai", "Những câu chưa nghe được, đến hạn nghe lại.", "hear", "nghe/ôn-câu-sai"],
    stats: ["Tiến độ", "Streak, XP và cái cây của bạn.", "", "tiến-độ"],
    rank: ["Xếp hạng", "Cả nhóm đang ở đâu.", "", "xếp-hạng"]
  };
  const COMMANDS = [
    [":hôm nay", "Việc cần làm hôm nay", "today", "g h"],
    [":kho từ", "Tra và chọn từ", "list", "g t"],
    [":ôn thẻ", "Lật thẻ ghi nhớ", "flash", ""],
    [":trắc nghiệm", "Luyện từ bằng câu hỏi", "quiz", ""],
    [":sổ", "Sổ từ của tôi", "nb", ""],
    [":luyện đề", "Câu hỏi Reading", "exam", "g d"],
    [":thi thử", "Làm đề tính giờ, chấm điểm", "mock", ""],
    [":ôn lại đọc", "Làm lại câu đọc đã sai", "redo", ""],
    [":chữa bài", "Ghi chú câu sai, xuất PDF", "hw", ""],
    [":chữa đề nghe", "Chép chính tả file nghe", "listen", "g n"],
    [":ôn câu sai", "Nghe lại câu đến hạn", "review", ""],
    [":tiến độ", "Streak và XP", "stats", "g p"],
    [":xếp hạng", "Bảng xếp hạng", "rank", ""],
    [":mục lục", "Thu gọn / mở rộng mục lục", "rail", "["],
    [":sáng tối", "Đổi giao diện sáng/tối", "theme", ""]
  ];
  const HINTS = {
    list: ["j k di chuyển", "x chọn", "f ôn thẻ", "q trắc nghiệm", "/ tìm"],
    flash: ["space lật", "1-3 chấm", "p phát âm"],
    exam: ["a-d tô đáp án", "j k đổi câu", "enter nộp", "f cờ / tập trung"],
    redo: ["a-d chọn đáp án", "j câu tiếp"], mock: ["a-d tô đáp án", "j k đổi câu", "f cờ"],
    hw: ["j k câu sau, trước", "i viết ghi chú", "a thêm vào sổ"],
    listen: ["j k đổi câu", "space dừng", "r nghe lại", "? phím tắt"]
  };
  const fold = s => s.normalize("NFD").replace(/\p{M}/gu, "").replace(/đ/g, "d").replace(/Đ/g, "D").toLowerCase();
  const match = q => COMMANDS.filter(c => fold(c[0] + " " + c[1]).includes(fold(q.trim().replace(/^:/, ""))));
  if (typeof module !== "undefined" && module.exports) { module.exports = { ROUTES, match }; return; }

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const $ = s => document.querySelector(s);
  /* mục lục thu gọn: nhớ theo từng máy */
  const RAIL_KEY = "lv-rail";
  const SHORT = { today: "Nay", vocab: "Từ", read: "Đọc", hear: "Nghe" };
  let mini = false;
  try { mini = localStorage.getItem(RAIL_KEY) === "min"; } catch (e) {}
  const wide = () => { const r = $("#rail"); return !!r && getComputedStyle(r).display !== "none"; };
  function toggleRail() {
    if (!wide()) return; /* điện thoại không có mục lục bên trái */
    mini = !mini;
    try { localStorage.setItem(RAIL_KEY, mini ? "min" : "full"); } catch (e) {}
    paint();
    $("#rail [data-rail]").focus();
  }
  const railBtn = () => `<button type="button" class="railbtn" data-rail aria-expanded="${!mini}" aria-controls="rail" aria-label="${mini ? "Mở rộng" : "Thu gọn"} mục lục" title="${mini ? "Mở rộng" : "Thu gọn"} mục lục ( [ )">${mini ? "»" : "«"}</button>`;
  let go = () => {}, login = () => {}, route = "today", who = "", counts = {}, sel = 0, gAt = 0, found = [];
  const btn = (r, label, cls, extra) => `<button type="button" class="${cls}" data-go="${r}"${r === route ? ' aria-current="page"' : ""}>${label}${extra || ""}</button>`;
  const count = r => (counts[r] ? `<small>${counts[r]}</small>` : "");
  const brand = () => `<button type="button" class="brand" data-go="today"><img src="icons/icon.svg" alt=""><span style="text-align:left"><b>Vở Nháp</b><small>Của: ${esc(who || "bạn")}</small></span></button>`;

  function paint() {
    const [, , group, path] = ROUTES[route];
    document.body.classList.toggle("rail-min", mini);
    $("#rail").innerHTML = mini
      ? railBtn() + `<button type="button" class="mini-brand" data-go="today" aria-label="Vở Nháp, về Hôm nay"><img src="icons/icon.svg" alt=""></button>` +
        GROUPS.map(g => `<button type="button" class="mini" data-go="${g.items.length ? g.items[0][0] : g.id}" title="${g.name}"${g.id === group ? ' aria-current="page"' : ""}>${SHORT[g.id]}</button>`).join("")
      : railBtn() + brand() +
      GROUPS.map(g => (g.items.length ? btn(g.items[0][0], g.name, "group").replace(' aria-current="page"', "") : btn(g.id, g.name, "top-item")) +
        g.items.map(([r, l]) => btn(r, `<span>${l}</span>`, "item", count(r))).join("")).join("") +
      `<span class="grow"></span>${btn("stats", "Tiến độ", "foot")}${btn("rank", "Xếp hạng", "foot")}<a class="foot" href="huongdan.html" target="_blank" rel="noopener">Hướng dẫn</a><button type="button" class="foot" data-theme-toggle>Đổi sáng/tối</button><button type="button" class="foot" data-login>${who ? "Tài khoản" : "Đăng nhập Google"}</button>`;
    $("#appbar").innerHTML = brand() + `<span class="sp"></span><button type="button" class="ic" data-go="stats" aria-label="Tiến độ và xếp hạng"${route === "stats" || route === "rank" ? ' aria-current="page"' : ""}>🌱</button><a class="ic" href="huongdan.html" target="_blank" rel="noopener" aria-label="Hướng dẫn">?</a><button type="button" class="ic" data-theme-toggle aria-label="Đổi sáng/tối">◐</button>`;
    /* thu gọn: mục con hiện thành hàng nút trên đầu trang (#subnav) */
    const g = GROUPS.find(x => x.id === group);
    $("#subnav").innerHTML = g ? g.items.map(([r, l]) => btn(r, l, "")).join("") : "";
    $("#botbar").innerHTML = GROUPS.map(x => `<button type="button" data-go="${x.items.length ? x.items[0][0] : x.id}"${x.id === group ? ' aria-current="page"' : ""}>${x.name}</button>`).join("");
    $("#statusline").innerHTML = `<b>${route === "flash" ? "REVIEW" : "NORMAL"}</b><span>~/${path}</span><span class="hints">${(HINTS[route] || ["g t từ vựng", "g d đọc", "g n nghe"]).concat(": lệnh").map(h => `<span>${esc(h)}</span>`).join("")}</span>`;
  }

  function draw() {
    found = match($("#palq").value);
    sel = Math.max(0, Math.min(sel, found.length - 1));
    $("#pallist").innerHTML = found.map((c, i) => `<li role="option" data-i="${i}" aria-selected="${i === sel}"><code>${esc(c[0])}</code><span>${esc(c[1])}</span><small>${c[3]}</small></li>`).join("") || "<li><span>Không có lệnh này.</span></li>";
  }
  const open = () => { $("#pal").classList.add("open"); $("#palq").value = ""; sel = 0; draw(); $("#palq").focus(); };
  const close = () => { $("#pal").classList.remove("open"); $("#palq").blur(); };
  function run(c) {
    if (!c) return;
    close();
    if (c[2] === "theme") root.LVTheme.toggle(); else if (c[2] === "rail") toggleRail(); else go(c[2]);
  }

  /* -> true nếu đã nuốt phím. Gọi trước mọi phím tắt của từng màn. */
  function key(e) {
    if ($("#pal").classList.contains("open")) {
      if (e.key === "Escape") close();
      else if (e.key === "Enter") run(found[sel]);
      else if (e.key === "ArrowDown" || e.key === "ArrowUp") { sel += e.key === "ArrowDown" ? 1 : -1; draw(); }
      else if (e.key === "Tab") { if (found[sel]) $("#palq").value = found[sel][0].slice(1); draw(); }
      else return true;
      e.preventDefault();
      return true;
    }
    const t = e.target || {};
    if (t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && t.type !== "checkbox" && t.type !== "radio")) return false;
    if (e.key === ":") { e.preventDefault(); open(); return true; }
    if (e.key === "[" && !e.ctrlKey && !e.metaKey && !e.altKey && wide()) { e.preventDefault(); toggleRail(); return true; }
    const chord = gAt && Date.now() - gAt < 800;
    gAt = 0;
    if (chord) {
      const to = { h: "today", t: "list", d: "exam", n: "listen", p: "stats" }[e.key];
      /* trong Sổ của tôi, gt / gT đổi mục con */
      if (to && !(route === "nb" && e.key === "t")) { e.preventDefault(); go(to); return true; }
    }
    if (e.key === "g") gAt = Date.now();
    return false;
  }

  function init(o) {
    go = o.go; login = o.login;
    document.addEventListener("click", e => {
      const a = e.target.closest("[data-go],[data-theme-toggle],[data-login],[data-rail]");
      if (!a || !a.closest("#rail,#appbar,#subnav,#botbar")) return;
      if (a.hasAttribute("data-rail")) toggleRail();
      else if (a.hasAttribute("data-theme-toggle")) root.LVTheme.toggle();
      else if (a.hasAttribute("data-login")) login();
      else go(a.dataset.go);
    });
    $("#palq").addEventListener("input", () => { sel = 0; draw(); });
    $("#pal").addEventListener("click", e => { const li = e.target.closest("li[data-i]"); if (li) run(found[+li.dataset.i]); else if (e.target.id === "pal") close(); });
    paint();
  }
  root.Shell = {
    init, key, rail: toggleRail,
    set(r) { route = r; paint(); },
    user(n) { who = n || ""; paint(); },
    counts(c) { Object.assign(counts, c); paint(); },
    info: r => ({ title: ROUTES[r][0], sub: ROUTES[r][1] })
  };
})(typeof window !== "undefined" ? window : globalThis);
