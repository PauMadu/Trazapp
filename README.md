# Trazapp

Fichaje (registro de jornada), partes de trabajo y control de material para pymes
(talleres, reformas, mantenimiento). PWA mobile-first, multi-empresa y en marca blanca.

**Stack:** React 19 · Vite · TypeScript · Tailwind CSS 4 · Lucide · Supabase (Postgres UE + Auth + Storage) · Firebase Hosting

## Arranque rápido

```bash
npm install
npm run dev          # sin .env → MODO DEMO
npm run dev:demo     # fuerza la demo aunque exista .env
npm run build        # comprobación de tipos + build de producción en dist/
```

## Modo demo vs producción

`src/services/dataService.ts` decide al arrancar:

| Situación | Servicio |
|---|---|
| Faltan `VITE_SUPABASE_URL` o `VITE_SUPABASE_ANON_KEY` | `DemoService`: datos en memoria, se reinicia al recargar |
| Ambas definidas | `SupabaseService`: se descarga bajo demanda |
| Cualquier despliegue + `?demo` en la URL | `DemoService` |

En demo aparece un **botón flotante** que alterna con un toque entre Gerente y Trabajador:
- **Vista trabajador:** «⇄ Gerente», arriba a la derecha.
- **Vista gerente:** «⇄ Ver como trabajador», abajo a la derecha. El botón ⚙ permite:
  - elegir un trabajador concreto;
  - cambiar el nombre, el color y el logo delante del cliente;
  - reiniciar los datos.

## Estructura

```
src/
├── main.tsx                  arranque + service worker (PWA)
├── App.tsx                   enrutado por rol: login · app de operario · panel de gerente
├── index.css                 Tailwind + variables de marca blanca
├── types/
│   └── database.ts           esquema de Postgres (Database) + tipos de dominio derivados
├── context/
│   ├── AppContext.tsx        sesión, servicio de datos y marca blanca
│   └── AdminContext.tsx      datos compartidos del panel (equipo)
├── services/
│   ├── dataService.ts        contrato DataService + detección demo/Supabase
│   ├── supabase/             SupabaseService (cliente tipado con Database)
│   ├── demo/                 DemoService + datos y fotos de ejemplo
│   └── export/               CSV, PDF, informe de jornada, lista de reposición
├── components/
│   ├── common/               UI base móvil (botones XL, sheets) y toasts
│   ├── layout/               cabecera de marca y navegación inferior
│   ├── demo/                 DemoSwitcher (botón flotante)
│   ├── employee/             piezas de la app del operario
│   └── admin/                kit de UI del panel, detalle y formulario de partes
├── pages/
│   ├── LoginPage.tsx
│   ├── employee/             EmployeeLayout · Fichar · Mis Partes · Detalle · Material
│   └── admin/                AdminLayout · Resumen · Control horario · Partes · Inventario · Ajustes
└── lib/                      utilidades puras: fechas, marca, GPS, imágenes, cálculo de jornada…
supabase/
├── migrations/               esquema, RLS y triggers (en orden)
├── functions/create-employee alta de usuarios con service_role (Edge Function)
└── seed.sql                  empresa demo «Reformas Castellón S.L.»
```

## Supabase

Ejecuta en el SQL Editor, en orden:

1. `supabase/migrations/20261129100000_schema.sql`
2. `supabase/migrations/20261129100100_rls_policies.sql`
3. `supabase/migrations/20261130090000_work_orders_notes.sql`
4. `supabase/migrations/20261201090000_admin_panel.sql`
5. `supabase/migrations/20261208090000_security_hardening.sql`
6. `supabase/migrations/20261209090000_security_followups.sql`
7. `supabase/seed.sql`: solo en proyectos de demo, **nunca en producción**. Usuarios `*@reformascastellon.test`, contraseña `Demo1234!`.

Después:

```bash
supabase functions deploy create-employee
```

Desactiva el registro público en Authentication → Sign In / Providers → *Allow new users to sign up*.

### Tests de seguridad (RLS, Storage, manipulación de campos)

En GitHub se ejecutan solos en cada cambio (workflow «Comprobaciones», `.github/workflows/ci.yml`), junto con la compilación de las tres webs y `npm audit`. Para lanzarlos en local:

Levantan Postgres, Auth, Storage y PostgREST en Docker en local (no tocan tu proyecto real), aplican las migraciones y el seed, y prueban lectura y escritura de cada tabla sin sesión, con un intruso, con otra empresa, con un trabajador y con el gerente:

```bash
bash supabase/tests/run-local-stack.sh
node --test supabase/tests/security.test.mjs
node --test tests/*.test.mjs        # export CSV sin fórmulas
bash supabase/tests/run-local-stack.sh down
```

## Despliegue en Firebase Hosting

```bash
cp .env.example .env                    # rellena las claves de Supabase del cliente
cp .firebaserc.example .firebaserc      # pon el ID de tu proyecto de Firebase
npx firebase-tools login                # solo la primera vez
npm run deploy                          # build + firebase deploy --only hosting
```

`firebase.json` sirve la SPA reescribiendo todas las rutas a `/index.html`:
- **Caché:** los assets con hash se cachean un año; `index.html`, `sw.js` y el manifest no se cachean, así cada despliegue llega al momento.
- **Seguridad:** HSTS, `nosniff`, `X-Frame-Options`, `Referrer-Policy`, una CSP sin `unsafe-inline` y `Permissions-Policy` que solo permite el GPS a la propia app (las fotos usan el selector nativo, no `getUserMedia`). Las fuentes se sirven desde el propio hosting (sin Google Fonts).

**Un cliente nuevo:** crea un `.env.<cliente>` con sus claves y su `VITE_APP_NAME`, y compila con:

```bash
npx vite build --mode <cliente>
```

Despliega en su propio sitio de Firebase: un proyecto puede tener varios sitios con `firebase target:apply hosting`.
