# Cập nhật trên repository Railway hiện tại

1. Dừng local server nếu đang chạy. Sao lưu mã nguồn và SQLite/Volume Railway nếu có thể.
2. Giải nén bản cập nhật, copy nội dung thư mục backend, src, tests và các file tài liệu vào C:\metro_sqlite_railway, cho phép ghi đè. ZIP không chứa .env, data, .git, package.json hoặc lockfile; giữ nguyên các file cấu hình cũ và các dependency đã cài.
3. Chạy npm.cmd test, npm.cmd run build, npm.cmd start để kiểm thử local. Dùng Node 24 như trước. Nếu chưa cài dependency, chạy npm.cmd install.
4. Admin: /admin → Tài khoản → Xem chi tiết. Xóa vé là thu hồi, không hoàn tiền. Tua +24 giờ và +30 ngày riêng vé ngày/tháng, có Đặt lại giờ. Khách hàng thấy trạng thái mới khi tải lại hoặc polling (8 giây).
5. Khách hàng: chọn phương thức, đồng ý chính sách, bấm Thanh toán mô phỏng. Dùng Điền dữ liệu mẫu cho ví/thẻ, hoặc xem QR demo. Thử thất bại (không có vé), sau đó thành công (có vé). Không nhập thông tin tài chính thật.
6. Dừng server local. Chạy git add backend src tests ERD.mmd README.md KIEM_THU.md CAP_NHAT.md ; git status ; git commit -m "Add admin ticket controls and demo checkout" ; git push. Kiểm tra Railway Deployments và tải lại trang khi deploy xong.
7. Giữ nguyên /data volume, JWT_SECRET và tài khoản hiện có. Migration bổ sung hai cột tickets, không tạo lại database. Nếu có lỗi xem Deploy Logs. Không xóa Volume.
