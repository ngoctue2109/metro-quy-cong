import test from 'node:test';
import assert from 'node:assert/strict';
import { fare, scan, usage, canRefund, canAddTrip, DAY } from '../backend/rules.js';
const now=Date.parse('2026-12-06T12:00:00Z');
const base={ticketType:'Vé lượt',quantity:3,isStudent:false,distance:3,baseFare:2000,basePrice:8000,studentPrice:null};
const order={ticket_type:'Vé lượt',payment_status:'paid',quantity:3,remaining_trips:3,scan_count:0,created_at:new Date(now),expires_at:null};
test('Vé lượt tính đúng 14.000đ/chuyến, 42.000đ/3 chuyến',()=>assert.deepEqual(fare(base),{unitPrice:14000,subtotal:42000,promoDiscount:0,totalPrice:42000}));
test('Giá mỗi chặng 500đ được áp dụng đúng',()=>assert.equal(fare({...base,baseFare:500}).unitPrice,9500));
test('Vé ngày 30.000đ, tháng 200.000đ, tháng sinh viên 100.000đ',()=>{
 assert.equal(fare({...base,ticketType:'Vé ngày',quantity:1,basePrice:30000}).totalPrice,30000);
 assert.equal(fare({...base,ticketType:'Vé tháng',quantity:1,basePrice:200000}).totalPrice,200000);
 assert.equal(fare({...base,ticketType:'Vé tháng',quantity:1,basePrice:200000,isStudent:true,studentPrice:100000}).totalPrice,100000);
});
test('Giảm giá phần trăm, cố định và không âm',()=>{
 assert.equal(fare({...base,promo:{type:'percent',value:10}}).totalPrice,37800);
 assert.equal(fare({...base,promo:{type:'fixed',value:5000}}).totalPrice,37000);
 assert.equal(fare({...base,promo:{type:'fixed',value:100000}}).totalPrice,0);
});
test('Từ chối số lượng sai và nhiều vé ngày/tháng cùng đơn',()=>{
 for(const q of [0,-1,1.2,'2',true,21,null]) assert.throws(()=>fare({...base,quantity:q}));
 assert.throws(()=>fare({...base,ticketType:'Vé tháng',quantity:2}));
 assert.throws(()=>fare({...base,ticketType:'x'}));
});
test('Quét vé lượt giảm đúng một lượt và chặn hết lượt',()=>{
 assert.deepEqual(scan(order,now),{remaining:2,count:1});
 assert.throws(()=>scan({...order,remaining_trips:0},now));
});
test('Vé ngày/tháng không giới hạn lượt khi còn hạn, chặn tại thời điểm hết hạn',()=>{
 for(const [type,duration] of [['Vé ngày',DAY],['Vé tháng',30*DAY]]){
 const pass={...order,ticket_type:type,remaining_trips:0,scan_count:18,expires_at:new Date(now+duration)};
 assert.equal(usage(pass,now),'Còn hiệu lực');assert.deepEqual(scan(pass,now),{remaining:0,count:19});
 assert.equal(usage(pass,now+duration),'Hết hạn');assert.throws(()=>scan(pass,now+duration));
 }
});
test('Hoàn tiền đúng 15 phút, 24 giờ và 3 ngày',()=>{
 for(const [type,duration] of [['Vé lượt',15*60000],['Vé ngày',DAY],['Vé tháng',3*DAY]]){
 const o={...order,ticket_type:type};assert.equal(canRefund(o,now+duration-1),true);assert.equal(canRefund(o,now+duration),false);
 }
});
test('Đã quét/hoàn tiền không được hoàn tiền lần nữa hoặc quét vé hoàn',()=>{
 assert.equal(canRefund({...order,scan_count:1},now),false);
 const refunded={...order,payment_status:'refunded'};assert.equal(canRefund(refunded,now),false);assert.throws(()=>scan(refunded,now));
});
test('Mua bổ sung chỉ áp dụng vé lượt còn được phép, tối đa 20',()=>{
 assert.equal(canAddTrip({...order,remaining_trips:0}),true);assert.equal(canAddTrip({...order,quantity:20}),false);
 assert.equal(canAddTrip({...order,ticket_type:'Vé ngày'}),false);assert.equal(canAddTrip({...order,payment_status:'refunded'}),false);
});
