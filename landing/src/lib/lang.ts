/** Idioma por URL: /va = valenciano (hero, menú y FAQ); el resto de la landing sigue en castellano. */
export const LANG: 'es' | 'va' = location.pathname.replace(/\/$/, '') === '/va' ? 'va' : 'es';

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
