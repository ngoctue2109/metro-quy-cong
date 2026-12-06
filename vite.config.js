import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';

// Hai trang: index.html (khách hàng) và admin.html (quản trị)
export default defineConfig({
  plugins: [react(), tailwindcss(), {
    name: 'metro-admin-page',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/admin') req.url = '/admin.html';
        next();
      });
    },
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url === '/admin') req.url = '/admin.html';
        next();
      });
    }
  }],
  server: { proxy: { "/api": "http://127.0.0.1:5000" } },
  preview: { proxy: { "/api": "http://127.0.0.1:5000" } },
  build: {
    rollupOptions: {
      input: {
        main: fileURLToPath(new URL('./index.html', import.meta.url)),
        admin: fileURLToPath(new URL('./admin.html', import.meta.url))
      }
    }
  }
});
