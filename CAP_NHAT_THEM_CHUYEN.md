# Bản vá thanh toán thêm chuyến

Áp dụng sau bản Metro_Quy_Cong_Cap_Nhat_Admin_Thanh_Toan.zip và Metro_Quy_Cong_Sua_Loi_Thanh_Toan.zip.

- Nút Thêm chuyến mở trực tiếp hộp thoại DemoPayment, không gọi API.
- Chọn ví điện tử, QR Banking hoặc thẻ nội địa, dùng thông tin demo, sau đó chọn kịch bản.
- Backend kiểm tra chủ sở hữu, kịch bản, phương thức, đơn giá gốc và mã yêu cầu. Chỉ thành công mới cộng đúng một chuyến, tăng tổng tiền, ghi giao dịch extra_trip; giữ nguyên QR. Thất bại không ghi gì.
- Khóa chính payments.id lưu mã yêu cầu để chống lặp cùng mã. Không đổi schema, không cài thêm thư viện. Dữ liệu cũ không bị sửa tự động; các chuyến đã cộng nhầm trước bản vá không tự bị trừ.
- Thông tin ví/thẻ giả chỉ dùng ở giao diện, không gửi lên API.

## Cập nhật
Sao lưu Volume nếu có thể. Giải nén và ghi đè nội dung vào C:\metro_sqlite_railway (không ghi đè .env, .git, data hoặc node_modules).

```powershell
cd C:\metro_sqlite_railway
npm.cmd test
npm.cmd run build
git add src/App.jsx src/DemoPayment.jsx backend/app.js backend/orders.js tests/sqlite.test.js tests/demo.test.js tests/http.smoke.js tests/extra-trip.test.js CAP_NHAT_THEM_CHUYEN.md
git status
git commit -m "Require demo checkout before adding trips"
git push
```

Sau khi deployment mới Online, Ctrl+F5. Kiểm tra đóng hộp thoại không đổi vé; thất bại không đổi số lượt/tổng tiền; thành công cộng 1 chuyến và giữ QR. Kiểm tra Admin thấy đúng doanh thu. Không xóa Volume /data.

## Kiểm thử
27/27 kiểm thử Node và SQLite đạt (Node 22.16.0 trong môi trường kiểm thử). Hai file JSX kiểm tra cú pháp bằng TypeScript parser không có lỗi. Chưa build React hoặc kiểm thử HTTP/trình duyệt trên Railway do môi trường thiếu dependency. Bộ HTTP smoke đã cập nhật, chỉ dùng với database thử nghiệm. Không thực hiện trên website production.
