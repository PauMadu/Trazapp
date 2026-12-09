// =============================================================================
//  Pruebas de seguridad de la base de datos (RLS, triggers, Storage) por HTTP,
//  con la clave pública "anon", exactamente como lo haría un atacante.
//  Requiere la pila local de supabase/tests/run-local-stack.sh (BD + seed).
//    node supabase/tests/security.test.mjs
// =============================================================================
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync(new URL('./.keys.env', import.meta.url), 'utf8').trim().split('\n').map((l) => l.split(/=(.*)/s).slice(0, 2)),
);
const AUTH = 'http://localhost:9999';
const REST = 'http://localhost:3000';
const STORAGE = 'http://localhost:5000';
const ANON = env.ANON;
const SERVICE = env.SERVICE;

const CO_A = 'c0000000-0000-4000-8000-000000000001'; // Reformas Castellón (seed)
const ADMIN_A = 'a0000000-0000-4000-8000-000000000001';
const JAVIER = 'e0000000-0000-4000-8000-000000000001';
const MARCOS = 'e0000000-0000-4000-8000-000000000002';

// --- utilidades ------------------------------------------------------------------
async function http(base, path, { token, method = 'GET', body, headers = {} } = {}) {
  const res = await fetch(base + path, {
    method,
    headers: {
      apikey: ANON,
      Authorization: `Bearer ${token ?? ANON}`,
      ...(body !== undefined && !(body instanceof Blob) ? { 'Content-Type': 'application/json' } : {}),
      Prefer: 'return=representation',
      ...headers,
    },
    body: body === undefined ? undefined : body instanceof Blob ? body : JSON.stringify(body),
  });
  const text = await res.text();
  let data;
  try { data = JSON.parse(text); } catch { data = text; }
  return { status: res.status, data };
}
const rest = (path, opts) => http(REST, '/' + path, opts);
const rows = (r) => (Array.isArray(r.data) ? r.data : []);
/** Lectura bloqueada: error de permisos o cero filas. */
const denied = (r) => r.status >= 400 || rows(r).length === 0;

async function login(email, password = 'Demo1234!') {
  const r = await http(AUTH, '/token?grant_type=password', { method: 'POST', body: { email, password } });
  assert.equal(r.status, 200, `login ${email}: ${JSON.stringify(r.data)}`);
  return r.data.access_token;
}
async function adminCreateUser(email, app_metadata) {
  const r = await http(AUTH, '/admin/users', {
    token: SERVICE, method: 'POST', body: { email, password: 'Demo1234!', email_confirm: true, app_metadata },
  });
  assert.ok(r.status < 300, JSON.stringify(r.data));
  return r.data.id;
}
const uid = () => Math.random().toString(36).slice(2, 8);

// --- actores -----------------------------------------------------------------------
const T = {};
let CO_B, ORDER_JAVIER, ORDER_MARCOS, ITEM_A, ENTRY_JAVIER_OPEN, ENTRY_JAVIER_DONE, ITEM_B;

test('preparación: actores y datos', async () => {
  T.admin = await login('admin@reformascastellon.test');
  T.javier = await login('javier@reformascastellon.test');
  T.marcos = await login('marcos@reformascastellon.test');

  // Otra empresa (otro cliente de Trazapp) con su gerente
  const co = await rest('companies', { token: SERVICE, method: 'POST', body: { name: 'Otra Empresa ' + uid() } });
  CO_B = co.data[0].id;
  const suffix = uid();
  await adminCreateUser(`gerente-${suffix}@otra.test`, { company_id: CO_B, role: 'admin', full_name: 'Gerente B' });
  T.otherAdmin = await login(`gerente-${suffix}@otra.test`);
  ITEM_B = (await rest('inventory_items?select=id', { token: T.otherAdmin, method: 'POST', body: { name: 'Material B' } })).data[0].id;

  // Alguien que se registra por su cuenta (sin empresa), intentando colarse como admin de A
  const email = `intruso-${uid()}@mail.test`;
  const su = await http(AUTH, '/signup', {
    method: 'POST', body: { email, password: 'Demo1234!', data: { company_id: CO_A, role: 'admin', full_name: 'Intruso' } },
  });
  T.stranger = su.status === 200 ? su.data.access_token : null; // null si el registro público está desactivado

  const orders = rows(await rest('work_orders?select=id,assigned_to,status', { token: SERVICE }));
  ORDER_JAVIER = orders.find((o) => o.assigned_to === JAVIER && o.status !== 'completed').id;
  ORDER_MARCOS = orders.find((o) => o.assigned_to === MARCOS && o.status !== 'completed').id;
  ITEM_A = rows(await rest(`inventory_items?select=id&company_id=eq.${CO_A}&limit=1`, { token: SERVICE }))[0].id;
  const entries = rows(await rest(`time_entries?select=id,status&user_id=eq.${JAVIER}&order=clock_in.desc`, { token: SERVICE }));
  ENTRY_JAVIER_DONE = entries.find((e) => e.status === 'finished').id;
  ENTRY_JAVIER_OPEN = entries.find((e) => e.status !== 'finished')?.id ?? null;
});

// --- sin sesión, intruso registrado y gerente de otra empresa ---------------------------
const TABLES = ['companies', 'profiles', 'time_entries', 'time_breaks', 'work_orders', 'inventory_items',
  'stock_movements', 'audit_log', 'v_time_entries_summary', 'v_low_stock'];

test('sin sesión: no lee ni escribe ninguna tabla', async () => {
  for (const t of TABLES) {
    assert.ok(denied(await rest(`${t}?select=*`)), `anon lee ${t}`);
    const w = await rest(t, { method: 'POST', body: {} });
    assert.ok(w.status >= 400, `anon escribe ${t}: ${w.status}`);
  }
  const u = await rest(`companies?id=eq.${CO_A}`, { method: 'PATCH', body: { name: 'Hackeada' } });
  assert.ok(denied(u));
});

test('registro público: no da acceso aunque se pida company_id/role en los metadatos', async (t) => {
  if (!T.stranger) return t.skip('registro público desactivado');
  for (const tb of TABLES) assert.ok(denied(await rest(`${tb}?select=*`, { token: T.stranger })), `intruso lee ${tb}`);
  for (const tb of ['time_entries', 'work_orders', 'stock_movements', 'inventory_items']) {
    const w = await rest(tb, { token: T.stranger, method: 'POST', body: { name: 'x', title: 'xx', client_name: 'xx', item_id: ITEM_A, quantity_used: 1 } });
    assert.ok(w.status >= 400, `intruso escribe ${tb}`);
  }
  assert.ok(denied(await rest(`companies?id=eq.${CO_A}`, { token: T.stranger, method: 'PATCH', body: { name: 'Hackeada' } })));
});

test('gerente de otra empresa: no ve ni toca nada de la empresa A', async () => {
  for (const tb of TABLES) {
    const r = rows(await rest(`${tb}?select=*`, { token: T.otherAdmin }));
    assert.ok(r.every((x) => (x.company_id ?? x.id) !== CO_A), `ve datos de A en ${tb}`);
  }
  assert.ok(denied(await rest(`companies?id=eq.${CO_A}`, { token: T.otherAdmin, method: 'PATCH', body: { name: 'X' } })));
  assert.ok(denied(await rest(`profiles?id=eq.${JAVIER}`, { token: T.otherAdmin, method: 'PATCH', body: { role: 'admin' } })));
  assert.ok(denied(await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.otherAdmin, method: 'PATCH', body: { title: 'X' } })));
  assert.ok(denied(await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.otherAdmin, method: 'DELETE' })));
  assert.ok(denied(await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.otherAdmin, method: 'PATCH', body: { quantity: 0 } })));
  // Insertar apuntando a la empresa A (company_id falso) o a un parte/material de A
  assert.ok((await rest('work_orders', { token: T.otherAdmin, method: 'POST', body: { company_id: CO_A, title: 'Falso', client_name: 'Falso' } })).status >= 400);
  assert.ok((await rest('stock_movements', { token: T.otherAdmin, method: 'POST', body: { item_id: ITEM_A, quantity_used: 5 } })).status >= 400);
  assert.ok((await rest('time_entries', { token: T.otherAdmin, method: 'POST', body: { user_id: JAVIER } })).status >= 400);
});

// --- empleado ---------------------------------------------------------------------------
test('empleado: solo ve lo suyo', async () => {
  const p = rows(await rest('profiles?select=id,hourly_rate,email', { token: T.javier }));
  assert.deepEqual(p.map((x) => x.id), [JAVIER]);
  assert.ok(rows(await rest('time_entries?select=user_id', { token: T.javier })).every((x) => x.user_id === JAVIER));
  assert.ok(rows(await rest('v_time_entries_summary?select=user_id', { token: T.javier })).every((x) => x.user_id === JAVIER));
  assert.ok(rows(await rest('work_orders?select=assigned_to', { token: T.javier })).every((x) => x.assigned_to === JAVIER));
  assert.ok(rows(await rest('stock_movements?select=user_id', { token: T.javier })).every((x) => x.user_id === JAVIER));
  assert.equal(rows(await rest('audit_log?select=id', { token: T.javier })).length, 0);
  assert.equal(rows(await rest('companies?select=id', { token: T.javier })).length, 1);
});

test('empleado: no puede subirse rol, tarifa, estado, email ni fechas', async () => {
  for (const body of [{ role: 'admin' }, { hourly_rate: 999 }, { active: false }, { email: 'x@x.es' }, { company_id: CO_B }]) {
    const r = await rest(`profiles?id=eq.${JAVIER}`, { token: T.javier, method: 'PATCH', body });
    assert.ok(denied(r), `empleado cambia ${Object.keys(body)}`);
  }
  await rest(`profiles?id=eq.${JAVIER}`, { token: T.javier, method: 'PATCH', body: { created_at: '2000-01-01T00:00:00Z' } });
  const me = rows(await rest(`profiles?id=eq.${JAVIER}&select=created_at,role`, { token: SERVICE }))[0];
  assert.notEqual(me.created_at.slice(0, 4), '2000', 'empleado cambia created_at de su perfil');
  assert.equal(me.role, 'employee');
  // nombre: permitido, pero con límite de tamaño
  assert.equal((await rest(`profiles?id=eq.${JAVIER}`, { token: T.javier, method: 'PATCH', body: { full_name: 'Javier Beltrán Ribes' } })).status, 200);
  assert.ok((await rest(`profiles?id=eq.${JAVIER}`, { token: T.javier, method: 'PATCH', body: { full_name: 'x'.repeat(100000) } })).status >= 400);
  assert.ok(denied(await rest(`profiles?id=eq.${MARCOS}`, { token: T.javier, method: 'PATCH', body: { full_name: 'Pirata' } })));
});

test('empleado: fichajes con hora del servidor, sin borrar ni retocar los cerrados', async () => {
  // Cerrar la jornada abierta (si la hay) para poder fichar de nuevo
  if (ENTRY_JAVIER_OPEN) await rest(`time_entries?id=eq.${ENTRY_JAVIER_OPEN}`, { token: T.javier, method: 'PATCH', body: { status: 'finished' } });
  const ins = await rest('time_entries', {
    token: T.javier, method: 'POST',
    body: { user_id: MARCOS, clock_in: '2020-01-01T08:00:00Z', created_at: '2020-01-01T08:00:00Z', status: 'finished', clock_out: '2020-01-01T18:00:00Z', lat: 40, lng: 0 },
  });
  assert.equal(ins.status, 201, JSON.stringify(ins.data));
  const e = ins.data[0];
  assert.equal(e.user_id, JAVIER, 'ficha a nombre de otro');
  assert.ok(Date.now() - Date.parse(e.clock_in) < 60_000, 'hora de entrada falsa');
  assert.ok(Date.now() - Date.parse(e.created_at) < 60_000, 'created_at falso');
  assert.equal(e.status, 'working');
  // retocar entrada / fechas
  await rest(`time_entries?id=eq.${e.id}`, { token: T.javier, method: 'PATCH', body: { clock_in: '2020-01-01T06:00:00Z', created_at: '2020-01-01T06:00:00Z', lat: 1 } });
  const after = rows(await rest(`time_entries?id=eq.${e.id}&select=clock_in,created_at,lat`, { token: SERVICE }))[0];
  assert.equal(after.clock_in, e.clock_in);
  assert.equal(after.created_at, e.created_at, 'empleado cambia created_at del fichaje');
  assert.equal(after.lat, 40);
  assert.ok((await rest(`time_entries?id=eq.${e.id}`, { token: T.javier, method: 'PATCH', body: { notes: 'x'.repeat(5000) } })).status >= 400);
  // pausa y salida
  assert.equal((await rest('time_breaks', { token: T.javier, method: 'POST', body: { time_entry_id: e.id, started_at: '2020-01-01T00:00:00Z' } })).status, 201);
  assert.equal((await rest(`time_breaks?time_entry_id=eq.${e.id}&ended_at=is.null`, { token: T.javier, method: 'PATCH', body: { ended_at: '2020-01-01T00:00:00Z' } })).status, 200);
  const out = await rest(`time_entries?id=eq.${e.id}`, { token: T.javier, method: 'PATCH', body: { status: 'finished', clock_out: '2099-01-01T00:00:00Z' } });
  assert.ok(Date.now() - Date.parse(out.data[0].clock_out) < 60_000, 'hora de salida falsa');
  // cerrado: ya no se toca; nunca se borra
  assert.ok(denied(await rest(`time_entries?id=eq.${ENTRY_JAVIER_DONE}`, { token: T.javier, method: 'PATCH', body: { notes: 'cambio' } })));
  assert.ok((await rest(`time_entries?id=eq.${e.id}`, { token: T.javier, method: 'DELETE' })).status >= 400);
  assert.ok((await rest(`time_entries?id=eq.${e.id}`, { token: T.admin, method: 'DELETE' })).status >= 400, 'admin borra fichajes');
  // pausa en jornada ajena
  const marcosEntry = rows(await rest(`time_entries?select=id&user_id=eq.${MARCOS}&limit=1`, { token: SERVICE }))[0];
  assert.ok((await rest('time_breaks', { token: T.javier, method: 'POST', body: { time_entry_id: marcosEntry.id } })).status >= 400);
});

test('empleado: partes de trabajo, solo los campos que le tocan', async () => {
  // Lo que la app escribe de verdad: estado, notas, horas y fotos
  const ok = await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'PATCH', body: { status: 'in_progress', work_notes: 'Alicatado terminado', hours_worked: 3.5 } });
  assert.equal(rows(ok).length, 1, JSON.stringify(ok.data));
  // Cabecera y campos del servidor: prohibido
  const forbidden = [
    { title: 'Cambiado' }, { client_name: 'Otro' }, { assigned_to: MARCOS }, { scheduled_date: '2020-01-01' },
    { description: 'Reescribo el encargo' }, { signed_by: 'Cliente falso' }, { signature_url: 'https://evil.test/x.png' },
    { photo_urls: ['https://evil.test/x.png'] }, { photo_urls: [`${CO_A}/${ORDER_MARCOS}/foto.jpg`] }, { photo_urls: [] },
  ];
  // deja una foto legítima para comprobar que no se pueden borrar fotos ajenas a la lista
  const legit = `${CO_A}/${ORDER_JAVIER}/legit.jpg`;
  assert.equal(rows(await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'PATCH', body: { photo_urls: [legit] } })).length, 1, 'no deja añadir foto legítima');
  for (const body of forbidden) {
    const r = await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'PATCH', body });
    assert.ok(denied(r), `empleado cambia ${JSON.stringify(body)}`);
  }
  await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'PATCH', body: { created_at: '2000-01-01T00:00:00Z', completed_at: '2000-01-01T00:00:00Z' } });
  const o = rows(await rest(`work_orders?id=eq.${ORDER_JAVIER}&select=created_at,completed_at,status`, { token: SERVICE }))[0];
  assert.notEqual(o.created_at.slice(0, 4), '2000', 'empleado cambia created_at del parte');
  assert.equal(o.completed_at, null);
  // Textos enormes
  assert.ok((await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'PATCH', body: { work_notes: 'x'.repeat(10000) } })).status >= 400);
  // Partes ajenos
  assert.ok(denied(await rest(`work_orders?id=eq.${ORDER_MARCOS}`, { token: T.javier, method: 'PATCH', body: { work_notes: 'x' } })));
  assert.ok(denied(await rest(`work_orders?id=eq.${ORDER_MARCOS}`, { token: T.javier, method: 'DELETE' })));
  assert.ok(denied(await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.javier, method: 'DELETE' })));
  // Crear un parte asignado a otro
  const c = await rest('work_orders', { token: T.javier, method: 'POST', body: { title: 'Nuevo', client_name: 'Cliente', assigned_to: MARCOS } });
  assert.ok(c.status >= 400 || c.data[0].assigned_to === JAVIER);
});

test('admin: textos y listas con límite también para el gerente', async () => {
  const big = 'x'.repeat(200_000);
  assert.ok((await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.admin, method: 'PATCH', body: { description: big } })).status >= 400, 'description sin límite');
  assert.ok((await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.admin, method: 'PATCH', body: { address: big } })).status >= 400, 'address sin límite');
  assert.ok((await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.admin, method: 'PATCH', body: { unit: big } })).status >= 400, 'unit sin límite');
  assert.ok((await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.admin, method: 'PATCH', body: { sku: big } })).status >= 400, 'sku sin límite');
  assert.ok((await rest(`companies?id=eq.${CO_A}`, { token: T.admin, method: 'PATCH', body: { logo_url: 'javascript:alert(1)' } })).status >= 400, 'logo_url javascript:');
  assert.ok((await rest(`companies?id=eq.${CO_A}`, { token: T.admin, method: 'PATCH', body: { logo_url: 'https://x.test/' + big } })).status >= 400, 'logo_url enorme');
  // lo normal sigue funcionando
  assert.equal(rows(await rest(`work_orders?id=eq.${ORDER_JAVIER}`, { token: T.admin, method: 'PATCH', body: { description: 'Encargo normal', address: 'C/ Mayor 1, Castelló' } })).length, 1);
  assert.equal(rows(await rest(`companies?id=eq.${CO_A}`, { token: T.admin, method: 'PATCH', body: { logo_url: 'http://localhost:5000/storage/v1/object/public/branding/logo.png' } })).length, 1);
  assert.equal(rows(await rest(`companies?id=eq.${CO_A}`, { token: T.admin, method: 'PATCH', body: { logo_url: null } })).length, 1);
});

test('empleado: inventario solo lectura y consumo solo en su parte abierto', async () => {
  assert.ok(rows(await rest('inventory_items?select=id', { token: T.javier })).length > 0);
  assert.ok(denied(await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.javier, method: 'PATCH', body: { quantity: 9999 } })));
  assert.ok((await rest('inventory_items?select=id', { token: T.javier, method: 'POST', body: { name: 'Robado' } })).status >= 400);
  assert.ok(denied(await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.javier, method: 'DELETE' })));
  const ok = await rest('stock_movements', { token: T.javier, method: 'POST', body: { work_order_id: ORDER_JAVIER, item_id: ITEM_A, quantity_used: 1 } });
  assert.equal(ok.status, 201, JSON.stringify(ok.data));
  const bad = [
    { work_order_id: ORDER_JAVIER, item_id: ITEM_A, quantity_used: -50 },         // "devolución" para inflar stock
    { work_order_id: ORDER_MARCOS, item_id: ITEM_A, quantity_used: 1 },           // parte ajeno
    { item_id: ITEM_A, quantity_used: 1 },                                         // sin parte
    { work_order_id: ORDER_JAVIER, item_id: ITEM_B, quantity_used: 1 },           // material de otra empresa
    { work_order_id: ORDER_JAVIER, item_id: ITEM_A, quantity_used: 1, user_id: MARCOS },
    { work_order_id: ORDER_JAVIER, item_id: ITEM_A, quantity_used: 1, notes: 'x'.repeat(10000) },
    { work_order_id: ORDER_JAVIER, item_id: ITEM_A, quantity_used: 1001 },        // vaciar el stock de golpe
  ];
  for (const body of bad) assert.ok((await rest('stock_movements', { token: T.javier, method: 'POST', body })).status >= 400, JSON.stringify(body).slice(0, 80));
  assert.ok(denied(await rest(`stock_movements?id=eq.${ok.data[0].id}`, { token: T.javier, method: 'PATCH', body: { quantity_used: 100 } })));
  assert.ok(denied(await rest(`stock_movements?id=eq.${ok.data[0].id}`, { token: T.javier, method: 'DELETE' })));
});

test('coste y proveedor del material: solo el gerente', async () => {
  for (const tok of [T.javier, T.marcos]) {
    assert.ok((await rest('inventory_items?select=id,unit_cost', { token: tok })).status >= 400, 'empleado lee el coste');
    assert.ok((await rest('inventory_items?select=id,supplier', { token: tok })).status >= 400, 'empleado lee el proveedor');
    assert.ok((await rest('inventory_items?select=*', { token: tok })).status >= 400, 'empleado lee todas las columnas');
    assert.equal(rows(await rest('inventory_costs?select=*', { token: tok })).length, 0, 'empleado lee la vista de costes');
  }
  assert.ok(denied(await rest('inventory_costs?select=*')), 'anon lee la vista de costes');
  // Lo normal sigue funcionando: el gerente escribe en la tabla y lee por la vista.
  assert.equal(rows(await rest(`inventory_items?id=eq.${ITEM_A}&select=id`, { token: T.admin, method: 'PATCH', body: { unit_cost: 3.5, supplier: 'Proveedor A' } })).length, 1);
  const mine = rows(await rest(`inventory_costs?id=eq.${ITEM_A}&select=*`, { token: T.admin }));
  assert.deepEqual([mine[0]?.supplier, Number(mine[0]?.unit_cost)], ['Proveedor A', 3.5]);
  assert.equal(rows(await rest(`inventory_costs?id=eq.${ITEM_A}&select=*`, { token: T.otherAdmin })).length, 0, 'otra empresa lee costes');
  assert.ok((await rest(`inventory_costs?id=eq.${ITEM_A}`, { token: T.admin, method: 'PATCH', body: { unit_cost: 0 } })).status >= 400, 'la vista es solo lectura');
  assert.ok(rows(await rest('inventory_items?select=id,name,quantity,unit', { token: T.javier })).length > 0, 'empleado ya no ve el material');
});

test('auditoría: nadie la escribe; solo el gerente la lee', async () => {
  for (const tk of [T.javier, T.admin]) {
    assert.ok((await rest('audit_log', { token: tk, method: 'POST', body: { company_id: CO_A, table_name: 'x', record_id: ADMIN_A, action: 'UPDATE' } })).status >= 400);
    assert.ok(denied(await rest('audit_log?id=gt.0', { token: tk, method: 'DELETE' })));
  }
  assert.ok(rows(await rest('audit_log?select=id&limit=1', { token: T.admin })).length > 0);
});

test('admin: no puede degradarse ni tocar otra empresa', async () => {
  assert.ok(denied(await rest(`profiles?id=eq.${ADMIN_A}`, { token: T.admin, method: 'PATCH', body: { role: 'employee' } })));
  assert.ok((await rest('companies', { token: T.admin, method: 'POST', body: { name: 'Nueva' } })).status >= 400);
  assert.ok((await rest('profiles', { token: T.admin, method: 'POST', body: { id: ADMIN_A, company_id: CO_B, full_name: 'xx' } })).status >= 400);
});

test('funciones internas no expuestas por la API', async () => {
  for (const fn of ['current_company_id', 'is_admin', 'handle_new_user', 'apply_stock_movement']) {
    assert.ok((await rest(`rpc/${fn}`, { token: T.javier, method: 'POST', body: {} })).status >= 400, fn);
  }
});

// --- Storage ----------------------------------------------------------------------------
const png = new Blob([Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==', 'base64')], { type: 'image/png' });
const up = (bucket, path, token, blob = png, type = blob.type) =>
  http(STORAGE, `/object/${bucket}/${path}`, { token, method: 'POST', body: blob, headers: { 'Content-Type': type } });
const get = (bucket, path, token) => http(STORAGE, `/object/authenticated/${bucket}/${path}`, { token });

test('storage work-files: fotos privadas por empresa y parte', async () => {
  const mine = `${CO_A}/${ORDER_JAVIER}/t-${uid()}.png`;
  assert.equal((await up('work-files', mine, T.javier)).status, 200, 'empleado no puede subir a su parte');
  assert.ok((await up('work-files', `${CO_A}/${ORDER_MARCOS}/x.png`, T.javier)).status >= 400, 'sube a parte ajeno');
  assert.ok((await up('work-files', `${CO_B}/${ORDER_JAVIER}/x.png`, T.javier)).status >= 400, 'sube a otra empresa');
  assert.ok((await up('work-files', `${CO_A}/${ORDER_JAVIER}/x.png`, ANON)).status >= 400, 'anon sube');
  if (T.stranger) assert.ok((await up('work-files', `${CO_A}/${ORDER_JAVIER}/y.png`, T.stranger)).status >= 400, 'intruso sube');
  const html = new Blob(['<script>alert(1)</script>'], { type: 'text/html' });
  assert.ok((await up('work-files', `${CO_A}/${ORDER_JAVIER}/x.html`, T.javier, html)).status >= 400, 'sube HTML');
  const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: 'image/svg+xml' });
  assert.ok((await up('work-files', `${CO_A}/${ORDER_JAVIER}/x.svg`, T.javier, svg)).status >= 400, 'sube SVG');
  const huge = new Blob([new Uint8Array(11 * 1024 * 1024)], { type: 'image/jpeg' });
  assert.ok((await up('work-files', `${CO_A}/${ORDER_JAVIER}/big.jpg`, T.javier, huge)).status >= 400, 'sube 11 MB');
  // lectura
  assert.equal((await get('work-files', mine, T.javier)).status, 200);
  assert.equal((await get('work-files', mine, T.admin)).status, 200);
  assert.ok((await get('work-files', mine, T.marcos)).status >= 400, 'compañero lee foto ajena');
  assert.ok((await get('work-files', mine, T.otherAdmin)).status >= 400, 'otra empresa lee foto');
  assert.ok((await http(STORAGE, `/object/public/work-files/${mine}`)).status >= 400, 'foto accesible sin sesión');
  // sobrescribir / borrar
  assert.ok((await http(STORAGE, `/object/work-files/${mine}`, { token: T.marcos, method: 'DELETE' })).status >= 400 ||
    (await get('work-files', mine, T.admin)).status === 200, 'compañero borra foto');
  const put = await http(STORAGE, `/object/work-files/${mine}`, { token: T.marcos, method: 'PUT', body: png, headers: { 'Content-Type': 'image/png' } });
  assert.ok(put.status >= 400, 'compañero sobrescribe foto');
  // Fotos sin asociar al parte: como mucho 40 archivos por parte.
  let ok = 0, last;
  for (let i = 0; i < 45; i++) {
    last = await up('work-files', `${CO_A}/${ORDER_JAVIER}/n-${i}-${uid()}.png`, T.javier);
    if (last.status !== 200) break;
    ok++;
  }
  assert.ok(ok > 0 && ok < 40 && last.status >= 400, `sin tope de archivos por parte (${ok} subidas)`);
});

test('storage branding: solo el gerente sube imágenes de su empresa; lectura pública', async () => {
  const path = `${CO_A}/logo-${uid()}.png`;
  assert.ok((await up('branding', `${CO_A}/x.png`, T.javier)).status >= 400, 'empleado sube logo');
  assert.ok((await up('branding', `${CO_A}/x.png`, T.otherAdmin)).status >= 400, 'otra empresa sube logo a A');
  const svg = new Blob(['<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>'], { type: 'image/svg+xml' });
  assert.ok((await up('branding', `${CO_A}/x.svg`, T.admin, svg)).status >= 400, 'logo SVG con script');
  assert.equal((await up('branding', path, T.admin)).status, 200);
  assert.equal((await http(STORAGE, `/object/public/branding/${path}`)).status, 200);
});
