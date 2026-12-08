// Ejecuta: node --test tests/*.test.mjs
// Empaqueta csv.ts con Vite (resuelve imports sin extensión e import.meta.env) y lo prueba.
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { build } from 'vite';

const outDir = mkdtempSync(join(tmpdir(), 'csv-test-'));
await build({
  logLevel: 'silent', configFile: false,
  build: { outDir, lib: { entry: 'src/services/export/csv.ts', formats: ['es'], fileName: 'csv' } },
});
const { toCsv } = await import(pathToFileURL(join(outDir, 'csv.js')).href);

test('CSV neutraliza fórmulas de Excel y deja el resto igual', () => {
  const out = toCsv(['a', 'b'], [
    ['=HYPERLINK("http://evil","x")', -3.5],
    ['+1', '@SUM(A1)'],
    ['Normal; con "comillas"', '-resto'],
  ]);
  assert.equal(out, 'a;b\r\n"\'=HYPERLINK(""http://evil"",""x"")";-3,5\r\n\'+1;\'@SUM(A1)\r\n"Normal; con ""comillas""";\'-resto');
});
