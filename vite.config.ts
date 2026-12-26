import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  server: {
    port: 5173,
    proxy: { '/api': { target: 'http://localhost:3000', ws: true } },
  },
  build: {
    outDir: process.env.DIST_DIR || 'dist',
    emptyOutDir: true,
    // páginas: el ente (/) y la privacidad (/privacidad)
    rolldownOptions: { input: { ente: resolve(__dirname, 'ente.html'), privacidad: resolve(__dirname, 'privacidad.html') } },
  },
});
