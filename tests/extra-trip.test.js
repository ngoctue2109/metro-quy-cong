import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
const dir=mkdtempSync(join(tmpdir(),'metro-extra-trip-'));
process.env.DB_PATH=join(dir,'metro.db');
for(const k of ['RAILWAY_PROJECT_ID','RAILWAY_ENVIRONMENT','RAILWAY_ENVIRONMENT_NAME','RAILWAY_VOLUME_MOUNT_PATH']) delete process.env[k];
const {query,closeDb}=await import('../backend/db.js');
const {book,changeOrder,listOrders,manageTicket}=await import('../backend/orders.js');
const a={id:randomUUID(),role:'customer'},b={id:randomUUID(),role:'customer'},admin={id:randomUUID(),role:'admin'};
for(const u of [a,b,admin]) await query('INSERT INTO accounts(id,role,name,email,password_hash) VALUES($1,$2,$3,$4,$5)',[u.id,u.role,'Demo',u.id+'@example.com','fixture']);
const buy=(extra={})=>book(a,{fromStation:'Ga Quý Công Trung Tâm',toStation:'Ga Công Viên Văn Thánh',ticketType:'Vé lượt',quantity:1,isStudent:false,paymentMethod:'QR Banking',paymentOutcome:'success',agreeNoRefund:true,expectedTotal:14000,requestId:randomUUID(),...extra});
const payload=(extra={})=>({requestId:randomUUID(),paymentMethod:'QR Banking',paymentOutcome:'success',expectedTotal:14000,...extra});
const extra=(o,p,u=a)=>changeOrder(u,o.id,'extra-trip',p);
const snapshot=async o=>({order:(await listOrders(a)).find(x=>x.id===o.id),payments:(await query('SELECT * FROM payments WHERE order_id=$1 ORDER BY id',[o.id])).rows});
test('Thêm chuyến: thiếu kịch bản, sai giá, sai phương thức, sai chủ sở hữu không ghi dữ liệu',async()=>{
 const o=await buy(), before=await snapshot(o);
 await assert.rejects(extra(o,{}),e=>e.status===400);
 await assert.rejects(extra(o,payload({expectedTotal:1})),e=>e.status===409);
 await assert.rejects(extra(o,payload({paymentMethod:'fake'})),e=>e.status===400);
 await assert.rejects(extra(o,payload(),b),e=>e.status===404);
 await assert.rejects(extra(o,payload(),admin),e=>e.status===403);
 assert.deepEqual(await snapshot(o),before);
});
test('Ba phương thức: thất bại giữ nguyên vé; thành công cộng đúng 1 chuyến và lưu đúng phương thức',async()=>{
 for(const paymentMethod of ['Ví điện tử','QR Banking','Thẻ nội địa']){
  const o=await buy(), before=await snapshot(o), p=payload({paymentMethod});
  await assert.rejects(extra(o,{...p,paymentOutcome:'failure'}),e=>e.status===402);
  assert.deepEqual(await snapshot(o),before);
  const r=await extra(o,p);assert.equal(r.remainingTrips,2);assert.equal(r.quantity,2);assert.equal(r.totalPrice,28000);assert.equal(r.qrCode,o.qrCode);
  const after=await snapshot(o);assert.equal(after.payments.length,2);const payment=after.payments.find(x=>x.kind==='extra_trip');assert.equal(payment.method,paymentMethod);assert.equal(payment.amount,14000);
 }
});
test('Yêu cầu đồng thời cùng mã chỉ cộng 1 chuyến; mã không dùng lại cho vé khác',async()=>{
 const o=await buy(), p=payload();const results=await Promise.all(Array.from({length:5},()=>extra(o,p)));
 assert.ok(results.every(r=>r.quantity===2 && r.remainingTrips===2));assert.equal((await snapshot(o)).payments.length,2);
 const another=await buy();await assert.rejects(extra(another,p),e=>e.status===409);
});
test('Rollback khi lưu giao dịch lỗi; vé ngày, vé thu hồi, vé đủ 20 chuyến không được thêm',async()=>{
 const o=await buy(), before=await snapshot(o);
 await query("CREATE TRIGGER fail_extra BEFORE INSERT ON payments WHEN NEW.kind='extra_trip' BEGIN SELECT RAISE(ABORT,'forced error'); END");
 await assert.rejects(extra(o,payload()));await query('DROP TRIGGER fail_extra');assert.deepEqual(await snapshot(o),before);
 await manageTicket(admin,o.id,'revoke');await assert.rejects(extra(o,payload()),e=>e.status===409);
 const day=await buy({ticketType:'Vé ngày',expectedTotal:30000});await assert.rejects(extra(day,payload({expectedTotal:30000})),e=>e.status===409);
 const max=await buy({quantity:20,expectedTotal:280000});await assert.rejects(extra(max,payload()),e=>e.status===409);
});
test.after(async()=>{await closeDb();rmSync(dir,{recursive:true,force:true});});
