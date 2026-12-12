# Chữa đề nghe TOEIC — thiết kế
**Mục đích:** chữa câu nghe không rõ mà không phải chép tay cả đề, vẫn luyện được tai.
**Luồng:** thả MP3 → tự cắt câu theo khoảng lặng → đánh dấu câu khó → gõ điều nghe được (script ẩn)
→ tô từ thiếu/sai → câu chưa đạt được ôn sau 1, 3, 7 ngày.
**Script:** Whisper chạy trong trình duyệt, chỉ cho câu đang mở; sửa/dán đè được. Không có mạng vẫn tự nhập được.
**Không làm ở bản đầu:** đồng bộ Firebase (thay bằng file sao lưu), căn script cả đề vào từng câu.
**Ràng buộc:** phím kiểu Vim; audio không rời máy, không vào repo.
**Phương án đã cân nhắc:** (a) trang riêng trong repo TOEIC_VOCABS — chọn, chạy được GitHub Pages hoặc mở file;
(b) artifact — bị chặn tải mô hình nhận dạng; (c) nhét vào index.html — file đã lớn.
