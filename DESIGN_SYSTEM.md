# DESIGN_SYSTEM.md · Trazapp

Reglas **obligatorias** para cualquier página o componente frontend de Trazapp y de sus clientes.
Inspiradas en las guías de *frontend design* de Anthropic y en las *Web Interface Guidelines* de Vercel.
Objetivo: que nada parezca una plantilla genérica hecha por IA.

> **Cómo se usa:** se lee entero antes de escribir una sola línea de interfaz. Si una petición choca con
> estas reglas, gana este documento, salvo que el usuario pida otra cosa de forma explícita para ese trabajo.
> Al entregar, se repasa la [lista de comprobación](#8-lista-de-comprobación-antes-de-entregar).

---

## 1. Reglas anti-plantilla (prohibido)

| Prohibido | Por qué | En su lugar |
|---|---|---|
| Degradados morados, azules o violeta→rosa (fondos, textos, botones) | Es la firma visual más reconocible del diseño genérico de IA | Colores planos de la paleta (§3); como mucho, un tono neutro sobre otro neutro |
| Tipografías por defecto: **Inter, Roboto, Arial, system-ui** como fuente visible | Hacen que todo se vea igual | Plus Jakarta Sans + DM Sans (§2). Las del sistema solo como *fallback* |
| Botones píldora genéricos (`rounded-full` en botones de texto) | Patrón por defecto de mil plantillas | Botones con `rounded-lg` (8 px). `rounded-full` solo en elementos circulares: avatares, botones de icono cuadrados, puntos de estado |
| Secciones simétricas de **3 tarjetas iguales con icono centrado** arriba y texto centrado | Repetitivo y sin jerarquía | Bento grid (§4.2), lista con números grandes, o una tarjeta destacada + secundarias |
| Todo centrado | Sin eje de lectura, difícil de escanear | Alineación a la izquierda con un borde común; centrar solo un cierre o CTA final |
| Sombras grandes y difusas (`shadow-2xl` en tarjetas) | Aspecto «flotante» genérico | Borde nítido `1px #E4E4E7`; sombra mínima (`shadow-sm`) solo en hover o elementos superpuestos |
| Emojis como iconos, eyebrows en MAYÚSCULAS con tracking ancho, «01 / 02 / 03» decorativos | Muletillas de plantilla | Iconos Lucide, etiquetas en tipo oración, números solo si aportan orden real |
| Palabras del titular coloreadas o en cursiva para «destacar» | Recurso gastado | El titular entero en un solo color; el énfasis va en el tamaño y el peso |
| Texto de relleno (*lorem ipsum*, «Tu texto aquí», testimonios inventados presentados como reales) | Resta credibilidad | Contenido realista y, si es de ejemplo, marcado como tal |

---

## 2. Tipografía con carácter

```html
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@600;700;800&family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap" rel="stylesheet" />
```

| Uso | Fuente | Peso | Tracking | Tamaño orientativo |
|---|---|---|---|---|
| H1 / hero | Plus Jakarta Sans | 800 | `tracking-tight` (−0,025em) | `clamp(2.25rem, 5vw, 3.75rem)`, `leading-[1.05]` |
| H2 de sección | Plus Jakarta Sans | 700 | `tracking-tight` | `clamp(1.75rem, 3.5vw, 2.5rem)`, `leading-tight` |
| H3 / títulos de tarjeta | Plus Jakarta Sans | 600–700 | `tracking-tight` | 1.125–1.5rem |
| Cifras destacadas (precios, KPIs) | Plus Jakarta Sans | 800 | `tracking-tight` + `tabular-nums` | según jerarquía |
| Texto, botones, formularios | DM Sans | 400 / 500 / 600 | normal | 16–18 px cuerpo; **nunca < 14 px**; inputs **16 px** (evita el zoom en iOS) |

- Máximo **4 tamaños** distintos por página. La jerarquía se marca con tamaño y peso, no con colores.
- Líneas de texto de 60–75 caracteres (`max-w-prose` o `max-w-[65ch]`).
- Etiquetas y botones en tipo oración («Pedir presupuesto»), no en MAYÚSCULAS.

---

## 3. Sistema de color (60-30-10)

| Rol | Proporción | Token | Valor |
|---|---|---|---|
| Fondo de página (cálido) | 60 % | `--color-canvas` | `#F9F8F6` |
| Superficies / tarjetas | 30 % | `--color-surface` | `#FFFFFF` con borde `1px solid #E4E4E7` (`--color-line`) |
| Texto principal | — | `--color-ink` | `#18181B` |
| Texto secundario | — | `--color-muted` | `#52525B` |
| **Acento primario** (CTA, enlaces, estados activos) | 10 % | `--color-primary` / hover `--color-primary-hover` | `#15803D` / `#166534` |
| Acento secundario (destacados, badges, iconos) | dentro del 10 % | `--color-accent` | `#D97706` |
| Texto en ámbar | — | `--color-accent-ink` | `#B45309` |

### Contrastes comprobados (WCAG 2.2)

| Combinación | Ratio | Uso permitido |
|---|---|---|
| `#18181B` sobre `#F9F8F6` / `#FFFFFF` | 16,7 / 17,7 | Todo |
| `#52525B` sobre `#F9F8F6` / `#FFFFFF` | 7,3 / 7,7 | Todo el texto secundario |
| Blanco sobre `#15803D` (hover `#166534`) | 5,0 (7,1) | Botones primarios ✔ |
| `#15803D` sobre blanco / `#F9F8F6` | 5,0 / 4,7 | Enlaces y texto ✔ |
| **`#D97706` sobre blanco** | **3,2** | ⚠ Solo fondos, iconos, bordes y texto grande (≥ 24 px, o ≥ 18,7 px en negrita). **Nunca texto pequeño** |
| `#18181B` sobre `#D97706` | 5,6 | Badges ámbar con texto oscuro ✔ |
| `#B45309` sobre blanco | 5,0 | Texto pequeño en ámbar ✔ |
| `#E4E4E7` sobre blanco | 1,3 | Solo bordes decorativos (no transmiten información) |

### Tokens para Tailwind CSS 4 (`src/index.css`)

```css
@import "tailwindcss";

@theme {
  --font-display: "Plus Jakarta Sans", ui-sans-serif, sans-serif;
  --font-sans: "DM Sans", ui-sans-serif, sans-serif;

  --color-canvas: #F9F8F6;
  --color-surface: #FFFFFF;
  --color-line: #E4E4E7;
  --color-ink: #18181B;
  --color-muted: #52525B;
  --color-primary: #15803D;
  --color-primary-hover: #166534;
  --color-accent: #D97706;
  --color-accent-ink: #B45309;
}

@layer base {
  body { @apply bg-canvas font-sans text-ink antialiased; overflow-x: clip; }
  h1, h2, h3 { @apply font-display tracking-tight; }
  :focus-visible { @apply outline-2 outline-offset-2 outline-primary; }
}
```

### Paleta de un cliente

Para la web o app de un cliente se cambian **los valores**, nunca la estructura:

- Se mantienen el 60-30-10, el fondo cálido claro, las tarjetas blancas con borde nítido y un solo acento dominante.
- El acento primario del cliente debe dar **≥ 4,5:1** con el texto de botón que lleve encima; si no, se oscurece hasta cumplirlo (en la app de gestión lo hace `buildPalette` en `src/lib/brand.ts`).
- Si su color es claro (amarillo, lima, celeste), los botones llevan texto oscuro `#18181B`.
- Botón de WhatsApp: usa el acento primario si es verde; si no, verde `#15803D` como excepción documentada.

---

## 4. Layout y jerarquía visual

### 4.1 Hero asimétrico 60/40 con dot-grid

- **60 % izquierda:** titular + subtítulo + CTA principal + secundario. **40 % derecha:** el «objeto» (captura real, calculadora, demo), nunca una ilustración genérica.
- En móvil se apila en este orden: titular → CTA → objeto (el CTA debe verse sin desplazar).
- Fondo con rejilla de puntos sutil al **3 %** de opacidad:

```tsx
<section className="relative overflow-hidden bg-canvas">
  <div
    aria-hidden
    className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgb(24_24_27/0.03)_1px,transparent_1px)] [background-size:22px_22px]"
  />
  <div className="relative mx-auto grid max-w-6xl grid-cols-1 gap-10 px-4 py-16 sm:px-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)] lg:py-24">
    <div>{/* 60 %: texto y CTA */}</div>
    <div>{/* 40 %: producto real */}</div>
  </div>
</section>
```

### 4.2 Bento grid para características

- Celdas de **tamaños distintos**: una grande (`col-span-2 row-span-2`) con la característica estrella y su captura, y el resto pequeñas.
- Texto alineado a la izquierda, icono arriba a la izquierda, sin centrar.
- Superficie blanca, borde `#E4E4E7`, `rounded-2xl`, padding 24–32 px.

```tsx
<div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:auto-rows-[minmax(180px,auto)]">
  <article className="rounded-2xl border border-line bg-surface p-6 sm:col-span-2 lg:row-span-2">…</article>
  <article className="rounded-2xl border border-line bg-surface p-6">…</article>
  <article className="rounded-2xl border border-line bg-surface p-6">…</article>
  <article className="rounded-2xl border border-line bg-surface p-6 sm:col-span-2">…</article>
</div>
```

### 4.3 Micro-interacciones

- Tarjetas y botones clicables: `transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm` (y `active:translate-y-0`).
- Una sola animación con intención por página (p. ej., un precio que se actualiza). Nada de animaciones al hacer scroll en cada bloque.
- Siempre con `motion-reduce:transition-none motion-reduce:hover:translate-y-0`.

### 4.4 Componentes base

```tsx
// Botón primario: rounded-lg, nunca píldora
<button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-primary px-5 font-semibold text-white transition-all duration-200 hover:-translate-y-0.5 hover:bg-primary-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary motion-reduce:transition-none">

// Botón secundario
<button className="inline-flex min-h-11 items-center justify-center gap-2 rounded-lg border border-line bg-surface px-5 font-semibold text-ink transition-all duration-200 hover:-translate-y-0.5 hover:border-ink/30">

// Tarjeta
<article className="rounded-2xl border border-line bg-surface p-6 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-sm">
```

### 4.5 Ritmo

- Contenedor máximo `max-w-6xl` (1152 px); márgenes laterales ≥ 16 px (`px-4 sm:px-6`).
- Secciones `py-16 lg:py-24`. Alternar el fondo `canvas` con bandas `surface` para separar, no con colores fuertes.
- Cada sección con una forma distinta. Dos secciones seguidas no pueden tener el mismo esquema de rejilla.

---

## 5. Estándares web y móvil (Vercel Web Interface Guidelines)

**Mobile-first**
- Se diseña primero a **360 px** y se amplía con `sm:` / `md:` / `lg:`. Se prueba a 360, 390, 768 y 1280 px.
- **Sin desbordamiento horizontal**: `overflow-x: clip` en `body`, `min-w-0` en hijos de grid/flex con texto, tablas dentro de `overflow-x-auto`, rejillas con `grid-cols-1` explícito en móvil.

**Interacción**
- Áreas táctiles ≥ **44 × 44 px** en móvil (`min-h-11 min-w-11`), con ≥ 8 px entre objetivos.
- `focus-visible` claro en **todo** elemento interactivo; nunca `outline: none` sin sustituto.
- Enlaces que navegan = `<a href>`; acciones = `<button>`. Enlaces externos con `rel="noopener noreferrer"`.
- Estados de carga, vacío y error diseñados; botones deshabilitados mientras se envía, para evitar el doble envío.

**Formularios**
- `<label>` asociado a cada campo (visible o `sr-only`), `autocomplete` correcto, `inputmode` en numéricos, inputs de 16 px.
- Validación al enviar o al salir del campo, con el mensaje junto al campo, nunca solo con color.

**Accesibilidad y contenido**
- Contraste **≥ 4,5:1** en texto normal y ≥ 3:1 en texto grande e iconos informativos (ver §3).
- `lang="es"`, un solo `<h1>`, encabezados en orden, `alt` descriptivo (o `alt=""` si es decorativa).
- Respetar `prefers-reduced-motion`.
- Números con `tabular-nums` en tablas y precios; formato español (`1.234,50 €`, `14:30`).

**Rendimiento**
- Imágenes en WebP/AVIF con `width`/`height` o `aspect-ratio` (sin saltos de layout) y `loading="lazy"` por debajo del pliegue.
- Fuentes con `display=swap` y `preconnect`; solo los pesos que se usan.
- Ilustraciones en SVG propio antes que imágenes pesadas; sin dependencias de UI innecesarias.

---

## 6. Iconografía e imágenes

- **Lucide** (`lucide-react`), trazo 2, tamaño 20–24 px, en `ink`, `muted` o un acento. Nunca emojis.
- Capturas **reales** del producto en lugar de ilustraciones de stock o maquetas inventadas.
- Sin fotos de personas reconocibles sin su permiso explícito para uso comercial.

## 7. Tono de los textos

- Español claro y directo, de tú, sin jerga técnica ni frases hechas («soluciones innovadoras», «llevamos tu negocio al siguiente nivel»).
- Titulares que dicen un beneficio concreto; botones que dicen la acción («Pedir presupuesto», no «Enviar»).
- Precios y plazos explícitos cuando se conocen.

---

## 8. Lista de comprobación antes de entregar

- [ ] Ningún degradado morado/azul, ninguna Inter/Roboto visible, ningún botón píldora de texto.
- [ ] Ninguna fila simétrica de 3 tarjetas con icono centrado; hay al menos un layout asimétrico.
- [ ] Titulares en Plus Jakarta Sans 700–800 `tracking-tight`; texto en DM Sans.
- [ ] Paleta 60-30-10 con los tokens de §3; el ámbar nunca en texto pequeño.
- [ ] Hero 60/40 con dot-grid al 3 % (en páginas con hero).
- [ ] Micro-interacción `hover:-translate-y-0.5` en tarjetas y botones, con `motion-reduce`.
- [ ] Sin scroll horizontal a 360, 390, 768 y 1280 px.
- [ ] Objetivos táctiles ≥ 44 px y `focus-visible` visible en todo lo interactivo.
- [ ] Contrastes ≥ 4,5:1 en texto; ≥ 3:1 en iconos y texto grande.
- [ ] Sin errores en consola; imágenes optimizadas con dimensiones.

---

## 9. Estado de lo ya construido

| Pieza | Estado |
|---|---|
| `landing/` | ✔ **Variante aprobada por el usuario (diciembre 2026)**: fondo liso `#F7F8F7` **sin cuadrícula ni dot-grid** (sustituye a §4.1 en la landing), tarjetas `#FFFFFF` con borde `#E5E7EB` y sombra en capas, tinta `#111827`, texto secundario `#4B5563`, esmeralda `#047857` (botones, enlaces, acentos), secciones de alto contraste en verde bosque `#07241B` con texto blanco, blanco al 70–80 % y menta `#34D399` (el `#047857` sobre `#07241B` solo da 3:1: prohibido como texto ahí), ámbar `#D97706` puntual. Framer Motion (`LazyMotion` + `MotionConfig reducedMotion="user"`, curva `[0.22,1,0.36,1]`, `viewport {once:true, amount:0.2}`; los valores ligados al scroll se anulan con `useReducedMotion()`). Navbar que pasa a píldora flotante tras 30 px (el contenedor es píldora; sus botones siguen `rounded-lg`), botón flotante de WhatsApp `rounded-xl` solo en móvil. Componentes en `landing/src/components/`, textos y enlaces en `landing/src/config.ts`. **Hero con móvil 3D (aprobado, diciembre 2026):** única animación ligada al scroll del hero; un móvil genérico (sin marca) hecho con three.js muestra capturas **reales** de la app y cambia de pose y de pantalla en cada paso del recorrido (`PhoneStage.tsx`, `lib/phoneScene.ts`). Se carga después de pintar la página; antes se ve un póster renderizado del propio móvil (`scripts/posters.cjs`), y con movimiento reducido o sin WebGL solo se ven los pósters. **No sustituir por la paleta base** |
| `demos/web-rapida-taller/` | ✔ Adaptada con **paleta de cliente** (amarillo del taller con texto oscuro, §3): hero 60/40, servicios y reseñas en bento, sin píldoras ni bandas oscuras |
| App de gestión (`src/`) | ✔ Adaptada: tipografías, fondo cálido, neutros zinc (la escala `slate` se remapea en `src/index.css`), mínimo 14 px, sin botones píldora. El color de marca blanca sigue siendo dinámico |
| Vídeo (`landing/scripts/video/`) | ✔ Regrabado con las demos nuevas; rótulos con las tipografías del sistema (incluidas en `fonts/`, licencia OFL) |

Excepciones aceptadas: las insignias de estado (p. ej. «En curso», «Hoy») mantienen forma redondeada porque no son botones (§1).
