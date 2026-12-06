# Volley Coach

Aplicación de scouting, análisis táctico, vídeo y planificación de voleibol. Vite + TypeScript con migración gradual del runtime clásico; la versión oficial está en `package.json`.

## Desarrollo

Requisitos: Node.js 24 o superior, npm. `npm ci`, `npm run dev`. Para comprobar y compilar: `npm run test:foundation`. La prueba real de recuperación Chromium sigue siendo obligatoria en CI. Publicación desde fuentes: workflow de GitHub Actions, primero `publicar=false`.

## Estructura

- `legacy-src/scouting/`: 17 fragmentos ordenados del código clásico de Scouting. El archivo raíz `021-core-scouting-v150-monolithic.js` es una salida generada, no una segunda fuente editable.
- `index.html`: shell de montaje (no se publica directamente). Vite compone los fragmentos registrados en `scripts/html-fragments.json`. Cabecera y arranque: `src/app/html/`; pantallas y diálogos: `src/features/*/views/`. No editar una copia generada de `dist/index.html`.
- `src/`: `features/` para módulos funcionales, `domain/` para reglas compartidas, `infrastructure/` para persistencia y recuperación, `app/` para arranque y `state/` para contratos compartidos.
- `tests/foundation/`: suites de arquitectura y regresión, ejecutadas explícitamente por `test:foundation`.
- `test-audit/`: ensayos de sincronización, fixtures y recuperación real (se mantienen las rutas de navegador en esta fase).
- `scripts/`: compilación, auditorías y generación de adaptadores.
- `docs/migracion/`: documentación técnica vigente.
- `docs/history/`: guías y notas de versiones anteriores, no instrucciones de instalación actuales.
- Raíz: archivos de configuración y runtime clásico todavía necesario. No eliminar estos archivos sin migrar sus consumidores y validar recuperación.

[Plan de arquitectura definitiva](docs/migracion/V20.8_ARCHITECTURE_ROADMAP.md) · [Historial de versiones anteriores](docs/history/README-V20.7.md)

## Código clásico de Scouting

Editar los fragmentos registrados en `legacy-src/scouting/manifest.json`. Para modificar una de las veinte funciones canónicas, editar su TypeScript en su carpeta propietaria (inventario `scripts/feature-source-migration.json`). Ejecutar `npm run generate:scout-fallbacks` para regenerar los fragmentos, y `npm run prebuild` para verificar la correspondencia exacta. Para verificar el ensamblado sin escribir archivos: `npm run audit:scouting-source`. Vite entrega el archivo clásico al compilar o en desarrollo. Los fragmentos conservan una sola clausura léxica; todavía no son módulos ESM independientes.

Para modificar los cálculos canónicos de sesión de entrenamiento y clips: editar `src/features/training/session-core.ts` o `src/features/video/clip-read-core.ts` y ejecutar `npm run generate:training-video`. No editar manualmente los bloques `VC2083_GENERATED`.

Desde V20.9.5 el espacio de alineaciones y notas de vídeo tiene su propia fuente en `src/features/scouting/workspace/install-scout-workspace.mjs`. Ejecutar `npm run audit:scout-workspace` para verificar el archivo clásico que Vite genera en memoria. La auditoría `npm run audit:features` comprueba la propiedad de los módulos trasladados y la separación de las reglas de dominio. Véase [arquitectura por funcionalidades](docs/migracion/V20.10.0_FEATURE_ARCHITECTURE.md).

Desde V20.14.1, los 14 escritores de acciones, rallies, rotaciones, alineaciones, sustituciones y edición histórica tienen cinco fuentes independientes `src/features/scouting/engine/native-*-writer.mjs`. No editar las marcas `VC2141_WRITER` en los fragmentos. El build las resuelve mediante puertos explícitos y comprueba sus dependencias. Véase [migración de escritores](docs/migracion/V20.14.1_SCOUT_NATIVE_WRITERS.md).

## Código clásico de Entrenamientos (V20.10.1)

- `legacy-src/training/`: 11 fragmentos ordenados y su manifiesto. Editar aquí; `002-core-training-v150-monolithic.js` se emite únicamente durante el build.
- `src/features/training/ui/install-exercise-menu.mjs`: componente de menú de ejercicios, independiente de datos y sincronización. Vite emite su salida clásica; `npm run audit:training-menu` comprueba su generación sin escribir.
- `npm run audit:training-source` comprueba el ensamblado. `npm run generate:training-video` actualiza los fragmentos canónicos de entrenamiento y clips, no los archivos emitidos. El menú, el flujo de entrenamiento y el reloj de vídeo se emiten únicamente durante el build. `npm run prebuild` verifica las fuentes y rechaza duplicados.
- [V20.10.1 — arquitectura de Entrenamientos](docs/migracion/V20.10.1_TRAINING_ARCHITECTURE.md).

## Compilación y pruebas (V20.11.1)

La publicación oficial utiliza `npm run build` (Vite, desde TypeScript). `npm run test:foundation` construye además una biblioteca de pruebas en `dist-domain/`, ignorada por Git. No modifica la salida histórica versionada. El comando `npm run build:domain:legacy` solo recompila el adaptador histórico del dominio; no prepara una publicación estática completa. Desde V20.13.1 el repositorio fuente no debe servirse directamente sin Vite.

Los archivos totalmente generados están identificados en `.gitattributes`; las comprobaciones de `npm run prebuild` usan un registro común, sin escribir las salidas. `npm run audit:budget` comprueba el peso de los activos publicados; `npm run test:e2e` requiere el build y Chromium instalado. Ambos son obligatorios en CI antes de publicar.

[Plan vigente de compilación y E2E](docs/migracion/V20.11.1_BUILD_E2E.md).

## Recursos canónicos (V20.13.1)

El catálogo JSON `src/features/training/data/training-catalog.json` es la única fuente editable de los 846 ejercicios. Vite emite `vc2076-training-catalog-data.js` en `dist/` y lo sirve en desarrollo mediante el registro `scripts/build-classic-assets.mjs`. No se guarda una segunda copia en Git. Las URLs, la secuencia de arranque y la precarga offline permanecen intactas. [Migración y validación](docs/migracion/V20.13.1_BUILD_ONLY_CLASSIC_CATALOG.md).

## Paquetes clásicos solo durante la compilación (V20.13.2)

Los 23 paquetes de `legacy-src/workspaces/`, el núcleo y el instalador de Scouting se generan en memoria para Vite (dev/build) mediante `scripts/build-classic-assets.mjs`; no existen copias versionadas en la raíz. Editar las fuentes y sus manifiestos, nunca `dist/`. `npm run audit:workspace-sources` comprueba el ensamblado y rechaza duplicados. Las URLs clásicas y el orden de arranque no cambian. Véase [V20.14.0](docs/migracion/V20.14.0_SCOUT_BUILD_ONLY.md).
