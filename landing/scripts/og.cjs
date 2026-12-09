// Genera las imágenes de vista previa (og:image, 1200×630) de la landing y las dos demos.
// Uso (desde la raíz del repo):  node landing/scripts/og.cjs
// Necesita Playwright y Pillow (python3) para pasar a JPEG.
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const root = path.resolve(__dirname, '../..');
const nm = path.join(root, 'landing/node_modules');
const data = (f, type) => `data:${type};base64,${fs.readFileSync(f).toString('base64')}`;
const font = (f) => data(path.join(nm, f), 'font/woff2');
const img = (f) => data(path.join(root, 'landing/src/assets', f), 'image/webp');

const css = `
@font-face { font-family: Jakarta; font-weight: 800; src: url(${font('@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-800-normal.woff2')}); }
@font-face { font-family: Jakarta; font-weight: 700; src: url(${font('@fontsource/plus-jakarta-sans/files/plus-jakarta-sans-latin-700-normal.woff2')}); }
@font-face { font-family: DM; font-weight: 100 1000; src: url(${font('@fontsource-variable/dm-sans/files/dm-sans-latin-opsz-normal.woff2')}); }
* { margin: 0; box-sizing: border-box; }
body { width: 1200px; height: 630px; overflow: hidden; font-family: DM; display: flex; align-items: center;
       padding: 0 72px; gap: 56px; background-image: radial-gradient(rgb(17 24 39 / .05) 1px, transparent 1px); background-size: 22px 22px; }
.text { flex: 1; min-width: 0; }
.logo { font: 800 34px Jakarta; letter-spacing: -.03em; }
.tag { display: inline-block; margin-top: 30px; padding: 7px 14px; border-radius: 8px; font: 700 19px Jakarta; }
h1 { margin-top: 18px; font: 800 60px/1.04 Jakarta; letter-spacing: -.03em; }
p { margin-top: 22px; font-size: 26px; line-height: 1.35; }
.phone { width: 300px; flex: none; border: 9px solid #111827; border-radius: 42px; overflow: hidden; background: #111827;
         box-shadow: 0 40px 70px -30px rgb(17 24 39 / .45); transform: rotate(3deg) translateY(40px); }
.phone img { display: block; width: 100%; border-radius: 33px; }`;

const cards = [
  {
    out: 'landing/public/og.jpg',
    bg: '#F7F8F7', ink: '#111827',
    html: `<div class="text"><div class="logo">Trazapp<span style="color:#D97706">.</span></div>
      <div class="tag" style="background:#ECFDF5;color:#047857">Apps de gestión y webs rápidas · Castellón</div>
      <h1>Digitaliza tu negocio sin complicaciones técnicas.</h1>
      <p style="color:#4B5563">Fichaje, partes de trabajo y stock desde el móvil, o tu web lista en días. Con tu logo.</p></div>
      <div class="phone"><img src="${img('app-fichar.webp')}"></div>`,
  },
  {
    out: 'public/og-demo.jpg',
    bg: '#F7F8F7', ink: '#111827',
    html: `<div class="text"><div class="logo">Trazapp<span style="color:#D97706">.</span></div>
      <div class="tag" style="background:#ECFDF5;color:#047857">Demo interactiva · sin registro</div>
      <h1>Prueba la app de gestión desde tu móvil.</h1>
      <p style="color:#4B5563">Ficha, rellena un parte con fotos y descuenta material. Cambia a la vista del gerente con un toque.</p></div>
      <div class="phone"><img src="${img('app-fichar.webp')}"></div>`,
  },
  {
    out: 'demos/web-rapida-taller/public/og.jpg',
    bg: '#F9F8F6', ink: '#18181B',
    html: `<div class="text"><div class="logo">Neumáticos Garbí<span style="color:#FFC20E">.</span></div>
      <div class="tag" style="background:#FFC20E;color:#18181B">Taller en Castelló · cita en el día</div>
      <h1>Calcula tu presupuesto al instante.</h1>
      <p style="color:#52525B">Neumáticos, aceite, frenos y pre-ITV con precio cerrado. Pide cita por WhatsApp.</p></div>
      <div class="phone" style="border-color:#18181B;background:#18181B"><img src="${img('web-calc-movil.webp')}"></div>`,
  },
];

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
  for (const c of cards) {
    await page.setContent(`<style>${css} body{background-color:${c.bg};color:${c.ink}}</style>${c.html}`);
    await page.evaluate(() => document.fonts.ready);
    const png = path.join(require('os').tmpdir(), 'og.png');
    await page.screenshot({ path: png });
    const out = path.join(root, c.out);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    execFileSync('python3', ['-c', `from PIL import Image; Image.open('${png}').convert('RGB').save('${out}', quality=86, optimize=True, progressive=True)`]);
    console.log(c.out, Math.round(fs.statSync(out).size / 1024) + ' KB');
  }
  await browser.close();
})();
