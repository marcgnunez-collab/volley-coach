# Paso 4b · Piloto de extracción de JavaScript

Base: árbol de Vite con el CSS del paso 4a aplicado (V20.7.39).

Se ha extraído el bloque inline `v962-cloud-efficient-runtime` de `index.html` al archivo
`inline-v962-cloud-efficient-runtime.js` (29 784 bytes), conservando el mismo `id` y la
posición original del `<script>`. Se carga como script clásico síncrono, sin `defer`,
`async` ni `type="module"`, para respetar la ejecución histórica. El service worker
lo incorpora a su precaché. No se modifican las operaciones de Supabase o IndexedDB.

Comprobaciones: `npm run test:foundation` (835/835), `npm run audit:assets` y
`node --test vc20740-inline-js-pilot.test.cjs` (1/1). La prueba nueva congela el
SHA-256 del código extraído y comprueba su ubicación y precarga.

## Subida exacta

Sobre la versión que YA tiene las seis hojas `inline-styles-01.css` a
`inline-styles-06.css`, colocar en la raíz:

- Sustituir `index.html` y `service-worker.js`.
- Añadir `inline-v962-cloud-efficient-runtime.js` y `vc20740-inline-js-pilot.test.cjs`.
- Añadir `scripts/extract-inline-js-pilot.mjs` dentro de `scripts/`.
- Añadir esta guía dentro de `docs/migracion/`.

No eliminar archivos. Este ZIP es incremental; no mezclar con una publicación Vite
compilada ni instalarlo sobre la versión anterior a la extracción CSS.

## Antes de continuar con el resto de los 72 scripts

Confirmar en la web: carga del inicio, partido, Punto y Deshacer, dos dispositivos,
recuperación, vídeo, Delay, Live y arranque sin conexión. El piloto no está aún
validado en los dispositivos reales del usuario; conservar la versión anterior para
revertir `index.html` y `service-worker.js` si aparece una regresión.
