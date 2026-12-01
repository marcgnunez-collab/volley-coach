# V20.7.39 · Paso 4a: CSS fuera de `index.html`

## Qué cambia

- `index.html` pasa de **1695 KB a 801 KB**. Los 160 bloques `<style>` se mueven a **6 hojas**
  en la raíz: `inline-styles-01.css` … `inline-styles-06.css` (889 KB en total).
- Se quedan inline solo dos estilos críticos de primer pintado: `vc59-startup-style` y
  `v118-first-paint-style`.
- Cada bloque conserva su `id` original como comentario (`inline:ID`), para poder agruparlos
  por funcionalidad en pasos posteriores.
- `service-worker.js` precachea las 6 hojas (una línea añadida). No cambia ningún script.

## Qué se ha verificado

- El **orden de la cascada** es idéntico: 191 elementos (estilos y `<link>`) en el mismo orden.
- Cada bloque CSS es idéntico **carácter a carácter** (909 855 caracteres).
- Todo lo que no es CSS en `index.html` (marcado, 90 scripts, enlaces) es **byte a byte idéntico**.
- `npm run audit:assets` pasa (144 recursos, 100 precacheados).
- **Compilación Vite y 835/835 pruebas de arquitectura aprobadas** en una copia aislada
  del repositorio actualizado, con las dependencias de Node 24 instaladas.
  Se actualizaron los tests que comprobaban la **posición textual** del CSS en el HTML
  y se añadió `vc20731-inline-css-extraction.test.cjs` para proteger el resultado.
- `dist/` contiene las seis hojas CSS nuevas; no se ha modificado el JavaScript de la app.

## Qué falta comprobar en la web (antes de dar la fase por completada)

La comprobación estática y la compilación ya se han realizado. Falta comprobar:

1. Que el workflow de GitHub también supera las pruebas con estos archivos.
2. Que la web **se ve igual** en PC y móvil, incluidas las barras laterales y el vídeo.
3. La PWA al actualizar desde la versión anterior y al abrirse sin conexión.
4. Cómo cambia el arranque: ahora hay 6 peticiones CSS más, y la primera (389 KB) bloquea el
   primer pintado a cambio de que el HTML pese la mitad y las hojas se cacheen aparte. Compáralo
   con la línea base del paso 0 antes de decidir si hace falta dividir el CSS crítico.

## Cómo probarlo sin riesgo

La publicación actual **ya compila Vite desde código fuente**, pero sigue siendo manual:
subir los archivos a `main` no cambia por sí solo la web publicada.

1. Sube el contenido del ZIP **solo cambios** a las rutas originales de `main`, sin borrar
   otros recursos ni volver a subir los ZIP históricos.
2. En Actions → *Volley Coach Vite - publicar desde el código fuente* selecciona
   **`origen = main` y `publicar = false`**. El campo antiguo `comparar_zip` ya no existe.
3. Exige una ejecución verde. Descarga `dist-vite-validado` para previsualizar localmente
   o utiliza `npm ci && npm run build && npm run preview` en un equipo con Node 24.
4. Solo cuando la compilación esté verde, ejecuta **`origen = main, publicar = true`**.
5. Comprueba en PC y móvil: inicio, navegación, barra plegable, scouting, anotación/deshacer,
   recuperación de datos, sincronización entre dos dispositivos, análisis, entrenamientos,
   cámara, Live, Delay y apertura PWA sin conexión tras la actualización.
6. Si hay una regresión, detén la migración y activa la recuperación descrita abajo.

## Cómo revertir

La opción más rápida para restaurar la **web publicada** es ejecutar el workflow
*Volley Coach Vite - publicar desde el código fuente* con
**`origen = respaldo-v20.7.36` y `publicar = true`**. Ese modo compila la etiqueta
`v20.7.36-pre-publicacion` y verifica la equivalencia con su ZIP histórico.

Para revertir también el **código fuente** de `main`, sería necesario restaurar
los archivos modificados desde esa etiqueta y retirar las seis hojas CSS. No
basta con ejecutar `git checkout` de la etiqueta, porque eso no cambia `main`.
Este paso no migra ni borra datos de IndexedDB o Supabase.

## Reglas desde ahora

- **No añadas grandes bloques `<style>` a `index.html`**: el test `vc20731`
  protege la extracción. Crea o amplía una hoja `.css` y revisa su orden de carga.
- Las hojas deben quedarse **en la raíz**: `vite.config.mjs` solo copia a `dist/` los archivos de
  la raíz. Moverlas a una carpeta exige cambiar esa configuración y la lista del service worker.

## Siguiente paso (4b)

Sacar el JavaScript inline de `index.html` (443 KB en 72 bloques). Es más delicado que el CSS
porque el orden de ejecución y las variables globales sí importan; se hará con la misma
técnica: extractor reproducible, verificación de equivalencia y un test que lo proteja.
