# Origen de las skills

Copias revisadas y fijadas a una versión. No se actualizan solas: para actualizarlas, revisa los cambios del original y vuelve a copiarlas.

| Skill | Original | Commit | Licencia |
|---|---|---|---|
| `systematic-debugging`, `test-driven-development`, `verification-before-completion` | [obra/superpowers](https://github.com/obra/superpowers) 7.1.0 | `522986dabe61efd8bee711a6ffe30df679cf6195` | MIT |
| `karpathy-guidelines` | [forrestchang/andrej-karpathy-skills](https://github.com/forrestchang/andrej-karpathy-skills) 1.0.0 | `2c606141936f1eeef17fa3043a72095b4765b9c2` | MIT (declarada en su `SKILL.md`) |
| `ui-ux-pro-max` | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) 2.15.0 | `320c80e692ff2a57f8a6ad53d3b300f57d0acc38` | MIT |
| `security-checklist`, `click-path-audit`, `browser-qa` | [affaan-m/ECC](https://github.com/affaan-m/ECC) 2.2.3 | `c05b2d6614f62f6db0047669aa4eefb223d478f9` | MIT |

Cambios respecto al original:

- Superpowers: solo estas tres skills. Fuera quedan el hook de inicio de sesión, que obliga a usar skills en cada mensaje, y las que piden aprobación paso a paso o lanzan subagentes. En `systematic-debugging/SKILL.md` se quitó el prefijo `superpowers:` de dos nombres.
- UI UX Pro Max: solo la skill principal, sin sus pruebas, su validador ni tres catálogos JSON que el buscador no usa. Necesita Python 3, sin dependencias.
- ECC (Everything Claude Code): solo tres de sus 293 skills, adaptadas a esta app. Fuera quedan sus hooks, agentes, comandos, servidores MCP e instaladores.
  - `security-checklist` es su `security-review`, con otro nombre porque Claude Code ya trae un `/security-review`. Se quitó lo que no existe aquí (servidor propio, Next.js, pagos, blockchain) y se añadió lo de Supabase y la importación de archivos.
  - `click-path-audit`: ejemplos de React cambiados por funciones globales y scripts que se sustituyen entre sí; sin lanzar agentes.
  - `browser-qa`: prueba la versión local con datos inventados, nunca la cuenta del club; usa el navegador de `tests/e2e/`.
  - No se copió `e2e-testing` (pide `@playwright/test`, y aquí las pruebas usan su propio navegador), ni sus skills de pruebas, verificación y accesibilidad, que ya cubren las que había.
