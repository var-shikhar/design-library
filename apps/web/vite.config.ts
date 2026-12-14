import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// The portal is a static build served by the API (apps/api). In development, Vite proxies API calls.
const api = process.env.DIL_API_ORIGIN ?? 'http://127.0.0.1:8080';
export default defineConfig({
  root: import.meta.dirname,
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, sourcemap: false },
  server: { port: 5173, proxy: { '/api': api, '/media': api, '/mcp': api } },
});
