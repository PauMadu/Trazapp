-- =============================================================================
--  TRAZAPP · 04 · CAMPOS PARA EL PANEL DE ADMINISTRACIÓN
-- -----------------------------------------------------------------------------
--  · companies.tax_id         CIF que aparece en el informe legal de jornada.
--  · companies.weekly_hours   Jornada ordinaria semanal (horas extra = exceso).
--  · profiles.email           Copia del email de Auth para mostrarlo en el panel.
--  · inventory_items.supplier / unit_cost  Lista de reposición por proveedor.
-- =============================================================================


-- 1. Empresa ----------------------------------------------------------------------
alter table public.companies
  add column if not exists tax_id text check (char_length(tax_id) <= 20),
  add column if not exists weekly_hours numeric(4,1) not null default 40
    check (weekly_hours > 0 and weekly_hours <= 60);

comment on column public.companies.weekly_hours is
  'Jornada ordinaria semanal pactada. Lo que exceda en una semana ISO se informa como horas extra.';


-- 2. Inventario ---------------------------------------------------------------------
alter table public.inventory_items
  add column if not exists supplier  text check (char_length(supplier) <= 120),
  add column if not exists unit_cost numeric(10,2) check (unit_cost >= 0);


-- 3. Email en perfiles (sincronizado desde auth.users) ----------------------------------
alter table public.profiles add column if not exists email text;

update public.profiles p
   set email = u.email
  from auth.users u
 where u.id = p.id and p.email is distinct from u.email;

-- Alta de perfil: ahora también guarda el email.
create or replace function private.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  v_company uuid := nullif(new.raw_app_meta_data ->> 'company_id', '')::uuid;
begin
  if v_company is null then
    return new;
  end if;

  insert into public.profiles (id, company_id, full_name, role, hourly_rate, email)
  values (
    new.id,
    v_company,
    coalesce(nullif(new.raw_app_meta_data ->> 'full_name', ''), split_part(new.email, '@', 1)),
    coalesce(nullif(new.raw_app_meta_data ->> 'role', '')::public.user_role, 'employee'),
    nullif(new.raw_app_meta_data ->> 'hourly_rate', '')::numeric,
    new.email
  )
  on conflict (id) do nothing;

  return new;
end $$;

-- Si el usuario cambia de email en Auth, se refleja en su perfil.
create or replace function private.sync_profile_email()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  update public.profiles set email = new.email where id = new.id;
  return new;
end $$;

drop trigger if exists on_auth_user_email_changed on auth.users;
create trigger on_auth_user_email_changed
  after update of email on auth.users
  for each row when (old.email is distinct from new.email)
  execute function private.sync_profile_email();

-- Guarda de perfiles: el empleado tampoco puede tocar su email (lo gestiona Auth).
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

  if new.email is distinct from old.email then
    raise exception 'El email se cambia desde la cuenta de acceso, no desde el perfil'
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

-- Las funciones nuevas/reemplazadas no deben ser invocables desde la API.
revoke execute on function private.sync_profile_email() from public, anon, authenticated;
