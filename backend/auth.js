import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { randomUUID } from 'node:crypto';
import { query, transaction } from './db.js';
import { requireRule, text } from './rules.js';
function secret() {
    const value = process.env.JWT_SECRET;
    if (!value || value.length < 32) throw new Error('JWT_SECRET phải có ít nhất 32 ký tự');
    return value;
}
export const profile = ({ id, name, email, role }) => ({ id, name, email, role });
export function emailOf(email) {
    requireRule(text(email, 254) && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim()), 'Email không hợp lệ.');
    return email.trim().toLowerCase();
}
export function validatePassword(password) {
    requireRule(typeof password === 'string' && password.length >= 8 && Buffer.byteLength(password) <= 72, 'Mật khẩu tối thiểu 8 ký tự, tối đa 72 byte.');
}
export async function register(body) {
    secret();
    requireRule(text(body.name, 100), 'Họ tên không hợp lệ.');
    const email = emailOf(body.email);
    validatePassword(body.password);
    requireRule(body.password === body.confirm, 'Mật khẩu xác nhận không khớp.');
    requireRule(!body.role || body.role === 'customer', 'Không thể tự đăng ký admin.', 403);
    const hash = await bcrypt.hash(body.password, 12);
    const { rows } = await query(`INSERT INTO accounts(name,email,password_hash,role) VALUES($1,$2,$3,'customer') RETURNING id,name,email,role`, [body.name.trim(), email, hash]);
    return issue(rows[0]);
}
export async function login(body) {
    secret();
    const email = emailOf(body.email);
    requireRule(typeof body.password === 'string' && Buffer.byteLength(body.password) <= 72, 'Thông tin đăng nhập không hợp lệ.', 401);
    // Giới hạn thử mật khẩu theo email trong DB (lưu lâu dài trong SQLite).
    await query("DELETE FROM login_limits WHERE window_start < strftime('%Y-%m-%dT%H:%M:%fZ','now','-1 day')");
    const {rows:[limit]} = await query(`INSERT INTO login_limits(email,attempts,window_start) VALUES($1,1,strftime('%Y-%m-%dT%H:%M:%fZ','now'))
      ON CONFLICT(email) DO UPDATE SET attempts=CASE WHEN login_limits.window_start <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes') THEN 1 ELSE login_limits.attempts+1 END,
      window_start=CASE WHEN login_limits.window_start <= strftime('%Y-%m-%dT%H:%M:%fZ','now','-15 minutes') THEN strftime('%Y-%m-%dT%H:%M:%fZ','now') ELSE login_limits.window_start END RETURNING attempts`,[email]);
    requireRule(limit.attempts<=10,'Quá nhiều lần đăng nhập. Thử lại sau tối đa 15 phút.',429);
    const { rows: [user] } = await query('SELECT * FROM accounts WHERE email=$1', [email]);
    requireRule(user && await bcrypt.compare(body.password, user.password_hash), 'Email hoặc mật khẩu không chính xác!', 401);
    requireRule(body.mode === user.role, 'Vui lòng đăng nhập đúng cổng khách hàng hoặc Admin.', 403);
    await query('DELETE FROM login_limits WHERE email=$1',[email]);
    return issue(user);
}
async function issue(user) {
    const id = randomUUID();
    const token = jwt.sign({ sub: user.id, jti: id }, secret(), { algorithm: 'HS256', expiresIn: '24h', issuer: 'metro-quy-cong' });
    await transaction(async q => {
        await q("DELETE FROM sessions WHERE expires_at <= strftime('%Y-%m-%dT%H:%M:%fZ','now')");
        await q("INSERT INTO sessions(id,user_id,expires_at) VALUES($1,$2,strftime('%Y-%m-%dT%H:%M:%fZ','now','+24 hours'))", [id,user.id]);
    });
    return { token, user: profile(user) };
}
export async function authenticate(req, res, next) {
    const header = req.headers.authorization || '';
    requireRule(header.startsWith('Bearer '), 'Vui lòng đăng nhập.', 401);
    const key = secret();
    let claims;
    try { claims = jwt.verify(header.slice(7), key, { algorithms: ['HS256'], issuer: 'metro-quy-cong' }); }
    catch { requireRule(false, 'Phiên đăng nhập hết hạn hoặc không hợp lệ.', 401); }
    const { rows: [user] } = await query(`SELECT a.id,a.name,a.email,a.role FROM accounts a JOIN sessions s ON s.user_id=a.id WHERE a.id=$1 AND s.id=$2 AND s.expires_at>strftime('%Y-%m-%dT%H:%M:%fZ','now')`, [claims.sub,claims.jti]);
    requireRule(user, 'Phiên đăng nhập đã kết thúc.', 401);
    req.user = user; req.sessionId = claims.jti; next();
}
export function admin(req,res,next) { requireRule(req.user.role === 'admin', 'Không có quyền quản trị.', 403); next(); }
