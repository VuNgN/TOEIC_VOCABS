/* Đếm giờ cho Luyện đề, theo nhịp đề Reading 75 phút: Part 5+6 trong 20 phút, Part 7 trong 55 phút.
   Hết giờ không khoá câu, đồng hồ đếm tiếp phần bị lố. */
(function (root) {
  "use strict";
  const SEC = { 5: 20, 6: 35, 7: 60 };
  const limit = (part, n) => SEC[part] * n;
  const clock = s => Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  function view(lim, ms) {
    const left = lim * 1000 - ms;
    if (left <= 0) return { text: "+" + clock(Math.floor(-left / 1000)), state: "over" };
    const s = Math.ceil(left / 1000);
    return { text: clock(s), state: s <= 5 ? "low" : "" };
  }
  function result(lim, ms) {
    const used = Math.floor(ms / 1000);
    return `⏱ ${clock(used)} / ${clock(lim)} · ` + (used <= lim ? "Kịp giờ, dư " + clock(lim - used) : "Lố " + clock(used - lim));
  }
  const api = { SEC, limit, view, result };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.ExamTimer = api;
})(typeof window !== "undefined" ? window : globalThis);
