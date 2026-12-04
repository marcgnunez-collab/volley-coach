# Volley Coach V20.7.62 — Architecture release candidate

Base: ZIP completo V20.7.61. Objetivo: cerrar la infraestructura de integración, retirar duplicaciones verificables y reducir fallos de publicación antes de empezar mejoras de producto. No se declaran terminadas todas las migraciones de interfaz y motores clásicos.

## 1. Composición y contratos

- `src/vc2055-entry.ts` permanece como raíz de composición y fachada de exportación. Sus 80 llamadas originales se organizan en 10 grupos contiguos (sin cambiar su orden relativo): preparación inicial, entrenamientos/vídeo, comandos, contexto de partido, campos de Scouting, persistencia/sync, análisis/vídeo, paneles de Scouting, club, salud. Los dos preparadores iniciales pasan al coordinador de arranque único.
- `src/app/startup-plan.ts` verifica duplicados por grupo y ventana, conserva el error original y evita repetir grupos. `window.VC_STARTUP_PLAN_20762.diagnostics()` ofrece una instantánea congelada con grupo, operación y estado: `running`, `ready` (la llamada terminó sin excepción), `not-installed` (devolvió false; se conserva el comportamiento anterior), `failed`. No es una prueba de calidad visual ni una garantía de que un fallback no esté activo.
- `src/shared/read-only-port.ts` reemplaza la lógica repetida de publicación de 22 adaptadores puros/de lectura (16 memoizados por ventana y 6 singleton). Conserva cada nombre global, versión del contrato, API congelada, identidad por ventana cuando existía y prioridad de un puerto clásico preexistente. No modifica los escritores de puntos, transacciones, cámara ni grabación.

## 2. Publicación de fuente a Vite

- `scripts/publication-policy.mjs`: una política de inclusión/exclusión utilizada por el empaquetador y la auditoría. Los dos archivos de configuración de Vite dejan de ser servidos al cliente; permanecen en la fuente.
- `scripts/audit-architecture.mjs`: grafo de importaciones relativas y reexportaciones de `src`, con resolución TypeScript, detección de dependencias ausentes y ciclos de ejecución. La comprobación forma parte de `prebuild`; las importaciones dinámicas no literales se inventariarían aparte (el cargador PDF es intencional).
- `scripts/audit-publication.mjs`: validación del inventario real, bytes de los archivos estáticos (excepto HTML principal y SW, transformados por Vite), referencias locales en HTML/CSS/manifest, caché SW, versión de caché y archivo generado. Se ejecuta en `writeBundle`, no antes de que exista `dist`. Incluye los dos recursos de carga bajo demanda. Detecta clips ausentes/corruptos, recursos no precacheados y configuración filtrada al cliente. No sustituye una prueba de navegador, ni verifica las rutas calculadas arbitrariamente por scripts clásicos.
- `npm run audit:architecture` y `npm run audit:publication` permiten inspeccionar ambos controles. La segunda requiere `dist` real. Los tests históricos de inventario se ajustan solo para excluir los dos archivos de configuración, y los de arranque para conservar todas las llamadas en su orden.

## 3. Inventario medido en esta fuente

- 180 módulos de `src` (100 dominio, 58 estado, 9 entrenamiento, 4 vídeo, 2 informes, 2 diagnóstico, 3 entradas, 1 app, 1 compartido).
- 438 referencias relativas resueltas; ningún import relativo ausente, ningún ciclo detectado en el grafo analizado, ningún import externo estático. El informe ESM y el reloj de vídeo no son alcanzables por importación estática desde las entradas: se consumen por el cargador bajo demanda y/o generación de adaptadores.
- 207 recursos raíz reconocidos por la auditoría, 196 referencias de cliente, 163 rutas precacheadas en la fuente; 101 candidatos históricos registrados y 0 presentes en este ZIP. No eliminar manualmente archivos adicionales.
- 60/64 scripts originalmente inline externalizados, 4 de cabecera conservados intencionadamente (363.403 bytes de cuerpos originales recuperables exactamente).
- Núcleos clásicos activos todavía relevantes: `021-core-scouting-v150-monolithic.js` (650.655 bytes), `vc2076-training-catalog-data.js` (481.364), `166-vc1860-training-planner.js` (413.169), `193-vc19312-video-scoreboard.js` (211.466), `124-vc16155-analyst-studio.js` (176.376), `002-core-training-v150-monolithic.js` (170.948), `162-vc1830-video-workspaces.js` (158.938). El tamaño no equivale a deuda pendiente ni a tráfico de red; son candidatos para medir recorridos y consolidación.

## 4. Puertas de cierre (sin inventar fechas ni porcentajes)

| Puerta | Pendiente concreto | Criterio de aceptación |
|---|---|---|
| A — Publicación estable | Ejecutar ambos workflows en main, compilación Node 24, Vite y navegador real; probar versión publicada | Todos verdes; inventario auditado; módulo de clips disponible; no errores de arranque |
| B — Compatibilidad operativa | Scouting, rotaciones, punto/deshacer, editor, recuperar partido; dos dispositivos; entrenamientos y catálogo; REC, Live, Delay, clips y PDF | Pruebas reales de estos recorridos y restauración después de cierre; PWA actualiza y funciona sin conexión cuando corresponda |
| C — Retirada de fallback | Inventariar cada dependencia efectiva de los grandes núcleos clásicos, comprobar qué se llama antes de cargar ESM, generar compatibilidad desde fuente canónica o retirar la copia solo si hay cobertura | No doble escritor; paridad verificable; ausencia de dependencias de arranque y prueba de recuperación; rollback guardado |
| D — Rendimiento y cierre | Medir arranque, primer acceso a cada módulo, uso de CPU/memoria en Delay y tiempo de registro de rallies; catálogo síncrono y carga diferida de interfaz pesada | Línea base real, sin regresiones en dispositivos y sin retirar los cuatro scripts críticos sin evidencia |

A y B son necesarias antes de promover la versión. C y D pueden agruparse como un único bloque posterior de consolidación, no como una sucesión de pequeños parches. Si una copia clásica resulta imprescindible para recuperación o arranque, se documenta como compatibilidad intencional en lugar de declarar una eliminación ficticia. La arquitectura puede pasar a una base estable para mejoras profesionales cuando los recorridos críticos estén verificados; la retirada restante se aborda por módulo con pruebas, no como una condición abierta que paralice el producto.

## 5. Validación y límites

En el entorno local Node 22 + TypeScript global 5.8.3 con declaraciones mínimas de Vite: comprobación de tipos superada; 924/947 pruebas de `test:foundation` ejecutadas directamente (23 pruebas necesitan `dist`; misma lista que la base); 42/42 pruebas de las cuatro suites de sincronización/compatibilidad. Seis nuevas pruebas específicas incluyen equivalencia de arranque, fallo controlado, import ausente y publicación simulada con corrupción. No se ha creado una compilación Vite de producción ni actualizado el `.mjs` generado histórico manualmente: `npm run build:domain` lo regenera antes de publicar. Vite 8.3.8 no está disponible en la caché local y no se puede resolver el host remoto. Se requiere validación GitHub. No se han leído datos privados del club ni verificado el contenido de main; base de la entrega es el ZIP V20.7.61, no el estado remoto.

## 6. Instalación

Usar el ZIP solo cambios; primero Fetch/Pull en GitHub Desktop, copiar contenido descomprimido en la raíz local respetando carpetas, aceptar sustituciones y realizar un commit único. No borrar archivos, cachés ni datos locales. Si existen cambios propios/conflictos de merge, revisar antes de sobrescribir. Commit: `V20.7.62 - Architecture RC`.
