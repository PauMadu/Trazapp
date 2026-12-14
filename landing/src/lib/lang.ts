/** Idioma por URL: /va = valenciano en toda la landing (las páginas legales siguen en castellano). */
export const LANG: 'es' | 'va' = location.pathname.replace(/\/$/, '') === '/va' ? 'va' : 'es';

/** Texto según idioma: t('castellano', 'valencià'). */
export const t = (es: string, va: string) => (LANG === 'va' ? va : es);

if (LANG === 'va') {
  document.documentElement.lang = 'ca-ES-valencia';
  document.title = 'Trazapp · Apps de gestió i webs ràpides per al teu negoci';
  document.querySelector('meta[name=description]')?.setAttribute(
    'content',
    'App de gestió a mida (fitxatge, parts de treball, estoc) des de 490 € o web professional des de 250 €. Amb el teu logo, llesta en dies. Prova les demos.',
  );
  // Sin importar config.ts (evita un import circular): el canonical de index.html acaba en «/».
  const canonical = document.querySelector('link[rel=canonical]');
  canonical?.setAttribute('href', `${canonical.getAttribute('href')}va`);
}
