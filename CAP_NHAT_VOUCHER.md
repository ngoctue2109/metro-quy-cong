# Cập nhật voucher — Metro Quý Công

Áp dụng cho bản `Metro_Latest_20261206_185754.zip` đã gửi ngày 06/12/2026.

## Quy tắc
- Mỗi ID tài khoản chỉ dùng mỗi mã giảm giá một lần, không phụ thuộc loại vé.
- Chỉ tiêu hao khi giao dịch mua vé thành công; thanh toán thất bại, hủy hoặc rollback không tiêu hao.
- Hoàn tiền/thu hồi không khôi phục voucher; các đơn đã mua từ phiên bản cũ vẫn được tính. Các đơn cũ trùng mã được giữ nguyên.
- Mã khác hoặc tài khoản khác vẫn sử dụng bình thường. Mã đã dùng đang hoạt động hiện trạng thái Đã sử dụng và không thể bấm lưu/dùng. Mã ngừng hoạt động không xuất hiện trong danh sách ưu đãi khách hàng, nhưng lịch sử đơn hàng vẫn giữ.
- Việc admin xóa vĩnh viễn tài khoản vẫn xóa dữ liệu liên quan như trước; tài khoản đăng ký mới là ID mới.

## Cơ sở dữ liệu
Không thêm bảng hoặc cột. `orders.user_id` + `orders.promo_code` là lịch sử sử dụng. Khi khởi động, schema.sql tạo index không unique `orders_promo_usage` và trigger `orders_promo_once` (BEFORE INSERT); không áp UNIQUE lên lịch sử cũ, tránh lỗi nếu đã có đơn trùng. Backend kiểm tra trong BEGIN IMMEDIATE và trả HTTP 409 nếu mua tiếp bằng mã cũ. Đơn hàng, thanh toán, vé cùng transaction.

## Cập nhật
Sao lưu volume /data trước khi deploy. Giải nén bản vá, ghi đè vào thư mục gốc `C:\metro_sqlite_railway`. Không thay .env hoặc data.

```powershell
npm.cmd test
npm.cmd run build
 git add src/App.jsx backend/app.js backend/orders.js backend/schema.sql tests/voucher.test.js tests/http.smoke.js CAP_NHAT_VOUCHER.md
 git status
 git commit -m "Enforce one-time vouchers per customer"
 git push
```
Sau khi Railway Online ở commit mới, Ctrl+F5. Đăng nhập tài khoản từng dùng QUYCONG20, xác nhận nhãn Đã sử dụng và không thể áp dụng lại. Thử mã khác, tài khoản khác, thanh toán thất bại và hoàn tiền.

## Kiểm thử
34/34 bài node:test chạy trên SQLite riêng với Node 22.16.0 (27 bài cũ + 7 bài voucher mới); kiểm tra cú pháp JSX bằng TypeScript parser, JS bằng node --check. HTTP smoke đã bổ sung tình huống voucher nhưng chưa chạy do thiếu dependency. Chưa build Vite hoặc kiểm thử Railway/trình duyệt. Không sửa DemoPayment.jsx, ảnh QR, AdminCustomer.jsx, file môi trường hoặc cấu hình Railway.

Lưu ý: bản hiện tại vẫn chứa ảnh QR ngân hàng thật, chỉ dùng minh họa, không chuyển tiền thật. Thanh toán thất bại không có bản ghi giao dịch riêng. Doanh thu theo ngày hiện nhóm theo ngày tạo đơn, không theo ngày phát sinh giao dịch thêm chuyến.
