import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
const dir=mkdtempSync(join(tmpdir(),'metro-demo-'));
process.env.DB_PATH=join(dir,'metro.db');
for(const k of ['RAILWAY_PROJECT_ID','RAILWAY_ENVIRONMENT','RAILWAY_ENVIRONMENT_NAME','RAILWAY_VOLUME_MOUNT_PATH'])delete process.env[k];
// Giả lập DB từ phiên bản đã deploy, trước migration.
const old=new DatabaseSync(process.env.DB_PATH);
old.exec(readFileSync(new URL('../backend/schema.sql',import.meta.url),'utf8'));
const a={id:randomUUID(),role:'customer'}, b={id:randomUUID(),role:'customer'}, admin={id:randomUUID(),role:'admin'};
for(const u of [a,b,admin])old.prepare('INSERT INTO accounts(id,role,name,email,password_hash) VALUES(?,?,?,?,?)').run(u.id,u.role,'Demo',u.id+'@example.com','fixture');
const legacy='legacy-order';
old.prepare("INSERT INTO orders(id,user_id,fare_id,from_station_id,to_station_id,from_name,to_name,quantity,unit_price,total_price) VALUES(?,?,1,'MQC-ST01','MQC-ST02','Ga Quý Công Trung Tâm','Ga Nhà Hát Thành Phố',1,10000,10000)").run(legacy,a.id);
old.prepare("INSERT INTO payments(order_id,kind,amount,method) VALUES(?,'purchase',10000,'QR Banking')").run(legacy);
old.prepare('INSERT INTO tickets(order_id,qr_code,remaining_trips) VALUES(?,?,1)').run(legacy,'legacy-qr');old.close();
const {query,closeDb}=await import('../backend/db.js');
const {book,changeOrder,listOrders,manageTicket}=await import('../backend/orders.js');
const body={fromStation:'Ga Quý Công Trung Tâm',toStation:'Ga Nhà Hát Thành Phố',ticketType:'Vé lượt',quantity:1,isStudent:false,paymentMethod:'QR Banking',agreeNoRefund:true,expectedTotal:10000,paymentOutcome:'success'};
const buy=(u,x={})=>book(u,{...body,requestId:randomUUID(),...x});
const counts=async()=>Promise.all(['orders','payments','tickets'].map(async n=>(await query(`SELECT count(*) AS n FROM ${n}`)).rows[0].n));
test('Migration giữ đơn, tài khoản, giao dịch và QR cũ',async()=>{
 const o=(await listOrders(a))[0];assert.equal(o.id,legacy);assert.equal(o.qrCode,'legacy-qr');assert.equal(o.demoOffsetMs,0);assert.equal(o.revokedAt,null);assert.deepEqual(await counts(),[1,1,1]);
});
test('Ba phương thức: thất bại không ghi dữ liệu, thử lại thành công và chống trùng',async()=>{
 for(const paymentMethod of ['Ví điện tử','QR Banking','Thẻ nội địa']){
 const before=await counts();const requestId=randomUUID();
 await assert.rejects(buy(a,{paymentMethod,requestId,paymentOutcome:'failure'}),e=>e.status===402);
 assert.deepEqual(await counts(),before);
 const o=await buy(a,{paymentMethod,requestId});assert.equal(o.paymentMethod,paymentMethod);assert.ok(o.qrCode);
 const dup=await buy(a,{paymentMethod,requestId});assert.equal(dup.id,o.id);assert.deepEqual(await counts(),before.map(n=>n+1));
 }
 await assert.rejects(buy(a,{paymentOutcome:undefined}),e=>e.status===400);
});
test('Tua 24h vé ngày, 30 ngày vé tháng; chặn quét và hoàn tiền khi hết hạn; reset riêng vé',async()=>{
 const day=await buy(a,{ticketType:'Vé ngày',expectedTotal:30000});
 const month=await buy(a,{ticketType:'Vé tháng',expectedTotal:200000});
 const other=await buy(b,{ticketType:'Vé ngày',expectedTotal:30000});
 await assert.rejects(manageTicket(a,day.id,'advance-24h'),e=>e.status===403);
 assert.equal((await manageTicket(admin,day.id,'advance-24h')).usageStatus,'Hết hạn');
 await assert.rejects(changeOrder(a,day.id,'scan'),e=>e.status===409);
 await assert.rejects(changeOrder(a,day.id,'refund'),e=>e.status===409);
 assert.equal((await manageTicket(admin,month.id,'advance-24h')).usageStatus,'Còn hiệu lực');
 assert.equal((await manageTicket(admin,month.id,'advance-30d')).usageStatus,'Hết hạn');
 assert.equal((await listOrders(b)).find(o=>o.id===other.id).usageStatus,'Còn hiệu lực');
 assert.equal((await manageTicket(admin,day.id,'reset-clock')).usageStatus,'Còn hiệu lực');
 assert.equal((await changeOrder(a,day.id,'scan')).scanCount,1);
 assert.equal((await manageTicket(admin,month.id,'reset-clock')).demoOffsetMs,0);
 await manageTicket(admin,other.id,'advance-24h');
});
test('Thu hồi vé không xóa doanh thu; khách hàng không được quét/hoàn/thêm chuyến',async()=>{
 const before=await counts();await assert.rejects(manageTicket(b,legacy,'revoke'),e=>e.status===403);
 const o=await manageTicket(admin,legacy,'revoke');assert.equal(o.usageStatus,'Đã thu hồi');assert.equal(o.qrCode,null);assert.equal(o.isRefunded,false);
 for(const act of ['scan','refund','extra-trip'])await assert.rejects(changeOrder(a,legacy,act,{requestId:randomUUID(),paymentMethod:'QR Banking',paymentOutcome:'success',expectedTotal:10000}),e=>e.status===409);
 await assert.rejects(manageTicket(admin,legacy,'reset-clock'),e=>e.status===409);
 assert.deepEqual(await counts(),before);
});
test('Thu hồi và đồng hồ mô phỏng tồn tại khi mở lại DB, không lỗi FK',async()=>{
 await closeDb();const db=new DatabaseSync(process.env.DB_PATH);
 assert.ok(db.prepare('SELECT revoked_at FROM tickets WHERE order_id=?').get(legacy).revoked_at);
 assert.equal(db.prepare('SELECT count(*) AS n FROM tickets WHERE demo_offset_ms=86400000').get().n,1);
 assert.equal(db.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(db.prepare('PRAGMA foreign_key_check').all().length,0);db.close();
});
test.after(async()=>{try{await closeDb()}catch{}rmSync(dir,{recursive:true,force:true});});
