import React, { useState } from 'react';
import { createPortal } from 'react-dom';

// Chỉ sử dụng dữ liệu thử nghiệm. Không gửi thông tin ví/thẻ lên máy chủ.
export default function DemoPayment({ booking, busy, error, onClose, onConfirm, onMethodChange }) {
    const [provider, setProvider] = useState('MoMo demo');
    const [wallet, setWallet] = useState('');
    const [card, setCard] = useState('');
    const [holder, setHolder] = useState('');
    const [expiry, setExpiry] = useState('');
    const [validation, setValidation] = useState('');
    const walletMode = booking.paymentMethod === 'Ví điện tử';
    const cardMode = booking.paymentMethod === 'Thẻ nội địa';
    const field = 'w-full rounded-xl border border-slate-200 p-3 text-sm';
    function confirm(outcome) {
        if (busy || !['success', 'failure'].includes(outcome)) return;
        if (walletMode && wallet !== '0900000000') {
            setValidation('Vui lòng nhập số ví thử nghiệm 0900000000. Không nhập số thật.');
            return;
        }
        if (cardMode && (card.replace(/\s/g, '') !== '0000000000000000' || holder.trim().toUpperCase() !== 'KHACH HANG DEMO' || expiry !== '12/30')) {
            setValidation('Hãy nhập đúng thông tin thẻ demo ghi bên dưới, hoặc chọn Điền dữ liệu mẫu.');
            return;
        }
        setValidation('');
        onConfirm(outcome);
    }
    return createPortal(
        <div className="fixed inset-0 z-[100] bg-slate-900/60 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-label="Thanh toán mô phỏng">
            <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-6 shadow-2xl space-y-4">
                <div className="flex items-center justify-between gap-3">
                    <h2 className="text-xl font-extrabold text-slate-900">{booking.extraTripOrderId ? 'Thanh toán thêm chuyến' : 'Thanh toán mô phỏng'}</h2>
                    <button type="button" disabled={busy} onClick={onClose} className="rounded-lg px-3 py-2 bg-slate-100" aria-label="Đóng thanh toán">Đóng</button>
                </div>
                <div className="rounded-2xl bg-slate-50 p-4 flex justify-between items-center gap-2">
                    <div><p className="text-xs text-slate-500">{booking.ticketType} • {booking.quantity} • {booking.paymentMethod}</p><p className="text-xs text-slate-600">{booking.fromStation} → {booking.toStation}</p></div>
                    <strong className="text-xl text-blue-700 whitespace-nowrap">{booking.expectedTotal.toLocaleString('vi-VN')}đ</strong>
                </div>
                {booking.extraTripOrderId && <div className="space-y-2">
                    <p className="text-sm text-slate-700">Vé hiện tại còn {booking.remainingTrips} chuyến. Thanh toán thành công sẽ cộng thêm đúng 1 chuyến vào cùng vé QR.</p>
                    <label className="block text-sm font-bold">Phương thức thanh toán
                        <select disabled={busy} className={field} value={booking.paymentMethod} onChange={e=>{setValidation('');onMethodChange(e.target.value);}}>
                            <option>Ví điện tử</option><option>QR Banking</option><option>Thẻ nội địa</option>
                        </select>
                    </label>
                </div>}
                {walletMode ? <div className="space-y-3">
                    <label className="block text-sm font-bold">Nhà cung cấp ví<select disabled={busy} className={field} value={provider} onChange={e=>setProvider(e.target.value)}><option>MoMo demo</option><option>ZaloPay demo</option><option>ShopeePay demo</option></select></label>
                    <label className="block text-sm font-bold">Số ví mô phỏng<input disabled={busy} className={field} value={wallet} maxLength={10} inputMode="numeric" placeholder="0900000000" autoComplete="off" onChange={e=>setWallet(e.target.value)} /></label>
                    <button type="button" disabled={busy} onClick={()=>setWallet('0900000000')} className="text-blue-700 text-sm font-bold">Điền dữ liệu mẫu</button>
                </div> : cardMode ? <div className="space-y-3">
                    <label className="block text-sm font-bold">Số thẻ mô phỏng<input disabled={busy} className={field} value={card} maxLength={19} placeholder="0000 0000 0000 0000" autoComplete="off" inputMode="numeric" onChange={e=>setCard(e.target.value)} /></label>
                    <label className="block text-sm font-bold">Tên chủ thẻ demo<input disabled={busy} className={field} value={holder} maxLength={40} placeholder="KHACH HANG DEMO" autoComplete="off" onChange={e=>setHolder(e.target.value)} /></label>
                    <label className="block text-sm font-bold">Hạn thẻ mô phỏng<input disabled={busy} className={field} value={expiry} maxLength={5} placeholder="12/30" autoComplete="off" onChange={e=>setExpiry(e.target.value)} /></label>
                    <button type="button" disabled={busy} onClick={()=>{setCard('0000 0000 0000 0000');setHolder('KHACH HANG DEMO');setExpiry('12/30');}} className="text-blue-700 text-sm font-bold">Điền dữ liệu mẫu</button>
                </div> : <div className="flex flex-col items-center gap-2 bg-slate-50 rounded-2xl p-4">
                    <img
                        src="/images/qr-banking-real.png"
                        alt="Ảnh VietQR minh họa cho thanh toán mô phỏng"
                        className="w-[257px] max-w-full h-auto rounded-xl border border-slate-200"
                    />
                    <span className="font-bold text-blue-700">QR BANKING • MÔ PHỎNG</span>
                    <p className="text-sm font-semibold text-slate-700 text-center">Ảnh QR minh họa. Không quét để chuyển tiền thật.</p>
                </div>}
                {(walletMode || cardMode) && <p className="text-xs text-slate-600">Chỉ nhập dữ liệu mẫu, không nhập thông tin tài chính thật.</p>}
                {(validation || error) && <p role="alert" className="bg-rose-50 text-rose-700 border border-rose-200 rounded-xl p-3 text-sm">{validation || error}</p>}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <button type="button" disabled={busy} onClick={()=>confirm('success')} className="rounded-xl bg-emerald-600 text-white font-bold p-3 disabled:opacity-50">{busy ? 'Đang xử lý...' : 'Thanh toán thành công'}</button>
                    <button type="button" disabled={busy} onClick={()=>confirm('failure')} className="rounded-xl bg-rose-600 text-white font-bold p-3 disabled:opacity-50">Thanh toán thất bại</button>
                </div>
            </div>
        </div>,
        document.body
    );
}
