/* Khung đọc cho bài Part 6, 7 (Luyện đề và Bài tập): bài đọc chiếm phần lớn màn hình, câu hỏi nằm cạnh,
   kéo vạch giữa để chia lại, phóng to chữ/ảnh, chế độ Tập trung phủ kín màn hình. */
(function (root) {
  "use strict";
  const MIN = 50, MAX = 400, STEP = 25, ZKEY = "toeic-img-zoom", SKEY = "toeic-reader-side";
  const step = (z, d) => Math.min(MAX, Math.max(MIN, (d > 0 ? Math.floor(z / STEP) + 1 : Math.ceil(z / STEP) - 1) * STEP));
  /* vị trí cuộn mới để điểm giữa khung nhìn đứng yên khi đổi mức zoom */
  const anchor = (scroll, view, from, to) => Math.max(0, (scroll + view / 2) * to / from - view / 2);
  const side = (want, total) => Math.round(Math.max(300, Math.min(want, total * .55)));
  if (typeof module !== "undefined" && module.exports) { module.exports = { step, anchor, side }; return; }

  let zoom = 100, width = 420, focus = false;
  try {
    zoom = (JSON.parse(localStorage.getItem(ZKEY)) || {}).page || 100;
    width = +localStorage.getItem(SKEY) || 420;
  } catch (e) {}
  const keep = (k, v) => { try { localStorage.setItem(k, v); } catch (e) {} };
  const main = document.getElementById("main"), spots = new Map(); /* vị trí đang đọc, giữ qua các lần vẽ lại trang */
  const grid = () => main.querySelector(".exgrid.two.rd");
  const fit = () => {
    const s = document.documentElement.style, nav = document.getElementById("tabs");
    s.setProperty("--rdw", Math.min(1800, document.documentElement.clientWidth - 24) + "px");
    if (nav) s.setProperty("--navh", nav.offsetHeight + "px");
  };

  function label(g) {
    g.querySelector("[data-rz='0']").textContent = zoom + "%";
    g.querySelector("[data-rz='-1']").disabled = zoom <= MIN;
    g.querySelector("[data-rz='1']").disabled = zoom >= MAX;
    g.querySelector("[data-rfocus]").textContent = focus ? "✕ Thoát" : "⤢ Tập trung";
    g.querySelector(".rd-scroll").style.setProperty("--z", zoom / 100);
  }
  function setZoom(z) {
    const g = grid();
    if (!g || z === zoom) return;
    const s = g.querySelector(".rd-scroll"), x = anchor(s.scrollLeft, s.clientWidth, zoom, z), y = anchor(s.scrollTop, s.clientHeight, zoom, z);
    zoom = z;
    keep(ZKEY, JSON.stringify({ page: z }));
    label(g);
    s.scrollLeft = x; s.scrollTop = y;
  }
  const change = d => setZoom(d ? step(zoom, d) : 100);
  function setFocus(on) {
    focus = on;
    const g = grid();
    if (g) { g.classList.toggle("rd-focus", on); label(g); }
    document.body.classList.toggle("rd-lock", on && !!g);
  }
  function setWidth(w, g) {
    width = side(w, g.clientWidth);
    g.style.setProperty("--rdq", width + "px");
    keep(SKEY, width);
  }

  /* kéo bằng chuột; điện thoại thì vuốt như bình thường */
  function drag(el, start) {
    el.addEventListener("pointerdown", e => {
      if (e.button || !start.ok(e)) return;
      e.preventDefault();
      const move = start.begin(e);
      el.setPointerCapture(e.pointerId); el.classList.add("drag");
      el.onpointermove = move;
      el.onpointerup = el.onpointercancel = () => { el.onpointermove = null; el.classList.remove("drag"); };
    });
  }
  function remember(el, key) {
    const at = spots.get(key);
    el.addEventListener("scroll", () => spots.set(key, [el.scrollLeft, el.scrollTop]));
    if (!at) return;
    const back = () => { el.scrollLeft = at[0]; el.scrollTop = at[1]; };
    back();
    el.querySelectorAll("img").forEach(i => { if (!i.complete) i.addEventListener("load", back, { once: true }); });
  }

  function build(g) {
    const pass = g.querySelector(":scope>.pass"), qs = pass && pass.nextElementSibling;
    if (!qs) return;
    g.classList.add("rd"); qs.classList.add("rd-side");
    const head = pass.querySelector(":scope>.qh"), title = head ? head.textContent : "Bài đọc";
    if (head) head.remove();
    const scroll = document.createElement("div"), bar = document.createElement("div"), split = document.createElement("div");
    scroll.className = "rd-scroll"; scroll.append(...pass.childNodes);
    bar.className = "rd-bar";
    bar.innerHTML = `<b></b><button type="button" data-rz="-1" title="Thu nhỏ (-)" aria-label="Thu nhỏ">−</button><button type="button" data-rz="0" title="Vừa chiều rộng (0)"></button><button type="button" data-rz="1" title="Phóng to (+)" aria-label="Phóng to">+</button><button type="button" data-rfocus title="Phủ kín màn hình (f), Esc để thoát"></button>`;
    bar.querySelector("b").textContent = title;
    pass.append(bar, scroll);
    split.className = "rd-split"; split.tabIndex = 0;
    split.setAttribute("role", "separator"); split.setAttribute("aria-orientation", "vertical");
    split.title = "Kéo để chia lại hai cột";
    g.insertBefore(split, qs);
    g.style.setProperty("--rdq", width + "px");

    bar.querySelectorAll("[data-rz]").forEach(b => b.onclick = () => change(+b.dataset.rz));
    bar.querySelector("[data-rfocus]").onclick = () => setFocus(!focus);
    scroll.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); change(e.deltaY < 0 ? 1 : -1); }, { passive: false });
    /* chỉ kéo trên ảnh, để chữ thường vẫn bôi đen chép được */
    drag(scroll, {
      ok: e => e.pointerType === "mouse" && e.target.tagName === "IMG",
      begin: e => { const x = e.clientX + scroll.scrollLeft, y = e.clientY + scroll.scrollTop; return m => { scroll.scrollLeft = x - m.clientX; scroll.scrollTop = y - m.clientY; }; }
    });
    drag(split, { ok: () => true, begin: () => m => setWidth(g.getBoundingClientRect().right - m.clientX - 5, g) });
    split.onkeydown = e => {
      const d = e.key === "ArrowLeft" ? 40 : e.key === "ArrowRight" ? -40 : 0;
      if (d) { e.preventDefault(); e.stopPropagation(); setWidth(width + d, g); }
    };
    if (focus) g.classList.add("rd-focus");
    label(g);
    remember(scroll, g.dataset.rd || title);
    remember(qs, "q:" + (g.dataset.rdq || g.dataset.rd || title));
  }

  function scan() {
    main.querySelectorAll(".exgrid.two:not(.rd)").forEach(build);
    if (focus && !grid()) focus = false;
    document.body.classList.toggle("rd-on", !!grid());
    if (grid()) fit(); /* các tab được thêm sau khi file này chạy */
    document.body.classList.toggle("rd-lock", focus);
  }
  fit();
  window.addEventListener("resize", fit);
  new MutationObserver(scan).observe(main, { childList: true, subtree: true });
  scan();
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || !grid()) return;
    const t = e.target || {}, typing = t.tagName === "TEXTAREA" || t.tagName === "SELECT" || (t.tagName === "INPUT" && t.type !== "checkbox");
    if (e.key === "Escape" && focus) { if (typing) t.blur(); else setFocus(false); return; }
    if (typing) return;
    if (e.key === "f") { e.preventDefault(); setFocus(!focus); return; }
    const d = e.key === "+" || e.key === "=" ? 1 : e.key === "-" ? -1 : e.key === "0" ? 0 : null;
    if (d !== null) { e.preventDefault(); change(d); }
  });
})(typeof window !== "undefined" ? window : globalThis);
