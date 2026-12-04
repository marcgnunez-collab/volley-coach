# Volley Coach

Aplicación de scouting, análisis táctico, vídeo y planificación de voleibol. Vite + TypeScript con migración gradual del runtime clásico; la versión oficial está en `package.json`.

## Desarrollo

Requisitos: Node.js 24 o superior, npm. `npm ci`, `npm run dev`. Para comprobar y compilar: `npm run test:foundation`. La prueba real de recuperación Chromium sigue siendo obligatoria en CI. Publicación desde fuentes: workflow de GitHub Actions, primero `publicar=false`.

## Estructura

- `src/`: módulos TypeScript y ESM de dominio, estado, interfaz e infraestructura.
- `tests/foundation/`: suites de arquitectura y regresión, ejecutadas explícitamente por `test:foundation`.
- `test-audit/`: ensayos de sincronización, fixtures y recuperación real (se mantienen las rutas de navegador en esta fase).
- `scripts/`: compilación, auditorías y generación de adaptadores.
- `docs/migracion/`: documentación técnica vigente.
- `docs/history/`: guías y notas de versiones anteriores, no instrucciones de instalación actuales.
- Raíz: archivos de configuración y runtime clásico todavía necesario. No eliminar estos archivos sin migrar sus consumidores y validar recuperación.

[Plan de arquitectura definitiva](docs/migracion/V20.8_ARCHITECTURE_ROADMAP.md) · [Historial de versiones anteriores](docs/history/README-V20.7.md)
