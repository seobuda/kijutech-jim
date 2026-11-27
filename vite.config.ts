import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: {
    port: 5173,
    proxy: { '/api': 'http://localhost:3000' },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    // dos páginas: Mark (/) y el ente (/ente)
    rolldownOptions: { input: { main: resolve(__dirname, 'index.html'), ente: resolve(__dirname, 'ente.html') } },
  },
});
