# VC1 · Editor clásico de códigos

Guía incremental — V21.23.1. Pendiente de validación completa de la versión y comprobación con un partido de prueba.

## Revisar un rally cerrado

1. Abre el historial o listado de rallies de un set y selecciona la edición del rally correspondiente.
2. Comprueba el set, marcador anterior y posterior, ganador, saque y rotaciones en la cabecera. La corrección de acciones no es una operación de cambio de marcador.
3. Revisa las filas de contactos. Cada una muestra el código literal y los metadatos disponibles; los avisos existentes se distinguen con un fondo claro y un borde ámbar.
4. Corrige el código en su campo, conservando el prefijo del equipo (`*` local, `a` visitante) y la sintaxis admitida por el parser nativo.

## Controles de edición

- Flechas de cada fila: mover el contacto hacia arriba o abajo.
- Duplicar: crear una copia en el borrador.
- Eliminar: quitar el contacto del borrador.
- Al inicio / Al final: introducir un código nuevo en el extremo indicado del rally.
- Guardar rally: solicitar la validación y corrección por el editor original protegido.
- Cancelar: cerrar sin aplicar el borrador. Volver al set permite elegir otro rally; guarda primero las correcciones que desees conservar.

Los avisos y detalles de cada fila reflejan los metadatos cargados del contacto; no son una comprobación en directo de cada tecla que se escribe. El código se interpreta al guardar. No uses el editor de acciones para cambiar el ganador del rally ni el tanteo. Ante cambios de contexto o avisos, revisa el partido y vuelve a abrir el editor antes de intentar guardar.

En móvil, los controles de cada contacto se distribuyen en una segunda fila. El editor asistido completo de códigos y trayectorias será documentado al implementar esa mejora.

Referencia: manual profesional Data Volley 4, §4.5.2, págs. 68–70.
