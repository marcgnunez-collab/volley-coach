# VC1 · Gramática y normalización de códigos

Guía incremental — V21.23.3. Pendiente de validación completa de la versión y comprobación con un partido de prueba.

VC1 utiliza la sintaxis de scouting compatible con Data Volley: `*` identifica el equipo local y `a` el visitante; después figuran dorsal, fundamento, tipo de balón y evaluación. Los campos avanzados y extendidos se pueden expresar en posiciones fijas. El carácter `~` representa una posición sin especificar; los campos finales vacíos pueden omitirse en los códigos normalizados que contienen una estructura posicional explícita.

## Ejemplos reales de códigos

| Código | Interpretación |
|---|---|
| `*06SM#~~~18C` | Saque M ganador, dorsal local 06, origen 1 y destino 8C. |
| `a06RM=~~~18CW4` | Recepción M errónea del visitante 06, origen 1, destino 8C, recepción baja y tres receptores (centro). |
| `a10EH#KEF` | Colocación H, valoración #, visitante 10, llamada KE y objetivo F. |
| `a13AH+VV~76~H` | Ataque H positivo, visitante 13, combinación VV, origen 7, destino 6, remate fuerte. |
| `*06DH-~~~76` | Defensa H negativa, local 06, origen 7 y destino 6. |

Introduce un código en la consola original y utiliza la validación del borrador. Ctrl + Espacio permite consultar y editar las extensiones admitidas. La vista previa puede mostrar los marcadores de posición necesarios; no representa zonas ni acciones inventadas. La normalización configurada puede completar defaults habilitados por el analista, sin sustituir campos expresamente introducidos. La adjudicación de puntos y el registro siguen siendo operaciones independientes.

Si VC1 rechaza un código, revisa su sintaxis, la configuración y el catálogo del partido. No sustituyas automáticamente un tipo o una valoración desconocidos. Algunos códigos particulares de archivos DVW todavía requieren auditoría. Esta mejora no certifica todos los códigos ni la importación/exportación completa.

Referencia: manual profesional §4.1, pp.49–59; ejemplos de los archivos DVW de OpenVolley aportados al proyecto.
