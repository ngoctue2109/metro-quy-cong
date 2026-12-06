import { randomUUID } from 'node:crypto';
import { query, transaction } from './db.js';
import { DAY, TYPES, METHODS, requireRule, integer, text, fare, usage, canRefund, scan, canAddTrip } from './rules.js';
const selectOrder = `SELECT o.*, a.name AS customer_name, f.ticket_type, t.qr_code, t.remaining_trips,t.scan_count,t.expires_at,t.revoked_at,t.demo_offset_ms,
 (SELECT method FROM payments WHERE order_id=o.id AND kind='purchase') AS payment_method
 FROM orders o JOIN accounts a ON a.id=o.user_id JOIN fares f ON f.id=o.fare_id JOIN tickets t ON t.order_id=o.id`;
export function view(o) {
    const ts = new Date(o.created_at).getTime();
    const status = usage(o);
    return { id:o.id, userId:o.user_id, customerName:o.customer_name, fromStation:o.from_name, toStation:o.to_name,
        ticketType:o.ticket_type, quantity:o.quantity, remainingTrips:o.remaining_trips, scanCount:o.scan_count,
        unitPrice:o.unit_price, isStudent:o.is_student, studentUniversity:o.student_university, studentIdCode:o.student_id_code,
        promoCode:o.promo_code, promoDiscount:o.promo_discount, totalPrice:o.total_price, paymentMethod:o.payment_method,
        createdAt:new Intl.DateTimeFormat('vi-VN',{ timeZone:'Asia/Ho_Chi_Minh', dateStyle:'short', timeStyle:'short' }).format(ts),
        createdTimestamp:ts, expiresAt:o.expires_at, qrCode:o.revoked_at ? null : o.qr_code, usageStatus:status,
        revokedAt:o.revoked_at, demoOffsetMs:o.demo_offset_ms || 0,
        isRefunded:o.payment_status==='refunded', status:o.payment_status==='refunded'?'Đã hoàn tiền (100%)':'Đã thanh toán' };
}
export async function listOrders(user, q=query) {
    const {rows} = await q(selectOrder+(user.role==='admin'?'':' WHERE o.user_id=$1')+' ORDER BY o.created_at DESC',user.role==='admin'?[]:[user.id]);
    return rows.map(view);
}
async function getOrder(q,id) {
    const {rows:[o]}=await q(selectOrder+' WHERE o.id=$1',[id]);
    return view(o);
}
// Đơn đã thanh toán (kể cả đã hoàn tiền hoặc thu hồi vé) là lịch sử dùng mã.
export async function hasUsedPromo(q, userId, code) {
    const {rowCount} = await q('SELECT 1 FROM orders WHERE user_id=$1 AND promo_code=$2 LIMIT 1',[userId,code]);
    return rowCount > 0;
}
export async function book(user,b) {
    requireRule(user.role==='customer','Chỉ khách hàng được đặt vé.',403);
    requireRule(TYPES.includes(b.ticketType) && METHODS.includes(b.paymentMethod),'Loại vé hoặc phương thức thanh toán không hợp lệ.');
    requireRule(text(b.fromStation,150) && text(b.toStation,150) && b.fromStation!==b.toStation,'Ga đi và ga đến không hợp lệ.');
    requireRule(b.agreeNoRefund===true,'Cần đồng ý chính sách hoàn tiền.');
    requireRule(['success','failure'].includes(b.paymentOutcome),'Cần chọn kịch bản thanh toán mô phỏng.');
    requireRule(typeof b.isStudent==='boolean','Thông tin ưu đãi không hợp lệ.');
    const isStudent=b.isStudent && b.ticketType===TYPES[2];
    if(isStudent) requireRule(text(b.studentUniversity,150)&&text(b.studentIdCode,40),'Thiếu thông tin sinh viên.');
    return transaction(async q=>{
        requireRule(text(b.requestId,100)&&/^[0-9a-f-]{36}$/i.test(b.requestId),'Mã yêu cầu không hợp lệ.');
        const id='MQC-'+b.requestId.toUpperCase();

        // Trùng requestId không thể tạo thêm đơn. Không chấp nhận mã của người khác.
        const {rows:[existing]}=await q('SELECT user_id FROM orders WHERE id=$1',[id]);
        if(existing){requireRule(existing.user_id===user.id && b.paymentOutcome==='success','Mã yêu cầu đã được sử dụng.',409);return getOrder(q,id);}
        // BEGIN IMMEDIATE bảo vệ thao tác đọc và ghi trong cùng transaction.

        const {rows:stations}=await q('SELECT * FROM stations WHERE NOT archived ORDER BY position');
        const from=stations.find(s=>s.name===b.fromStation), to=stations.find(s=>s.name===b.toStation);
        requireRule(from&&to&&from.route_id===to.route_id&&from.status==='Hoạt động'&&to.status==='Hoạt động','Ga không tồn tại, khác tuyến hoặc đang bảo trì.');
        const {rows:[f]}=await q('SELECT * FROM fares WHERE route_id=$1 AND ticket_type=$2',[from.route_id,b.ticketType]);
        requireRule(f,'Không tìm thấy biểu giá.');
        let promo=null;
        if(b.promoCode){
            requireRule(text(b.promoCode,40),'Mã giảm giá không hợp lệ.');
            const {rows:[p]}=await q('SELECT * FROM promo_codes WHERE code=$1 AND active AND NOT archived',[b.promoCode.trim().toUpperCase()]);
            requireRule(p,'Mã giảm giá không còn hiệu lực.');
            requireRule(!(await hasUsedPromo(q,user.id,p.code)),'Bạn đã sử dụng mã giảm giá này. Mỗi tài khoản chỉ được sử dụng một lần.',409);
            promo=p;
        }
        const prices=fare({ticketType:b.ticketType,quantity:b.quantity,isStudent,distance:Math.abs(stations.indexOf(from)-stations.indexOf(to)),baseFare:f.per_station,basePrice:f.base_price,studentPrice:f.student_price,promo});
        requireRule(b.expectedTotal===prices.totalPrice,'Giá đã thay đổi. Vui lòng kiểm tra lại giá trước khi thanh toán.',409);
        requireRule(b.paymentOutcome==='success','Thanh toán mô phỏng thất bại. Không trừ tiền, không phát hành vé. Bạn có thể thử lại.',402);
        const now=new Date();
        const expiry=b.ticketType===TYPES[0]?null:new Date(now.getTime()+(b.ticketType===TYPES[1]?DAY:30*DAY));
        await q(`INSERT INTO orders(id,user_id,fare_id,from_station_id,to_station_id,from_name,to_name,quantity,unit_price,promo_code,promo_discount,total_price,is_student,student_university,student_id_code,created_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)`,[id,user.id,f.id,from.id,to.id,from.name,to.name,b.quantity,prices.unitPrice,promo?.code??null,prices.promoDiscount,prices.totalPrice,isStudent,isStudent?b.studentUniversity.trim():null,isStudent?b.studentIdCode.trim().toUpperCase():null,now]);
        await q("INSERT INTO payments(order_id,kind,amount,method) VALUES($1,'purchase',$2,$3)",[id,prices.totalPrice,b.paymentMethod]);
        await q('INSERT INTO tickets(order_id,qr_code,remaining_trips,expires_at) VALUES($1,$2,$3,$4)',[id,randomUUID(),b.ticketType===TYPES[0]?b.quantity:0,expiry]);
        return getOrder(q,id);
    });
}
export async function changeOrder(user,id,action,b = {}) {
    requireRule(user.role==='customer'||(user.role==='admin'&&action==='scan'),'Không có quyền thực hiện thao tác này.',403);
    return transaction(async q=>{
        const {rows:[o]}=await q(selectOrder+' WHERE o.id=$1',[id]);
        requireRule(o&&(o.user_id===user.id||(user.role==='admin'&&action==='scan')),'Không tìm thấy vé thuộc tài khoản của bạn.',404);
        if(action==='refund'){
            requireRule(canRefund(o),'Vé đã sử dụng, đã hoàn tiền hoặc hết hạn hoàn tiền.',409);
            await q("UPDATE orders SET payment_status='refunded' WHERE id=$1",[id]);
            await q('UPDATE tickets SET remaining_trips=0 WHERE order_id=$1',[id]);
            await q("INSERT INTO payments(order_id,kind,amount,method) VALUES($1,'refund',$2,$3)",[id,o.total_price,o.payment_method]);
        }else if(action==='scan'){
            const s=scan(o);
            await q('UPDATE tickets SET remaining_trips=$2,scan_count=$3 WHERE order_id=$1',[id,s.remaining,s.count]);
        }else if(action==='extra-trip'){
            requireRule(['success','failure'].includes(b.paymentOutcome),'Cần chọn kịch bản thanh toán mô phỏng.');
            requireRule(METHODS.includes(b.paymentMethod),'Phương thức thanh toán không hợp lệ.');
            requireRule(typeof b.requestId === 'string' && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(b.requestId),'Mã yêu cầu không hợp lệ.');
            requireRule(b.expectedTotal === o.unit_price,'Giá thêm chuyến đã thay đổi. Vui lòng kiểm tra lại.',409);
            const paymentId = b.requestId.toLowerCase();
            // Dùng khóa chính payments.id để chống ghi trùng mà không đổi schema SQLite.
            const {rows:[previous]} = await q('SELECT order_id,kind,amount,method FROM payments WHERE id=$1',[paymentId]);
            if (previous) {
                requireRule(previous.order_id===id && previous.kind==='extra_trip' && previous.amount===o.unit_price && previous.method===b.paymentMethod && b.paymentOutcome==='success','Mã yêu cầu đã được sử dụng.',409);
                return getOrder(q,id);
            }
            requireRule(canAddTrip(o),'Chỉ thêm chuyến cho vé lượt chưa hoàn tiền hoặc thu hồi, tối đa 20 chuyến/đơn.',409);
            requireRule(b.paymentOutcome==='success','Thanh toán mô phỏng thất bại. Không thêm chuyến, không trừ tiền. Bạn có thể thử lại.',402);
            await q('UPDATE orders SET quantity=quantity+1,total_price=total_price+unit_price WHERE id=$1',[id]);
            await q('UPDATE tickets SET remaining_trips=remaining_trips+1 WHERE order_id=$1',[id]);
            await q("INSERT INTO payments(id,order_id,kind,amount,method) VALUES($1,$2,'extra_trip',$3,$4)",[paymentId,id,o.unit_price,b.paymentMethod]);
        }else requireRule(false,'Thao tác không hợp lệ.');
        return getOrder(q,id);
    });
}

// Admin thu hồi vé, giữ đơn hàng và giao dịch để không làm sai doanh thu.
export async function manageTicket(user, id, action) {
    requireRule(user.role === 'admin', 'Không có quyền quản trị.', 403);
    requireRule(['revoke','advance-24h','advance-30d','reset-clock'].includes(action), 'Thao tác không hợp lệ.');
    return transaction(async q => {
        const { rows:[o] } = await q(selectOrder + ' WHERE o.id=$1', [id]);
        requireRule(o, 'Không tìm thấy vé.', 404);
        requireRule(!o.revoked_at && o.payment_status === 'paid', 'Vé đã thu hồi hoặc hoàn tiền.', 409);
        if (action === 'revoke') {
            await q('UPDATE tickets SET revoked_at=$2 WHERE order_id=$1', [id,new Date()]);
        } else {
            requireRule(o.ticket_type !== TYPES[0] && o.expires_at, 'Chỉ tua thời gian vé ngày/tháng.');
            const offset = action === 'reset-clock' ? 0 : o.demo_offset_ms + (action === 'advance-24h' ? DAY : 30*DAY);
            requireRule(Number.isSafeInteger(offset) && offset <= 3650*DAY, 'Đã vượt giới hạn thời gian mô phỏng. Hãy đặt lại.');
            await q('UPDATE tickets SET demo_offset_ms=$2 WHERE order_id=$1',[id,offset]);
        }
        return getOrder(q,id);
    });
}
