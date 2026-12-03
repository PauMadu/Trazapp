const { chromium } = require('playwright');
const fs = require('fs');
const S = process.argv[2];
const T0 = new Date('2026-12-02T10:42:00+01:00');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

async function record(name, ctxOpts, script) {
  const b = await chromium.launch();
  const ctx = await b.newContext({ ...ctxOpts, locale: 'es-ES', timezoneId: 'Europe/Madrid', acceptDownloads: true,
    recordVideo: { dir: `${S}/vid/raw-${name}`, size: ctxOpts.recordSize } });
  await ctx.clock.install({ time: T0 });
  const page = await ctx.newPage();
  const start = Date.now();
  const marks = {};
  const mark = (k) => (marks[k] = (Date.now() - start) / 1000);
  await ctx.clock.resume();
  await script(page, mark);
  await ctx.close();
  const file = fs.readdirSync(`${S}/vid/raw-${name}`)[0];
  fs.renameSync(`${S}/vid/raw-${name}/${file}`, `${S}/vid/${name}.webm`);
  await b.close();
  return marks;
}

(async () => {
  // ---------- Trabajador (móvil) ----------
  const phone = await record('phone', { viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, recordSize: { width: 780, height: 1688 } }, async (p, mark) => {
    await p.goto('http://localhost:4173/');
    await p.getByText('Trabajando desde las').waitFor();
    await p.evaluate(() => document.querySelectorAll('[aria-label="Modo demo"]').forEach((e) => e.remove()));
    await wait(800); mark('c1');
    await wait(1500); await p.getByRole('button', { name: /Pausar/ }).click();
    await wait(2200); await p.getByRole('button', { name: /Reanudar/ }).click();
    await wait(1800); mark('c2');
    await p.getByRole('button', { name: 'Mis Partes' }).click(); await wait(1300);
    await p.getByText('Reparación de humedades en fachada').click(); await wait(1500);
    const dlg = p.getByRole('dialog', { name: 'Reparación de humedades en fachada' });
    await dlg.getByRole('button', { name: 'En curso', exact: true }).click(); await wait(1300);
    await p.locator('#work-notes').click();
    await p.locator('#work-notes').pressSequentially('Fachada picada. Mañana impermeabilizo.', { delay: 45 }); await wait(500);
    await p.getByRole('button', { name: /Guardar cambios/ }).click(); await wait(1400); mark('c3');
    await p.getByRole('button', { name: /Añadir material/ }).click(); await wait(900);
    await p.getByLabel('Buscar material').pressSequentially('masilla', { delay: 70 }); await wait(700);
    await p.getByRole('button', { name: /Masilla de juntas/ }).click(); await wait(900);
    await p.getByRole('button', { name: 'Sumar' }).last().click(); await wait(900);
    await p.getByRole('button', { name: /^Añadir 2 saco/ }).click(); await wait(2200); mark('c4');
    await p.getByRole('button', { name: 'Volver' }).click(); await wait(900);
    await p.getByRole('button', { name: 'Material', exact: true }).click(); await wait(1500);
    await p.getByRole('button', { name: /Stock bajo/ }).click(); await wait(2800); mark('end');
  });

  // ---------- Gerente (escritorio) ----------
  const desk = await record('desk', { viewport: { width: 1280, height: 720 }, deviceScaleFactor: 1, recordSize: { width: 1280, height: 720 } }, async (p, mark) => {
    await p.goto('http://localhost:4173/');
    await p.getByRole('button', { name: 'Gerente', exact: true }).click();
    await p.getByText('Trabajando', { exact: true }).first().waitFor();
    await p.evaluate(() => document.querySelectorAll('[aria-label="Modo demo"]').forEach((e) => e.remove()));
    await wait(700); mark('c5');
    await p.mouse.move(600, 330, { steps: 15 }); await wait(1500);
    await p.mouse.move(640, 400, { steps: 15 }); await wait(2000); mark('c6');
    await p.getByRole('button', { name: 'Control horario' }).click(); await wait(2200);
    await p.getByRole('button', { name: 'Exportar informe mensual' }).hover(); await wait(500);
    await p.getByRole('button', { name: 'Exportar informe mensual' }).click(); await wait(2600); mark('c7');
    await p.getByRole('button', { name: 'Partes de trabajo' }).click(); await wait(2000);
    await p.getByRole('button', { name: /Cambio de mecanismos/ }).click(); await wait(1600);
    const aside = p.locator('aside').last();
    await aside.hover(); for (let i = 0; i < 6; i++) { await p.mouse.wheel(0, 110); await wait(220); }
    await wait(1600); await p.keyboard.press('Escape'); await wait(500); mark('c8');
    await p.getByRole('button', { name: 'Inventario' }).click(); await wait(1600);
    await p.getByRole('button', { name: 'Generar lista de reposición' }).click(); await wait(3200); mark('end');
  });

  fs.writeFileSync(`${S}/vid/marks.json`, JSON.stringify({ phone, desk }, null, 2));
  console.log(JSON.stringify({ phone, desk }));
})().catch((e) => { console.error('FALLO', e.message.split('\n').slice(0, 5).join('\n')); process.exit(1); });
