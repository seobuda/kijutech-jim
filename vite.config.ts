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
    // páginas: Mark (/), el ente (/ente) y la privacidad (/privacidad)
    rolldownOptions: { input: { main: resolve(__dirname, 'index.html'), ente: resolve(__dirname, 'ente.html'), privacidad: resolve(__dirname, 'privacidad.html') } },
  },
});
