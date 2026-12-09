# Demo #2 · Web Rápida con minifuncionalidad (Trazapp)

Web de negocio local para enseñar a clientes que solo quieren una página web:
**«Neumáticos Garbí»**, un taller ficticio de Castelló. Producto «Web rápida», desde 250 € pago único.

- **Secciones:** portada, servicios con precios «desde», por qué elegirnos, reseñas, ubicación y horario.
- **Horario en vivo:** se calcula «abierto ahora / abre a las…» en hora de Madrid.
- **Minifuncionalidad:** calculadora de presupuesto. Desglose con IVA, día y franja preferidos, y botón que abre WhatsApp con el mensaje ya escrito. Sin servidor ni base de datos.
- **Rendimiento:** ~82 KB comprimidos, sin imágenes externas (ilustraciones SVG propias).
- **SEO local:** meta description, Open Graph y ficha `AutoRepair` de schema.org.

## Adaptarla a un cliente

1. `src/config.ts`: nombre, dirección, teléfono, **WhatsApp**, horario, valoración. Pon `TRAZAPP.show = false` para quitar la barra de demo.
2. `src/pricing.ts`: servicios, opciones y precios. El «desde» y el total se calculan solos.
3. `index.html`: título, descripción y ficha de schema.org.
4. Colores y tipografías en `src/index.css` (`@theme`).

## Comandos

```bash
npm install
npm run dev              # desarrollo
npm run build            # producción en dist/
npm run deploy           # build + Firebase Hosting (requiere .firebaserc con el target «taller»: firebase target:apply hosting taller <sitio>)
npm run build:artifact   # un único HTML en dist-artifact/ (para enviar o previsualizar)
```
