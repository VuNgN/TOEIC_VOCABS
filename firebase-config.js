/* Cấu hình Firebase cho tab “Xếp hạng” (xem FIREBASE_SETUP.md).
   Các giá trị này KHÔNG phải bí mật: bảo mật nằm ở Rules của Realtime Database (database.rules.json)
   và danh sách Authorized domains trong Firebase Authentication. */
window.FIREBASE_CONFIG = {
  apiKey: "AIzaSyATn2Y1dHKzBsuu7YIfG9phNoaTgXfpz9E",
  authDomain: "vocabpractice-510307.firebaseapp.com",
  projectId: "vocabpractice-510307",
  storageBucket: "vocabpractice-510307.firebasestorage.app",
  messagingSenderId: "724880348186",
  appId: "1:724880348186:web:71db581d983a0268352da3"
  /* Nếu Realtime Database KHÔNG ở khu vực mặc định (US) — ví dụ chọn Singapore — hãy thêm dòng sau
     (copy từ Console → Realtime Database, phía trên cùng tab Data):
  , databaseURL: "https://vocabpractice-510307-default-rtdb.asia-southeast1.firebasedatabase.app" */
};
