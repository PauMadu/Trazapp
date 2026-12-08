import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
// Tipografías servidas desde nuestro hosting (sin enviar la IP del visitante a Google).
import '@fontsource/plus-jakarta-sans/latin-600.css';
import '@fontsource/plus-jakarta-sans/latin-700.css';
import '@fontsource/plus-jakarta-sans/latin-800.css';
import '@fontsource-variable/dm-sans/opsz.css';
import './index.css';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
