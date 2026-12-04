# Requisitos

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado del documento:** En revisión para el cierre de la Fase 1.4
- **Alcance:** MVP Photo Weather Explorer

Este documento es la fuente de verdad para el comportamiento y los criterios de aceptación. El problema, objetivos y alcance general se describen en PROJECT-BRIEF.md. La estructura y los contratos de las APIs se detallan en ../architecture/ARCHITECTURE.md; la estrategia y trazabilidad de validación, en ../engineering/TEST-STRATEGY.md.

## Estado y prioridad

Todos los requisitos de este documento están **aprobados**. Su implementación está **pendiente** y su verificación está **pendiente**. Ningún requisito se considera implementado o verificado por estar documentado.

La prioridad del MVP es obligatoria salvo que se indique como futura o deseable. Las funciones enumeradas como fuera de alcance en PROJECT-BRIEF.md no se incorporarán al MVP.

- **Obligatorias para el MVP:** RF-001 a RF-011 y RNF-001 a RNF-010.
- **Deseables para el MVP:** no hay requisitos deseables aprobados.
- **Futuras o fuera del MVP:** solo podrán definirse y aprobarse después; las exclusiones de PROJECT-BRIEF.md no constituyen compromisos de versiones futuras.

## Requisitos funcionales

| ID | Requisito y criterio de aceptación | Estado |
|---|---|---|
| RF-001 | **Buscar localidad.** Dada una entrada del usuario, al quitar espacios iniciales y finales y contener al menos tres caracteres, la aplicación realiza una solicitud de geocodificación. Una entrada vacía o más corta no genera una solicitud. Cada búsqueda válida genera una solicitud, salvo reintento manual explícito. | Aprobado; implementación y verificación pendientes |
| RF-002 | **Presentar y seleccionar coincidencias.** Al recibir coincidencias, se presenta una lista seleccionable de hasta cinco localidades. Cuando hay datos disponibles, cada opción muestra país y región administrativa junto al nombre para distinguir homónimos. La selección activa corresponde a la opción elegida explícitamente. | Aprobado; implementación y verificación pendientes |
| RF-003 | **Obtener y validar coordenadas.** Antes de consultar el tiempo, latitud y longitud deben ser numéricas, finitas y estar dentro de sus rangos geográficos. Si falta una coordenada o es inválida, no se solicita el pronóstico y se informa el problema de forma comprensible. | Aprobado; implementación y verificación pendientes |
| RF-004 | **Consultar meteorología por GET y JSON.** Al seleccionar una localidad válida, se consulta el contrato de pronóstico definido en ../architecture/ARCHITECTURE.md, se verifica la respuesta HTTP, se procesa JSON y se validan los datos antes de presentarlos. Se realiza una solicitud por localidad seleccionada, salvo reintento manual. Cada solicitud tiene timeout inicial de 10 segundos. | Aprobado; implementación y verificación pendientes |
| RF-005 | **Mostrar condiciones actuales.** Para una respuesta válida se presentan temperatura en °C, condición mediante texto e icono, nubosidad %, humedad relativa %, viento en km/h y fecha/hora de referencia local. El bloque se identifica claramente como condiciones actuales. Un valor faltante se muestra como «No disponible», nunca como cero artificial. | Aprobado; implementación y verificación pendientes |
| RF-006 | **Mostrar planificación de hoy y mañana.** Para cada día se presentan fecha local, amanecer, atardecer y probabilidad máxima diaria de precipitación. Los valores y fechas se interpretan en la zona horaria de la localidad. Los datos faltantes se muestran como «No disponible». El contenido de esta sección no se etiqueta como condición actual. | Aprobado; implementación y verificación pendientes |
| RF-007 | **Gestionar carga y concurrencia.** Mientras una solicitud está pendiente, la interfaz informa que está cargando y comunica el resultado o error al terminar. Si se inician solicitudes consecutivas, una respuesta antigua no reemplaza el resultado de la búsqueda más reciente. El mecanismo técnico se definirá durante la implementación. | Aprobado; implementación y verificación pendientes |
| RF-008 | **Gestionar errores.** Los errores de red, timeout, respuestas HTTP no exitosas —incluidos 400, 429 y 500— y datos inválidos producen un estado controlado y un mensaje comprensible. La persona puede reintentar manualmente. No se realizan reintentos automáticos inicialmente. | Aprobado; implementación y verificación pendientes |
| RF-009 | **Gestionar búsquedas sin resultados.** Si la geocodificación no devuelve coincidencias, se informa que no se encontraron localidades y no se solicita meteorología. El estado se distingue de carga y de error. | Aprobado; implementación y verificación pendientes |
| RF-010 | **Consultar otra localidad sin recargar.** Después de mostrar un resultado, la persona puede buscar y seleccionar otra localidad en la misma página. El nuevo flujo actualiza el resultado y respeta RF-007. | Aprobado; implementación y verificación pendientes |
| RF-011 | **Identificar y atribuir fuentes.** La interfaz identifica las fuentes de datos y presenta la atribución de Open-Meteo y GeoNames cuando corresponda. Antes de publicar se comprueba el texto de atribución requerido por las condiciones vigentes de los proveedores. | Aprobado; implementación y verificación pendientes |

## Requisitos no funcionales

| ID | Requisito y criterio de aceptación | Estado |
|---|---|---|
| RNF-001 | **Usabilidad e idioma.** La interfaz, controles, estados y errores visibles están en español y distinguen claramente condiciones actuales de planificación diaria. | Aprobado; implementación y verificación pendientes |
| RNF-002 | **Responsividad.** Las funciones principales se pueden utilizar desde un ancho de 320 px sin pérdida de contenido o controles esenciales ni desplazamiento horizontal de la página. | Aprobado; implementación y verificación pendientes |
| RNF-003 | **Accesibilidad.** WCAG 2.2 AA es referencia de diseño. Las tareas principales admiten teclado, controles tienen nombres y etiquetas accesibles, los estados y errores se comunican perceptiblemente y se revisa el contraste. No se afirmará conformidad completa sin una evaluación correspondiente. | Aprobado; implementación y verificación pendientes |
| RNF-004 | **Seguridad.** Se usarán conexiones HTTPS; se validarán coordenadas y respuestas externas; los valores recibidos se insertarán en el DOM de forma segura. No habrá secretos ni credenciales privadas en el frontend. La validación se comprueba con datos inválidos y entradas inesperadas. | Aprobado; implementación y verificación pendientes |
| RNF-005 | **Mantenibilidad.** La coordinación, acceso a APIs y presentación se mantienen en las responsabilidades definidas para app.js, api.js y ui.js en ../architecture/ARCHITECTURE.md. Cualquier dependencia nueva requiere justificar necesidad, alternativas y coste de mantenimiento. | Aprobado; implementación y verificación pendientes |
| RNF-006 | **Compatibilidad.** La validación objetivo se realizará con versiones estables modernas de Chrome, Edge y Firefox disponibles al momento de probar. Safari se comprobará si existe un entorno de prueba. | Aprobado; implementación y verificación pendientes |
| RNF-007 | **Rendimiento y solicitudes.** Se realiza una solicitud de geocodificación por búsqueda válida y una solicitud meteorológica por localidad seleccionada, excepto reintentos manuales. No se consulta por entradas vacías o menores de tres caracteres. No se aplican reintentos automáticos. El timeout inicial es 10 segundos por solicitud. | Aprobado; implementación y verificación pendientes |
| RNF-008 | **Privacidad.** La aplicación no almacena datos personales ni solicita geolocalización del dispositivo. Informa que las solicitudes van directamente desde el navegador al proveedor externo, que podría recibir la dirección IP y los parámetros de consulta. | Aprobado; implementación y verificación pendientes |
| RNF-009 | **Costos.** El MVP no requiere pagos obligatorios ni servicios de pago para ejecutarse. Antes de publicar se revisan las condiciones de uso y límites de los servicios elegidos. | Aprobado; implementación y verificación pendientes |
| RNF-010 | **Ejecución y despliegue reproducibles.** Se documentará una ejecución local con servidor HTTP estático y el despliegue previsto en GitHub Pages. La herramienta local se decidirá durante la Fase 2. La disponibilidad del despliegue se comprobará cuando se autorice esa fase. | Aprobado; implementación y verificación pendientes |

## Reglas del producto

- **Regla 1 — Entrada de búsqueda:** quitar espacios iniciales y finales y exigir al menos tres caracteres antes de consultar.
- **Regla 2 — Fechas locales:** las fechas, horas y la división entre hoy y mañana corresponden a la zona horaria de la localidad consultada.
- **Regla 3 — Dato ausente:** un campo faltante, nulo o no válido se representa como «No disponible»; no se reemplaza por cero.
- **Regla 4 — Código meteorológico:** utilizar la clasificación WMO documentada por Open-Meteo. Para códigos desconocidos mostrar «Condición no disponible».
- **Regla 5 — Solicitudes más recientes:** una respuesta de una solicitud anterior no puede sobrescribir el estado de una búsqueda posterior.
- **Regla 6 — Reintentos:** los reintentos son manuales desde la interfaz; no hay reintento automático inicialmente.
- **Regla 7 — Datos actuales y diarios:** las condiciones actuales y la planificación de hoy y mañana se presentan en secciones diferenciadas.

## Fuera de alcance y evolución

Las funciones fuera del MVP se enumeran en PROJECT-BRIEF.md. No se convierten en requisitos de implementación ni se anticipan durante esta fase. Cualquier modificación posterior del alcance requiere actualizar los requisitos y su trazabilidad antes de implementar.
