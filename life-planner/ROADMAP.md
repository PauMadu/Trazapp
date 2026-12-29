# Roadmap

## Decidido el 22-12-2026 (retomar cuando Pau avise)

**Garmin (hecho).** Ver «Reloj Garmin» en el README.

**Tablet (Lenovo Tab M10 HD, TB-X306F, Android 10).** Restablecer, instalar como PWA, pantalla encendida y app fijada.
Modo noche (luna en la barra): pantalla con la hora tenue, alarma a las 8:30 si sigue activo, y al salir lee el resumen por voz. Pendiente: pantalla completa.
`soporte_prueba.stl` para comprobar el encaje); falta probarlo con la tablet real.
Alternativa en dos piezas: `hardware/soporte_aletas.stl` (inclinación 10°).

**Asistente (hecho).** Gemini gratis, plan Spark, voz del navegador. Alexa, más adelante. Posibles mejoras: compartir
los apuntes entre dispositivos (pide reglas de Firestore o Storage) y búsqueda por significado (embeddings).

## 2. Modo Tablet / Kiosko horizontal (en ~2 semanas)

Lo que ya está preparado:
- Interfaz *responsive*, objetivos táctiles ≥ 44 px y el arrastre de la agenda hecho con *pointer events*
  (funciona con dedo, no solo ratón).
- Tema oscuro para la noche y cielo dinámico que cambia solo con la hora.

Pendiente:
- [ ] Ruta `?kiosk=1`: oculta Ajustes, pantalla completa (`requestFullscreen`), sin dock o con dock auto-ocultable,
      y rejilla fija apaisada (reloj + agenda del día + agua + focus).
- [ ] `navigator.wakeLock.request('screen')` para que la pantalla no se apague; brillo bajo de noche (tema oscuro auto).
- [ ] PWA instalable (manifest + service worker) para abrirla a pantalla completa desde el escritorio de la tablet.
- [ ] Si la tablet es vieja: probar rendimiento (desactivar la animación de la nube/estrellas con un flag).
- [ ] Sincronizar datos entre PC y tablet: hoy cada dispositivo tiene su `localStorage`. Pasar a Firestore
      (o importar la copia JSON a mano como solución inmediata).

## 3. Otras ideas
- [ ] Refresh token de Google con backend (sesión que no caduca cada hora).
- [ ] Varios calendarios (no solo el principal) y redimensionar eventos arrastrando el borde.
- [x] Precios de cripto con CoinGecko (botón «Precios cripto» en Capital).
- [ ] Precio automático de los fondos indexados (hoy se actualiza el saldo a mano).

## Publicación
- Web: https://trazapp-lifeplanner.web.app (se actualiza con cada push a `Pau-life-planner` que toque `life-planner/`).
- Pendiente: añadir la URL de la web como origen autorizado en el cliente OAuth de Google para que la Agenda conecte allí.

## Pendiente de probar en el PC (series de fuerza)

1. GitHub Desktop, rama `Pau-life-planner`: Fetch origin y Pull origin.
2. Doble clic en `life-planner/garmin/instalar.bat` (actualiza el script y sincroniza).
3. Salud → Gimnasio y entreno: deben salir ejercicios, series y pesos de los entrenos de «Fuerza».
4. Comprobar en `~/.life-planner-garmin/sync.log` las líneas «Fuerza»: que repeticiones y kilos coinciden con Garmin Connect.
5. Si no coinciden o salen avisos de «formato desconocido», pasar esas líneas (sin claves ni contraseñas).
