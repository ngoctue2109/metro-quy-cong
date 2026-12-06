import bcrypt from 'bcryptjs';
import { query, closeDb } from './db.js';
import { emailOf, validatePassword } from './auth.js';
import { pathToFileURL } from 'node:url';

// Chỉ tạo admin khi chưa tồn tại; không tự đổi mật khẩu khi restart/redeploy.
export async function ensureAdmin() {
    const { rows } = await query("SELECT id FROM accounts WHERE role='admin' LIMIT 1");
    if (rows.length) return false;
    const email = emailOf(process.env.ADMIN_EMAIL);
    const password = process.env.ADMIN_PASSWORD;
    validatePassword(password);
    if (password.length < 12) throw new Error('Mật khẩu admin tối thiểu 12 ký tự.');
    const hash = await bcrypt.hash(password, 12);
    const result = await query("INSERT INTO accounts(name,email,password_hash,role) VALUES('Quản trị viên Metro Quý Công',$1,$2,'admin') ON CONFLICT(email) DO NOTHING RETURNING email", [email, hash]);
    if (!result.rowCount) throw new Error('Email admin đã tồn tại. Chọn email khác.');
    console.log('Đã tạo tài khoản admin.');
    return true;
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
    try { if (!await ensureAdmin()) console.log('Admin đã tồn tại; giữ nguyên dữ liệu.'); }
    catch (error) { console.error('Không tạo được admin:', error.message); process.exitCode = 1; }
    finally { await closeDb(); }
}
