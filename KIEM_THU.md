# Kiểm thử cập nhật Admin và thanh toán mô phỏng

- Node.js 22.16.0: `node --test tests/*.test.js` 23/23 PASS (10 quy tắc, 8 SQLite cũ, 5 bài mới). Xem log KIEM_THU_SQLITE.log.
- Bài mới: migration từ schema cũ giữ dữ liệu; cả 3 phương thức thất bại không ghi dữ liệu, thử lại và chống trùng; tua 24h/30d/reset riêng vé, ngăn quét/hoàn tiền, phân quyền; thu hồi vé giữ đơn/giao dịch, ngăn quét/hoàn/thêm lượt; mở lại DB giữ trạng thái và FK hợp lệ.
- Kiểm tra cú pháp JS/JSX bằng TypeScript parser, node --check backend/tests: không lỗi.
- Chưa chạy build React, HTTP, JWT/bcrypt hoặc giao diện trình duyệt: môi trường không có dependency npm. Bộ HTTP smoke đã bổ sung kịch bản mới nhưng chưa chạy. Chưa deploy bản mới lên Railway. Kiểm thử trên bản local và database riêng trước khi cập nhật online.
- Thất bại mô phỏng không lưu lịch sử giao dịch thất bại; không phát sinh đơn/vé/thanh toán. Không tích hợp tiền thật.
