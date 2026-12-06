import React from 'react';

export function AdminTicketActions({ order, busy, onAction, onInspect }) {
    const canManage = !order.revokedAt && !order.isRefunded;
    const timed = order.ticketType !== 'Vé lượt';
    const btn = 'rounded-lg px-3 py-2 text-xs font-bold disabled:opacity-50';
    return <div className="flex flex-wrap gap-2">
        {order.qrCode && <button type="button" onClick={()=>onInspect(order)} className={`${btn} bg-slate-100 text-slate-800`}>Xem QR</button>}
        {canManage && timed && <>
            <button type="button" disabled={busy} onClick={()=>onAction(order,'advance-24h')} className={`${btn} bg-blue-50 text-blue-700`}>+24 giờ</button>
            <button type="button" disabled={busy} onClick={()=>onAction(order,'advance-30d')} className={`${btn} bg-indigo-50 text-indigo-700`}>+30 ngày</button>
            {order.demoOffsetMs > 0 && <button type="button" disabled={busy} onClick={()=>onAction(order,'reset-clock')} className={`${btn} bg-slate-100 text-slate-700`}>Đặt lại giờ</button>}
        </>}
        {canManage && <button type="button" disabled={busy} onClick={()=>onAction(order,'revoke')} className={`${btn} bg-rose-600 text-white`}>Xóa vé</button>}
    </div>;
}
export function DemoClockInfo({ order }) {
    if (!order.expiresAt) return null;
    const fmt = date => new Date(date).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'});
    return <div className="text-xs text-slate-500 space-y-1">
        <p>Hạn gốc: {fmt(order.expiresAt)}</p>
        {order.demoOffsetMs > 0 && <p className="text-amber-700 font-semibold">Đã tua {order.demoOffsetMs/86400000} ngày (mô phỏng)</p>}
    </div>;
}
export default function AdminCustomer({ account, orders, busy, onAction, onInspect, onClose }) {
    const owned = orders.filter(o=>o.userId===account.id);
    const active = owned.filter(o=>o.usageStatus==='Còn hiệu lực');
    const total = owned.filter(o=>!o.isRefunded).reduce((sum,o)=>sum+o.totalPrice,0);
    return <section className="rounded-2xl border border-blue-200 bg-white p-5 space-y-4">
        <div className="flex justify-between gap-2 items-center"><h3 className="text-lg font-extrabold">Chi tiết khách hàng</h3><button type="button" onClick={onClose} className="rounded-lg bg-slate-100 px-3 py-2 text-sm font-bold">Đóng</button></div>
        <div className="grid sm:grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">Họ tên</span><p className="font-bold">{account.name}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">Email</span><p className="font-bold break-all">{account.email}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">Mã khách hàng</span><p className="font-mono break-all text-xs">{account.id}</p></div>
            <div className="rounded-xl bg-slate-50 p-3"><span className="text-slate-500">Ngày đăng ký</span><p className="font-bold">{account.created_at ? new Date(account.created_at).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}) : '—'}</p></div>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-sm">
            {[["Đơn đã mua",owned.length],["Vé còn hiệu lực",active.length],["Tổng tiền sau hoàn",total.toLocaleString('vi-VN')+'đ']].map(([label,value])=><div key={label} className="rounded-xl border border-slate-200 p-3"><p className="text-slate-500">{label}</p><p className="font-extrabold text-lg text-blue-700">{value}</p></div>)}
        </div>
        <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">Tua giờ chỉ áp dụng cho vé được chọn. Xóa vé sẽ thu hồi quyền sử dụng, không hoàn tiền và không xóa lịch sử giao dịch.</p>
        <h4 className="font-bold">Lịch sử vé và đơn hàng ({owned.length})</h4>
        {owned.length===0 && <p className="text-sm text-slate-500">Khách hàng chưa mua vé.</p>}
        {owned.map(o=><article key={o.id} className="rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex flex-wrap justify-between gap-2"><strong>{o.ticketType} • {o.usageStatus}</strong><strong>{o.totalPrice.toLocaleString('vi-VN')}đ</strong></div>
            <p className="text-xs font-mono break-all text-slate-500">{o.id}</p>
            <p className="text-sm">{o.fromStation} → {o.toStation}</p>
            <p className="text-xs text-slate-600">Ngày mua: {o.createdAt} • {o.paymentMethod} • {o.status}</p>
            <p className="text-xs text-slate-600">Đã quét: {o.scanCount} lượt {o.ticketType==='Vé lượt' && `• Còn ${o.remainingTrips} chuyến`}</p>
            <DemoClockInfo order={o}/>
            <AdminTicketActions order={o} busy={busy} onAction={onAction} onInspect={onInspect}/>
        </article>)}
    </section>;
}
