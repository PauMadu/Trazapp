-- =============================================================================
--  TRAZAPP · 03 · DATOS SEMILLA DE DEMO  ·  "Reformas Castellón S.L."
-- -----------------------------------------------------------------------------
--  Ejecutar DESPUÉS de los scripts de migración. Es re-ejecutable: borra la
--  empresa demo y la vuelve a crear con fechas relativas a HOY, así la demo
--  siempre parece "viva" (fichajes de esta semana, un trabajador en pausa...).
--
--  Usuarios (contraseña de todos: Demo1234!)
--    admin@reformascastellon.test    Laura Ferrer Monfort   · Gerente (admin)
--    javier@reformascastellon.test   Javier Beltrán Ribes   · Oficial albañil
--    marcos@reformascastellon.test   Marcos Gil Safont      · Fontanero
--    andrea@reformascastellon.test   Andrea Vicent Llorens  · Electricista
--
--  ⚠ Solo para proyectos de demo/desarrollo. No ejecutar en producción.
-- =============================================================================

begin;

-- Semilla aleatoria fija ⇒ mismos minutos de fichaje en cada ejecución.
do $$ begin perform setseed(0.42); end $$;


-- -----------------------------------------------------------------------------
-- 0. LIMPIEZA DE UNA EJECUCIÓN ANTERIOR
-- -----------------------------------------------------------------------------
-- Borrar la empresa elimina en cascada perfiles, fichajes, partes y stock.
delete from public.companies where id = 'c0000000-0000-4000-8000-000000000001';
delete from auth.users where id in (
  'a0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000002',
  'e0000000-0000-4000-8000-000000000003'
);


-- -----------------------------------------------------------------------------
-- 1. EMPRESA
-- -----------------------------------------------------------------------------
insert into public.companies (id, name, logo_url, primary_color)
values (
  'c0000000-0000-4000-8000-000000000001',
  'Reformas Castellón S.L.',
  null,                -- subir el logo a branding/c0000000-.../logo.png y guardar la URL
  '#EA580C'            -- naranja obra
);


-- -----------------------------------------------------------------------------
-- 2. USUARIOS (auth.users + auth.identities)
-- -----------------------------------------------------------------------------
-- El trigger on_auth_user_created crea cada perfil leyendo raw_app_meta_data.
-- Los campos *_token se ponen a '' porque GoTrue falla al hacer login si son NULL.
insert into auth.users (
  instance_id, id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at,
  confirmation_token, recovery_token, email_change_token_new, email_change
)
select
  '00000000-0000-0000-0000-000000000000',
  u.id,
  'authenticated',
  'authenticated',
  u.email,
  extensions.crypt('Demo1234!', extensions.gen_salt('bf')),
  now(),
  jsonb_build_object(
    'provider',    'email',
    'providers',   jsonb_build_array('email'),
    'company_id',  'c0000000-0000-4000-8000-000000000001',
    'role',        u.role,
    'full_name',   u.full_name,
    'hourly_rate', u.hourly_rate
  ),
  jsonb_build_object('full_name', u.full_name),
  now() - interval '60 days',
  now(),
  '', '', '', ''
from (values
  ('a0000000-0000-4000-8000-000000000001'::uuid, 'admin@reformascastellon.test',  'Laura Ferrer Monfort',  'admin',    null::numeric),
  ('e0000000-0000-4000-8000-000000000001'::uuid, 'javier@reformascastellon.test', 'Javier Beltrán Ribes',  'employee', 18.50),
  ('e0000000-0000-4000-8000-000000000002'::uuid, 'marcos@reformascastellon.test', 'Marcos Gil Safont',     'employee', 17.00),
  ('e0000000-0000-4000-8000-000000000003'::uuid, 'andrea@reformascastellon.test', 'Andrea Vicent Llorens', 'employee', 17.50)
) as u(id, email, full_name, role, hourly_rate);

insert into auth.identities (
  id, provider_id, user_id, identity_data, provider, last_sign_in_at, created_at, updated_at
)
select
  gen_random_uuid(),
  u.id::text,
  u.id,
  jsonb_build_object('sub', u.id::text, 'email', u.email, 'email_verified', true),
  'email',
  now(), now(), now()
from auth.users u
where u.id in (
  'a0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000001',
  'e0000000-0000-4000-8000-000000000002',
  'e0000000-0000-4000-8000-000000000003'
);


-- -----------------------------------------------------------------------------
-- 3. FICHAJES DE LAS DOS ÚLTIMAS SEMANAS (L-V, 8:00-16:00 aprox. + almuerzo)
-- -----------------------------------------------------------------------------
with dias as (
  select d::date as dia
  from generate_series(current_date - 14, current_date - 1, interval '1 day') d
  where extract(isodow from d) < 6
),
empleados (user_id, entrada, lat, lng) as (
  values
    ('e0000000-0000-4000-8000-000000000001'::uuid, time '07:50', 39.98640, -0.05130),  -- Castellón centro
    ('e0000000-0000-4000-8000-000000000002'::uuid, time '07:55', 39.98102, -0.03921),  -- Av. Rey Don Jaime
    ('e0000000-0000-4000-8000-000000000003'::uuid, time '08:00', 39.94350, -0.10210)   -- Almassora / Vila-real
),
jornadas as (
  insert into public.time_entries (company_id, user_id, clock_in, clock_out, status, lat, lng, notes)
  select
    'c0000000-0000-4000-8000-000000000001',
    e.user_id,
    (d.dia + e.entrada + make_interval(mins => (random() * 12)::int))       at time zone 'Europe/Madrid',
    (d.dia + time '16:00' + make_interval(mins => (random() * 25)::int))    at time zone 'Europe/Madrid',
    'finished',
    round((e.lat + (random() - 0.5) * 0.01)::numeric, 5),
    round((e.lng + (random() - 0.5) * 0.01)::numeric, 5),
    case when random() < 0.12 then 'Desplazamiento a almacén para recoger material' end
  from dias d
  cross join empleados e
  returning id, clock_in
)
insert into public.time_breaks (company_id, time_entry_id, started_at, ended_at)
select
  'c0000000-0000-4000-8000-000000000001',
  j.id,
  ((j.clock_in at time zone 'Europe/Madrid')::date + time '10:00')
      at time zone 'Europe/Madrid',
  ((j.clock_in at time zone 'Europe/Madrid')::date + time '10:30'
      + make_interval(mins => (random() * 5)::int)) at time zone 'Europe/Madrid'
from jornadas j;


-- -----------------------------------------------------------------------------
-- 4. ESTADO "EN DIRECTO" DE HOY (relativo a la hora de ejecución)
-- -----------------------------------------------------------------------------
-- Javier: trabajando.  Marcos: en pausa.  Andrea: todavía sin fichar.
insert into public.time_entries (id, company_id, user_id, clock_in, status, lat, lng)
values
  ('d0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', now() - interval '3 hours 12 minutes', 'working', 39.98655, -0.05102),
  ('d0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000002', now() - interval '2 hours 41 minutes', 'working', 39.98110, -0.03930);

-- Pausa abierta de Marcos ⇒ el trigger pone su jornada en 'paused'.
insert into public.time_breaks (company_id, time_entry_id, started_at)
values ('c0000000-0000-4000-8000-000000000001', 'd0000000-0000-4000-8000-000000000002',
        now() - interval '12 minutes');


-- -----------------------------------------------------------------------------
-- 5. PARTES DE TRABAJO
-- -----------------------------------------------------------------------------
insert into public.work_orders (
  id, company_id, title, client_name, address, assigned_to, status, description,
  scheduled_date, hours_worked, signed_by, signature_url, signed_at, completed_at, created_by, created_at
)
values
  -- En curso ---------------------------------------------------------------------
  ('f0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001',
   'Reforma integral de baño', 'Carmen Soler Puig', 'C/ Enmedio, 24, 3ºB · Castellón',
   'e0000000-0000-4000-8000-000000000001', 'in_progress',
   'Demolición del alicatado existente, sustitución de bañera por plato de ducha 120x80 y alicatado con porcelánico gris 60x60. Día 2 de 4.',
   current_date, 7.5, null, null, null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '3 days'),

  ('f0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001',
   'Sustitución de bajante comunitaria', 'C.P. Edificio Ribalta', 'Av. Rey Don Jaime, 58 · Castellón',
   'e0000000-0000-4000-8000-000000000002', 'in_progress',
   'Cambio de tramo de bajante de fibrocemento por PVC Ø110 entre 2ª y 4ª planta. Coordinar acceso con el presidente de la comunidad.',
   current_date, null, null, null, null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '2 days'),

  -- Pendientes -------------------------------------------------------------------
  ('f0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001',
   'Nuevo cuadro eléctrico en local comercial', 'Forn Sant Roc', 'C/ Sant Roc, 12 · Castelló de la Plana',
   'e0000000-0000-4000-8000-000000000003', 'pending',
   'Sustituir cuadro antiguo por uno nuevo con 2 diferenciales y 8 magnetotérmicos. El local abre a las 6:00: empezar a partir de las 14:00.',
   current_date + 1, null, null, null, null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '1 day'),

  ('f0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001',
   'Reparación de humedades en fachada', 'Vicente Arnau Ortells', 'C/ Mayor, 7 · Vila-real',
   'e0000000-0000-4000-8000-000000000001', 'pending',
   'Picado de revoco afectado, impermeabilización y enlucido. Revisar canalón antes de empezar.',
   current_date + 2, null, null, null, null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '1 day'),

  ('f0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000001',
   'Medición y presupuesto de cocina', 'Hnos. Tena Rubio', 'C/ Mestre Serrano, 3 · El Grau de Castelló',
   null, 'pending',
   'Visita para tomar medidas de cocina de 9 m². Sin asignar.',
   current_date + 4, null, null, null, null, null,
   'a0000000-0000-4000-8000-000000000001', now() - interval '5 hours'),

  -- Completados (con firma del cliente) -------------------------------------------
  ('f0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001',
   'Cambio de grifería y termo eléctrico', 'Apartamentos Benicàssim Playa', 'Pg. Marítim, 33 · Benicàssim',
   'e0000000-0000-4000-8000-000000000002', 'completed',
   'Sustitución del termo de 80 L y de dos grifos monomando de lavabo. Probado sin fugas.',
   current_date - 2, 4.5, 'Rosa Martí (encargada)', 'c0000000-0000-4000-8000-000000000001/f0000000-0000-4000-8000-000000000006/firma.png',
   ((current_date - 2) + time '13:10') at time zone 'Europe/Madrid',
   ((current_date - 2) + time '13:05') at time zone 'Europe/Madrid',
   'a0000000-0000-4000-8000-000000000001', now() - interval '6 days'),

  ('f0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000001',
   'Revisión de instalación y boletín eléctrico', 'Mª José Collado Barrachina', 'C/ Gaibiel, 3 · Almassora',
   'e0000000-0000-4000-8000-000000000003', 'completed',
   'Revisión completa, sustitución de 2 diferenciales y emisión de certificado de instalación.',
   current_date - 3, 3, 'Mª José Collado', 'c0000000-0000-4000-8000-000000000001/f0000000-0000-4000-8000-000000000007/firma.png',
   ((current_date - 3) + time '12:40') at time zone 'Europe/Madrid',
   ((current_date - 3) + time '12:35') at time zone 'Europe/Madrid',
   'a0000000-0000-4000-8000-000000000001', now() - interval '7 days'),

  ('f0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000001',
   'Pintura de oficina (120 m²)', 'Asesoría Gestiona Plana S.L.', 'C/ Herrero, 15, 1º · Castellón',
   'e0000000-0000-4000-8000-000000000001', 'completed',
   'Dos manos de plástica blanca mate en paredes y techos. Protección de mobiliario y limpieza final.',
   current_date - 5, 14, 'Pedro Gimeno (socio)', 'c0000000-0000-4000-8000-000000000001/f0000000-0000-4000-8000-000000000008/firma.png',
   ((current_date - 4) + time '15:50') at time zone 'Europe/Madrid',
   ((current_date - 4) + time '15:45') at time zone 'Europe/Madrid',
   'a0000000-0000-4000-8000-000000000001', now() - interval '9 days');


-- -----------------------------------------------------------------------------
-- 6. INVENTARIO (cantidades ANTES de los consumos del punto 7)
-- -----------------------------------------------------------------------------
insert into public.inventory_items (id, company_id, name, sku, quantity, min_stock_alert, unit)
values
  ('b0000000-0000-4000-8000-000000000001', 'c0000000-0000-4000-8000-000000000001', 'Cemento cola C2TE gris (saco 25 kg)',       'CEM-C2TE-25',   40,   10,  'saco'),
  ('b0000000-0000-4000-8000-000000000002', 'c0000000-0000-4000-8000-000000000001', 'Porcelánico gris 60x60 rectificado',        'POR-6060-GR',   85,   20,  'm²'),
  ('b0000000-0000-4000-8000-000000000003', 'c0000000-0000-4000-8000-000000000001', 'Plato de ducha resina 120x80 blanco',       'PLA-DUC-12080', 3,    1,   'ud'),
  ('b0000000-0000-4000-8000-000000000004', 'c0000000-0000-4000-8000-000000000001', 'Tubo multicapa Ø16 mm',                     'TUB-MC-16',     150,  50,  'm'),
  ('b0000000-0000-4000-8000-000000000005', 'c0000000-0000-4000-8000-000000000001', 'Tubo PVC bajante Ø110 mm (barra 3 m)',      'PVC-BAJ-110',   12,   4,   'ud'),
  ('b0000000-0000-4000-8000-000000000006', 'c0000000-0000-4000-8000-000000000001', 'Cable 2,5 mm² libre de halógenos',          'CAB-25-LH',     300,  100, 'm'),
  ('b0000000-0000-4000-8000-000000000007', 'c0000000-0000-4000-8000-000000000001', 'Interruptor diferencial 2P 40A 30mA',       'DIF-40-30',     4,    3,   'ud'),
  ('b0000000-0000-4000-8000-000000000008', 'c0000000-0000-4000-8000-000000000001', 'Pintura plástica blanca mate (cubo 15 L)',  'PIN-BLA-15',    8,    4,   'ud'),
  ('b0000000-0000-4000-8000-000000000009', 'c0000000-0000-4000-8000-000000000001', 'Silicona sanitaria blanca 300 ml',          'SIL-SAN-BL',    6,    12,  'ud'),
  ('b0000000-0000-4000-8000-000000000010', 'c0000000-0000-4000-8000-000000000001', 'Termo eléctrico 80 L',                      'TER-80L',       1,    1,   'ud'),
  ('b0000000-0000-4000-8000-000000000011', 'c0000000-0000-4000-8000-000000000001', 'Grifo monomando de lavabo',                 'GRI-MON-LAV',   5,    2,   'ud'),
  ('b0000000-0000-4000-8000-000000000012', 'c0000000-0000-4000-8000-000000000001', 'Masilla de juntas gris (saco 5 kg)',        'MAS-JUN-5',     14,   5,   'saco');


-- -----------------------------------------------------------------------------
-- 7. CONSUMOS DE MATERIAL (el trigger descuenta el stock automáticamente)
-- -----------------------------------------------------------------------------
-- Resultado: 4 alertas de stock bajo (pintura, termo, diferencial, silicona).
insert into public.stock_movements (company_id, item_id, work_order_id, user_id, quantity_used, notes, created_at)
values
  -- Pintura oficina (Javier)
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000008', 'f0000000-0000-4000-8000-000000000008',
   'e0000000-0000-4000-8000-000000000001', 5, null, now() - interval '5 days'),
  -- Grifería y termo (Marcos)
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000010', 'f0000000-0000-4000-8000-000000000006',
   'e0000000-0000-4000-8000-000000000002', 1, null, now() - interval '2 days'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000011', 'f0000000-0000-4000-8000-000000000006',
   'e0000000-0000-4000-8000-000000000002', 2, null, now() - interval '2 days'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000006',
   'e0000000-0000-4000-8000-000000000002', 2, null, now() - interval '2 days'),
  -- Boletín eléctrico (Andrea)
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000007', 'f0000000-0000-4000-8000-000000000007',
   'e0000000-0000-4000-8000-000000000003', 2, null, now() - interval '3 days'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000006', 'f0000000-0000-4000-8000-000000000007',
   'e0000000-0000-4000-8000-000000000003', 25, 'Recableado de línea de cocina', now() - interval '3 days'),
  -- Reforma de baño en curso (Javier)
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000001', 'f0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 6, null, now() - interval '1 day'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000002', 'f0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 9.5, 'Incluye 10 % de merma por cortes', now() - interval '1 day'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000003', 'f0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 1, null, now() - interval '1 day'),
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000009', 'f0000000-0000-4000-8000-000000000001',
   'e0000000-0000-4000-8000-000000000001', 1, null, now() - interval '2 hours'),
  -- Bajante comunitaria (Marcos)
  ('c0000000-0000-4000-8000-000000000001', 'b0000000-0000-4000-8000-000000000005', 'f0000000-0000-4000-8000-000000000002',
   'e0000000-0000-4000-8000-000000000002', 3, null, now() - interval '1 day');

-- Notas del operario en el parte en curso (columna añadida en la migración 03).
update public.work_orders
   set work_notes = 'Demolición terminada y escombro retirado. Plato de ducha colocado y nivelado; mañana se empieza a alicatar.'
 where id = 'f0000000-0000-4000-8000-000000000001';

-- Datos para el panel de administración (columnas de la migración 04).
update public.companies set tax_id = 'B12345678', weekly_hours = 40
 where id = 'c0000000-0000-4000-8000-000000000001';

update public.inventory_items i
   set supplier = v.supplier, unit_cost = v.unit_cost
  from (values
    ('CEM-C2TE-25',   'Materiales Plana S.A.',        9.80),
    ('POR-6060-GR',   'Cerámicas del Mijares',        18.50),
    ('PLA-DUC-12080', 'Cerámicas del Mijares',        189.00),
    ('TUB-MC-16',     'Suministros Fontanería Grau',  1.35),
    ('PVC-BAJ-110',   'Suministros Fontanería Grau',  14.20),
    ('CAB-25-LH',     'Electro Castalia',             0.62),
    ('DIF-40-30',     'Electro Castalia',             38.90),
    ('PIN-BLA-15',    'Pinturas Maestrat',            42.00),
    ('SIL-SAN-BL',    'Materiales Plana S.A.',        4.10),
    ('TER-80L',       'Suministros Fontanería Grau',  215.00),
    ('GRI-MON-LAV',   'Suministros Fontanería Grau',  36.50),
    ('MAS-JUN-5',     'Materiales Plana S.A.',        7.25)
  ) as v(sku, supplier, unit_cost)
 where i.sku = v.sku and i.company_id = 'c0000000-0000-4000-8000-000000000001';

commit;


-- -----------------------------------------------------------------------------
-- Comprobación rápida (opcional)
-- -----------------------------------------------------------------------------
-- select full_name, role, hourly_rate from public.profiles
--   where company_id = 'c0000000-0000-4000-8000-000000000001';
-- select name, quantity, min_stock_alert, unit from public.v_low_stock;
