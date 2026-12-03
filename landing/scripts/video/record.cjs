// Graba las escenas del vídeo «Trazapp en 60 segundos» con Playwright.
// Requiere la app (puerto 4173) y la demo web (puerto 4180) servidas en local.
// Uso: node record.cjs <carpeta de trabajo>
const { chromium } = require('playwright');
const fs = require('fs');
const W = process.argv[2];
const T0 = new Date('2026-12-02T10:42:00+01:00'); // miércoles por la mañana: datos de un día laborable
const APP = 'http://localhost:4173/';
const WEB = 'http://localhost:4180/';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const PHONE = { viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true, size: { width: 390, height: 844 } };
const DESK = { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, size: { width: 1280, height: 720 } };

async function record(name, { size, ...ctxOpts }, script) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...ctxOpts, locale: 'es-ES', timezoneId: 'Europe/Madrid', acceptDownloads: true, recordVideo: { dir: `${W}/raw-${name}`, size } });
  await ctx.clock.install({ time: T0 });
  const page = await ctx.newPage();
  const start = Date.now();
  const marks = {};
  await ctx.clock.resume();
  const extra = await script(page, (k) => (marks[k] = (Date.now() - start) / 1000));
  await ctx.close();
  fs.renameSync(`${W}/raw-${name}/${fs.readdirSync(`${W}/raw-${name}`)[0]}`, `${W}/${name}.webm`);
  fs.rmSync(`${W}/raw-${name}`, { recursive: true });
  await b.close();
  return { ...marks, ...(extra ?? {}) };
}

const hideDemoChrome = (p) =>
  p.evaluate(() => {
    document.querySelectorAll('[aria-label="Modo demo"]').forEach((e) => e.remove()); // botón de demo de la app
    document.querySelector('#inicio > div:first-child')?.remove(); // barra «Demo creada con Trazapp» de la web
  });

(async () => {
  const marks = {};

  // 1 · Web rápida en escritorio: calculadora
  marks.webDesk = await record('webDesk', DESK, async (p, mark) => {
    await p.goto(WEB);
    await p.locator('[aria-live=polite]').waitFor();
    await hideDemoChrome(p);
    await wait(600); mark('a');
    await wait(1800); mark('b');
    await p.getByRole('button', { name: /Premium/ }).click(); await wait(1300);
    await p.getByRole('button', { name: /18" o más/ }).click(); await wait(1300);
    await p.locator('label:has-text("Recogida y entrega")').click(); await wait(1100);
    await p.mouse.move(1000, 500); await p.mouse.wheel(0, 520); await wait(1100);
    await p.locator('#presupuesto .overflow-x-auto button').nth(1).click(); await wait(600);
    await p.getByRole('button', { name: 'Por la tarde' }).click(); await wait(500);
    await p.locator('#calc-name').pressSequentially('Laura', { delay: 80 }); await wait(500);
    await p.getByRole('link', { name: 'Pedir cita por WhatsApp' }).hover(); await wait(1300); mark('end');
    const href = await p.getByRole('link', { name: 'Pedir cita por WhatsApp' }).getAttribute('href');
    return { message: decodeURIComponent(href.split('text=')[1]) };
  });

  // 2 · Web rápida en el móvil: recorrido por la página
  marks.webPhone = await record('webPhone', PHONE, async (p, mark) => {
    await p.goto(WEB);
    await p.locator('[aria-live=polite]').waitFor();
    await hideDemoChrome(p);
    await wait(500); mark('a');
    await wait(900);
    const total = await p.evaluate(() => document.documentElement.scrollHeight - innerHeight);
    for (let i = 1; i <= 60; i++) { await p.evaluate((y) => scrollTo(0, y), Math.round((total * i) / 60)); await wait(95); }
    await wait(700); mark('end');
  });

  // 3 · App: trabajador en el móvil
  marks.appPhone = await record('appPhone', PHONE, async (p, mark) => {
    await p.goto(APP);
    await p.getByText('Trabajando desde las').waitFor();
    await hideDemoChrome(p);
    await wait(500); mark('c1');
    await wait(1000); await p.getByRole('button', { name: /Pausar/ }).click();
    await wait(1600); await p.getByRole('button', { name: /Reanudar/ }).click();
    await wait(1200); mark('c2');
    await p.getByRole('button', { name: 'Mis Partes' }).click(); await wait(1000);
    await p.getByText('Reforma integral de baño').click(); await wait(1200);
    await p.getByRole('button', { name: /Añadir material/ }).click(); await wait(700);
    await p.getByLabel('Buscar material').pressSequentially('silicona', { delay: 60 }); await wait(500);
    await p.getByRole('button', { name: /Silicona sanitaria/ }).click(); await wait(700);
    await p.getByRole('button', { name: /^Añadir 1 ud/ }).click(); await wait(1700); mark('c3');
    await p.getByRole('button', { name: 'Volver' }).click(); await wait(600);
    await p.getByRole('button', { name: 'Material', exact: true }).click(); await wait(1000);
    await p.getByRole('button', { name: /Stock bajo/ }).click(); await wait(2200); mark('end');
  });

  // 4 · App: panel del gerente
  marks.appDesk = await record('appDesk', DESK, async (p, mark) => {
    await p.goto(APP);
    await p.getByRole('button', { name: 'Gerente', exact: true }).click();
    await p.getByText('Trabajando', { exact: true }).first().waitFor();
    await hideDemoChrome(p);
    await wait(500); mark('c1');
    await p.mouse.move(600, 330, { steps: 12 }); await wait(2600); mark('c2');
    await p.getByRole('button', { name: 'Control horario' }).click(); await wait(1700);
    await p.getByRole('button', { name: 'Exportar informe mensual' }).click(); await wait(2300); mark('c3');
    await p.getByRole('button', { name: 'Inventario' }).click(); await wait(1200);
    await p.getByRole('button', { name: 'Generar lista de reposición' }).click(); await wait(3000); mark('end');
  });

  fs.writeFileSync(`${W}/marks.json`, JSON.stringify(marks, null, 2));
  console.log(JSON.stringify(marks, null, 1));
})().catch((e) => { console.error('FALLO', e.message.split('\n').slice(0, 6).join('\n')); process.exit(1); });
