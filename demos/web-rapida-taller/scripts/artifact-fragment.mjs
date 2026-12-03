// dist-artifact/index.html → fragmento para publicar como Artifact de claude.ai.
import { readFileSync, writeFileSync } from 'node:fs';

const html = readFileSync('dist-artifact/index.html', 'utf8');
const pick = (re) => [...html.matchAll(re)].map((m) => m[0]);
const styles = pick(/<style[^>]*>[\s\S]*?<\/style>/g);
const scripts = pick(/<script type="module"[^>]*>[\s\S]*?<\/script>/g);
const fonts = pick(/<link href="https:\/\/fonts\.googleapis\.com[^>]*>/g);
if (!styles.length || scripts.length !== 1) throw new Error('Build inesperado');

const out = `<title>Web Rápida Taller</title>
<meta name="claude:viewport-fit-sides" content="cover">
${fonts.join('\n')}
${styles.join('\n')}
<div id="root"></div>
${scripts[0]}
`;
writeFileSync('dist-artifact/web-rapida-taller.html', out);
console.log(`web-rapida-taller.html · ${(out.length / 1024).toFixed(0)} KB`);
