import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.HOTEL_WEB_BASE || '/',
  plugins: [react(), tailwindcss()],
  server: {
    host: '127.0.0.1',
    port: 2902,
    strictPort: true,
  },
  preview: {
    host: '127.0.0.1',
    port: 2902,
    strictPort: true,
  },
});
