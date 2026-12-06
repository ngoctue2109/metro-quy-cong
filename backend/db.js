import { DatabaseSync } from 'node:sqlite';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

// Railway gắn volume ở runtime. Không tự rơi về ổ tạm khi deploy.
const mount = process.env.RAILWAY_VOLUME_MOUNT_PATH;
if ((process.env.RAILWAY_PROJECT_ID || process.env.RAILWAY_ENVIRONMENT || process.env.RAILWAY_ENVIRONMENT_NAME) && !mount) {
    throw new Error('Thiếu Railway Volume. Hãy gắn volume /data trước khi chạy.');
}
export const DB_PATH = mount ? join(mount, 'metro.db') : resolve(process.env.DB_PATH || 'data/metro.db');
mkdirSync(dirname(DB_PATH), { recursive: true });
const db = new DatabaseSync(DB_PATH);
db.exec('PRAGMA foreign_keys = ON; PRAGMA busy_timeout = 5000; PRAGMA journal_mode = WAL;');
try {
    db.exec('BEGIN IMMEDIATE');
    db.exec(readFileSync(fileURLToPath(new URL('./schema.sql', import.meta.url)), 'utf8'));
    // Migration bổ sung, an toàn với file SQLite trên Volume đang chạy.
    const columns = new Set(db.prepare('PRAGMA table_info(tickets)').all().map(c => c.name));
    if (!columns.has('revoked_at')) db.exec('ALTER TABLE tickets ADD COLUMN revoked_at text');
    if (!columns.has('demo_offset_ms')) db.exec('ALTER TABLE tickets ADD COLUMN demo_offset_ms integer NOT NULL DEFAULT 0 CHECK(demo_offset_ms >= 0)');
    db.exec('COMMIT');
} catch (error) {
    db.exec('ROLLBACK');
    throw error;
}

// Giữ giao diện rows/rowCount của lớp nghiệp vụ cũ, nhưng thực thi bằng SQLite thật.
// Chỉ thay tham số $n do lập trình viên viết thành placeholder ?, không ghép dữ liệu người dùng.
function execute(sql, params = []) {
    const values = [];
    const statement = db.prepare(sql.replace(/\$(\d+)/g, (_, n) => {
        const i = Number(n) - 1;
        if (i < 0 || i >= params.length) throw new Error('Thiếu tham số SQL');
        const value = params[i];
        values.push(value instanceof Date ? value.toISOString() : typeof value === 'boolean' ? Number(value) : value);
        return '?';
    }));
    if (/^\s*SELECT\b/i.test(sql) || /\bRETURNING\b/i.test(sql)) {
        const rows = statement.all(...values).map(row => {
            const result = { ...row };
            for (const key of ['active', 'archived', 'is_student']) {
                if (key in result) result[key] = Boolean(result[key]);
            }
            return result;
        });
        return { rows, rowCount: rows.length };
    }
    return { rows: [], rowCount: Number(statement.run(...values).changes) };
}

// Các transaction cũ dùng async/await. Xếp hàng cả query lẫn transaction để
// yêu cầu HTTP khác không thể chen vào transaction trên cùng kết nối SQLite.
let tail = Promise.resolve();
function enqueue(fn) {
    const result = tail.then(fn);
    tail = result.catch(() => {});
    return result;
}
export const query = (sql, params = []) => enqueue(() => execute(sql, params));
export const transaction = fn => enqueue(async () => {
    db.exec('BEGIN IMMEDIATE');
    try {
        const result = await fn(execute);
        db.exec('COMMIT');
        return result;
    } catch (error) {
        db.exec('ROLLBACK');
        throw error;
    }
});
export const closeDb = () => enqueue(() => db.close());
