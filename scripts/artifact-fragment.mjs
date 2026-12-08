// Convierte dist-artifact/index.html (documento completo) en el fragmento que
// espera un Artifact: <title>, metas, <style>, #root y <script> en línea.
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('dist-artifact/index.html', 'utf8');
const styles = [...html.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
const scripts = [...html.matchAll(/<script type="module"[^>]*>([\s\S]*?)<\/script>/g)].map((m) => m[1]);
if (!styles.length || scripts.length !== 1) throw new Error(`Esperaba CSS y 1 script (hay ${styles.length} / ${scripts.length})`);

const out = `<title>Trazapp Demo</title>
<meta name="claude:viewport-fit-sides" content="cover">
<meta name="theme-color" content="#0f172a">
<meta name="description" content="Demo interactiva de Trazapp: fichaje, partes de trabajo y material para pymes.">
<style>${styles.join('\n')}</style>
<div id="root"></div>
<script type="module">${scripts[0]}</script>
`;
writeFileSync('dist-artifact/trazapp-demo.html', out);
console.log(`trazapp-demo.html · ${(out.length / 1024).toFixed(0)} KB`);
