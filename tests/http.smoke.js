// Chỉ chạy trên database SQLite thử nghiệm; tạo 2 tài khoản và dọn qua API admin.
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
const base=process.env.TEST_BASE_URL||'http://127.0.0.1:5000';
if(process.env.ALLOW_DEMO_TESTS!=='yes') throw new Error('Cần xác nhận ALLOW_DEMO_TESTS=yes; chỉ dùng database thử nghiệm.');
if(!process.env.ADMIN_EMAIL||!process.env.ADMIN_PASSWORD) throw new Error('Thiếu ADMIN_EMAIL hoặc ADMIN_PASSWORD trong .env.');
async function call(path,method='GET',body,token,status=200){
 const res=await fetch(`${base}/api${path}`,{method,headers:{...(body!==undefined?{'Content-Type':'application/json'}:{}),...(token?{Authorization:`Bearer ${token}`}:{})},...(body!==undefined?{body:JSON.stringify(body)}:{})});
 const data=await res.json();assert.equal(res.status,status,`${method} ${path}: ${data.message||res.status}`);return data;
}
const admin=await call('/auth/login','POST',{email:process.env.ADMIN_EMAIL,password:process.env.ADMIN_PASSWORD,mode:'admin'});
let created=[];
try{
 await call('/health');await call('/state','GET',undefined,null,401);
 const password='Smoke-'+randomUUID();
 const create=async()=>{const email=`smoke-${randomUUID()}@example.com`;const r=await call('/auth/register','POST',{name:'Test API',email,password,confirm:password},null,201);created.push(r.user.id);return r;};
 const a=await create(), b=await create();
 await call('/auth/login','POST',{email:a.user.email,password:'bad-password',mode:'customer'},null,401);
 await call('/auth/register','POST',{name:'duplicate',email:a.user.email,password,confirm:password},null,409);
 await call('/admin/fare','PATCH',{value:3000},a.token,403);
 const state=await call('/state','GET',undefined,a.token);assert.equal(state.accounts.length,0);
 const active=state.stations.filter(s=>s.status==='Hoạt động');assert.ok(active.length>=2,'Cần ít nhất hai ga hoạt động');
 const from=active[0],to=active[1],f=state.fares.find(x=>x.ticket_type==='Vé lượt');
 const unit=f.base_price+Math.abs(state.stations.indexOf(from)-state.stations.indexOf(to))*f.per_station;
 const body={fromStation:from.name,toStation:to.name,ticketType:'Vé lượt',quantity:3,isStudent:false,studentUniversity:'',studentIdCode:'',promoCode:null,paymentMethod:'QR Banking',paymentOutcome:'success',agreeNoRefund:true,expectedTotal:unit*3,requestId:randomUUID(),userId:b.user.id,unitPrice:1};
 await call('/orders','POST',{...body,expectedTotal:1},a.token,409);
 await call('/orders','POST',{...body,paymentOutcome:'failure'},a.token,402);
 assert.equal((await call('/state','GET',undefined,a.token)).orders.length,0);
 const o=await call('/orders','POST',body,a.token,201);assert.equal(o.userId,a.user.id);assert.equal(o.totalPrice,unit*3);assert.equal(o.remainingTrips,3);
 const duplicate=await call('/orders','POST',body,a.token,201);assert.equal(duplicate.id,o.id);
 assert.equal((await call('/state','GET',undefined,b.token)).orders.length,0);
 await call(`/orders/${o.id}/scan`,'POST',{},b.token,404);
 const scanned=await call(`/orders/${o.id}/scan`,'POST',{},a.token);assert.equal(scanned.remainingTrips,2);
 await call(`/orders/${o.id}/refund`,'POST',{},a.token,409);
 const extra={requestId:randomUUID(),paymentMethod:'Ví điện tử',paymentOutcome:'success',expectedTotal:unit};
 await call(`/orders/${o.id}/extra-trip`,'POST',{},a.token,400);
 await call(`/orders/${o.id}/extra-trip`,'POST',{...extra,paymentOutcome:'failure'},a.token,402);
 await call(`/orders/${o.id}/extra-trip`,'POST',extra,b.token,404);
 const added=await call(`/orders/${o.id}/extra-trip`,'POST',extra,a.token);assert.equal(added.quantity,4);assert.equal(added.totalPrice,unit*4);assert.equal(added.remainingTrips,3);assert.equal(added.qrCode,o.qrCode);
 const repeated=await call(`/orders/${o.id}/extra-trip`,'POST',extra,a.token);assert.equal(repeated.quantity,4);
 const day=state.fares.find(x=>x.ticket_type==='Vé ngày');
 const pass=await call('/orders','POST',{...body,ticketType:'Vé ngày',quantity:1,expectedTotal:day.base_price,requestId:randomUUID()},b.token,201);
 const scannedPass=await call(`/orders/${pass.id}/scan`,'POST',{},b.token);assert.equal(scannedPass.usageStatus,'Còn hiệu lực');assert.equal(scannedPass.scanCount,1);
 await call(`/admin/tickets/${pass.id}/advance-24h`,'POST',{},b.token,403);
 const expired=await call(`/admin/tickets/${pass.id}/advance-24h`,'POST',{},admin.token);assert.equal(expired.usageStatus,'Hết hạn');
 await call(`/orders/${pass.id}/scan`,'POST',{},b.token,409);
 const restored=await call(`/admin/tickets/${pass.id}/reset-clock`,'POST',{},admin.token);assert.equal(restored.usageStatus,'Còn hiệu lực');
 const revoked=await call(`/admin/tickets/${pass.id}/revoke`,'POST',{},admin.token);assert.equal(revoked.usageStatus,'Đã thu hồi');assert.equal(revoked.qrCode,null);
 await call(`/orders/${pass.id}/scan`,'POST',{},b.token,409);
 const refund=await call('/orders','POST',{...body,quantity:1,expectedTotal:unit,requestId:randomUUID()},b.token,201);
 const done=await call(`/orders/${refund.id}/refund`,'POST',{},b.token);assert.equal(done.isRefunded,true);
 await call(`/orders/${refund.id}/refund`,'POST',{},b.token,409);
 // Kiểm tra voucher một lần/tài khoản nếu DB thử nghiệm có mã đang hoạt động.
 const promo=state.promoCodes.find(p=>p.active);
 if(promo){
   const reduction=Math.min(unit,promo.type==='percent'?Math.round(unit*promo.value/100):promo.value);
   const v={...body,quantity:1,promoCode:promo.code,expectedTotal:unit-reduction,requestId:randomUUID()};
   await call('/saved-promos','POST',{code:promo.code},a.token);
   await call('/orders','POST',{...v,paymentOutcome:'failure'},a.token,402);
   const used=await call('/orders','POST',v,a.token,201);
   assert.equal(used.promoCode,promo.code);
   await call('/orders','POST',{...v,requestId:randomUUID()},a.token,409);
   await call('/saved-promos','POST',{code:promo.code},a.token,409);
   await call(`/orders/${used.id}/refund`,'POST',{},a.token);
   await call('/orders','POST',{...v,requestId:randomUUID()},a.token,409);
   await call('/orders','POST',{...v,requestId:randomUUID()},b.token,201);
   assert.ok((await call('/state','GET',undefined,a.token)).orders.some(o=>o.promoCode===promo.code));
 }
 await call(`/admin/accounts/${admin.user.id}`,'DELETE',undefined,admin.token,403);
 await call('/auth/logout','POST',undefined,a.token);await call('/auth/me','GET',undefined,a.token,401);
 await call(`/admin/accounts/${a.user.id}`,'DELETE',undefined,admin.token);created=created.filter(id=>id!==a.user.id);
 await call('/auth/login','POST',{email:a.user.email,password,mode:'customer'},null,401);
 console.log('HTTP SMOKE PASSED: auth, phân quyền, giá, mua vé, chống trùng, quét, hoàn tiền, xóa tài khoản.');
}finally{
 for(const id of created){try{await call(`/admin/accounts/${id}`,'DELETE',undefined,admin.token);}catch(err){console.error('Dọn dữ liệu test chưa thành công:',id,err.message);}}
 await call('/auth/logout','POST',undefined,admin.token);
}
