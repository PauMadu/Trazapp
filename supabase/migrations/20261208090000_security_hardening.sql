-- =============================================================================
--  TRAZAPP · 05 · ENDURECIMIENTO DE SEGURIDAD (auditoría previa al lanzamiento)
-- -----------------------------------------------------------------------------
--  Probado con supabase/tests/security.test.mjs contra la pila local
--  (supabase/tests/run-local-stack.sh).
-- =============================================================================

begin;


-- 1. Alta de empleados ------------------------------------------------------------
-- GoTrue (auth.admin.createUser) inserta el usuario y DESPUÉS le pone el
-- app_metadata con un UPDATE: el trigger de INSERT nunca veía el company_id y el
-- empleado se quedaba sin perfil. Se escucha también ese UPDATE (raw_app_meta_data
-- solo lo puede escribir service_role; on conflict ⇒ no cambia perfiles existentes).
drop trigger if exists on_auth_user_app_metadata on auth.users;
create trigger on_auth_user_app_metadata
  after update of raw_app_meta_data on auth.users
  for each row when (new.raw_app_meta_data ->> 'company_id' is not null)
  execute function private.handle_new_user();


-- 2. Privilegios: cerrado por defecto ------------------------------------------------
-- Supabase concede ALL (incluido TRUNCATE, que ignora RLS) a anon/authenticated.
revoke truncate, references, trigger on all tables in schema public from anon, authenticated;
-- Tablas y funciones FUTURAS: anon sin nada; nadie ejecuta funciones sin un GRANT explícito.
alter default privileges for role postgres in schema public revoke all on tables from anon;
alter default privileges for role postgres in schema public revoke truncate, references, trigger on tables from authenticated;
alter default privileges for role postgres in schema public revoke execute on functions from public, anon, authenticated;


-- 3. Fechas del servidor --------------------------------------------------------------
-- created_at lo pone siempre el servidor (antes un usuario podía reescribirlo).
create or replace function private.keep_created_at()
returns trigger language plpgsql set search_path = '' as $$
begin
  if auth.uid() is null then
    return new;  -- sistema / service_role / seed
  end if;
  new.created_at := case when tg_op = 'INSERT' then now() else old.created_at end;
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['companies', 'profiles', 'time_entries', 'work_orders', 'inventory_items', 'stock_movements'] loop
    execute format('drop trigger if exists keep_created_at on public.%I', t);
    execute format('create trigger keep_created_at before insert or update on public.%I
                    for each row execute function private.keep_created_at()', t);
  end loop;
end $$;

-- updated_at también al insertar (antes solo en UPDATE).
do $$
declare t text;
begin
  foreach t in array array['time_entries', 'work_orders', 'inventory_items'] loop
    execute format('drop trigger if exists set_updated_at on public.%I', t);
    execute format('create trigger set_updated_at before insert or update on public.%I
                    for each row execute function private.set_updated_at()', t);
  end loop;
end $$;

revoke execute on function private.keep_created_at() from public, anon, authenticated;


-- 4. Límites de tamaño y formato (en la BD, no solo en el formulario) -------------------
alter table public.work_orders
  add constraint work_orders_description_len   check (char_length(description) <= 4000) not valid,
  add constraint work_orders_address_len       check (char_length(address) <= 300) not valid,
  add constraint work_orders_signed_by_len     check (char_length(signed_by) <= 120) not valid,
  add constraint work_orders_signature_url_len check (char_length(signature_url) <= 500) not valid,
  add constraint work_orders_photo_urls_max    check (cardinality(photo_urls) <= 30) not valid;

alter table public.inventory_items
  add constraint inventory_items_sku_len  check (char_length(sku) <= 60) not valid,
  add constraint inventory_items_unit_len check (char_length(unit) between 1 and 20) not valid;

alter table public.stock_movements
  add constraint stock_movements_notes_len check (char_length(notes) <= 500) not valid;

-- logo_url se pinta en <img src>: solo URLs http(s) y de tamaño razonable.
alter table public.companies
  add constraint companies_logo_url_fmt check (logo_url ~ '^https?://' and char_length(logo_url) <= 500) not valid;


-- 5. Partes de trabajo: el empleado solo toca lo que la app le deja tocar ---------------
create or replace function private.work_orders_guard()
returns trigger language plpgsql set search_path = '' as $$
declare
  v_uid    uuid    := auth.uid();
  v_system boolean := v_uid is null;
  v_admin  boolean := not v_system and private.is_admin();
  v_prefix text;
  v_path   text;
begin
  -- Fotos: rutas de Storage de ESTE parte (nunca URLs externas ni fotos de otro parte).
  if not v_system then
    v_prefix := new.company_id::text || '/' || new.id::text || '/';
    foreach v_path in array new.photo_urls loop
      if left(v_path, length(v_prefix)) <> v_prefix or substr(v_path, length(v_prefix) + 1) !~ '^[A-Za-z0-9._-]{1,100}$' then
        raise exception 'Ruta de foto no válida' using errcode = '22023';
      end if;
    end loop;
  end if;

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

  if v_system or v_admin then
    return new;
  end if;

  if tg_op = 'INSERT' then
    new.assigned_to   := v_uid;
    new.created_by    := v_uid;
    new.status        := 'pending';
    new.photo_urls    := '{}';
    new.signature_url := null;
    new.signed_by     := null;
    new.signed_at     := null;
    new.completed_at  := null;
    return new;
  end if;

  -- UPDATE por el empleado asignado: solo estado, notas, horas y añadir fotos.
  if (to_jsonb(new) - array['status', 'work_notes', 'hours_worked', 'photo_urls', 'completed_at', 'updated_at', 'created_at'])
     is distinct from
     (to_jsonb(old) - array['status', 'work_notes', 'hours_worked', 'photo_urls', 'completed_at', 'updated_at', 'created_at']) then
    raise exception 'Solo puedes cambiar el estado, tus notas, las horas y añadir fotos del parte'
      using errcode = '42501';
  end if;
  if not (old.photo_urls <@ new.photo_urls) then
    raise exception 'No puedes quitar fotos del parte' using errcode = '42501';
  end if;

  return new;
end $$;

commit;
