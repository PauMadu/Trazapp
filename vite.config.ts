import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const appName = env.VITE_APP_NAME || 'Trazapp';

  return {
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png'],
        manifest: {
          name: appName,
          short_name: env.VITE_APP_SHORT_NAME || appName,
          description: 'Fichaje, partes de trabajo y material',
          lang: 'es',
          start_url: '/',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#f1f5f9',
          theme_color: '#0f172a',
          icons: [
            { src: 'pwa-192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png' },
            { src: 'pwa-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          ],
        },
        workbox: {
          // La app (y el modo demo) funciona sin conexión una vez cargada.
          globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
          // Dependencias opcionales de jsPDF (export HTML) que no usamos: fuera de la caché offline.
          globIgnores: ['**/html2canvas-*.js', '**/purify.es-*.js', '**/index.es-*.js'],
          navigateFallback: '/index.html',
        },
      }),
    ],
    server: { host: true },
  };
});
