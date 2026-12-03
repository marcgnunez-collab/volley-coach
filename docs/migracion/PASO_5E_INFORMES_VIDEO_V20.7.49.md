# V20.7.49 · Informes y vídeo: módulos ESM canónicos

Base: ZIP completo V20.7.48, confirmado por el usuario como operativo. No se ha contrastado con posibles commits posteriores del repositorio remoto.

## Qué cambia

- `src/reports/match-report-layout.mjs` es dueño de los dos generadores de HTML de informes oficiales y multipágina y de sus 26 auxiliares de lectura. Recibe el contexto del partido explícitamente. Se conserva la API `VC_SCOUT_REPORT_LAYOUT_2078` para no cambiar los consumidores existentes.
- `src/reports/report-runtime.ts` instala la API desde el dominio ESM. En la compilación Vite se omite únicamente el bloque de informes equivalente dentro de `011-v5115-pdf-rosters-script.js`; se conserva el resto byte por byte. El HTML clásico conserva el bloque generado de compatibilidad. No se altera jsPDF, el acceso a partidos o los escritores.
- `src/video/timeline-core.mjs` es la fuente ESM del reloj de grabación, las ventanas de pausa y la identificación de clips vinculados huérfanos. El adaptador clásico `179-vc1923-video-timeline-model.js` se conserva síncrono y byte idéntico. No se cambia el orden de arranque, WebRTC, cámara, Live, Delay ni REC.
- `scripts/generate-report-video-adapters.mjs --check` valida la generación reproducible antes de cada build. `--write` regenera únicamente los dos adaptadores, para futuras ediciones de sus fuentes canónicas.
- El SW y el manifiesto de retirada usan V20.7.49. No se retira ningún fichero físico ni se añade ninguna petición al arranque.

## Validación local

- 23/23 pruebas focalizadas (informes, reloj, catálogo y recuperación).
- 42/42 pruebas CAS, diario y compatibilidad.
- 863/886 pruebas de arquitectura en Node 22 con extracción de tipos experimental; 23 fallos por falta de `dist/`, los mismos que en V20.7.48 (858/881). Una prueba de inventario se amplía para comprobar el recurso transformado y la API compilada.
- Chequeo TypeScript global 5.8.3 con declaración local mínima de `import.meta.env` (no se incluye esa declaración temporal en el ZIP).
- Auditoría de recursos y generación reproducible superadas.
- Se ha ejecutado el hook `generateBundle` con un bundle Vite simulado, sin construir el bundle real: el recurso clásico de informes pasa de 153.890 a 110.007 bytes; el código retirado se incorpora al ESM. No es una reducción equivalente del peso total descargado.

## Pendiente antes de publicar

No se han podido instalar las dependencias bloqueadas de Vite en este entorno. Ejecutar ambos workflows en GitHub con publicación desactivada. Validar manualmente informes oficiales/multipágina y exportación PDF, acceso a vídeos grabados, pausas, clips vinculados, Entrenamientos, Scouting y recuperación/sincronización.

El catálogo síncrono de Entrenamientos sigue activo: retirar esa dependencia requiere cambiar y ensayar el arranque y la recuperación del club. Los informes todavía no son un motor estadístico único; el ESM de informes se incorpora al bundle general (no es carga diferida). El reloj conserva el adaptador clásico intencionadamente.

## Instalación con GitHub Desktop

Fetch origin/Pull origin, comprobar rama `main`, copiar todo el contenido descomprimido del ZIP SOLO CAMBIOS dentro de la carpeta local del repositorio, aceptar reemplazos, revisar los cambios, Commit to main, Push origin. No borrar archivos. El ZIP completo es una copia de fuentes y no debe copiarse sobre cambios remotos sin revisar diferencias.
