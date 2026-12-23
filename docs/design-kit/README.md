# Kit giao diện Lề Vàng

- `kit.css`: biến màu (sáng và tối), phông và các lớp `.sk-*`.
- `mau.html`: màn mẫu. Màn mới thì chép file này rồi thay nội dung.
- `logo.svg`: logo, dùng làm favicon luôn.
- Thiết kế gốc: file Penpot "New File 1" (riêng tư).

Trang đang chạy dùng cùng bộ màu và phông này qua `levang.css` và `shell.js` ở gốc repo (lớp riêng, không dùng `.sk-*`).

## Quy tắc khi thêm màn

1. Chỉ có 4 mục cha: Hôm nay, Từ vựng, Đọc, Nghe. Chức năng mới là mục con hoặc nút hành động.
2. Mỗi màn một nút chính (`.sk-nut--chinh`).
3. Màu chỉ lấy từ biến trong `kit.css`. Không dùng đỏ, hồng, tím, cam.
4. Chữ trên nền vàng luôn tối. Phần chữa bài dùng màu nâu (`--chua-bai`).
5. Tiêu đề dùng Patrick Hand, nội dung Be Vietnam Pro, phím tắt JetBrains Mono.
6. Thanh Vim chỉ ghi phím đang dùng được ở màn đó.
7. Kiểm tra cả sáng, tối và bề rộng 390px.

## Thành phần

| Lớp | Dùng cho |
|---|---|
| `.sk-khung`, `.sk-mucluc`, `.sk-giay`, `.sk-noi-dung` | Khung màn |
| `.sk-cha`, `.sk-con` | Mục lục cha, con |
| `.sk-phan`, `.sk-duoi` | Điều hướng trên điện thoại |
| `.sk-nut`, `.sk-tim` | Nút, ô tìm |
| `.sk-the`, `.sk-viec` | Thẻ, thẻ việc |
| `.sk-bang`, `.sk-chon`, `.sk-dong` | Danh sách chọn được |
| `.sk-chua` | Ghi chú chữa bài |
| `.sk-vim` | Thanh trạng thái |
