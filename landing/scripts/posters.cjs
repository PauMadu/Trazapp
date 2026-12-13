// Genera los pósters del móvil 3D del hero (src/assets/screens/poster-0…3.webp): un render del propio
// móvil en cada parada del recorrido. Se usan como imagen de carga (LCP) y como versión sin animación.
// Uso (desde landing/):  npm run build && npx vite preview --port 4502 &   y luego   node scripts/posters.cjs
// Necesita Playwright y Pillow (python3) para pasar a WebP con transparencia.
const { chromium } = require('playwright');
const path = require('path');
const { execFileSync } = require('child_process');

const URL = process.argv[2] || 'http://localhost:4502/';
const out = path.resolve(__dirname, '../src/assets/screens');

(async () => {
  const b = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  // 1440 × 900 a 2× (pantallas retina): la caja del móvil ocupa todo el ancho de su columna.
  const p = await (await b.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2 })).newPage();
  await p.goto(URL, { waitUntil: 'networkidle' });
  const canvas = p.locator('#inicio canvas');
  await p.waitForFunction(() => getComputedStyle(document.querySelector('#inicio canvas')).opacity === '1', null, { timeout: 20000 });
  // Solo el móvil: sin fondo de página, halo ni póster previo.
  await p.addStyleTag({ content: 'html,body{background:transparent!important} #inicio img,#inicio [aria-hidden].rounded-full{display:none!important}' });
  const centers = await p.evaluate(() => [...document.querySelectorAll('#inicio ol > li')].map((li) => { const r = li.getBoundingClientRect(); return r.top + scrollY + r.height / 2; }));
  const ys = [0, ...centers.map((c) => c - 450)];
  for (let i = 0; i < ys.length; i++) {
    await p.evaluate((y) => scrollTo(0, y), ys[i]);
    await p.waitForTimeout(2500); // que el amortiguado llegue a la pose final
    const png = path.join(out, `poster-${i}.png`);
    await canvas.screenshot({ path: png, omitBackground: true });
    execFileSync('python3', ['-c', `from PIL import Image; im=Image.open('${png}'); im=im.resize((900, round(900*im.height/im.width)), Image.LANCZOS); im.save('${png.replace('.png', '.webp')}', quality=82, method=6)`]);
    require('fs').unlinkSync(png);
    console.log('ok', `poster-${i}.webp`);
  }
  await b.close();
})();
