# Requisitos

- **Versión del documento:** 1.1
- **Versión objetivo del producto:** 1.0.0
- **Estado del documento:** Requisitos aprobados; ampliación de autocompletado autorizada por el propietario
- **Alcance:** MVP Photo Weather Explorer

Este documento es la fuente de verdad para el comportamiento y los criterios de aceptación. El problema, objetivos y alcance general se describen en PROJECT-BRIEF.md. La estructura y los contratos de las APIs se detallan en ../architecture/ARCHITECTURE.md; la estrategia y trazabilidad de validación, en ../engineering/TEST-STRATEGY.md.

## Estado y prioridad

Los requisitos están **aprobados**. El MVP está implementado localmente; la evidencia individual y los aspectos pendientes se mantienen en TEST-STRATEGY.md. Ningún requisito se considera verificado por estar documentado. El propietario autoriza en esta intervención añadir autocompletado y corregir los seis hallazgos de auditoría, sin autorizar publicación.

La prioridad del MVP es obligatoria salvo que se indique como futura o deseable. Las funciones enumeradas como fuera de alcance en PROJECT-BRIEF.md no se incorporarán al MVP.

- **Obligatorias para el MVP:** RF-001 a RF-012 y RNF-001 a RNF-010.
- **Deseables para el MVP:** no hay requisitos deseables aprobados.
- **Futuras o fuera del MVP:** solo podrán definirse y aprobarse después; las exclusiones de PROJECT-BRIEF.md no constituyen compromisos de versiones futuras.

## Requisitos funcionales

| ID | Requisito y criterio de aceptación | Estado |
|---|---|---|
| RF-001 | **Buscar localidad.** Recortar espacios y exigir tres caracteres. Una búsqueda manual se envía inmediatamente y cancela el debounce pendiente. La búsqueda automática se realiza tras 400 ms sin cambios. No se duplica una consulta para el mismo texto normalizado pendiente o ya resuelto en el flujo vigente; el reintento tras error es manual. Cambiar el texto invalida ese flujo. Una entrada más corta no consulta. | Aprobado; ver evidencia de CP-005 y CP-018 a CP-022 |
| RF-002 | **Presentar y seleccionar coincidencias.** Al recibir coincidencias, se presenta una lista seleccionable de hasta cinco localidades. Cuando hay datos disponibles, cada opción muestra país y región administrativa junto al nombre para distinguir homónimos. La selección activa corresponde a la opción elegida explícitamente. | Aprobado; ver registro de implementación y pruebas |
| RF-003 | **Obtener y validar coordenadas.** Antes de consultar el tiempo, latitud y longitud deben ser numéricas, finitas y estar dentro de sus rangos geográficos. Si falta una coordenada o es inválida, no se solicita el pronóstico y se informa el problema de forma comprensible. | Aprobado; ver registro de implementación y pruebas |
| RF-004 | **Consultar meteorología por GET y JSON.** Al seleccionar una localidad válida, se consulta el contrato de pronóstico definido en ../architecture/ARCHITECTURE.md, se verifica la respuesta HTTP, se procesa JSON y se validan los datos antes de presentarlos. Se realiza una solicitud por localidad seleccionada, salvo reintento manual. Cada solicitud tiene timeout inicial de 10 segundos. | Aprobado; ver registro de implementación y pruebas |
| RF-005 | **Mostrar condiciones actuales.** Para una respuesta válida se presentan temperatura en °C, condición mediante texto e icono, nubosidad %, humedad relativa %, viento en km/h y fecha/hora de referencia local. El bloque se identifica claramente como condiciones actuales. Un valor faltante se muestra como «No disponible», nunca como cero artificial. | Aprobado; ver registro de implementación y pruebas |
| RF-006 | **Mostrar planificación de hoy y mañana.** Para cada día se presentan fecha local, amanecer, atardecer y probabilidad máxima diaria de precipitación. Los valores y fechas se interpretan en la zona horaria de la localidad. Los datos faltantes se muestran como «No disponible». El contenido de esta sección no se etiqueta como condición actual. | Aprobado; ver registro de implementación y pruebas |
| RF-007 | **Gestionar carga y concurrencia.** Informar carga, éxito y error. Todo cambio de texto cancela el debounce e invalida inmediatamente solicitudes y respuestas anteriores, antes del nuevo debounce, incluso con entrada inválida. Ninguna respuesta obsoleta modifica sugerencias, pronóstico, carga o errores. Menos de tres caracteres limpia las sugerencias y los estados pendientes. | Aprobado; ver CP-011, CP-017, CP-020 |
| RF-008 | **Gestionar errores.** Los errores de red, timeout, respuestas HTTP no exitosas —incluidos 400, 429 y 500— y datos inválidos producen un estado controlado y un mensaje comprensible. La persona puede reintentar manualmente. No se realizan reintentos automáticos inicialmente. | Aprobado; ver registro de implementación y pruebas |
| RF-009 | **Gestionar búsquedas sin resultados.** Si la geocodificación no devuelve coincidencias, se informa que no se encontraron localidades y no se solicita meteorología. El estado se distingue de carga y de error. | Aprobado; ver registro de implementación y pruebas |
| RF-010 | **Consultar otra localidad sin recargar.** Después de mostrar un resultado, la persona puede buscar y seleccionar otra localidad en la misma página. El nuevo flujo actualiza el resultado y respeta RF-007. | Aprobado; ver registro de implementación y pruebas |
| RF-011 | **Identificar y atribuir fuentes.** La interfaz identifica las fuentes de datos y presenta la atribución de Open-Meteo y GeoNames cuando corresponda. Antes de publicar se comprueba el texto de atribución requerido por las condiciones vigentes de los proveedores. | Aprobado; ver registro de implementación y pruebas |
| RF-012 | **Autocompletar con selección explícita.** input inicia búsquedas con debounce de 400 ms; presenta hasta cinco sugerencias con nombre, región y país disponibles, debajo del campo y sin superposición. Combobox editable con listbox/option, aria-expanded, aria-controls, aria-autocomplete y aria-activedescendant solo al recorrer opciones; foco DOM en el campo. Flechas recorren, Enter confirma solo la opción activa, Escape cierra e invalida la búsqueda de sugerencias pendiente, Tab mantiene navegación natural sin seleccionar. No hay opción activa inicial. Ratón o teclado confirman una localidad; se cierran sugerencias, se completa el campo sin disparar geocodificación y solo entonces se consulta meteorología. Se permite nueva búsqueda. Carga, ausencia de resultados, error y reintento manual siguen disponibles. | Ampliación aprobada; implementación y evidencia en esta intervención, CP-018 a CP-023 |

## Requisitos no funcionales

| ID | Requisito y criterio de aceptación | Estado |
|---|---|---|
| RNF-001 | **Usabilidad e idioma.** La interfaz, controles, estados y errores visibles están en español y distinguen claramente condiciones actuales de planificación diaria. | Aprobado; ver registro de implementación y pruebas |
| RNF-002 | **Responsividad.** Las funciones principales se pueden utilizar desde un ancho de 320 px sin pérdida de contenido o controles esenciales ni desplazamiento horizontal de la página. | Aprobado; ver registro de implementación y pruebas |
| RNF-003 | **Accesibilidad.** WCAG 2.2 AA es referencia de diseño. Las tareas principales admiten teclado, controles tienen nombres y etiquetas accesibles, los estados y errores se comunican perceptiblemente y se revisa el contraste. No se afirmará conformidad completa sin una evaluación correspondiente. | Aprobado; ver registro de implementación y pruebas |
| RNF-004 | **Seguridad.** Se usarán conexiones HTTPS; se validarán coordenadas y respuestas externas; los valores recibidos se insertarán en el DOM de forma segura. No habrá secretos ni credenciales privadas en el frontend. La validación se comprueba con datos inválidos y entradas inesperadas. | Aprobado; ver registro de implementación y pruebas |
| RNF-005 | **Mantenibilidad.** La coordinación, acceso a APIs y presentación se mantienen en las responsabilidades definidas para app.js, api.js y ui.js en ../architecture/ARCHITECTURE.md. Cualquier dependencia nueva requiere justificar necesidad, alternativas y coste de mantenimiento. | Aprobado; ver registro de implementación y pruebas |
| RNF-006 | **Compatibilidad.** La validación objetivo se realizará con versiones estables modernas de Chrome, Edge y Firefox disponibles al momento de probar. Safari se comprobará si existe un entorno de prueba. | Aprobado; ver registro de implementación y pruebas |
| RNF-007 | **Rendimiento y solicitudes.** Una geocodificación por texto normalizado vigente, mediante envío manual o debounce de 400 ms, sin duplicar consultas pendientes o resueltas por ambas vías. Escribir con pausas puede generar una consulta por texto distinto. Una solicitud meteorológica por selección explícita, salvo reintento manual. No consultar por entradas de menos de tres caracteres; cancelar e invalidar inmediatamente al editar. Sin reintentos automáticos y timeout de 10 segundos por solicitud. | Aprobado; ver CP-005, CP-006, CP-009, CP-011, CP-018 a CP-023 |
| RNF-008 | **Privacidad.** La aplicación no almacena datos personales ni solicita geolocalización del dispositivo. Informa que las solicitudes van directamente desde el navegador al proveedor externo, que podría recibir la dirección IP y los parámetros de consulta. | Aprobado; ver registro de implementación y pruebas |
| RNF-009 | **Costos.** El MVP no requiere pagos obligatorios ni servicios de pago para ejecutarse. Antes de publicar se revisan las condiciones de uso y límites de los servicios elegidos. | Aprobado; ver registro de implementación y pruebas |
| RNF-010 | **Ejecución y despliegue reproducibles.** Ejecución local documentada mediante el servidor HTTP estático de Python y despliegue previsto en GitHub Pages. La disponibilidad del despliegue se comprobará cuando se autorice esa fase. | Aprobado; ejecución local comprobada; despliegue pendiente |

## Reglas del producto

- **Regla 1 — Entrada de búsqueda:** quitar espacios externos y exigir tres caracteres; debounce de 400 ms para input y envío manual inmediato, compartiendo el flujo y evitando duplicados.
- **Regla 2 — Fechas locales:** usar las fechas locales de Open-Meteo, independientes del reloj del dispositivo. Priorizar current.time válido; verificar daily.time por fecha. Un par diario válido y consecutivo puede resolver el cruce de medianoche desde una referencia actual de las 23 h al día siguiente. Sin current.time solo un par diario coherente permite establecer la referencia; con información ambigua las fechas no disponibles no se inventan. La zona del navegador nunca convierte las horas del destino.
- **Regla 3 — Dato ausente:** un campo faltante, nulo o no válido se representa como «No disponible»; no se reemplaza por cero.
- **Regla 4 — Código meteorológico:** utilizar la clasificación WMO documentada por Open-Meteo. Para códigos desconocidos mostrar «Condición no disponible».
- **Regla 5 — Solicitudes más recientes:** editar el texto, incluso a menos de tres caracteres, invalida inmediatamente las respuestas anteriores. Escape cierra e invalida las sugerencias pendientes. La selección no provoca geocodificación.
- **Regla 6 — Reintentos:** los reintentos son manuales desde la interfaz; no hay reintento automático inicialmente.
- **Regla 7 — Datos actuales y diarios:** las condiciones actuales y la planificación de hoy y mañana se presentan en secciones diferenciadas.

## Fuera de alcance y evolución

Las funciones fuera del MVP se enumeran en PROJECT-BRIEF.md. No se convierten en requisitos de implementación ni se anticipan durante esta fase. Cualquier modificación posterior del alcance requiere actualizar los requisitos y su trazabilidad antes de implementar.
