import express from 'express';
import { randomUUID } from 'node:crypto';
import { query, transaction } from './db.js';
import { register, login, authenticate, admin } from './auth.js';
import { listOrders, book, changeOrder, manageTicket, hasUsedPromo } from './orders.js';
import { requireRule, integer, text } from './rules.js';
const app=express();
app.disable('x-powered-by');
app.use((req,res,next)=>{res.set('Cache-Control','no-store');res.set('X-Content-Type-Options','nosniff');next();});
app.use(express.json({limit:'32kb'}));
app.get('/health',async(req,res)=>{await query('SELECT 1 FROM roles LIMIT 1');res.json({ok:true});});
app.post('/auth/register',async(req,res)=>res.status(201).json(await register(req.body??{})));
app.post('/auth/login',async(req,res)=>res.json(await login(req.body??{})));
app.use(authenticate);
app.get('/auth/me',(req,res)=>res.json(req.user));
app.post('/auth/logout',async(req,res)=>{await query('DELETE FROM sessions WHERE id=$1',[req.sessionId]);res.json({ok:true});});
app.get('/state',async(req,res)=>{
    const u=req.user;
    const [st,pr,fa,orders,sp,accounts]=await Promise.all([
        query('SELECT s.id,s.name,r.name AS line,s.hours,s.status,s.position FROM stations s JOIN routes r ON r.id=s.route_id WHERE NOT s.archived ORDER BY s.position'),
        query('SELECT code,type,value,description,active FROM promo_codes WHERE NOT archived'+(u.role==='admin'?'':' AND active')+' ORDER BY code'),
        query("SELECT per_station,base_price,ticket_type,student_price FROM fares WHERE route_id=1"),
        listOrders(u),query('SELECT code FROM saved_promos WHERE user_id=$1',[u.id]),
        u.role==='admin'?query('SELECT a.id,a.name,a.email,a.role,a.created_at,(SELECT count(*) FROM orders o WHERE o.user_id=a.id) AS order_count FROM accounts a ORDER BY a.created_at DESC'):Promise.resolve({rows:[]})]);
    res.json({accounts:accounts.rows,stations:st.rows,promoCodes:pr.rows,orders,savedPromos:sp.rows.map(x=>x.code),baseFarePerStation:fa.rows.find(x=>x.ticket_type==='Vé lượt')?.per_station??2000,fares:fa.rows});
});
app.post('/orders',async(req,res)=>res.status(201).json(await book(req.user,req.body??{})));
app.post('/orders/:id/:action',async(req,res)=>res.json(await changeOrder(req.user,req.params.id,req.params.action,req.body??{})));
app.post('/saved-promos',async(req,res)=>{
    const code=req.body?.code;
    requireRule(text(code,40),'Mã không hợp lệ.');
    const normalized = code.trim().toUpperCase();
    await transaction(async q=>{
        requireRule(!(await hasUsedPromo(q,req.user.id,normalized)),'Bạn đã sử dụng mã giảm giá này.',409);
        const result=await q('INSERT INTO saved_promos(user_id,code) SELECT $1,code FROM promo_codes WHERE code=$2 AND active AND NOT archived ON CONFLICT DO NOTHING',[req.user.id,normalized]);
        if(!result.rowCount){const {rowCount}=await q('SELECT 1 FROM saved_promos WHERE user_id=$1 AND code=$2',[req.user.id,normalized]);requireRule(rowCount,'Mã không tồn tại hoặc đã ngừng áp dụng.',404);}
    });
    res.json({ok:true});
});
app.delete('/saved-promos/:code',async(req,res)=>{await query('DELETE FROM saved_promos WHERE user_id=$1 AND code=$2',[req.user.id,req.params.code]);res.json({ok:true});});
app.use('/admin',admin);
app.post('/admin/tickets/:id/:action',async(req,res)=>res.json(await manageTicket(req.user,req.params.id,req.params.action)));
app.post('/admin/stations',async(req,res)=>{
    const {name,hours}=req.body??{};requireRule(text(name,150)&&text(hours,100),'Tên hoặc giờ hoạt động không hợp lệ.');
    await transaction(async q=>{

        const {rows:[{position}]}=await q('SELECT coalesce(max(position),0)+1 AS position FROM stations WHERE route_id=1');
        await q("INSERT INTO stations(id,route_id,position,name,hours,status) VALUES($1,1,$2,$3,$4,'Hoạt động')",['MQC-ST-'+randomUUID(),position,name.trim(),hours.trim()]);
    });res.status(201).json({ok:true});
});
app.patch('/admin/stations/:id',async(req,res)=>{
    const b=req.body??{};
    await transaction(async q=>{

        const {rows:[s]}=await q('SELECT * FROM stations WHERE id=$1 AND NOT archived',[req.params.id]);requireRule(s,'Không tìm thấy ga.',404);
        const name=b.name??s.name,hours=b.hours??s.hours,status=b.status??s.status;
        requireRule(text(name,150)&&text(hours,100)&&['Hoạt động','Bảo trì'].includes(status),'Dữ liệu ga không hợp lệ.');
        await q('UPDATE stations SET name=$2,hours=$3,status=$4 WHERE id=$1',[s.id,name.trim(),hours.trim(),status]);
    });res.json({ok:true});
});
app.delete('/admin/stations/:id',async(req,res)=>{
    await transaction(async q=>{

        const {rows:[s]}=await q('SELECT * FROM stations WHERE id=$1 AND NOT archived',[req.params.id]);requireRule(s,'Không tìm thấy ga.',404);
        const {rows:[{count}]}=await q('SELECT count(*) AS count FROM stations WHERE route_id=1 AND NOT archived');requireRule(count>2,'Tuyến phải có ít nhất 2 ga.',409);
        const {rowCount}=await q(`SELECT 1 FROM orders o JOIN tickets t ON t.order_id=o.id JOIN fares f ON f.id=o.fare_id WHERE o.payment_status='paid' AND t.revoked_at IS NULL AND (o.from_station_id=$1 OR o.to_station_id=$1) AND ((f.ticket_type='Vé lượt' AND t.remaining_trips>0) OR (t.expires_at IS NOT NULL AND julianday(t.expires_at)>julianday('now'))) LIMIT 1`,[s.id]);
        requireRule(!rowCount,'Ga đang có vé còn hiệu lực.',409);
        await q('UPDATE stations SET archived=true WHERE id=$1',[s.id]);
    });res.json({ok:true});
});
app.patch('/admin/fare',async(req,res)=>{
    requireRule(integer(req.body?.value,500,100000),'Giá mỗi chặng phải từ 500 đến 100.000đ.');
    await query("UPDATE fares SET per_station=$1 WHERE route_id=1 AND ticket_type='Vé lượt'",[req.body.value]);res.json({ok:true});
});
function validatePromo(b){requireRule(['percent','fixed'].includes(b.type)&&integer(b.value,1,b.type==='percent'?100:100000000)&&text(b.description,300)&&typeof b.active==='boolean','Dữ liệu mã giảm giá không hợp lệ.');}
app.post('/admin/promos',async(req,res)=>{
    const b=req.body??{};requireRule(text(b.code,40)&&/^[A-Z0-9_-]+$/.test(b.code),'Mã giảm giá không hợp lệ.');validatePromo(b);
    await query('INSERT INTO promo_codes(code,type,value,description,active) VALUES($1,$2,$3,$4,$5)',[b.code,b.type,b.value,b.description.trim(),b.active]);res.status(201).json({ok:true});
});
app.patch('/admin/promos/:code',async(req,res)=>{
    await transaction(async q=>{
        const {rows:[p]}=await q('SELECT * FROM promo_codes WHERE code=$1 AND NOT archived',[req.params.code]);requireRule(p,'Không tìm thấy mã.',404);
        const b={type:req.body?.type??p.type,value:req.body?.value??p.value,description:req.body?.description??p.description,active:req.body?.active??p.active};validatePromo(b);
        await q('UPDATE promo_codes SET type=$2,value=$3,description=$4,active=$5 WHERE code=$1',[p.code,b.type,b.value,b.description.trim(),b.active]);
    });res.json({ok:true});
});
app.delete('/admin/promos/:code',async(req,res)=>{
    await transaction(async q=>{
        const {rowCount}=await q('UPDATE promo_codes SET archived=true,active=false WHERE code=$1 AND NOT archived',[req.params.code]);requireRule(rowCount,'Không tìm thấy mã.',404);
        await q('DELETE FROM saved_promos WHERE code=$1',[req.params.code]);
    });res.json({ok:true});
});
app.get('/admin/accounts',async(req,res)=>{const {rows}=await query('SELECT id,name,email,role,created_at FROM accounts ORDER BY created_at DESC');res.json(rows);});
app.delete('/admin/accounts/:id',async(req,res)=>{
    requireRule(/^[0-9a-f-]{36}$/i.test(req.params.id),'Mã tài khoản không hợp lệ.');
    await transaction(async q=>{
        const {rows:[a]}=await q('SELECT id,role FROM accounts WHERE id=$1',[req.params.id]);
        requireRule(a,'Không tìm thấy tài khoản.',404);
        requireRule(a.role==='customer'&&a.id!==req.user.id,'Không được xóa quản trị viên.',403);
        await q('DELETE FROM tickets WHERE order_id IN (SELECT id FROM orders WHERE user_id=$1)',[a.id]);
        await q('DELETE FROM payments WHERE order_id IN (SELECT id FROM orders WHERE user_id=$1)',[a.id]);
        await q('DELETE FROM orders WHERE user_id=$1',[a.id]);
        await q('DELETE FROM accounts WHERE id=$1',[a.id]);
    });res.json({ok:true});
});
app.use((req,res)=>res.status(404).json({message:'API không tồn tại.'}));
app.use((err,req,res,next)=>{
    if(res.headersSent)return next(err);
    if(err.errcode===1811 && err.message?.includes('PROMO_ALREADY_USED'))return res.status(409).json({message:'Bạn đã sử dụng mã giảm giá này.'});
    if([1555,2067].includes(err.errcode))return res.status(409).json({message:'Dữ liệu đã tồn tại hoặc yêu cầu đã được xử lý.'});
    if(err.errcode===787)return res.status(409).json({message:'Dữ liệu đang được tham chiếu.'});
    if(err.status>=400&&err.status<500)return res.status(err.status).json({message:err.message});
    console.error('API error:',err.code||err.name);res.status(500).json({message:'Lỗi máy chủ hoặc cơ sở dữ liệu. Vui lòng thử lại.'});
});
export default app;
