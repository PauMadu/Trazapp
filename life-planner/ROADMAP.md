# Roadmap

## Decidido el 22-12-2026 (retomar cuando Pau avise)

**Garmin (cuando tenga el reloj).** Script en el PC con la librería no oficial `garminconnect`, lanzado por el
Programador de tareas de Windows «al iniciar sesión»: recupera los días que falten y los sube a Firestore.
Primera vez: inicio de sesión a mano (puede pedir MFA) y token guardado en el PC, nunca en el repositorio.
Si falla, que la app muestre un aviso y la fecha de «Última sincronización». Faltan en el esquema: HRV, calorías y
pulso actual. Descartado por ahora: mini-app Connect IQ (datos cada 5 min) y Health Connect (una web no lo lee).

**Tablet (Lenovo de ~11", al recibirla).** Restablecer de fábrica, instalar como PWA, pantalla encendida y app fijada.
Añadir Wake Lock y modo panel. Pedir a Pau medidas exactas y posición del USB-C antes de rediseñar el soporte:
`hardware/soporte_tablet.scad` es un borrador que tapa el puerto y no tiene cavidad para la tuerca M4.
El soporte debe ser minimalista, ocupar poco, sujetar en vertical y horizontal y dejar cargar.

**Asistente (hecho).** Gemini gratis, plan Spark, voz del navegador. Alexa, más adelante. Posibles mejoras: compartir
los apuntes entre dispositivos (pide reglas de Firestore o Storage) y búsqueda por significado (embeddings).

## 1. Garmin Forerunner 165 (cuando llegue el reloj, ~1 semana)

Hoy `src/services/garmin.ts` devuelve datos simulados con la interfaz `GarminAdapter.fetchToday(): GarminData`.
La vista Salud ya pinta sueño, pulso en reposo, Body Battery, estrés, pasos y actividades a partir de esa interfaz;
conectar el reloj = implementar otro adaptador y cambiar la última línea del archivo.

Opciones, de más a menos recomendable para un uso personal:
- [ ] **Garmin Connect + librería no oficial `garminconnect` (Python)** en una función programada (Cloud Function /
      GitHub Action cada hora) que escriba un JSON (Firestore o un bucket). El front solo lee ese JSON. Pros: datos
      completos (sueño, HRV, Body Battery). Contras: no oficial, puede romperse.
- [ ] **Health Connect (Android)**: la app Garmin Connect sincroniza con Health Connect; útil si la tablet es Android.
- [ ] **Garmin Health API oficial**: requiere alta como empresa en el programa de desarrolladores. Descartado salvo
      que salga un proyecto con el UJI Robotics Team.
- [ ] **Al enlazarlo, borrar los datos falsos**: eliminar `mockGarmin` y el generador con semilla de `src/services/garmin.ts`, y quitar el aviso «Datos simulados» de la vista Salud.
- [ ] Sustituir el contador manual de pasos de «Hoy» por los pasos del reloj cuando haya datos reales.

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
