# Trazapp

Fichaje (registro de jornada), partes de trabajo y control de material para pymes
(talleres, reformas, mantenimiento). PWA mobile-first, multi-empresa y en marca blanca.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS 4 · Lucide · Supabase (Postgres UE + Auth + Storage) · Firebase Hosting

## Arranque rápido

```bash
npm install
npm run dev        # sin .env → MODO DEMO con datos en memoria
```

Para ver la demo en el móvil, abre la URL de red que muestra Vite (misma wifi).
El GPS solo funciona con HTTPS o en `localhost`. Despliega la demo para enseñarla en la calle.

## Modo demo vs producción

`src/services/dataService.ts` elige la implementación al arrancar:

| Situación | Servicio |
|---|---|
| Sin `VITE_SUPABASE_URL` / `VITE_SUPABASE_ANON_KEY` | `DemoService` (memoria, se reinicia al recargar) |
| Con credenciales | `SupabaseService` (se carga bajo demanda) |
| Cualquier despliegue + `?demo` en la URL | `DemoService` |

En demo, el botón de demo (esquina superior derecha en la app del operario, pie de la barra lateral en el panel) permite:
- cambiar entre Gerente y cada trabajador;
- cambiar el nombre, el color y el logo de la empresa en directo;
- reiniciar los datos.

## Supabase

Ejecuta en el SQL Editor, en orden:

1. `supabase/migrations/20261129100000_schema.sql`
2. `supabase/migrations/20261129100100_rls_policies.sql`
3. `supabase/migrations/20261130090000_work_orders_notes.sql`
4. `supabase/migrations/20261201090000_admin_panel.sql`
5. `supabase/seed.sql` (solo proyectos de demo; usuarios `*@reformascastellon.test` / `Demo1234!`)

Después crea un `.env` a partir de `.env.example` con la URL y la clave pública (anon).

### Alta de empleados (Edge Function)

Crear usuarios de Auth requiere `service_role`, que nunca debe llegar al navegador.
El panel llama a la función `create-employee`, que comprueba que quien llama es gerente
y crea el usuario siempre en **su** empresa:

```bash
supabase functions deploy create-employee
```

Desactiva además el registro público: Authentication → Sign In / Providers → *Allow new users to sign up*.

## Roles

- **Empleado** → app móvil: Fichar, Mis Partes, Material.
- **Gerente** → panel de gestión (se descarga solo para admins):
  - Resumen en vivo.
  - Control horario con informe legal en CSV/PDF.
  - Partes de trabajo en Kanban o tabla.
  - Inventario con lista de reposición por proveedor.
  - Ajustes: marca blanca y equipo.

## Estructura

```
src/
  services/      types.ts (contrato DataService) · supabaseService.ts · demo/ · dataService.ts (selector)
  context/       sesión + marca blanca
  components/    cabecera, navegación inferior, toasts, sheets, botón demo
  features/      clock/ (Fichar) · orders/ (Mis Partes) · inventory/ (Material) · auth/
                 admin/ dashboard · timesheet · orders · inventory · settings
  lib/           tipos, fechas, color de marca, GPS, fotos, cálculo de jornada, export CSV/PDF
supabase/
  migrations/    esquema, RLS, triggers
  functions/     create-employee (alta de usuarios con service_role)
```
