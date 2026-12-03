# Landing de Trazapp

Página principal de la marca: dos líneas de servicio, acceso a las dos demos, vídeo, cómo trabajamos y cierre a WhatsApp.

## Lo único que tienes que editar

Todo está en constantes al inicio de `src/App.tsx`:

| Constante | Qué es |
|---|---|
| `DEMO_APP_URL` | URL de Firebase de la Demo #1 (app de gestión). Ahora apunta al Artifact privado: **cámbiala antes de publicar.** |
| `DEMO_WEB_URL` | URL de Firebase de la Demo #2 (web rápida del taller). Ídem. |
| `WHATSAPP_NUMBER` | Tu número, p. ej. `34600111222`. Vacío = WhatsApp abre el mensaje y se elige el chat. |
| `VIDEO_URL` | YouTube (cualquier formato de enlace) o un `.mp4` en `/public`. Vacío = portada con botón de play. |
| `REAL_PROJECTS` | Proyectos reales (Desperta Ferro…). Cada tarjeta aparece solo cuando tiene `url` y `description`. |

Las capturas de `src/assets/` son de las demos reales: regenéralas si cambias el diseño de las demos.

## Comandos

```bash
npm install
npm run dev
npm run build            # dist/
npm run deploy           # build + Firebase Hosting (requiere .firebaserc)
npm run build:artifact   # un único HTML en dist-artifact/
```

## Publicar las tres piezas en Firebase

Un proyecto de Firebase puede tener varios sitios:
- `trazapp.es`: esta landing (`landing/`).
- `demo-app.trazapp.es`: la app en modo demo (raíz del repo, sin `.env` de Supabase).
- `demo-web.trazapp.es`: la demo web (`demos/web-rapida-taller/`).

Crea los sitios con `firebase hosting:sites:create`, asígnalos con `firebase target:apply hosting <target> <sitio>` y conecta cada dominio en la consola de Firebase.
