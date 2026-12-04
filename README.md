# A. Consultoria S A S — Sitio web

Sitio estático (HTML + CSS + JavaScript puro). Sin dependencias, sin compilación.
**Para verlo:** abre `index.html` con doble clic. Para publicarlo, sube la carpeta completa a cualquier hosting.

## Estructura

```
index.html              Página principal (hero, servicios, nosotros, proceso, FAQ, blog, contacto)
blog.html               Listado de artículos
herramientas.html       Pestaña de herramientas (conciliador: espacio reservado en #conciliador)
blog/*.html             Artículos individuales
css/
  tokens.css            Colores, tipografías, espaciados (paleta del logo) — cambia la marca aquí
  base.css              Reset, tipografía y utilidades
  layout.css            Header, hero, grillas, footer
  components.css        Botones, tarjetas, FAQ, formulario, blog
  animations.css        Todas las animaciones (+ soporte "reducir movimiento")
js/
  core.js               Sistema de módulos: AC.register / AC.start
  config.js             Ajustes editables (correo y endpoint del formulario)
  modules/nav.js        Menú móvil, sombra, barra de progreso, scrollspy
  modules/reveal.js     Animación de entrada al hacer scroll
  modules/counters.js   Números que cuentan al aparecer
  modules/contact-form.js  Validación y envío del formulario
  modules/year.js       Año automático del footer
  main.js               Arranque
assets/img/             Logo original, logo-mark.png (recorte del logo para el encabezado) y favicon
robots.txt, sitemap.xml SEO técnico
```

Los scripts son clásicos (no `type="module"`) a propósito: así el sitio funciona también al abrirlo directo desde el disco.

## Antes de publicar: qué debes editar

Todo lo marcado con `EDITAR` en el código. Lo esencial:

1. **Dominio**: `https://www.aconsultoria.co` es un marcador. Reemplázalo en `canonical`, `og:url`, `og:image` y JSON-LD de cada HTML, en `robots.txt` y en `sitemap.xml`.
2. **Datos de contacto**: correo, teléfono (+57 000 000 0000), dirección y horario son de ejemplo. Están en `index.html` (sección contacto, footer y JSON-LD), en el footer de `blog.html`/`blog/*.html` y en `js/config.js` (`toEmail`).
3. **Cifras de "Nosotros"** (24h, 6 áreas, etc.): son compromisos de ejemplo; ajústalas a la realidad de la firma.
4. **Textos de servicios, FAQ y artículos**: son borradores razonables, revísalos con el equipo contable antes de publicar. Los artículos son informativos y generales; verifica la normativa vigente.
5. **Imagen para redes (`og:image`)**: hoy usa el logo. Lo ideal es una imagen de 1200×630 px.

## Formulario de contacto

- Por defecto (`formEndpoint: ''` en `js/config.js`) abre el correo del visitante con el mensaje ya redactado. No requiere servidor.
- Para recibir mensajes sin depender del correo del visitante, crea un formulario en un servicio como Formspree o Getform y pega su URL en `formEndpoint`. Se enviará un POST con JSON.
- Incluye validación, campo anti-spam (honeypot) y casilla de autorización de datos personales.

## Cómo agregar un artículo al blog

1. Duplica `blog/persona-natural-o-sas.html` y cambia título, descripción, `canonical`, JSON-LD y contenido.
2. Agrega su tarjeta en `blog.html` (y en `index.html` si quieres destacarlo).
3. Añade la URL a `sitemap.xml`.

Nota: el encabezado y pie de página están repetidos en cada HTML. Si cambias el menú, actualiza todas las páginas.

## Cómo agregar un módulo JS

```js
// js/modules/mi-modulo.js
AC.register('mi-modulo', () => {
  // tu código; si falla, no afecta a los demás módulos
});
```

Luego incluye `<script src="js/modules/mi-modulo.js" defer></script>` antes de `js/main.js`.

## SEO incluido

Títulos y descripciones únicos, un solo `h1` por página, jerarquía de encabezados, `lang="es-CO"`, URLs canónicas, Open Graph, datos estructurados JSON-LD (`AccountingService`, `FAQPage`, `Article`), `sitemap.xml`, `robots.txt`, HTML semántico, imágenes SVG ligeras y diseño responsive.
Pendiente tras publicar: registrar el sitio en Google Search Console y crear la ficha de Google Business Profile.

## Accesibilidad y rendimiento

Enlace "saltar al contenido", foco visible, navegación por teclado, `aria-*` en menú y formulario, contraste alto, y animaciones desactivadas si el usuario activa "reducir movimiento". Sin imágenes pesadas ni librerías externas (solo Google Fonts).
