# Life Planner

Panel de control personal: Hoy (agua, pasos, hábitos, lectura, Year in Pixels, Concentración), Agenda conectada a
Google Calendar, Salud (gimnasio + Garmin), Capital, Wishlist y Metas. React 19 + TypeScript + Tailwind 4 + Lucide.
Sin backend: todo lo que no es Google Calendar vive en `localStorage` (prefijo `lp:`), con copia JSON en Ajustes.

```bash
npm install
cp .env.example .env.local   # y pega tu ID de cliente de Google
npm run dev                  # http://localhost:5173
npm test                     # tests de la lógica (fechas, carriles de la agenda, ruleta)
```

## Conectar Google Calendar (≈10 min)

1. **Proyecto**: entra en <https://console.cloud.google.com/> → selector de proyectos → *Proyecto nuevo* → «life-planner».
2. **Activar la API**: *APIs y servicios → Biblioteca* → busca «Google Calendar API» → *Habilitar*.
3. **Pantalla de consentimiento** (*Google Auth Platform → Branding / Audiencia*):
   - Tipo de usuario **Externo**, nombre «Life Planner», tu correo como soporte y contacto.
   - En *Audiencia*, deja la app en **Prueba** y añade tu correo en **Usuarios de prueba** (si no, Google te bloquea).
   - En *Acceso a datos* añade el ámbito `https://www.googleapis.com/auth/calendar.events`.
4. **Credenciales**: *Clientes → Crear cliente* → tipo **Aplicación web**.
   - **Orígenes de JavaScript autorizados**: `http://localhost:5173` (y la URL donde lo publiques, p. ej. `https://tu-sitio.web.app`).
   - No hacen falta URI de redirección (se usa el popup de Google Identity Services).
   - Copia el **ID de cliente** (`…apps.googleusercontent.com`). El *client secret* **no** se usa ni debe ir al front.
5. **`.env.local`** en esta carpeta:
   ```
   VITE_GOOGLE_CLIENT_ID=123456789-xxxxxxxx.apps.googleusercontent.com
   ```
6. Reinicia `npm run dev`, abre **Agenda → Conectar Google Calendar**, elige tu cuenta y acepta. Verás «Google no ha
   verificado esta app»: es normal en modo prueba → *Continuar*.

Qué hace: lee la semana visible del calendario principal, crea/edita/borra eventos, los mueve arrastrando y cambia su
categoría usando el **color del evento** de Google (`colorId`), así se ve igual en el móvil.

Limitación conocida: sin backend, el token caduca a la hora y aparece «Reconectar Google» (un clic). Para sesión
permanente hay que pasar al flujo de código con *refresh token* en una función de servidor (ver ROADMAP).

## Estructura

```
src/
  App.tsx                 cabecera + vista activa + dock
  components/             SkyHeader (cielo por hora + clima), Dock, ui (Card, Ring, Bar, Modal…)
  views/                  Today (+ today/*), Agenda, Health, Money, Wishlist, Goals, Settings
  services/               calendar.ts (Google + local), weather.ts (Open-Meteo)
  lib/                    store (localStorage + copia), dates, agenda (carriles), wheel (ruleta), settings
  data/sample.ts          datos de EJEMPLO: se sustituyen desde la interfaz
```

## Publicar en la web (Firebase Hosting)

`.github/workflows/publicar-life-planner.yml` compila, pasa los tests y publica en **https://trazapp-lifeplanner.web.app**
cada vez que se sube un cambio de `life-planner/` a la rama `Pau-life-planner` (o a mano desde GitHub → Actions).
Un commit con `[skip ci]` en el mensaje no publica. Usa el mismo secreto que el workflow «Publicar» de Trazapp.

Importante al publicar:
- Añade `https://trazapp-lifeplanner.web.app` en Google Cloud → Clientes → tu cliente OAuth → **Orígenes de JavaScript autorizados**.
- Los datos viven en el navegador y cada dirección tiene los suyos: lo de `localhost` no aparece en la web. Pásalos con
  Ajustes → Exportar JSON y Importar JSON (o pegando el texto).

## Repaso semanal
Tarjeta en «Hoy» (abierta domingo y lunes). Las prioridades salen del evento de día completo «🧭 Plan de la semana» que crea cada domingo la tarea programada de Claude «Planificación semanal».

## Asistente (Gemini)

Botón ✦ de la barra superior. Responde sobre el panel (tareas, calendario, exámenes, entrenos, capital solo en
totales, proyectos, viajes, lectura y metas) y sobre los PDF de apuntes, citando archivo y página. Se le puede hablar
y puede leer las respuestas. Puede **proponer** tareas y eventos; no se crea nada hasta pulsar «Añadir», y no cambia
ni borra.

- **Resumen de hoy en voz alta:** tiempo, eventos que quedan, tareas de hoy y próximo examen. No usa la IA.
- **Examinarse:** eliges asignatura, temas y número de preguntas; nota por temas y repetición de falladas. Lo fallado
  vuelve a los 1, 3 y 7 días. Las preguntas las escribe Gemini desde los apuntes marcados (una llamada por examen; las
  carpetas «Diapositivas» no entran si la asignatura tiene otra cosa) o salen
  de un banco propio: un archivo `*.preguntas.json` (`{"preguntas":[{subject, topic, q, options, why}]}`, la primera
  opción es la correcta), importado a mano o desde la carpeta de Drive. El banco **no va en el repositorio**.

- Los PDF se importan en la pestaña «Apuntes» del asistente y se guardan **en ese dispositivo** (IndexedDB); no entran
  en la copia de seguridad ni se sincronizan. Deben tener texto seleccionable y, mejor, llamarse `AA - Tema 3.pdf`.
- A Gemini viajan la pregunta, las últimas respuestas, el resumen del panel y los fragmentos encontrados.
- Gratis en el plan Spark, con un límite diario de preguntas. No vincules una cuenta de facturación.

### Apuntes desde Drive (una sola vez)

1. En Google Cloud, en el proyecto del ID de cliente de `VITE_GOOGLE_CLIENT_ID`, activar la **Google Drive API**.
2. En la pestaña «Apuntes», pegar el enlace de la carpeta y pulsar «Sincronizar». Google pedirá permiso de **solo
   lectura**; como la app no está verificada, puede avisar (*Avanzado → Continuar*).

Importa PDF, Documentos y Presentaciones de Google (también de subcarpetas); PowerPoint y Word no. Cada dispositivo
sincroniza sus propios archivos.

### Activación (una sola vez, proyecto `trazapp-103`)

1. [Firebase → AI Logic](https://console.firebase.google.com/project/trazapp-103/ailogic): «Comenzar» y elegir
   **Gemini Developer API** (la gratuita).
2. [Google Cloud → reCAPTCHA](https://console.cloud.google.com/security/recaptcha?project=trazapp-103): crear una clave
   de tipo sitio web, por puntuación (sin casilla), con el dominio `trazapp-lifeplanner.web.app`.
3. [Firebase → App Check](https://console.firebase.google.com/project/trazapp-103/appcheck): en la app web, registrar el
   proveedor **reCAPTCHA Enterprise** con esa clave. No actives la obligatoriedad de Firestore.
4. Poner la clave de sitio (es pública) en `VITE_APPCHECK_KEY` en `.github/workflows/publicar-life-planner.yml`.

Si algún paso pide una tarjeta o facturación, parar.

## Reloj Garmin

Un programa en tu PC (`garmin/sync.py`, librería **no oficial** `garminconnect`) lee Garmin Connect y sube a tu
documento de Firestore los últimos 90 días: sueño, FC en reposo, VFC, Body Battery, estrés, pasos, calorías, VO₂ máx
y actividades. Se instala con doble clic en `garmin/instalar.bat` (Windows; instala Python si falta) y se lanza al
iniciar sesión, al desbloquear el PC y cada hora. Para sincronizar a mano: doble clic en `garmin/sincronizar.bat`. Para hacerlo en la nube, sin PC: doble clic una vez en `garmin/nube.bat`.

- En tu PC quedan, en `~/.life-planner-garmin/`, la clave de la app y la sesión de Garmin (no la contraseña). Nunca al
  repositorio.
- La clave da acceso a tu cuenta del Life Planner. Si se filtra, cambia la contraseña de Google (la invalida).
- Al no ser oficial, Garmin puede romperla: la app avisa y muestra la última sincronización. Registro: `sync.log`.
- Para quitarlo: borra la tarea «Life Planner - Garmin» del Programador de tareas y la carpeta.

Con esos datos la app además:

- **Entrenos automáticos:** las actividades del reloj aparecen en «Gimnasio y entreno» (marcadas «Reloj») y cuentan para
  la racha, los músculos y el repaso. Si ya apuntaste a mano una del mismo tipo ese día, no se duplica. Caminar no cuenta.
- **Semáforo del día** (en «Hoy»): sueño, VFC y pulso en reposo frente a tus 28 días anteriores. Orientativo.
- **Repaso semanal:** sueño, minutos de intensidad y pasos frente a la semana anterior.
