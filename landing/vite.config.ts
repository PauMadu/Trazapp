import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  // 404.html: segunda entrada; Firebase la sirve con código 404 en las direcciones que no existen.
  build: { rollupOptions: { input: { main: 'index.html', notfound: '404.html' } } },
  server: { host: true },
});
