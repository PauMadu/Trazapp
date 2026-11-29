-- =============================================================================
--  TRAZAPP · 02 · ROW LEVEL SECURITY + STORAGE
-- -----------------------------------------------------------------------------
--  Matriz de permisos (siempre dentro del propio company_id):
--
--  Tabla             │ employee                                 │ admin
--  ──────────────────┼──────────────────────────────────────────┼──────────────
--  companies         │ ver la suya                              │ ver + editar marca
--  profiles          │ ver/editar el suyo (solo nombre)         │ ver + editar todos
--  time_entries      │ ver/crear los suyos; editar si abiertos  │ todo menos borrar
--  time_breaks       │ ver/crear las suyas; cerrar la abierta   │ todo menos borrar
--  work_orders       │ ver/crear/editar asignados no cerrados   │ todo
--  inventory_items   │ solo lectura                             │ todo
--  stock_movements   │ ver los suyos; registrar consumo en sus  │ todo
--                    │ partes abiertos                          │
--  audit_log         │ —                                        │ solo lectura
--
--  · `anon` no tiene acceso a ninguna tabla.
--  · Nadie puede BORRAR fichajes desde la API (obligación legal de conservación).
--  · Las altas de usuarios van por Edge Function con service_role (ver 11.2).
--  · Patrón `(select fn())`: Postgres lo evalúa una sola vez por consulta.
-- =============================================================================


-- -----------------------------------------------------------------------------
-- 0. PRIVILEGIOS BASE (defensa en profundidad además de RLS)
-- -----------------------------------------------------------------------------
revoke all on public.companies, public.profiles, public.time_entries, public.time_breaks,
              public.work_orders, public.inventory_items, public.stock_movements,
              public.audit_log, public.v_time_entries_summary, public.v_low_stock
  from anon;

grant select, update                 on public.companies       to authenticated;
grant select, update                 on public.profiles        to authenticated;
grant select, insert, update         on public.time_entries    to authenticated;
grant select, insert, update         on public.time_breaks     to authenticated;
grant select, insert, update, delete on public.work_orders     to authenticated;
grant select, insert, update, delete on public.inventory_items to authenticated;
grant select, insert, update, delete on public.stock_movements to authenticated;
grant select                         on public.audit_log       to authenticated;
grant select on public.v_time_entries_summary, public.v_low_stock to authenticated;

-- Quitamos lo que Supabase concede por defecto y no queremos permitir nunca.
revoke insert, delete on public.companies, public.profiles from authenticated;
revoke delete         on public.time_entries, public.time_breaks from authenticated;
revoke insert, update, delete on public.audit_log from authenticated;


-- -----------------------------------------------------------------------------
-- 1. ACTIVAR RLS EN TODAS LAS TABLAS
-- -----------------------------------------------------------------------------
alter table public.companies       enable row level security;
alter table public.profiles        enable row level security;
alter table public.time_entries    enable row level security;
alter table public.time_breaks     enable row level security;
alter table public.work_orders     enable row level security;
alter table public.inventory_items enable row level security;
alter table public.stock_movements enable row level security;
alter table public.audit_log       enable row level security;


-- -----------------------------------------------------------------------------
-- 2. COMPANIES
-- -----------------------------------------------------------------------------
create policy "companies: miembros ven su empresa"
  on public.companies for select to authenticated
  using (id = (select private.current_company_id()));

create policy "companies: admin edita su marca"
  on public.companies for update to authenticated
  using      (id = (select private.current_company_id()) and (select private.is_admin()))
  with check (id = (select private.current_company_id()) and (select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 3. PROFILES
-- -----------------------------------------------------------------------------
-- El empleado NO ve a sus compañeros (protege hourly_rate). Si más adelante hace
-- falta un directorio, crear una vista con solo id + full_name.
create policy "profiles: ver el propio o todos si admin"
  on public.profiles for select to authenticated
  using (
    id = (select auth.uid())
    or (company_id = (select private.current_company_id()) and (select private.is_admin()))
  );

create policy "profiles: editar el propio o todos si admin"
  on public.profiles for update to authenticated
  using (
    id = (select auth.uid())
    or (company_id = (select private.current_company_id()) and (select private.is_admin()))
  )
  with check (company_id = (select private.current_company_id()));
  -- Qué columnas puede tocar cada rol lo controla el trigger profiles_guard.


-- -----------------------------------------------------------------------------
-- 4. TIME_ENTRIES (fichajes)
-- -----------------------------------------------------------------------------
create policy "time_entries: ver propios o todos si admin"
  on public.time_entries for select to authenticated
  using (
    company_id = (select private.current_company_id())
    and (user_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "time_entries: fichar (propio) o alta manual si admin"
  on public.time_entries for insert to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (user_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "time_entries: editar propios abiertos o todos si admin"
  on public.time_entries for update to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (user_id = (select auth.uid()) and status <> 'finished')
      or (select private.is_admin())
    )
  )
  with check (
    company_id = (select private.current_company_id())
    and (user_id = (select auth.uid()) or (select private.is_admin()))
  );
-- Sin política DELETE: los fichajes no se borran desde la app.


-- -----------------------------------------------------------------------------
-- 5. TIME_BREAKS (pausas)
-- -----------------------------------------------------------------------------
create policy "time_breaks: ver propias o todas si admin"
  on public.time_breaks for select to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or exists (select 1 from public.time_entries te
                 where te.id = time_entry_id and te.user_id = (select auth.uid()))
    )
  );

create policy "time_breaks: iniciar pausa en jornada propia abierta"
  on public.time_breaks for insert to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or exists (select 1 from public.time_entries te
                 where te.id = time_entry_id
                   and te.user_id = (select auth.uid())
                   and te.status <> 'finished')
    )
  );

create policy "time_breaks: cerrar pausa propia abierta o todas si admin"
  on public.time_breaks for update to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or (ended_at is null
          and exists (select 1 from public.time_entries te
                      where te.id = time_entry_id and te.user_id = (select auth.uid())))
    )
  )
  with check (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or exists (select 1 from public.time_entries te
                 where te.id = time_entry_id and te.user_id = (select auth.uid()))
    )
  );


-- -----------------------------------------------------------------------------
-- 6. WORK_ORDERS (partes de trabajo)
-- -----------------------------------------------------------------------------
create policy "work_orders: ver asignados o todos si admin"
  on public.work_orders for select to authenticated
  using (
    company_id = (select private.current_company_id())
    and (assigned_to = (select auth.uid()) or (select private.is_admin()))
  );

create policy "work_orders: crear (empleado solo para sí mismo)"
  on public.work_orders for insert to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (assigned_to = (select auth.uid()) or (select private.is_admin()))
  );

create policy "work_orders: editar asignados no cerrados o todos si admin"
  on public.work_orders for update to authenticated
  using (
    company_id = (select private.current_company_id())
    and (
      (assigned_to = (select auth.uid()) and status <> 'completed')
      or (select private.is_admin())
    )
  )
  with check (
    company_id = (select private.current_company_id())
    and (assigned_to = (select auth.uid()) or (select private.is_admin()))
  );

create policy "work_orders: solo admin borra"
  on public.work_orders for delete to authenticated
  using (company_id = (select private.current_company_id()) and (select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 7. INVENTORY_ITEMS
-- -----------------------------------------------------------------------------
create policy "inventory: toda la empresa consulta"
  on public.inventory_items for select to authenticated
  using (company_id = (select private.current_company_id()));

create policy "inventory: admin crea"
  on public.inventory_items for insert to authenticated
  with check (company_id = (select private.current_company_id()) and (select private.is_admin()));

create policy "inventory: admin edita"
  on public.inventory_items for update to authenticated
  using      (company_id = (select private.current_company_id()) and (select private.is_admin()))
  with check (company_id = (select private.current_company_id()) and (select private.is_admin()));

create policy "inventory: admin borra"
  on public.inventory_items for delete to authenticated
  using (company_id = (select private.current_company_id()) and (select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 8. STOCK_MOVEMENTS
-- -----------------------------------------------------------------------------
create policy "stock_movements: ver propios o todos si admin"
  on public.stock_movements for select to authenticated
  using (
    company_id = (select private.current_company_id())
    and (user_id = (select auth.uid()) or (select private.is_admin()))
  );

create policy "stock_movements: registrar consumo en parte propio abierto"
  on public.stock_movements for insert to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or (
        user_id = (select auth.uid())
        and quantity_used > 0
        and work_order_id is not null
        and exists (select 1 from public.work_orders wo
                    where wo.id = work_order_id
                      and wo.assigned_to = (select auth.uid())
                      and wo.status <> 'completed')
      )
    )
  );

create policy "stock_movements: admin edita"
  on public.stock_movements for update to authenticated
  using      (company_id = (select private.current_company_id()) and (select private.is_admin()))
  with check (company_id = (select private.current_company_id()) and (select private.is_admin()));

create policy "stock_movements: admin borra"
  on public.stock_movements for delete to authenticated
  using (company_id = (select private.current_company_id()) and (select private.is_admin()));


-- -----------------------------------------------------------------------------
-- 9. AUDIT_LOG (solo lectura admin; escriben los triggers)
-- -----------------------------------------------------------------------------
create policy "audit_log: admin consulta"
  on public.audit_log for select to authenticated
  using (company_id = (select private.current_company_id()) and (select private.is_admin()));


-- =============================================================================
-- 10. STORAGE
-- -----------------------------------------------------------------------------
--  Convención de rutas (la primera carpeta SIEMPRE es el company_id):
--    work-files : {company_id}/{work_order_id}/{archivo}   (privado: fotos, firmas)
--    branding   : {company_id}/{archivo}                   (público: logos)
--  Las fotos privadas se muestran con URLs firmadas (createSignedUrl).
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('work-files', 'work-files', false, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('branding',   'branding',   true,  2097152,  array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

-- work-files: admin → toda su empresa; empleado → carpetas de sus partes.
create policy "work-files: leer"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'work-files'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (
      (select private.is_admin())
      or exists (select 1 from public.work_orders wo
                 where wo.id::text = (storage.foldername(name))[2]
                   and wo.assigned_to = (select auth.uid()))
    )
  );

create policy "work-files: subir"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-files'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (
      (select private.is_admin())
      or exists (select 1 from public.work_orders wo
                 where wo.id::text = (storage.foldername(name))[2]
                   and wo.assigned_to = (select auth.uid())
                   and wo.status <> 'completed')
    )
  );

create policy "work-files: borrar (admin o autor con parte abierto)"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'work-files'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (
      (select private.is_admin())
      or (owner_id = (select auth.uid())::text
          and exists (select 1 from public.work_orders wo
                      where wo.id::text = (storage.foldername(name))[2]
                        and wo.assigned_to = (select auth.uid())
                        and wo.status <> 'completed'))
    )
  );

-- branding: lectura pública por URL; solo el admin sube/cambia/borra su logo.
-- (La política SELECT es necesaria para que funcione `upload(..., { upsert: true })`.)
create policy "branding: miembros listan su carpeta"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
  );

create policy "branding: admin sube"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (select private.is_admin())
  );

create policy "branding: admin actualiza"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (select private.is_admin())
  );

create policy "branding: admin borra"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'branding'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and (select private.is_admin())
  );
