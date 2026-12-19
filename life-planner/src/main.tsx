import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/dm-sans';
import '@fontsource/instrument-serif/400.css';
import '@fontsource/instrument-serif/400-italic.css';
import './index.css';
import App from './App';
import { importBackup } from './lib/store';
import { startCloud } from './services/cloud';

// Enlace de importación: /#import=<JSON en base64url>. El «#» no se envía al servidor, así que tus datos no salen del navegador.
const m = location.hash.match(/^#import=(.+)$/);
if (m) {
  history.replaceState(null, '', location.pathname);
  try {
    const b = m[1].replace(/-/g, '+').replace(/_/g, '/');
    const json = new TextDecoder().decode(Uint8Array.from(atob(b), (c) => c.charCodeAt(0)));
    if (confirm('Se van a importar tus datos (cuentas, entrenos, hucha) a este navegador. ¿Continuar?')) importBackup(json);
  } catch (e) {
    alert((e as Error).message || 'El enlace de importación no es válido.');
  }
}

startCloud();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
