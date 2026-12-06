import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';
const dir=mkdtempSync(join(tmpdir(),'metro-voucher-'));
process.env.DB_PATH=join(dir,'metro.db');
for(const k of ['RAILWAY_PROJECT_ID','RAILWAY_ENVIRONMENT','RAILWAY_ENVIRONMENT_NAME','RAILWAY_VOLUME_MOUNT_PATH'])delete process.env[k];
const users=Array.from({length:5},()=>({id:randomUUID(),role:'customer'}));
const [a,b,c,d,legacy]=users;
const admin={id:randomUUID(),role:'admin'};
// Tạo dữ liệu cũ có 2 đơn trùng voucher, trước khi trigger được cài.
const old=new DatabaseSync(process.env.DB_PATH);
old.exec('PRAGMA foreign_keys=ON');
old.exec(readFileSync(new URL('../backend/schema.sql',import.meta.url),'utf8'));
old.exec('DROP TRIGGER orders_promo_once; DROP INDEX orders_promo_usage');
for(const u of [...users,admin])old.prepare('INSERT INTO accounts(id,role,name,email,password_hash) VALUES(?,?,?,?,?)').run(u.id,u.role,'Test',u.id+'@example.com','fixture');
for(const id of ['legacy-1','legacy-2']){
 old.prepare("INSERT INTO orders(id,user_id,fare_id,from_station_id,to_station_id,from_name,to_name,quantity,unit_price,promo_code,promo_discount,total_price) VALUES(?,?,1,'MQC-ST01','MQC-ST04','Ga Quý Công Trung Tâm','Ga Công Viên Văn Thánh',1,14000,'METRO10',1400,12600)").run(id,legacy.id);
 old.prepare("INSERT INTO payments(order_id,kind,amount,method) VALUES(?,'purchase',12600,'QR Banking')").run(id);
 old.prepare('INSERT INTO tickets(order_id,qr_code,remaining_trips) VALUES(?,?,1)').run(id,randomUUID());
}
old.close();
const {query,closeDb}=await import('../backend/db.js');
const {book,changeOrder,manageTicket,hasUsedPromo,listOrders}=await import('../backend/orders.js');
const payload=(overrides={})=>({requestId:randomUUID(),fromStation:'Ga Quý Công Trung Tâm',toStation:'Ga Công Viên Văn Thánh',ticketType:'Vé lượt',quantity:1,isStudent:false,paymentMethod:'QR Banking',paymentOutcome:'success',agreeNoRefund:true,promoCode:'METRO10',expectedTotal:12600,...overrides});
const used=(u,code='METRO10')=>hasUsedPromo(query,u.id,code);
const conflict=e=>e.status===409&&e.message.includes('đã sử dụng');
let first;
test('Voucher: migration giữ nguyên hai đơn cũ trùng mã và chặn lần mua tiếp theo',async()=>{
 assert.equal((await listOrders(legacy)).length,2);assert.equal(await used(legacy),true);
 await assert.rejects(book(legacy,payload()),conflict);
 assert.equal((await query('SELECT count(*) AS n FROM orders WHERE user_id=$1',[legacy.id])).rows[0].n,2);
});
test('Voucher: thanh toán thất bại/giá sai không tiêu hao; thành công và retry chỉ tạo một đơn',async()=>{
 const p=payload();await assert.rejects(book(a,{...p,paymentOutcome:'failure'}),e=>e.status===402);
 await assert.rejects(book(a,{...p,expectedTotal:1}),e=>e.status===409);assert.equal(await used(a),false);
 first=await book(a,p);assert.equal(first.totalPrice,12600);assert.equal(await used(a),true);
 assert.equal((await book(a,p)).id,first.id);assert.equal((await listOrders(a)).length,1);
 await assert.rejects(book(a,{...p,paymentOutcome:'failure'}),e=>e.status===409);
 await assert.rejects(book(a,payload({promoCode:' metro10 '})),conflict);
});
test('Voucher: tài khoản khác dùng được; mã khác vẫn dùng được',async()=>{
 assert.equal(await used(b),false);await book(b,payload());assert.equal(await used(b),true);
 const other=await book(a,payload({promoCode:'FREE5K',expectedTotal:9000}));assert.equal(other.totalPrice,9000);
});
test('Voucher: hoàn tiền và thu hồi vé không khôi phục mã',async()=>{
 await changeOrder(a,first.id,'refund');await assert.rejects(book(a,payload()),conflict);
 const o=(await listOrders(b))[0];await manageTicket(admin,o.id,'revoke');await assert.rejects(book(b,payload()),conflict);
});
test('Voucher: hai yêu cầu đồng thời khác ID chỉ một thành công',async()=>{
 const r=await Promise.allSettled([book(c,payload()),book(c,payload())]);assert.equal(r.filter(x=>x.status==='fulfilled').length,1);assert.ok(conflict(r.find(x=>x.status==='rejected').reason));
 assert.equal((await listOrders(c)).length,1);
});
test('Voucher: lỗi phát hành vé rollback, không làm mất voucher',async()=>{
 await query("CREATE TRIGGER fail_issue BEFORE INSERT ON tickets BEGIN SELECT RAISE(ABORT,'forced'); END");
 try{await assert.rejects(book(d,payload()));assert.equal(await used(d),false);}finally{await query('DROP TRIGGER fail_issue');}
 await book(d,payload());assert.equal(await used(d),true);
});
test('Voucher: trigger SQLite chặn chèn trực tiếp trùng mã, dữ liệu còn sau khi mở lại',async()=>{
 await assert.rejects(query("INSERT INTO orders(id,user_id,fare_id,from_station_id,to_station_id,from_name,to_name,quantity,unit_price,promo_code,promo_discount,total_price) VALUES($1,$2,1,'MQC-ST01','MQC-ST04','A','B',1,14000,'METRO10',1400,12600)",[randomUUID(),a.id]),e=>e.message.includes('PROMO_ALREADY_USED'));
 await closeDb();const reopened=new DatabaseSync(process.env.DB_PATH);
 assert.equal(reopened.prepare('SELECT count(*) AS n FROM orders WHERE user_id=? AND promo_code=?').get(a.id,'METRO10').n,1);
 assert.equal(reopened.prepare('PRAGMA integrity_check').get().integrity_check,'ok');assert.equal(reopened.prepare('PRAGMA foreign_key_check').all().length,0);reopened.close();
});
test.after(async()=>{try{await closeDb();}catch{}rmSync(dir,{recursive:true,force:true});});
