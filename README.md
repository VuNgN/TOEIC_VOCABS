# Lề Vàng

Công cụ tự học TOEIC chạy ngay trên trình duyệt: học từ vựng, luyện đề Reading và chữa đề nghe.

**Dùng ngay:** <https://vungn.github.io/TOEIC_VOCABS/>

**Mới dùng lần đầu?** Đọc [hướng dẫn cho người mới](https://vungn.github.io/TOEIC_VOCABS/huongdan.html).

## Có gì trong Lề Vàng

| Mục | Dùng để |
|---|---|
| Hôm nay | Việc cần làm trong ngày |
| Từ vựng › Kho từ | Tra, lọc, đánh dấu 362 từ Reading; Ôn thẻ và Trắc nghiệm; sao lưu tiến độ |
| Từ vựng › Sổ của tôi | Sổ từ riêng theo tài khoản Google |
| Đọc › Luyện đề | Câu hỏi Reading kèm phiếu tô đáp án, tính XP và streak, có đếm giờ từng câu |
| Đọc › Thi thử | Làm liền Part 5, Part 5+6 hoặc cả bài Reading theo giờ; nộp xong mới thấy đáp án, câu sai đưa sang Chữa bài |
| Đọc › Ôn lại | Làm lại câu Reading đã sai, không thấy đáp án, theo lịch 1, 3, 7 ngày |
| Đọc › Chữa bài | Ghi "Vì sao mình sai?" kèm nhãn lỗi, thêm từ vào sổ, xuất PDF |
| Nghe › Chữa đề nghe, Ôn câu sai | Chép chính tả câu nghe, xem chỗ sai, ôn lại theo lịch |
| Tiến độ và xếp hạng | Streak, biểu đồ XP, cây, điểm yếu (nhãn lỗi hay gặp, điểm thi thử gần đây), bảng xếp hạng (cần đăng nhập) |

Phím `:` mở bảng lệnh, `g` rồi `h`/`t`/`d`/`n`/`p` để chuyển mục. Màu, chữ và thành phần giao diện: `levang.css` và `docs/design-kit/`.

## Dùng khi không có mạng

Mở tool một lần lúc có mạng, sau đó trình duyệt giữ lại trang để mở được khi mất mạng. Đăng nhập, đồng bộ, xếp hạng, tải đề từ cloud và tải mô hình tạo script vẫn cần mạng.

## Chữa đề nghe

Nên dùng Chrome hoặc Edge trên máy tính.

1. **Thêm file nghe** (MP3, M4A, WAV), mỗi lần một hoặc nhiều file. Tool tự cắt thành từng câu.
2. **Chữa:** nghe, gõ những gì nghe được rồi chấm. Từ bỏ sót và nghe nhầm được tô màu. Bấm vào sóng âm để nghe từ vị trí đó.
3. **Ôn lại:** câu dưới 90% hoặc đánh dấu ★ được nhắc sau 1, 3, 7 ngày ở mục **Ôn câu sai**.
4. **Xuất PDF:** tick file, bấm **Xếp part & xuất PDF**, chọn Part 1–4, nhập tên đề cương và họ tên, rồi chọn **Lưu dưới dạng PDF** trong hộp thoại in.

Danh sách file xếp theo ngày giờ thêm vào. Có thể đổi tên file và gắn nhãn để lọc.

### Script tự động

Script do mô hình nhận dạng giọng nói tiếng Anh (Whisper) tạo ngay trong trình duyệt. File nghe không được gửi đi đâu.

- Lần đầu cần mạng để tải mô hình.
- Script có thể sai, nhất là tên riêng và con số. Bấm `e` để sửa, tool sẽ chấm lại.
- Không tạo được script thì vẫn chữa được: bấm `e` và tự dán vào.

### Phím tắt

| Phím | Tác dụng |
|---|---|
| `j` / `k` | Câu sau / câu trước |
| `Space` | Tạm dừng / nghe tiếp |
| `r` | Nghe lại câu từ đầu |
| `i`, `Enter` | Gõ câu trả lời |
| `Enter` (đang gõ) | Chấm |
| `Ctrl+Space` (đang gõ) | Tạm dừng / nghe tiếp mà không rời ô gõ |
| `Esc` | Rời ô gõ |
| `[` / `]` | Chậm / nhanh |
| `l` | Lặp câu |
| `m` | Đánh dấu khó nghe |
| `f` | Chỉ hiện câu ★ |
| `e` | Xem / sửa script |
| `J` / `s` | Gộp với câu sau / tách đôi |
| `H` / `L` | File trước / file sau |
| `p` | Chọn file, xếp part, xuất PDF |
| `?` | Xem phím tắt |

Ở màn hình xếp part: `1`–`4` chọn part, `0` bỏ xếp, `J` / `K` đổi thứ tự, `c` đổi tên.

## Dữ liệu của bạn

Mọi thứ lưu trong trình duyệt đang dùng. Đổi máy, đổi trình duyệt hoặc xoá dữ liệu trang web thì không còn.

| Dữ liệu | Cách sao lưu |
|---|---|
| Tiến độ từ vựng, luyện đề, streak | **Sao lưu tiến độ** ở Kho từ (mã mã hoá, có thể lưu lên Firebase) |
| Câu ôn nghe | **Sao lưu câu ôn** ở Chữa đề nghe |
| File nghe, danh sách file, phần đã chữa, câu ôn | **Sao lưu tất cả (kèm file nghe)** ở Chữa đề nghe; khôi phục bằng **Nhập bản sao lưu** |

## Xếp hạng và sao lưu đám mây

Dùng Firebase Authentication và Realtime Database. Cách cài: [FIREBASE_SETUP.md](FIREBASE_SETUP.md).

## Cho người phát triển

Trang tĩnh, không cần build.

| File | Nội dung |
|---|---|
| `index.html` | Trang chính: Hôm nay, từ vựng, đọc, tiến độ |
| `vocab.js`, `vocab-ets2023.js` | Dữ liệu từ vựng |
| `exambank.js`, `bankcloud.js` | Câu hỏi Luyện đề không nằm trong repo: nạp từ file hoặc tải từ kho đề (xem FIREBASE_SETUP.md) |
| `listening.html` | Giao diện chữa nghe (nằm trong mục Nghe) |
| `shell.js`, `levang.css`, `theme.js` | Mục lục, bảng lệnh, màu sáng/tối |
| `listening-core.js` | So từ, cắt câu, lịch ôn, gom số liệu cho PDF |
| `tests/` | Kiểm thử cho `listening-core.js` |

```sh
python3 -m http.server      # chạy thử ở http://localhost:8000
node --test tests/*.test.js
```

Khi sửa `listening.html` hoặc `listening-core.js`, tăng số `?v=` trong `index.html` và `listening.html` để trình duyệt không dùng bản cũ trong bộ nhớ đệm.
