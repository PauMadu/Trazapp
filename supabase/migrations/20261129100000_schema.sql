-- =============================================================================
--  TRAZAPP · 01 · ESQUEMA BASE MULTI-TENANT
-- -----------------------------------------------------------------------------
--  Fichaje (registro de jornada) + partes de trabajo + stock de materiales.
--
--  Orden de ejecución en Supabase → SQL Editor (proyecto limpio):
--    1) 20261129100000_schema.sql        ← este archivo
--    2) 20261129100100_rls_policies.sql
--    3) supabase/seed.sql                (solo en proyectos de demo)
--
--  Principios:
--    · Toda tabla de negocio lleva `company_id` (aislamiento por empresa).
--    · Las FKs entre tablas de negocio son COMPUESTAS (id, company_id): la BD
--      impide enlazar un registro con otro de una empresa distinta, aunque
--      alguien conozca su UUID (las comprobaciones de FK no pasan por RLS).
--    · `company_id` y `user_id` se rellenan solos a partir del JWT, así el
--      frontend nunca tiene que enviarlos (y no puede falsearlos: RLS lo valida).
--    · Registro de jornada (art. 34.9 ET, RDL 8/2019): las horas las pone el
--      servidor, los empleados no pueden borrar ni retocar fichajes cerrados y
--      toda modificación queda en `audit_log`. Conservar 4 años.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. EXTENSIONES Y ESQUEMA PRIVADO
-- -----------------------------------------------------------------------------
-- pgcrypto: solo la usa el seed para cifrar contraseñas de demo.
create extension if not exists pgcrypto with schema extensions;

-- Esquema `private`: funciones auxiliares que NO deben exponerse por la API REST
-- (PostgREST solo publica `public`).
create schema if not exists private;
revoke all on schema private from public;
grant usage on schema private to authenticated, service_role;


-- -----------------------------------------------------------------------------
-- 1. TIPOS ENUMERADOS  (`supabase gen types` los convierte en uniones TS)
-- -----------------------------------------------------------------------------
create type public.user_role         as enum ('admin', 'employee');
create type public.time_entry_status as enum ('working', 'paused', 'finished');
create type public.work_order_status as enum ('pending', 'in_progress', 'completed');


-- -----------------------------------------------------------------------------
-- 2. EMPRESAS (tenant raíz + configuración de marca blanca)
-- -----------------------------------------------------------------------------
create table public.companies (
  id            uuid primary key default gen_random_uuid(),
  name          text not null check (char_length(name) between 2 and 120),
  logo_url      text,
  primary_color text not null default '#2563EB'
                check (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
  created_at    timestamptz not null default now()
);
comment on table public.companies is
  'Tenant raíz. name/logo_url/primary_color alimentan la marca blanca del frontend.';


-- -----------------------------------------------------------------------------
-- 3. PERFILES (1:1 con auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  company_id   uuid not null references public.companies (id) on delete cascade,
  full_name    text not null check (char_length(full_name) between 2 and 120),
  role         public.user_role not null default 'employee',
  hourly_rate  numeric(8,2) check (hourly_rate >= 0),          -- €/h, solo visible al admin
  active       boolean not null default true,                  -- false = sin acceso inmediato
  created_at   timestamptz not null default now(),
  unique (id, company_id)                                       -- destino de FKs compuestas
);
comment on column public.profiles.active is
  'Desactivar en lugar de borrar: los fichajes deben conservarse 4 años.';

create index profiles_company_idx on public.profiles (company_id);


-- -----------------------------------------------------------------------------
-- 4. FUNCIONES AUXILIARES DE SEGURIDAD
-- -----------------------------------------------------------------------------
-- SECURITY DEFINER: leen `profiles` sin pasar por su RLS (evita recursión).
-- STABLE + uso como `(select fn())` en las políticas ⇒ se evalúan una vez por
-- consulta, no por fila. Un perfil inactivo devuelve NULL ⇒ no ve nada.

create or replace function private.current_company_id()
returns uuid
language sql stable security definer
set search_path = ''
as $$
  select p.company_id
  from public.profiles p
  where p.id = auth.uid() and p.active
$$;

create or replace function private.is_admin()
returns boolean
language sql stable security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.role = 'admin' and p.active
  )
$$;


-- -----------------------------------------------------------------------------
-- 5. FICHAJES (registro de jornada)
-- -----------------------------------------------------------------------------
create table public.time_entries (
  id          uuid primary key default gen_random_uuid(),
  company_id  uuid not null default private.current_company_id()
              references public.companies (id) on delete cascade,
  user_id     uuid not null default auth.uid(),
  clock_in    timestamptz not null default now(),
  clock_out   timestamptz,
  status      public.time_entry_status not null default 'working',
  lat         double precision check (lat between -90 and 90),     -- geoloc. opcional (entrada)
  lng         double precision check (lng between -180 and 180),
  notes       text check (char_length(notes) <= 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),

  unique (id, company_id),
  foreign key (user_id, company_id) references public.profiles (id, company_id),
  check (clock_out is null or clock_out >= clock_in),
  check ((status = 'finished') = (clock_out is not null))           -- coherencia estado/salida
);

-- Un trabajador solo puede tener UNA jornada abierta a la vez.
create unique index time_entries_one_open_per_user
  on public.time_entries (user_id) where status <> 'finished';
create index time_entries_company_clock_in_idx on public.time_entries (company_id, clock_in desc);
create index time_entries_user_clock_in_idx    on public.time_entries (user_id, clock_in desc);


-- -----------------------------------------------------------------------------
-- 6. PAUSAS DE JORNADA  (añadida: sin ella el estado 'paused' no deja rastro y
--    no se pueden calcular las horas efectivas que exige el registro horario)
-- -----------------------------------------------------------------------------
create table public.time_breaks (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null default private.current_company_id()
                 references public.companies (id) on delete cascade,
  time_entry_id  uuid not null,
  started_at     timestamptz not null default now(),
  ended_at       timestamptz,

  foreign key (time_entry_id, company_id)
    references public.time_entries (id, company_id) on delete cascade,
  check (ended_at is null or ended_at >= started_at)
);

create unique index time_breaks_one_open_per_entry
  on public.time_breaks (time_entry_id) where ended_at is null;
create index time_breaks_company_idx on public.time_breaks (company_id);


-- -----------------------------------------------------------------------------
-- 7. PARTES DE TRABAJO
-- -----------------------------------------------------------------------------
create table public.work_orders (
  id              uuid primary key default gen_random_uuid(),
  company_id      uuid not null default private.current_company_id()
                  references public.companies (id) on delete cascade,
  title           text not null check (char_length(title) between 2 and 160),
  client_name     text not null check (char_length(client_name) between 2 and 160),
  address         text,                                   -- dirección de la obra
  assigned_to     uuid,
  status          public.work_order_status not null default 'pending',
  description     text,
  scheduled_date  date,
  hours_worked    numeric(5,2) check (hours_worked between 0 and 999),
  photo_urls      text[] not null default '{}',           -- rutas en Storage (bucket work-files)
  signature_url   text,                                   -- imagen de la firma del cliente
  signed_by       text,                                   -- nombre de quien firma
  signed_at       timestamptz,                            -- lo pone el servidor
  completed_at    timestamptz,                            -- lo pone el servidor
  created_by      uuid default auth.uid(),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now(),

  unique (id, company_id),
  foreign key (assigned_to, company_id) references public.profiles (id, company_id),
  foreign key (created_by,  company_id) references public.profiles (id, company_id)
);

create index work_orders_company_status_idx on public.work_orders (company_id, status);
create index work_orders_assigned_idx       on public.work_orders (assigned_to);


-- -----------------------------------------------------------------------------
-- 8. MATERIALES / INVENTARIO
-- -----------------------------------------------------------------------------
create table public.inventory_items (
  id               uuid primary key default gen_random_uuid(),
  company_id       uuid not null default private.current_company_id()
                   references public.companies (id) on delete cascade,
  name             text not null check (char_length(name) between 2 and 160),
  sku              text,
  quantity         numeric(12,2) not null default 0,   -- puede quedar negativo: nunca
                                                       -- bloqueamos a un operario en obra
  min_stock_alert  numeric(12,2) not null default 0 check (min_stock_alert >= 0),
  unit             text not null default 'ud',         -- ud, m, m², kg, saco, l...
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  unique (id, company_id),
  unique (company_id, sku)
);

create index inventory_items_company_idx on public.inventory_items (company_id);


-- -----------------------------------------------------------------------------
-- 9. MOVIMIENTOS DE STOCK  (positivo = consumo; negativo = entrada/devolución,
--    solo admin). El stock de inventory_items se actualiza por trigger.
-- -----------------------------------------------------------------------------
create table public.stock_movements (
  id             uuid primary key default gen_random_uuid(),
  company_id     uuid not null default private.current_company_id()
                 references public.companies (id) on delete cascade,
  item_id        uuid not null,
  work_order_id  uuid,
  user_id        uuid not null default auth.uid(),
  quantity_used  numeric(12,2) not null check (quantity_used <> 0),
  notes          text,
  created_at     timestamptz not null default now(),

  foreign key (item_id, company_id)       references public.inventory_items (id, company_id),
  foreign key (work_order_id, company_id) references public.work_orders (id, company_id)
                                          on delete set null (work_order_id),
  foreign key (user_id, company_id)       references public.profiles (id, company_id)
);

create index stock_movements_company_idx    on public.stock_movements (company_id, created_at desc);
create index stock_movements_item_idx       on public.stock_movements (item_id);
create index stock_movements_work_order_idx on public.stock_movements (work_order_id);


-- -----------------------------------------------------------------------------
-- 10. AUDITORÍA (cambios en fichajes y pausas; lectura solo admin)
-- -----------------------------------------------------------------------------
create table public.audit_log (
  id          bigint generated always as identity primary key,
  company_id  uuid not null references public.companies (id) on delete cascade,
  table_name  text not null,
  record_id   uuid not null,
  action      text not null check (action in ('UPDATE', 'DELETE')),
  old_data    jsonb,
  new_data    jsonb,
  changed_by  uuid,                        -- NULL = sistema / service_role
  changed_at  timestamptz not null default now()
);

create index audit_log_company_idx on public.audit_log (company_id, changed_at desc);
create index audit_log_record_idx  on public.audit_log (record_id);


-- =============================================================================
-- 11. TRIGGERS
-- -----------------------------------------------------------------------------
-- Convención: auth.uid() IS NULL ⇒ SQL Editor / service_role (Edge Functions,
-- seed). Esas llamadas se consideran de sistema y no pasan por los guardas.
-- =============================================================================

-- 11.1 updated_at automático -----------------------------------------------------
create or replace function private.set_updated_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.updated_at := now();
  return new;
end $$;

create trigger set_updated_at before update on public.time_entries
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.work_orders
  for each row execute function private.set_updated_at();
create trigger set_updated_at before update on public.inventory_items
  for each row execute function private.set_updated_at();


-- 11.2 Alta de perfil al crear usuario en Auth -----------------------------------
-- Lee `raw_app_meta_data` (solo escribible con service_role), NUNCA
-- `raw_user_meta_data` (lo controla el propio usuario al registrarse).
-- Alta de empleados: Edge Function con
--   auth.admin.createUser({ email, password,
--     app_metadata: { company_id, role, full_name, hourly_rate } })
-- Sin company_id no se crea perfil ⇒ el usuario no ve nada (falla cerrado).
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_company uuid := nullif(new.raw_app_meta_data ->> 'company_id', '')::uuid;
begin
  if v_company is null then
    return new;
  end if;

  insert into public.profiles (id, company_id, full_name, role, hourly_rate)
  values (
    new.id,
    v_company,
    coalesce(nullif(new.raw_app_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_app_meta_data ->> 'role', '')::public.user_role, 'employee'),
    nullif(new.raw_app_meta_data ->> 'hourly_rate', '')::numeric
  )
  on conflict (id) do nothing;

  return new;
end $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function private.handle_new_user();


-- 11.3 Guarda de perfiles --------------------------------------------------------
-- RLS no restringe columnas: aquí evitamos que un empleado se suba el rol o el
-- precio/hora, y que un admin se degrade o desactive a sí mismo.
create or replace function private.profiles_guard()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then
    return new;
  end if;

  if new.id is distinct from old.id or new.company_id is distinct from old.company_id then
    raise exception 'No se puede cambiar el identificador ni la empresa de un perfil'
      using errcode = '42501';
  end if;

  if not private.is_admin() then
    if new.role        is distinct from old.role
    or new.hourly_rate is distinct from old.hourly_rate
    or new.active      is distinct from old.active then
      raise exception 'Solo el gerente puede modificar rol, tarifa o estado'
        using errcode = '42501';
    end if;
  elsif new.id = auth.uid() and (new.role <> 'admin' or not new.active) then
    raise exception 'No puedes quitarte el rol de gerente ni desactivarte a ti mismo'
      using errcode = '42501';
  end if;

  return new;
end $$;

create trigger profiles_guard before update on public.profiles
  for each row execute function private.profiles_guard();


-- 11.4 Guarda de fichajes --------------------------------------------------------
-- Para empleados la hora la marca SIEMPRE el servidor (no el móvil) y los campos
-- de entrada son inmutables. Las pausas se gestionan insertando/cerrando filas
-- en time_breaks (el estado working/paused se sincroniza solo, ver 11.6).
-- El admin puede corregir libremente: queda registrado en audit_log.
create or replace function private.time_entries_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.user_id   := v_uid;
    new.clock_in  := now();
    new.clock_out := null;
    new.status    := 'working';
    return new;
  end if;

  -- UPDATE por empleado (RLS ya garantiza que es suyo y no está finalizado)
  new.id         := old.id;
  new.user_id    := old.user_id;
  new.company_id := old.company_id;
  new.clock_in   := old.clock_in;
  new.lat        := old.lat;
  new.lng        := old.lng;

  if new.status = 'finished' then
    new.clock_out := now();
  else
    new.clock_out := null;
    if new.status is distinct from old.status then
      if new.status = 'paused' and not exists (
           select 1 from public.time_breaks b
           where b.time_entry_id = old.id and b.ended_at is null) then
        raise exception 'Para pausar la jornada registra el inicio de la pausa'
          using errcode = '22023';
      elsif new.status = 'working' and exists (
           select 1 from public.time_breaks b
           where b.time_entry_id = old.id and b.ended_at is null) then
        raise exception 'Para reanudar la jornada cierra primero la pausa abierta'
          using errcode = '22023';
      end if;
    end if;
  end if;

  return new;
end $$;

create trigger time_entries_guard before insert or update on public.time_entries
  for each row execute function private.time_entries_guard();

-- Al finalizar la jornada se cierra cualquier pausa que siguiera abierta.
create or replace function private.time_entries_close_breaks()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if new.status = 'finished' and old.status <> 'finished' then
    update public.time_breaks
       set ended_at = new.clock_out
     where time_entry_id = new.id and ended_at is null;
  end if;
  return null;
end $$;

create trigger time_entries_close_breaks after update on public.time_entries
  for each row execute function private.time_entries_close_breaks();


-- 11.5 Guarda de pausas ----------------------------------------------------------
create or replace function private.time_breaks_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_uid    uuid := auth.uid();
  v_status public.time_entry_status;
begin
  if v_uid is null or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    select te.status into v_status
      from public.time_entries te where te.id = new.time_entry_id;
    if v_status is distinct from 'working' then
      raise exception 'Solo puedes iniciar una pausa durante una jornada activa'
        using errcode = '22023';
    end if;
    new.started_at := now();
    new.ended_at   := null;
  else
    new.id            := old.id;
    new.time_entry_id := old.time_entry_id;
    new.company_id    := old.company_id;
    new.started_at    := old.started_at;
    if new.ended_at is not null then
      new.ended_at := now();
    end if;
  end if;

  return new;
end $$;

create trigger time_breaks_guard before insert or update on public.time_breaks
  for each row execute function private.time_breaks_guard();


-- 11.6 Sincroniza time_entries.status con las pausas -----------------------------
create or replace function private.time_breaks_sync_status()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'INSERT' and new.ended_at is null then
    update public.time_entries set status = 'paused'
     where id = new.time_entry_id and status = 'working';
  elsif tg_op = 'UPDATE' and old.ended_at is null and new.ended_at is not null then
    update public.time_entries set status = 'working'
     where id = new.time_entry_id and status = 'paused';
  end if;
  return null;
end $$;

create trigger time_breaks_sync_status after insert or update on public.time_breaks
  for each row execute function private.time_breaks_sync_status();


-- 11.7 Guarda de partes de trabajo -----------------------------------------------
-- · completed_at / signed_at los fija el servidor.
-- · Un empleado solo puede crear partes asignados a sí mismo y no puede cambiar
--   la "cabecera" (cliente, título, dirección, asignación, fecha).
create or replace function private.work_orders_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_uid    uuid    := auth.uid();
  v_system boolean := v_uid is null;
begin
  -- Sello de finalización
  if new.status = 'completed' then
    if tg_op = 'INSERT' or old.status <> 'completed' then
      new.completed_at := case when v_system then coalesce(new.completed_at, now()) else now() end;
    else
      new.completed_at := old.completed_at;
    end if;
  else
    new.completed_at := null;
  end if;

  -- Sello de firma
  if new.signature_url is not null then
    if tg_op = 'INSERT' or old.signature_url is null then
      new.signed_at := case when v_system then coalesce(new.signed_at, now()) else now() end;
    elsif new.signature_url is not distinct from old.signature_url then
      new.signed_at := old.signed_at;
    else
      new.signed_at := now();
    end if;
  else
    new.signed_at := null;
  end if;

  if v_system or private.is_admin() then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.assigned_to := v_uid;
    new.created_by  := v_uid;
  elsif new.title          is distinct from old.title
     or new.client_name    is distinct from old.client_name
     or new.address        is distinct from old.address
     or new.assigned_to    is distinct from old.assigned_to
     or new.scheduled_date is distinct from old.scheduled_date
     or new.created_by     is distinct from old.created_by
     or new.company_id     is distinct from old.company_id then
    raise exception 'Solo el gerente puede modificar cliente, título, dirección, fecha o asignación del parte'
      using errcode = '42501';
  end if;

  return new;
end $$;

create trigger work_orders_guard before insert or update on public.work_orders
  for each row execute function private.work_orders_guard();


-- 11.8 Aplicar movimientos de stock al inventario --------------------------------
-- SECURITY DEFINER: el empleado no tiene UPDATE sobre inventory_items, pero su
-- consumo debe descontarse. La FK compuesta garantiza misma empresa.
create or replace function private.apply_stock_movement()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op in ('UPDATE', 'DELETE') then
    update public.inventory_items
       set quantity = quantity + old.quantity_used
     where id = old.item_id;
  end if;
  if tg_op in ('INSERT', 'UPDATE') then
    update public.inventory_items
       set quantity = quantity - new.quantity_used
     where id = new.item_id;
  end if;
  return null;
end $$;

create trigger apply_stock_movement
  after insert or update or delete on public.stock_movements
  for each row execute function private.apply_stock_movement();


-- 11.9 Auditoría de fichajes y pausas --------------------------------------------
create or replace function private.audit_row_change()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if tg_op = 'UPDATE' then
    if new is not distinct from old then
      return null;
    end if;
    insert into public.audit_log (company_id, table_name, record_id, action, old_data, new_data, changed_by)
    values (old.company_id, tg_table_name, old.id, tg_op, to_jsonb(old), to_jsonb(new), auth.uid());
  else
    -- Si se está borrando la empresa entera (baja de cliente), no auditamos.
    if exists (select 1 from public.companies c where c.id = old.company_id) then
      insert into public.audit_log (company_id, table_name, record_id, action, old_data, new_data, changed_by)
      values (old.company_id, tg_table_name, old.id, tg_op, to_jsonb(old), null, auth.uid());
    end if;
  end if;
  return null;
end $$;

create trigger audit_time_entries after update or delete on public.time_entries
  for each row execute function private.audit_row_change();
create trigger audit_time_breaks after update or delete on public.time_breaks
  for each row execute function private.audit_row_change();


-- =============================================================================
-- 12. VISTAS (security_invoker ⇒ heredan el RLS de quien consulta)
-- =============================================================================

-- Resumen de jornada con horas efectivas (base para el export CSV/PDF).
create view public.v_time_entries_summary
with (security_invoker = true) as
select
  te.id,
  te.company_id,
  te.user_id,
  p.full_name,
  (te.clock_in at time zone 'Europe/Madrid')::date            as work_date,
  te.clock_in,
  te.clock_out,
  te.status,
  round(coalesce(sum(extract(epoch from coalesce(b.ended_at, now()) - b.started_at)), 0) / 60, 1)
                                                              as break_minutes,
  round((extract(epoch from coalesce(te.clock_out, now()) - te.clock_in)
         - coalesce(sum(extract(epoch from coalesce(b.ended_at, now()) - b.started_at)), 0)) / 60, 1)
                                                              as worked_minutes,
  te.lat,
  te.lng,
  te.notes
from public.time_entries te
join public.profiles p        on p.id = te.user_id
left join public.time_breaks b on b.time_entry_id = te.id
group by te.id, p.full_name;

-- Materiales por debajo del mínimo.
create view public.v_low_stock
with (security_invoker = true) as
select i.*
from public.inventory_items i
where i.quantity <= i.min_stock_alert;


-- =============================================================================
-- 13. PERMISOS DE FUNCIONES
-- =============================================================================
-- Postgres concede EXECUTE a PUBLIC por defecto: lo retiramos y solo dejamos
-- las dos auxiliares que usan las políticas y los DEFAULT de las columnas.
-- (Los triggers no requieren EXECUTE para quien los dispara.)
revoke execute on all functions in schema private from public, anon, authenticated;
grant execute on function private.current_company_id() to authenticated, service_role;
grant execute on function private.is_admin()           to authenticated, service_role;
