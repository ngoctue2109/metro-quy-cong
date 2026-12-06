# Kiểm thử phiên bản SQLite

- `npm test`: 18/18 PASS trên Node.js 22.16.0. Chi tiết trong `KIEM_THU_SQLITE.log`.
- 10 bài kiểm thử quy tắc: giá vé, giảm giá, số lượng, quét, hết hạn, hoàn tiền, thêm chuyến.
- 8 bài tích hợp trực tiếp SQLite và lớp nghiệp vụ: tạo bảng/ga/FK/UUID, giá và chủ sở hữu, trùng request đồng thời, quét và thêm lượt, vé ngày/tháng, hoàn tiền, rollback và hàng đợi, lưu giá/phiên/ưu đãi và mở lại DB.
- 14 file JS/JSX: TypeScript parser không báo lỗi cú pháp; `node --check` cho các file backend và tests.
- Đã kiểm tra tài nguyên HTML/CSS/ảnh giữ nguyên nội dung byte so với ZIP mới nhất; đã đưa Landing Page mới vào frontend gọi API.
- Chưa chạy: npm install (DNS EAI_AGAIN với registry.npmjs.org), React build, API HTTP, bcrypt/JWT thực tế, giao diện trình duyệt, deploy Railway, kiểm thử sau redeploy thật.
- Các test SQLite tạo database tạm, không sử dụng hoặc gửi dữ liệu tài khoản thật. Dữ liệu test không được đóng gói.

Kiểm thử tiếp trên Windows: xem README.md. `npm run test:api` là bộ kiểm thử đã chuẩn bị nhưng chưa chạy ở môi trường tạo ZIP.
