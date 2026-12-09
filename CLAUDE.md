# Instrucciones del proyecto Trazapp

## Diseño (obligatorio)

Antes de crear o modificar **cualquier** componente, página o estilo frontend (React, Tailwind, HTML, CSS),
lee [`DESIGN_SYSTEM.md`](./DESIGN_SYSTEM.md) y aplícalo estrictamente. Repasa su lista de comprobación (§8)
antes de dar el trabajo por terminado. Si una petición choca con esas reglas, avisa del conflicto en lugar de
ignorarlo en silencio.

## Repositorio

- Se trabaja siempre sobre la rama `main` (no crear ramas nuevas salvo petición expresa).
- Proyectos: app de gestión en la raíz (`src/`, `supabase/`), demo web en `demos/web-rapida-taller/`,
  landing en `landing/`. Cada uno tiene su `package.json`.
- Idioma de la interfaz, los commits y la documentación: español.

## Publicación (Firebase Hosting, proyecto `trazapp-103`)

- Tras un cambio importante en la landing o en las demos, **pregunta a Pau si se publica**. Nunca publiques sin su «sí».
- Con su confirmación, lanza el workflow «Publicar» (`.github/workflows/publicar.yml`) con
  `gh api -X POST repos/PauMadu/Trazapp/actions/workflows/publicar.yml/dispatches -f ref=main -f inputs[sitio]=<landing|demo-app|demo-taller|todo>`,
  sigue la ejecución y confirma el resultado con la URL.
- Sitios: landing → `trazapp-landing.web.app`, app demo → `trazapp-103.web.app`, demo del taller → `trazapp-taller.web.app`.
