/* Phóng to / thu nhỏ ảnh đề (img.pageimg) trong Luyện đề và Bài tập; nhớ mức zoom trên thiết bị. */
(function (root) {
  "use strict";
  const MIN = 100, MAX = 400, STEP = 25, KEY = "toeic-img-zoom";
  const step = (z, d) => Math.min(MAX, Math.max(MIN, (d > 0 ? Math.floor(z / STEP) + 1 : Math.ceil(z / STEP) - 1) * STEP));
  /* vị trí cuộn mới để điểm giữa khung nhìn đứng yên khi đổi mức zoom */
  const anchor = (scroll, view, from, to) => Math.max(0, (scroll + view / 2) * to / from - view / 2);
  if (typeof module !== "undefined" && module.exports) { module.exports = { step, anchor }; return; }

  const zoom = { page: 100, full: 150 };
  try { Object.assign(zoom, JSON.parse(localStorage.getItem(KEY))); } catch (e) {}
  const spots = new Map(); /* vị trí đang xem của từng ảnh, giữ qua các lần vẽ lại trang */
  const id = img => img.src.length + img.src.slice(-60);

  function apply(wrap) {
    const k = wrap.dataset.zk, z = zoom[k];
    wrap.querySelector("img").style.width = z + "%";
    wrap.querySelector("[data-z='0']").textContent = z + "%";
    wrap.querySelector("[data-z='-1']").disabled = z <= MIN;
    wrap.querySelector("[data-z='1']").disabled = z >= MAX;
  }
  function setZoom(k, z) {
    const from = zoom[k];
    if (z === from) return;
    zoom[k] = z;
    try { localStorage.setItem(KEY, JSON.stringify(zoom)); } catch (e) {}
    for (const w of document.querySelectorAll(`.zm[data-zk="${k}"]`)) {
      const box = w.querySelector(".zm-box"), x = anchor(box.scrollLeft, box.clientWidth, from, z), y = anchor(box.scrollTop, box.clientHeight, from, z);
      apply(w);
      box.scrollLeft = x; box.scrollTop = y;
    }
  }
  const change = (k, d) => setZoom(k, d ? step(zoom[k], d) : 100);

  function build(img, k) {
    const wrap = document.createElement("div");
    wrap.className = "zm"; wrap.dataset.zk = k;
    wrap.innerHTML = `<div class="zm-bar"><button type="button" data-z="-1" title="Thu nhỏ (-)" aria-label="Thu nhỏ">−</button><button type="button" data-z="0" title="Vừa khung (0)"></button><button type="button" data-z="1" title="Phóng to (+)" aria-label="Phóng to">+</button>
      <span></span><button type="button" data-full>${k === "full" ? "✕ Đóng" : "⤢ Toàn màn hình"}</button></div><div class="zm-box"></div>`;
    const box = wrap.querySelector(".zm-box");
    if (img.parentNode) img.parentNode.insertBefore(wrap, img);
    box.appendChild(img);
    wrap.querySelectorAll("[data-z]").forEach(b => b.onclick = () => change(k, +b.dataset.z));
    wrap.querySelector("[data-full]").onclick = () => k === "full" ? wrap.closest("dialog").close() : openFull(img);
    box.addEventListener("wheel", e => { if (!e.ctrlKey) return; e.preventDefault(); change(k, e.deltaY < 0 ? 1 : -1); }, { passive: false });
    /* kéo chuột để xem phần khác; trên điện thoại thì vuốt như bình thường */
    box.addEventListener("pointerdown", e => {
      if (e.pointerType !== "mouse" || e.button) return;
      e.preventDefault();
      const x = e.clientX + box.scrollLeft, y = e.clientY + box.scrollTop;
      box.setPointerCapture(e.pointerId); box.classList.add("drag");
      box.onpointermove = m => { box.scrollLeft = x - m.clientX; box.scrollTop = y - m.clientY; };
      box.onpointerup = box.onpointercancel = () => { box.onpointermove = null; box.classList.remove("drag"); };
    });
    apply(wrap);
    if (k === "page") {
      const key = id(img), at = spots.get(key);
      box.addEventListener("scroll", () => spots.set(key, [box.scrollLeft, box.scrollTop]));
      if (at) { const back = () => { box.scrollLeft = at[0]; box.scrollTop = at[1]; }; img.complete ? back() : img.addEventListener("load", back, { once: true }); }
    }
    return wrap;
  }
  function openFull(img) {
    const d = document.createElement("dialog");
    d.className = "zm-full";
    const copy = img.cloneNode();
    d.appendChild(copy);
    document.body.appendChild(d);
    build(copy, "full");
    d.addEventListener("close", () => d.remove());
    /* không để phím tắt của trang chạy phía sau */
    d.addEventListener("keydown", e => {
      if (e.ctrlKey || e.metaKey) return;
      e.stopPropagation();
      if (e.key === "+" || e.key === "=") change("full", 1); else if (e.key === "-") change("full", -1); else if (e.key === "0") change("full", 0);
    });
    d.showModal();
  }

  function scan() {
    for (const img of document.querySelectorAll("#main img.pageimg")) if (!img.closest(".zm")) build(img, "page");
  }
  new MutationObserver(scan).observe(document.getElementById("main"), { childList: true, subtree: true });
  scan();
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName) || !document.querySelector("#main .zm")) return;
    const d = e.key === "+" || e.key === "=" ? 1 : e.key === "-" ? -1 : e.key === "0" ? 0 : null;
    if (d !== null) { e.preventDefault(); change("page", d); }
  });
})(typeof window !== "undefined" ? window : globalThis);
