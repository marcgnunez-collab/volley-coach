# Volley Coach V20.5.0.1 · Gestión unificada

## Qué cambia

Se corrige la ubicación del módulo V20.5.0. La tarjeta **Integridad de instalación** se muestra ahora **justo debajo del encabezado de Gestión**, sin necesidad de desplazarse hasta el final de los paneles históricos.

Los diez botones existentes se agrupan visualmente en **Organización deportiva**, **Nube y protección de datos** y **Auditorías y mantenimiento**. Una tarjeta adicional enlaza al panel de integridad. Los botones originales se trasladan en el DOM manteniendo su código `onclick` y sus funciones. Ningún dato, mecanismo de sincronización o grabación se modifica.

## Instalación recomendada en GitHub

Descarga el ZIP `Volley_Coach_V20.5.0.1_SOLO_CAMBIOS.zip`, descomprímelo y sustituye en la raíz de GitHub los siguientes archivos:

1. `index.html`
2. `service-worker.js`
3. `230-vc2050-release-health.js`
4. `vc2050-release-health.css`

Además se incluye el archivo actualizado `vc2050-foundation.test.cjs` y esta guía. **No borres ni reemplaces el resto de archivos**. Espera a que GitHub Pages termine de publicarse; en móvil y ordenador cierra y vuelve a abrir la aplicación si ves una versión antigua.

## Comprobación

1. Abre **Gestión**. Bajo `Gestión del entorno` debe verse `Integridad de instalación`.
2. Pulsa **Comprobar archivos** y espera al resumen. La prueba consulta recursos estáticos de la misma web, no datos de usuario.
3. Verifica que las tarjetas siguen abriendo Jugadores, Partidos, Temporada, Plan de partido, Recuperación, Nube, Diagnóstico nube, Rendimiento y Auditorías.

La base recibida sigue sin incorporar 11 archivos CSS históricos; esta entrega no los sustituye por archivos vacíos. Si están en el GitHub actual, mantenlos. La validación en la web publicada, con acceso real a recursos y con dos dispositivos, sigue pendiente.
