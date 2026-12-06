import express from 'express';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import api from './app.js';
import { DB_PATH } from './db.js';
import { ensureAdmin } from './init-admin.js';

if (!process.env.JWT_SECRET || process.env.JWT_SECRET.length < 32) {
    throw new Error('JWT_SECRET phải có ít nhất 32 ký tự.');
}
await ensureAdmin();
const app = express();
app.disable('x-powered-by');
app.use('/api', api);
const dist = resolve('dist');
if (existsSync(resolve(dist, 'index.html'))) {
    // HTML luôn được kiểm tra lại để tránh dùng bundle cũ với API mới sau redeploy.
    app.get('/admin', (_, res) => {
        res.set('Cache-Control', 'no-store');
        res.sendFile(resolve(dist, 'admin.html'));
    });
    app.use(express.static(dist, {
        setHeaders(res, path) {
            if (path.endsWith('.html')) res.setHeader('Cache-Control', 'no-store');
        }
    }));
} else if (process.env.NODE_ENV === 'production') {
    throw new Error('Thiếu dist. Chạy npm run build trước khi npm start.');
}
app.use((_, res) => res.status(404).send('Không tìm thấy trang.'));
const port = Number(process.env.PORT || 5000);
app.listen(port, '0.0.0.0', () => console.log(`Metro chạy cổng ${port}; SQLite: ${DB_PATH}`));
