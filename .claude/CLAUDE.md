# Volley Coach: skills al programar

Marc quiere que se usen las skills de `.claude/skills/` cuando la tarea las necesite, sin que tenga que pedirlo. Cárgalas con la herramienta Skill antes de empezar esa parte del trabajo. Si responde «Unknown skill» (pasa cuando la sesión arranca fuera de esta carpeta), lee `.claude/skills/<nombre>/SKILL.md` y síguela igual.

| Skill | Cuándo |
|---|---|
| `karpathy-guidelines` | Al escribir, revisar o reorganizar código. |
| `systematic-debugging` | Ante un fallo, una prueba en rojo o un comportamiento raro, antes de arreglarlo. |
| `test-driven-development` | Al añadir una función o corregir un fallo: primero la prueba. |
| `verification-before-completion` | Antes de decir que algo funciona, hacer commit o abrir un PR. |
| `ui-ux-pro-max` | Al crear o cambiar pantallas, botones, colores, tablas o gráficos. |
| `click-path-audit` | Cuando un botón no hace nada o acaba mal sin dar error, si `systematic-debugging` no encuentra la causa. |
| `browser-qa` | Antes de abrir un PR que cambia pantallas. |
| `security-checklist` | Al tocar inicio de sesión, nube, SQL de Supabase, importación de archivos, HTML hecho con datos o dependencias. |

Para una pregunta o un cambio de texto no hace falta ninguna.

## Si una skill choca con cómo trabajamos, manda esto

- No pares a preguntar por cada paso. Si algo es ambiguo, elige lo más razonable, sigue y dilo al final. Pregunta solo por lo que no se puede deshacer o cambia el objetivo.
- Explica a Marc en español sencillo, sin nombrar el proceso interno de las skills.
- TDD se aplica a código nuevo y a fallos. No borres código que ya existía por no tener prueba, ni lo exijas para configuración, textos, estilos o archivos generados.
- Aquí no existe `npm test`. Una suite suelta: `node --test tests/foundation/<archivo>.test.cjs`. Todo: `npm run test:foundation`. Una suite nueva se registra en `scripts/foundation-suites.json`.
- Si ya pasó una comprobación y no ha cambiado ningún archivo, vale ese resultado; no la repitas.
- El diseño de la app ya está decidido (Data Volley 4 y las pantallas existentes). Usa `ui-ux-pro-max` para mejorar claridad, contraste y uso táctil, no para cambiar el estilo general ni guardar un `design-system/`. La app usa HTML y CSS propios, sin React ni Tailwind.

Origen y versión de cada skill: `.claude/skills/README.md`.
