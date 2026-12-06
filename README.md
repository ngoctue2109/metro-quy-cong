# Metro Quý Công — React + Express + SQLite (Railway)

Bản độc lập dựa trên giao diện của nhóm trong `metro-quy-cong-main(1).zip` (bản có Landing Page). Giữ các tài nguyên CSS, HTML và ảnh của bản mới nhất; tái sử dụng lớp nghiệp vụ Express đã xây dựng cho bản kết hợp trước đó, chuyển toàn bộ truy vấn sang SQLite và tích hợp lại Landing Page. Không sửa repository hoặc website Supabase của nhóm.

## Công nghệ và cấu trúc

- React, Vite, Tailwind CSS; hai trang khách hàng và admin.
- Node.js 24, Express, `node:sqlite` tích hợp sẵn, bcryptjs, JWT.
- `backend/schema.sql`: 13 bảng, 14 ga, 3 loại vé, 3 mã ưu đãi. Tự khởi tạo khi chạy backend, không ghi đè giá đã sửa hoặc dữ liệu đã có.
- `backend/db.js`: kết nối file SQLite, khóa ngoại, WAL, transaction BEGIN IMMEDIATE; hàng đợi tuần tự hóa truy vấn/transaction trong tiến trình.
- `backend/local.js`: máy chủ Express phục vụ REST API `/api/*` và giao diện Vite đã build trong `dist`.
- `src/db.js`: gọi API; sessionStorage chỉ lưu token phiên, không lưu đơn hàng/giá vé/tài khoản.
- `data/metro.db`: file dữ liệu local tự sinh (không đóng gói); khi chạy Railway, dùng volume `/data/metro.db`.
- `railway.json`: build, start, health check.

Thanh toán, ưu đãi sinh viên, và quét qua cổng là mô phỏng. Mỗi đơn có một QR chuẩn (vé lượt chứa nhiều chuyến); vé ngày/tháng mua từng vé và không giới hạn lượt trong thời hạn. Bản này có xác thực riêng, không dùng Supabase Auth; không nhập dữ liệu hoặc tài khoản cũ từ Supabase/PostgreSQL/SQLite khác. Không có tài khoản/mật khẩu mặc định công khai. Các cải tiến từ bản Express trước bao gồm kiểm tra giá ở máy chủ, mã QR chuẩn, thu hồi phiên JWT, Admin xóa khách hàng (xóa cả lịch sử giao dịch liên quan, chỉ phù hợp dữ liệu demo). Có hộp thoại thanh toán demo theo phương thức và kịch bản thành công/thất bại; chưa có quét QR bằng camera hoặc xác minh sinh viên thật.

## 1. Chạy trên Windows

Giải nén vào thư mục mới, ví dụ `C:\metro_sqlite_railway`. Cài Node.js 24.x. Trong PowerShell:

```powershell
cd C:\metro_sqlite_railway
Copy-Item .env.example .env
npm.cmd install
node -e "console.log(require('node:crypto').randomBytes(48).toString('hex'))"
```

Mở `.env`, điền JWT_SECRET bằng chuỗi ngẫu nhiên vừa tạo, ADMIN_EMAIL và ADMIN_PASSWORD do bạn tự chọn (ít nhất 12 ký tự, tối đa 72 byte). Không dùng lại mật khẩu hoặc secret đã gửi trong ảnh trước đây. PORT=5000; không cần DATABASE_URL, chứng chỉ SSL, mật khẩu Supabase hoặc API key. Lưu file.

```powershell
npm.cmd test
npm.cmd run build
npm.cmd start
```

Lần đầu chạy, server tự tạo 13 bảng, dữ liệu mẫu và tài khoản admin từ biến môi trường. Nếu admin đã tồn tại, server giữ nguyên mật khẩu và vai trò. Có thể dùng `npm.cmd run init-admin` để tạo trước. Trang khách: http://localhost:5000 ; trang admin: http://localhost:5000/admin ; kiểm tra API: http://localhost:5000/api/health. File `data/metro.db` có thể mở bằng DB Browser for SQLite. Không xóa database khi khởi động lại.

Chế độ chỉnh sửa giao diện: chạy `npm.cmd run dev:api` trong terminal 1; `npm.cmd run dev` trong terminal 2. Truy cập http://localhost:5173. Vite proxy mặc định cổng 5000; giữ PORT=5000 khi dev.

## 2. Kiểm thử

`npm.cmd test` dùng database tạm riêng, không cần npm dependency bên ngoài; `npm.cmd run build` kiểm tra frontend. Sau khi chạy server trên database demo riêng, mở terminal khác tại thư mục gốc:

```powershell
$env:ALLOW_DEMO_TESTS='yes'
npm.cmd run test:api
Remove-Item Env:ALLOW_DEMO_TESTS
```

Script HTTP tạo hai tài khoản test, đặt vé, kiểm tra quyền, chống trùng, quét, hoàn tiền, xóa tài khoản; cuối cùng dọn tài khoản test. Không chạy trên database đang chứa dữ liệu thật. Xem `KIEM_THU.md` để biết phần đã/chưa được thực thi.

## 3. Đưa lên GitHub

Dùng một repo mới (không ghi đè repo của nhóm). Sau khi `npm install` thành công, đưa cả package-lock.json mới vào repo để khóa phiên bản. Không upload `.env`, node_modules, dist, file .db, -wal, -shm. `.gitignore` đã cấu hình. Không dùng lại các khóa/mật khẩu đã chia sẻ trong ảnh trước đó.

## 4. Deploy Railway

1. Đăng nhập https://railway.com/ bằng GitHub, tạo New Project -> Deploy from GitHub Repo. Chọn repo mới. Không tạo dịch vụ PostgreSQL/Supabase.
2. **Gắn Volume vào chính service Node.js**, mount path `/data`. Nếu service chạy trước khi gắn volume, nó sẽ báo thiếu volume; đây là bảo vệ để tránh SQLite nằm trên ổ tạm. Không cần upload file database local. Dùng duy nhất một instance/service.
3. Trong service -> Variables, đặt `JWT_SECRET` ngẫu nhiên mới (>=32 ký tự), `ADMIN_EMAIL`, `ADMIN_PASSWORD` (>=12 ký tự, <=72 byte). `NODE_ENV=production` có thể để mặc định của nền tảng; tránh khiến bước cài dependency build bỏ qua devDependencies. Không ghi đè PORT do Railway cấp, không đặt DATABASE_URL. `RAILWAY_VOLUME_MOUNT_PATH` được Railway tự cấp.
4. Build command `npm run build`; start command `npm start`; Node.js 24.x theo engines; health check `/api/health`. Các lệnh build/start/check đã khai báo trong railway.json. Nếu log thiếu Vite/Tailwind, cần cài devDependencies trong giai đoạn build (npm ci --include=dev nếu có lockfile, hoặc npm install --include=dev).
5. Trong Settings/Networking -> Public Networking -> Generate Domain. Mở `https://<domain>.up.railway.app` và `/admin`. Chờ service healthy; khi service ngủ, lần mở đầu có thể chậm hoặc cần tải lại.
6. Kiểm tra trên 2 thiết bị: tạo tài khoản, mua vé, Admin xem đơn, sửa giá, redeploy và xác nhận dữ liệu vẫn còn. Không xóa volume. Tạo backup định kỳ, tải bản sao nhất quán khi cần (không copy riêng file SQLite đang ghi WAL).

Gói Free Railway giới hạn volume 0,5 GB và tín dụng sử dụng. Thông báo chính thức ngày 04/12/2026 tăng tín dụng Free lên $5/tháng; kiểm tra gói hiện trên tài khoản vì tài liệu có thể cập nhật không đồng thời. Không cam kết miễn phí liên tục khi vượt hạn mức. Bật chế độ ngủ nếu chưa bật, tránh giữ trang admin mở 24/7 vì polling có thể phát sinh hoạt động. Không sử dụng dịch vụ trả phí nếu không muốn phát sinh chi phí.

Tham khảo:
- https://railway.com/changelog/2026-12-04-free-plan-5-dollars
- https://docs.railway.com/volumes/reference
- https://docs.railway.com/volumes
- https://docs.railway.com/deployments/serverless

## 5. Phạm vi kiểm thử và hạn chế

Đã chạy 18 bài Node test (10 quy tắc + 8 SQLite) trên Node 22.16.0 có `node:sqlite`, kiểm tra cú pháp 14 file JS/JSX bằng TypeScript parser, đối chiếu CSS/HTML/ảnh với bản ZIP mới nhất. Môi trường không truy cập npm registry (EAI_AGAIN), nên chưa cài dependencies, chưa build React, chưa chạy Express HTTP/JWT/bcrypt thực tế và chưa deploy Railway. Cần thực hiện bước 1–4 trên máy người dùng trước khi coi hệ thống hoàn tất. Dự án là bản mô phỏng học tập, không phải hệ thống thanh toán thật.

## Cập nhật Admin và thanh toán mô phỏng

- Admin → Tài khoản → Xem chi tiết: hồ sơ, ngày đăng ký, đơn hàng, số vé hiệu lực, số tiền đã thanh toán sau hoàn tiền.
- Xóa vé là thu hồi vĩnh viễn quyền sử dụng (không xóa đơn/giao dịch, không hoàn tiền); ví khách hàng ẩn vé bị thu hồi.
- +24 giờ / +30 ngày / Đặt lại giờ áp dụng cho riêng vé ngày hoặc tháng. Offset lưu trong SQLite, được kiểm tra tại backend khi quét/hoàn tiền; không thay đổi giờ máy, phiên JWT, giờ mua hoặc doanh thu. Reset không khôi phục vé thu hồi/hoàn tiền hoặc lượt đã quét.
- Thanh toán mô phỏng: ví dùng số mẫu 0900000000, thẻ dùng số 0000 0000 0000 0000, chủ thẻ KHACH HANG DEMO, hạn 12/30; QR chỉ chứa chuỗi demo. Không nhập dữ liệu thật; không lưu/gửi thông tin ví/thẻ. Chọn thành công hoặc thất bại; thất bại trả HTTP 402 và không tạo đơn/giao dịch/vé. Có thể thử lại.
- Migration tự động thêm revoked_at và demo_offset_ms vào tickets nếu thiếu; không xóa bảng cũ. Nên sao lưu volume trước khi deploy.
- Khi cập nhật bản Railway đã chạy: ghi đè file nguồn trong repository hiện tại, giữ .env, package-lock.json, .git và data; chạy npm test, npm run build, kiểm thử local rồi commit/push. Giữ volume /data và Variables; tải lại trình duyệt sau deploy.
