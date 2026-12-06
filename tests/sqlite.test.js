import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { randomUUID } from 'node:crypto';
import { DatabaseSync } from 'node:sqlite';

const dir = mkdtempSync(join(tmpdir(), 'metro-sqlite-test-'));
process.env.DB_PATH = join(dir, 'metro.db');
delete process.env.RAILWAY_VOLUME_MOUNT_PATH;
delete process.env.RAILWAY_ENVIRONMENT;
const { query, transaction, closeDb } = await import('../backend/db.js');
const { book, changeOrder, listOrders } = await import('../backend/orders.js');
const a = { id: randomUUID(), role: 'customer' }, b = { id: randomUUID(), role: 'customer' };
const admin = { id: randomUUID(), role: 'admin' };
const body = { fromStation: 'Ga Quý Công Trung Tâm', toStation: 'Ga Công Viên Văn Thánh', ticketType: 'Vé lượt', quantity: 3,
    isStudent: false, paymentMethod: 'QR Banking', paymentOutcome:'success', agreeNoRefund: true, expectedTotal: 42000 };
const buy = (user, extra = {}) => book(user, { ...body, requestId: randomUUID(), ...extra });
let order;

test('SQLite: 13 bảng, 14 ga, khóa ngoại và UUID', async () => {
    assert.equal((await query("SELECT count(*) AS n FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")).rows[0].n, 13);
    assert.equal((await query('SELECT count(*) AS n FROM stations')).rows[0].n, 14);
    for (const u of [a,b,admin]) await query('INSERT INTO accounts(id,role,name,email,password_hash) VALUES($1,$2,$3,$4,$5)', [u.id,u.role,'Test',`${u.id}@example.com`,'test-fixture-not-a-password']);
    const r = await query("INSERT INTO accounts(role,name,email,password_hash) VALUES('customer','Generated','generated@example.com','fixture') RETURNING id");
    assert.match(r.rows[0].id, /^[0-9a-f-]{36}$/);
    await assert.rejects(query('INSERT INTO saved_promos(user_id,code) VALUES($1,$2)', [randomUUID(),'METRO10']), e => e.errcode === 787);
    await assert.rejects(query('INSERT INTO roles(id) VALUES($1)', ['customer']), e => e.errcode === 1555 || e.errcode === 2067);
});
test('SQLite: tính giá phía máy chủ và không nhận giá giả', async () => {
    await assert.rejects(buy(a,{expectedTotal:1}), e => e.status === 409);
    await assert.rejects(buy(a,{quantity:0}), e => e.status === 400);
    await assert.rejects(buy(a,{toStation:'Ga An Phú'}), e => e.status === 400);
    await assert.rejects(buy(admin), e => e.status === 403);
    order = await buy(a,{userId:b.id});
    assert.equal(order.userId,a.id); assert.equal(order.totalPrice,42000); assert.equal(order.remainingTrips,3);
});
test('SQLite: yêu cầu đồng thời cùng ID chỉ tạo một đơn, một thanh toán và một QR', async () => {
    const requestId = randomUUID();
    const results = await Promise.all(Array.from({length:5},()=>buy(a,{requestId})));
    assert.equal(new Set(results.map(x=>x.id)).size,1);
    assert.equal(new Set(results.map(x=>x.qrCode)).size,1);
    assert.equal((await query('SELECT count(*) AS n FROM payments WHERE order_id=$1',[results[0].id])).rows[0].n,1);
    await assert.rejects(buy(b,{requestId}),e=>e.status===409);
});
test('SQLite: quyền sở hữu, quét vé và mua thêm lượt', async () => {
    assert.equal((await listOrders(b)).length,0);
    await assert.rejects(changeOrder(b,order.id,'scan'), e=>e.status===404);
    assert.equal((await changeOrder(a,order.id,'scan')).remainingTrips,2);
    await assert.rejects(changeOrder(a,order.id,'refund'),e=>e.status===409);
    const added=await changeOrder(a,order.id,'extra-trip',{requestId:randomUUID(),paymentMethod:'QR Banking',paymentOutcome:'success',expectedTotal:14000});
    assert.equal(added.quantity,4);assert.equal(added.remainingTrips,3);assert.equal(added.totalPrice,56000);
});
test('SQLite: vé ngày/tháng, ưu đãi và QR riêng', async () => {
    const day=await buy(b,{ticketType:'Vé ngày',quantity:1,expectedTotal:30000});
    const month=await buy(b,{ticketType:'Vé tháng',quantity:1,isStudent:true,studentUniversity:'ĐH Thăng Long',studentIdCode:'DEMO1',expectedTotal:100000});
    assert.notEqual(day.qrCode,month.qrCode);
    assert.equal(month.isStudent,true);
    assert.equal((await changeOrder(b,day.id,'scan')).usageStatus,'Còn hiệu lực');
    assert.equal((await changeOrder(b,month.id,'scan')).scanCount,1);
    const discount=await buy(b,{promoCode:'METRO10',expectedTotal:37800});assert.equal(discount.promoDiscount,4200);
});
test('SQLite: hoàn tiền đúng điều kiện và chống hoàn trùng', async () => {
    const o=await buy(b);const r=await changeOrder(b,o.id,'refund');assert.equal(r.isRefunded,true);
    await assert.rejects(changeOrder(b,o.id,'refund'),e=>e.status===409);
    await assert.rejects(changeOrder(b,o.id,'scan'),e=>e.status===409);
});
test('SQLite: rollback khi phát hành vé thất bại và query khác không chen ngang', async () => {
    const before=(await query('SELECT count(*) AS n FROM orders')).rows[0].n;
    await query("CREATE TRIGGER fail_ticket BEFORE INSERT ON tickets BEGIN SELECT RAISE(ABORT, 'forced test error'); END");
    await assert.rejects(buy(a));
    await query('DROP TRIGGER fail_ticket');
    assert.equal((await query('SELECT count(*) AS n FROM orders')).rows[0].n,before);
    const failed=transaction(async q=>{await q("UPDATE fares SET per_station=9999 WHERE id=1");await new Promise(r=>setTimeout(r,20));throw new Error('rollback');});
    const read=query('SELECT per_station FROM fares WHERE id=1');
    await assert.rejects(failed);assert.equal((await read).rows[0].per_station,2000);
});
test('SQLite: đổi giá, lưu phiên, mã ưu đãi, mở lại DB', async () => {
    await query('UPDATE fares SET per_station=$1 WHERE id=1',[3000]);
    await query('INSERT INTO saved_promos(user_id,code) SELECT $1,code FROM promo_codes WHERE code=$2 AND active AND NOT archived ON CONFLICT DO NOTHING',[a.id,'METRO10']);
    await query("INSERT INTO sessions(id,user_id,expires_at) VALUES($1,$2,strftime('%Y-%m-%dT%H:%M:%fZ','now','+24 hours'))",[randomUUID(),a.id]);
    const limit=await query(`INSERT INTO login_limits(email,attempts,window_start) VALUES($1,1,strftime('%Y-%m-%dT%H:%M:%fZ','now')) ON CONFLICT(email) DO UPDATE SET attempts=login_limits.attempts+1 RETURNING attempts`,['test@example.com']);assert.equal(limit.rows[0].attempts,1);
    await closeDb();
    const reopened=new DatabaseSync(process.env.DB_PATH);
    assert.equal(reopened.prepare('SELECT per_station FROM fares WHERE id=1').get().per_station,3000);
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM sessions').get().n,1);
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM saved_promos').get().n,1);
    assert.equal(reopened.prepare('SELECT count(*) AS n FROM tickets').get().n,6);
    assert.equal(reopened.prepare('PRAGMA integrity_check').get().integrity_check,'ok');
    assert.equal(reopened.prepare('PRAGMA foreign_key_check').all().length,0);
    reopened.close();
});
test.after(async()=>{try{await closeDb();}catch{}rmSync(dir,{recursive:true,force:true});});
