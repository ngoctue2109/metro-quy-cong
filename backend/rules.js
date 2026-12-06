export const TYPES = ['Vé lượt', 'Vé ngày', 'Vé tháng'];
export const METHODS = ['Ví điện tử', 'QR Banking', 'Thẻ nội địa'];
export const DAY = 86400000;
export class HttpError extends Error {
    constructor(status, message) { super(message); this.status = status; }
}
export function requireRule(ok, message, status = 400) {
    if (!ok) throw new HttpError(status, message);
}
export function integer(v, min, max) { return Number.isSafeInteger(v) && v >= min && v <= max; }
export function text(v, max = 200) { return typeof v === 'string' && v.trim().length > 0 && v.trim().length <= max; }
export function fare({ ticketType, quantity, isStudent, distance, baseFare, basePrice, studentPrice, promo }) {
    requireRule(TYPES.includes(ticketType), 'Loại vé không hợp lệ.');
    requireRule(integer(quantity, 1, ticketType === TYPES[0] ? 20 : 1), 'Số lượng không hợp lệ; vé ngày/tháng mua từng vé.');
    requireRule(integer(distance, 1, 100000), 'Hành trình không hợp lệ.');
    const unitPrice = ticketType === TYPES[0] ? basePrice + distance * baseFare : isStudent ? studentPrice : basePrice;
    requireRule(integer(unitPrice, 0, 100000000), 'Biểu giá không hợp lệ.');
    const subtotal = unitPrice * quantity;
    const promoDiscount = promo ? Math.min(subtotal, promo.type === 'percent' ? Math.round(subtotal * promo.value / 100) : promo.value) : 0;
    return { unitPrice, subtotal, promoDiscount, totalPrice: subtotal - promoDiscount };
}
export function usage(order, now = Date.now()) {
    if (order.payment_status === 'refunded') return 'Đã hoàn tiền';
    if (order.revoked_at) return 'Đã thu hồi';
    now += Number(order.demo_offset_ms || 0);
    if (order.expires_at && now >= new Date(order.expires_at).getTime()) return 'Hết hạn';
    if (order.ticket_type === TYPES[0] && order.remaining_trips === 0) return 'Đã sử dụng';
    return 'Còn hiệu lực';
}
export function canRefund(order, now = Date.now()) {
    const window = order.ticket_type === TYPES[0] ? 15 * 60000 : order.ticket_type === TYPES[1] ? DAY : 3 * DAY;
    now += Number(order.demo_offset_ms || 0);
    return !order.revoked_at && order.payment_status === 'paid' && order.scan_count === 0 && now < new Date(order.created_at).getTime() + window;
}
export function scan(order, now = Date.now()) {
    requireRule(usage(order, now) === 'Còn hiệu lực', 'Vé không còn hiệu lực.', 409);
    return { remaining: order.ticket_type === TYPES[0] ? order.remaining_trips - 1 : order.remaining_trips, count: order.scan_count + 1 };
}
export function canAddTrip(order) {
    return !order.revoked_at && order.payment_status === 'paid' && order.ticket_type === TYPES[0] && order.quantity < 20;
}
