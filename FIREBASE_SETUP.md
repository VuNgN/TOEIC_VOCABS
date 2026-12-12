# Cài đặt bảng xếp hạng (Firebase)

Tab **Xếp hạng** dùng Firebase Authentication (đăng nhập Google / Email-mật khẩu) và Realtime Database (lưu điểm tổng hợp).
Gói **Spark (miễn phí)** là đủ cho nhóm nhỏ. Chưa cấu hình thì tab chỉ hiện hướng dẫn, các tab khác vẫn chạy bình thường.

## 1. Tạo dự án và Web app
1. Vào <https://console.firebase.google.com> → **Add project**.
2. **Project settings → Your apps → </>** (Web) → đặt tên → Register. Sao chép đối tượng `firebaseConfig`.

## 2. Bật đăng nhập
**Build → Authentication → Sign-in method**: bật **Google** và **Email/Password**.
**Authentication → Settings → Authorized domains**: thêm tên miền chạy app, ví dụ `vungn.github.io`
(`localhost` có sẵn). Bản chạy trong khung artifact của claude.ai có thể bị chặn popup/tên miền lạ — nên dùng bản GitHub Pages.

## 3. Tạo Realtime Database + Rules
**Build → Realtime Database → Create database** (chọn khu vực gần bạn, ví dụ Singapore; bắt đầu ở *locked mode*).
Tab **Rules** → dán toàn bộ nội dung `database.rules.json` → **Publish**.

Rules đảm bảo:
- chỉ người đã đăng nhập mới đọc được bảng;
- mỗi người chỉ ghi được điểm của chính mình (`auth.uid`);
- dữ liệu đúng khuôn (biệt danh 2–20 ký tự, các số trong giới hạn);
- **XP không được giảm** và mỗi lần ghi chỉ tăng tối đa 20.000 (lần đầu ≤ 100.000);
- thời gian cập nhật do máy chủ đặt.

## 4. Dán cấu hình vào app
Mở `firebase-config.js`, bỏ phần comment, điền giá trị từ bước 1 (nhớ có `databaseURL`), commit và push.
Các giá trị này **không phải bí mật** — Firebase thiết kế để công khai trên web; bảo mật nằm ở Rules và Authorized domains.

## Dữ liệu được lưu
| Đường dẫn | Nội dung |
|---|---|
| `leaderboard/<uid>` | `n` biệt danh, `xp` tổng, `lv` cấp, `st` streak hiện tại, `bs` streak dài nhất, `t` thời điểm cập nhật |
| `weekly/<số tuần>/<uid>` | `n`, `xp` XP tuần (tuần bắt đầu thứ Hai) |
| `backups/<uid>` | `c` mã sao lưu **đã mã hoá bằng mật khẩu của bạn** (cùng định dạng nút Sao lưu), `t` thời điểm — chỉ chủ tài khoản đọc/ghi được |

Không có từ vựng, đáp án hay email nào được đưa lên bảng; email chỉ nằm trong Firebase Authentication.
Muốn xoá dữ liệu của mình: xoá nút `leaderboard/<uid>` trong Console.

## Sao lưu đám mây
Trong hộp **Sao lưu / khôi phục** (tab Danh sách) có thêm hai nút ☁️: nhập mật khẩu, bấm *Sao lưu lên đám mây* hoặc *Khôi phục từ đám mây*. Cần đăng nhập ở tab Xếp hạng trước. Mỗi tài khoản giữ 1 bản (lần sau ghi đè). Mất mật khẩu thì không giải mã được. Nếu bạn cập nhật từ bản cũ, hãy dán lại `database.rules.json` mới (có thêm nhánh `backups`) rồi Publish.

## Giới hạn
- Điểm tính trên trình duyệt nên **không thể chống gian lận tuyệt đối**; Rules chỉ chặn các kiểu rõ ràng (giảm điểm, tăng vọt, ghi hộ người khác).
- Khôi phục bản sao lưu cũ làm XP cục bộ thấp hơn bảng → Rules từ chối ghi (app hiện cảnh báo); XP sẽ tự đồng bộ lại khi vượt điểm trên bảng.
- Bảng “Streak” chỉ tính người có cập nhật trong khoảng 2,5 ngày gần đây.
