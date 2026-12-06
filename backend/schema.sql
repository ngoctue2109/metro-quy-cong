-- SQLite: tạo bảng và nạp dữ liệu mẫu, không ghi đè dữ liệu cũ.
CREATE TABLE IF NOT EXISTS roles (id text PRIMARY KEY CHECK(id IN ('admin','customer')));
CREATE TABLE IF NOT EXISTS accounts (
 id text PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-a' || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))), role text NOT NULL REFERENCES roles(id),
 name text NOT NULL, email text NOT NULL UNIQUE CHECK(email=lower(email)), password_hash text NOT NULL,
 created_at text NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE IF NOT EXISTS routes (id integer PRIMARY KEY, name text NOT NULL UNIQUE);
CREATE TABLE IF NOT EXISTS stations (
 id text PRIMARY KEY, route_id integer NOT NULL REFERENCES routes(id), position integer NOT NULL CHECK(position>0),
 name text NOT NULL, hours text NOT NULL, status text NOT NULL CHECK(status IN ('Hoạt động','Bảo trì')),
 archived integer NOT NULL DEFAULT 0 CHECK(archived IN (0,1)), UNIQUE(route_id,position)
);
CREATE UNIQUE INDEX IF NOT EXISTS active_station_name ON stations(lower(name)) WHERE NOT archived;
CREATE TABLE IF NOT EXISTS ticket_types (id text PRIMARY KEY);
CREATE TABLE IF NOT EXISTS fares (
 id integer PRIMARY KEY, route_id integer NOT NULL REFERENCES routes(id), ticket_type text NOT NULL REFERENCES ticket_types(id),
 base_price integer NOT NULL CHECK(base_price>=0), per_station integer NOT NULL DEFAULT 0 CHECK(per_station>=0),
 student_price integer CHECK(student_price>=0), UNIQUE(route_id,ticket_type)
);
CREATE TABLE IF NOT EXISTS promo_codes (
 code text PRIMARY KEY, type text NOT NULL CHECK(type IN ('percent','fixed')), value integer NOT NULL CHECK(value>0 AND (type<>'percent' OR value<=100)),
 description text NOT NULL, active integer NOT NULL DEFAULT 1 CHECK(active IN (0,1)), archived integer NOT NULL DEFAULT 0 CHECK(archived IN (0,1))
);
CREATE TABLE IF NOT EXISTS saved_promos (
 user_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, code text NOT NULL REFERENCES promo_codes(code), PRIMARY KEY(user_id,code)
);
CREATE TABLE IF NOT EXISTS orders (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES accounts(id), fare_id integer NOT NULL REFERENCES fares(id),
 from_station_id text NOT NULL REFERENCES stations(id), to_station_id text NOT NULL REFERENCES stations(id),
 from_name text NOT NULL, to_name text NOT NULL, quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 20),
 unit_price integer NOT NULL CHECK(unit_price>=0), promo_code text REFERENCES promo_codes(code), promo_discount integer NOT NULL DEFAULT 0 CHECK(promo_discount>=0),
 total_price integer NOT NULL CHECK(total_price>=0 AND total_price=quantity*unit_price-promo_discount),
 is_student integer NOT NULL DEFAULT 0 CHECK(is_student IN (0,1)), student_university text, student_id_code text,
 payment_status text NOT NULL DEFAULT 'paid' CHECK(payment_status IN ('paid','refunded')),
 created_at text NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')), CHECK(from_station_id<>to_station_id),
 CHECK(NOT is_student OR (student_university IS NOT NULL AND student_id_code IS NOT NULL))
);
CREATE INDEX IF NOT EXISTS orders_owner ON orders(user_id,created_at DESC);
-- Một tài khoản chỉ dùng mỗi mã một lần. Giữ nguyên các đơn trùng từ bản cũ.
CREATE INDEX IF NOT EXISTS orders_promo_usage ON orders(user_id,promo_code) WHERE promo_code IS NOT NULL;
CREATE TRIGGER IF NOT EXISTS orders_promo_once
BEFORE INSERT ON orders
WHEN NEW.promo_code IS NOT NULL AND EXISTS (
    SELECT 1 FROM orders WHERE user_id=NEW.user_id AND promo_code=NEW.promo_code
)
BEGIN
    SELECT RAISE(ABORT, 'PROMO_ALREADY_USED');
END;

CREATE TABLE IF NOT EXISTS payments (
 id text PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-a' || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))), order_id text NOT NULL REFERENCES orders(id),
 kind text NOT NULL CHECK(kind IN ('purchase','extra_trip','refund')), amount integer NOT NULL CHECK(amount>=0),
 method text NOT NULL CHECK(method IN ('Ví điện tử','QR Banking','Thẻ nội địa')), created_at text NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE UNIQUE INDEX IF NOT EXISTS payment_one_purchase ON payments(order_id) WHERE kind='purchase';
CREATE UNIQUE INDEX IF NOT EXISTS payment_one_refund ON payments(order_id) WHERE kind='refund';
CREATE TABLE IF NOT EXISTS tickets (
 id text PRIMARY KEY DEFAULT (lower(hex(randomblob(4)) || '-' || hex(randomblob(2)) || '-4' || substr(hex(randomblob(2)),2) || '-a' || substr(hex(randomblob(2)),2) || '-' || hex(randomblob(6)))), order_id text NOT NULL UNIQUE REFERENCES orders(id), qr_code text NOT NULL UNIQUE,
 remaining_trips integer NOT NULL CHECK(remaining_trips>=0), scan_count integer NOT NULL DEFAULT 0 CHECK(scan_count>=0), expires_at text
);
-- Phiên JWT được lưu trong SQLite, tồn tại sau khi khởi động lại.
CREATE TABLE IF NOT EXISTS sessions (
 id text PRIMARY KEY, user_id text NOT NULL REFERENCES accounts(id) ON DELETE CASCADE, expires_at text NOT NULL
);
-- Giới hạn đăng nhập theo email.
CREATE TABLE IF NOT EXISTS login_limits (
 email text PRIMARY KEY, attempts integer NOT NULL CHECK(attempts>0), window_start text NOT NULL
);
INSERT INTO roles(id) VALUES ('admin'),('customer') ON CONFLICT DO NOTHING;
INSERT INTO routes(id,name) VALUES (1,'Tuyến Metro Quý Công 01') ON CONFLICT DO NOTHING;
INSERT INTO ticket_types(id) VALUES ('Vé lượt'),('Vé ngày'),('Vé tháng') ON CONFLICT DO NOTHING;
INSERT INTO fares(id,route_id,ticket_type,base_price,per_station,student_price) VALUES
 (1,1,'Vé lượt',8000,2000,NULL),(2,1,'Vé ngày',30000,0,NULL),(3,1,'Vé tháng',200000,0,100000) ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST01',1,1,'Ga Quý Công Trung Tâm','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST02',1,2,'Ga Nhà Hát Thành Phố','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST03',1,3,'Ga Ba Son','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST04',1,4,'Ga Công Viên Văn Thánh','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST05',1,5,'Ga Tân Cảng','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST06',1,6,'Ga Thảo Điền','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST07',1,7,'Ga An Phú','05:00 - 23:30','Bảo trì') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST08',1,8,'Ga Rạch Chiếc','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST09',1,9,'Ga Phước Long','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST10',1,10,'Ga Bình Thái','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST11',1,11,'Ga Thủ Đức','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST12',1,12,'Ga Khu Công Nghệ Cao','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST13',1,13,'Ga Đại Học Quốc Gia','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO stations(id,route_id,position,name,hours,status) VALUES ('MQC-ST14',1,14,'Ga Bến Xe Suối Tiên','05:00 - 23:30','Hoạt động') ON CONFLICT DO NOTHING;
INSERT INTO promo_codes(code,type,value,description) VALUES ('METRO10','percent',10,'Giảm 10% tổng hóa đơn') ON CONFLICT DO NOTHING;
INSERT INTO promo_codes(code,type,value,description) VALUES ('QUYCONG20','percent',20,'Giảm 20% mừng khai trương') ON CONFLICT DO NOTHING;
INSERT INTO promo_codes(code,type,value,description) VALUES ('FREE5K','fixed',5000,'Giảm trực tiếp 5.000đ') ON CONFLICT DO NOTHING;

