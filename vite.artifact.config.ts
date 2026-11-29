// Build de demo en UN SOLO archivo HTML (todo el JS/CSS en línea), sin Supabase
// ni service worker. Sirve para publicarlo como Artifact o enviarlo a un cliente.
//   npm run build:artifact  →  dist-artifact/trazapp-demo.html
import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Sustituye el registro del service worker (no hay PWA en este build). */
const pwaStub: Plugin = {
  name: 'pwa-register-stub',
  resolveId: (id) => (id === 'virtual:pwa-register' ? '\0pwa-stub' : null),
  load: (id) => (id === '\0pwa-stub' ? 'export function registerSW() { return () => {}; }' : null),
};

export default defineConfig({
  plugins: [react(), tailwindcss(), pwaStub, viteSingleFile()],
  define: {
    'import.meta.env.VITE_ARTIFACT': JSON.stringify('true'),
    'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(''),
    'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(''),
  },
  build: { outDir: 'dist-artifact', emptyOutDir: true, chunkSizeWarningLimit: 4000 },
});
