# Chữa đề nghe — kế hoạch
**Spec:** ../specs/2026-12-12-listening-practice-design.md
1. `listening-core.js` (test trước, `node --test tests/`): `diffWords(ref,hyp)->{ops,score}`,
   `segment(samples,rate,opt?)->[{start,end}]`, `splitPoint(samples,rate,seg)->sec`,
   `schedule(card,passed,now)->card`, `encodeWav(samples,rate)->ArrayBuffer`.
2. `listening.html`: IndexedDB, giao diện, phím Vim, ôn tập, sao lưu, worker Whisper.
3. Liên kết từ `index.html`; kiểm thử trên Chromium với audio tổng hợp (Whisper giả lập).
**Review focus:** ô trả lời để trống; MP3 không có khoảng lặng; file không giải mã được;
không tải được mô hình; script máy sai (phải sửa rồi chấm lại được).
