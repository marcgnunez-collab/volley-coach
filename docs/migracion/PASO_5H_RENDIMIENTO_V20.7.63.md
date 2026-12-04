# V20.7.63 — Runtime Performance & Publication Integrity

Base: V20.7.62 (ZIP completo). El usuario confirmó su funcionamiento. Esta entrega no cambia la lógica de anotación, persistencia, cámara, grabación, Delay ni Live.

## Cambios

- Catálogo: una única promesa interna y una instantánea validada. La precarga pasiva de Entrenamientos no devuelve una copia del catálogo que nadie consume; `loadTrainingGroup` solo clona el grupo solicitado. Las API públicas siguen devolviendo copias independientes. Se conservan las siete declaraciones clásicas: la recuperación nativa las necesita sincrónicamente.
- PWA: los archivos con huella de Vite incluidos explícitamente en SHELL pueden utilizar la respuesta válida de la caché de la versión actual. La navegación, rutas clásicas, variantes con parámetros y archivos ajenos conservan red primero. Supabase y las API privadas quedan excluidos. No cambia la política de borrado de cachés de versiones anteriores ni se accede a IndexedDB/localStorage.
- Publicación: la auditoría analiza las declaraciones import/export y las importaciones dinámicas literales de los JS emitidos. Rechaza referencias relativas ausentes o que escapan del directorio publicado y errores sintácticos. No pretende resolver importaciones con URL calculada en ejecución.
- Grafo: diferencia aristas exclusivamente de tipos (incluidos especificadores individuales), módulos de arranque y módulos accesibles únicamente por importación dinámica literal. Los adaptadores clásicos y los recursos con URL calculada se inventarían aparte; no están cubiertos por el grafo ESM.

## Verificación local

- 929/952 pruebas generales; mismos 23 nombres de fallo que V20.7.62 sin dist. 22/22 focalizadas. 42/42 de sincronización/compatibilidad.
- TypeScript local con shim de tipos de Vite: correcto. No equivale al typecheck con la dependencia instalada.
- 180 módulos, 438 aristas (405 de ejecución, 33 exclusivamente de tipos), cero ciclos detectados y cero referencias relativas no resueltas en src. 60/64 scripts extraídos; 363403 bytes preservados según la auditoría.
- 101 candidatos de retirada ya ausentes en el ZIP base. No se retira ningún otro archivo en esta versión.
- En el ensayo del catálogo, el acceso a un grupo de 14 registros copia 14 en vez de 846 (98,3 % menos registros copiados en esa operación). Esto no significa una reducción equivalente del tiempo total de inicio. No se ha medido la fluidez en dispositivos.
- La auditoría de publicación se ejecutó sobre un dist simulado; Vite 8.3.8 no está disponible en la caché npm local, falta la ejecución real de Vite y navegador en GitHub. El build de dominio regenerará el ESM distribuible a partir de src.

## Criterios de cierre operativo antes de V21

1. `npm run test:foundation`, ensayos CAS/diario y ensayo IndexedDB Chromium en verde en la rama main; publicación desde fuentes con publicar=false, luego publicación real.
2. Comprobar abrir un partido guardado, anotar/deshacer un punto, sincronizar con dos dispositivos, abrir un entrenamiento con asistentes guardados, exportar ambos informes PDF y validar clips/Live/Delay/REC. Probar también arranque con red interrumpida en un perfil de prueba, sin borrar datos reales.
3. Comparar arranque en el navegador (caché caliente/fría), carga de módulos y errores de consola. No fijar una mejora cuantitativa sin medir.
4. Declarar deuda técnica explícita: 4 scripts iniciales, catálogo síncrono, escritores clásicos y respaldos, módulos grandes de UI aún no separados. No retirar sin prueba de comportamiento y recuperación; no hace falta reescribir todo para iniciar V21 si la base supera las pruebas anteriores.

Instalación: Fetch/Pull origin antes de copiar los archivos del ZIP incremental, preservar rutas, commit único `V20.7.63 - Runtime Performance and Publication Integrity`, Push origin. No borrar archivos ni almacenamiento local.
