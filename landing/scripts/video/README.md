# Vídeo «Trazapp en 60 segundos»

Grabación real de las dos demos (no generada por IA), con rótulos: ~60 s, 1280×720, sin audio.

| Tramo | Contenido |
|---|---|
| Portada | «Webs rápidas y apps de gestión, por dentro, en 60 segundos» |
| **1 · Webs rápidas** (desde 250 €) | Web del taller en escritorio: la calculadora recalcula el precio al cambiar opciones · Mensaje real que llega por WhatsApp · La misma web recorrida en el móvil |
| **2 · Apps de gestión** (desde 490 € + 59 €/mes) | Trabajador: ficha, apunta material, consulta el almacén · Gerente: quién trabaja ahora, registro horario exportable, lista de reposición |
| Cierre | Las dos tarifas lado a lado + «Cuéntanos qué necesitas por WhatsApp» |

## Regenerarlo (si cambia alguna demo)

Desde la raíz del repo:

```bash
npm run build && npx vite preview --port 4173 &                                   # app de gestión
(cd demos/web-rapida-taller && npm run build && npx vite preview --port 4180 &)   # web rápida
W=/tmp/video-trazapp && mkdir -p $W
node landing/scripts/video/record.cjs $W      # graba las 4 escenas (Playwright)
python3 landing/scripts/video/cards.py $W     # portada, separadores, rótulos, WhatsApp, cierre
python3 landing/scripts/video/compose.py $W   # montaje con ffmpeg
# compresión final (~0,8 MB: las tres webs comparten la cuota diaria de Firebase)
ffmpeg -y -i $W/demo-trazapp.mp4 -an -vf fps=24 -c:v libx264 -preset veryslow -crf 35 -tune animation \
  -pix_fmt yuv420p -movflags +faststart landing/public/demo-trazapp.mp4
```

Necesita Playwright, Pillow y ffmpeg con libx264. Las tipografías (OFL) van incluidas en `fonts/`.
