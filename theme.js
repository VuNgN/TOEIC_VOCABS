/* Chọn sáng/tối trước khi trang vẽ: "light", "dark" hoặc theo máy (không lưu gì). */
(function () {
  "use strict";
  const KEY = "lv-theme", root = document.documentElement;
  const read = () => { try { return localStorage.getItem(KEY); } catch (e) { return null; } };
  const apply = () => {
    const t = read();
    if (t === "light" || t === "dark") root.dataset.theme = t; else delete root.dataset.theme;
  };
  apply();
  window.addEventListener("storage", e => { if (e.key === KEY) apply(); }); /* khung Chữa nghe đổi theo trang ngoài */
  if (window.parent !== window) { /* chỉ trong khung */
    const rail = v => { root.classList.toggle("rail-min", v === "min"); };
    try { rail(localStorage.getItem("lv-rail")); } catch (e) {}
    window.addEventListener("storage", e => { if (e.key === "lv-rail") rail(e.newValue); });
  }
  window.LVTheme = {
    toggle() {
      const dark = root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme:dark)").matches;
      try { localStorage.setItem(KEY, dark ? "light" : "dark"); } catch (e) { root.dataset.theme = dark ? "light" : "dark"; return; }
      apply();
      const f = document.getElementById("listen");
      if (f && f.contentDocument && f.contentDocument.documentElement) {
        if (root.dataset.theme) f.contentDocument.documentElement.dataset.theme = root.dataset.theme;
      }
    }
  };
})();
