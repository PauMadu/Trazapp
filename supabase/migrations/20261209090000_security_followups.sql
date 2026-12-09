-- =============================================================================
--  Trazapp · Pendientes de seguridad (antes del primer cliente)
--  1. Coste y proveedor del material: solo el gerente.
--  2. Tope de cantidad en los consumos de material de los trabajadores.
--  3. Máximo de archivos por parte en Storage (fotos subidas y no asociadas).
--  Atómica: si algo falla no se aplica nada.
-- =============================================================================
begin;

-- 1. Los permisos de columna valen para todos los usuarios de la API: cualquiera
--    lee las columnas normales; coste y proveedor solo por la vista del gerente.
revoke select on public.inventory_items from anon, authenticated;
grant select (id, company_id, name, sku, quantity, min_stock_alert, unit, created_at, updated_at)
  on public.inventory_items to authenticated;

-- La vista se ejecuta con los permisos de su dueño, así que filtra ella misma.
-- El «Security Advisor» de Supabase la marcará como «security definer view»: es a
-- propósito. NO la pases a security_invoker: el gerente dejaría de ver los costes.
create view public.inventory_costs with (security_barrier = true) as
  select id, supplier, unit_cost
  from public.inventory_items
  where company_id = (select private.current_company_id())
    and (select private.is_admin());
revoke all on public.inventory_costs from public, anon, authenticated;
grant select on public.inventory_costs to authenticated;

-- 2. Consumo de un trabajador: positivo y como mucho 1000 unidades por apunte.
--    (El gerente sigue sin límite: hace entradas y correcciones.)
drop policy "stock_movements: registrar consumo en parte propio abierto" on public.stock_movements;
create policy "stock_movements: registrar consumo en parte propio abierto"
  on public.stock_movements for insert to authenticated
  with check (
    company_id = (select private.current_company_id())
    and (
      (select private.is_admin())
      or (
        user_id = (select auth.uid())
        and quantity_used > 0
        and quantity_used <= 1000
        and work_order_id is not null
        and exists (select 1 from public.work_orders wo
                    where wo.id = work_order_id
                      and wo.assigned_to = (select auth.uid())
                      and wo.status <> 'completed')
      )
    )
  );

-- 3. Como mucho 40 archivos por parte (el parte admite 30 fotos; margen para
--    reintentos). Cuenta todos los archivos de la carpeta, también los ajenos.
create function private.order_file_count(p_company text, p_order text)
returns integer language sql stable security definer set search_path = '' as $$
  select count(*)::integer from storage.objects
  where bucket_id = 'work-files' and name like p_company || '/' || p_order || '/%';
$$;
revoke execute on function private.order_file_count(text, text) from public, anon;
grant execute on function private.order_file_count(text, text) to authenticated;

drop policy "work-files: subir" on storage.objects;
create policy "work-files: subir"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'work-files'
    and (storage.foldername(name))[1] = (select private.current_company_id())::text
    and private.order_file_count((storage.foldername(name))[1], (storage.foldername(name))[2]) < 40
    and (
      (select private.is_admin())
      or exists (select 1 from public.work_orders wo
                 where wo.id::text = (storage.foldername(name))[2]
                   and wo.assigned_to = (select auth.uid())
                   and wo.status <> 'completed')
    )
  );

commit;
