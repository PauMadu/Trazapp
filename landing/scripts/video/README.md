# Vídeo «Trazapp en 60 segundos»

Grabación real de la demo de la app (no generada por IA), con portada, rótulos y cierre.

| Tramo | Duración | Contenido |
|---|---|---|
| Portada | 3,5 s | «Una app de gestión por dentro, en 60 segundos» |
| Trabajador (móvil) | ~25 s | 1 · Ficha y pausa · 2 · Abre su parte y escribe notas · 3 · Apunta material (el stock baja solo) · 4 · Consulta el almacén con alertas |
| Gerente (escritorio) | ~21 s | Quién trabaja ahora · Registro horario exportable · Partes con fotos y material · Lista de reposición por proveedor |
| Cierre | 5 s | «Con tu logo, tus colores y tu forma de trabajar» · precio · WhatsApp |

## Regenerarlo (p. ej. si cambia el diseño de la demo)

Desde la raíz del repo, con la app servida en el puerto 4173 (`npm run build && npx vite preview --port 4173`):

```bash
W=/tmp/video-trazapp && mkdir -p $W
node landing/scripts/video/record.cjs $W        # graba móvil y escritorio (Playwright)
python3 landing/scripts/video/cards.py $W       # portada, rótulos, marco y cierre (Pillow + Inter)
python3 landing/scripts/video/compose.py $W     # montaje con ffmpeg
cp $W/demo-trazapp.mp4 landing/public/
```
