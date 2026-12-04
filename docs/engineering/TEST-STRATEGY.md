# Estrategia de pruebas

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Perfil:** STATIC
- **Estado:** Todos los casos pendientes

Esta estrategia define la evidencia necesaria para verificar los requisitos de ../product/REQUIREMENTS.md. No se han ejecutado pruebas y no se seleccionan herramientas automatizadas durante esta fase.

## Enfoque

La validación será proporcional al riesgo y combinará:

- **Pruebas manuales de flujo:** búsquedas, selección, presentación, teclado, tamaños de pantalla y publicación.
- **Pruebas de transformación de datos:** validación de coordenadas, normalización de campos, fechas locales, códigos meteorológicos, valores faltantes y desconocidos.
- **Pruebas de integración:** solicitudes HTTP y tratamiento de respuestas exitosas, fallidas, lentas, inválidas y fuera de orden. Se podrán simular respuestas para que la verificación sea reproducible; la comprobación de compatibilidad real con Open-Meteo pertenece a la Fase 2.
- **Revisión documental y de implementación:** seguridad del renderizado, ausencia de almacenamiento o geolocalización, atribución y separación modular.

La herramienta de servidor local se decidirá durante la Fase 2. No se requiere que las pruebas dependan de Internet real, salvo las verificaciones explícitas de integración y publicación.

## Casos de prueba

Todos los casos tienen estado **Pendiente**. No se atribuye resultado a una ejecución inexistente.

| ID | Caso y resultado esperado | Requisitos | Tipo |
|---|---|---|---|
| CP-001 | Buscar Cabildo; se muestran coincidencias pertinentes, se selecciona una y se validan sus coordenadas. | RF-001, RF-002, RF-003 | Manual e integración |
| CP-002 | Buscar Santiago; coincidencias geográficas con el mismo nombre se distinguen usando país y región disponibles. | RF-001, RF-002, RF-003 | Manual e integración |
| CP-003 | Buscar una localidad extranjera; se presentan y seleccionan resultados sin asumir que son de Chile. | RF-001, RF-002, RF-003, RNF-006 | Manual e integración |
| CP-004 | Buscar una localidad inexistente; se informa que no hay resultados y no se consulta el pronóstico. | RF-001, RF-009 | Manual e integración |
| CP-005 | Enviar búsqueda vacía, con espacios o de menos de tres caracteres; se normaliza la entrada y no se realiza solicitud externa. Con una entrada válida se hace una geocodificación. | RF-001, RNF-007 | Manual e integración |
| CP-006 | Seleccionar una localidad válida; se realiza una solicitud meteorológica para esa selección y se presentan los campos actuales y diarios con atribución visible. | RF-002, RF-003, RF-004, RF-005, RF-006, RF-011, RNF-007 | Manual e integración |
| CP-007 | Comparar las fechas mostradas de hoy y mañana con la zona horaria de la localidad, incluyendo la referencia temporal de condiciones actuales. | RF-005, RF-006, RNF-001, RNF-006 | Transformación de datos y manual |
| CP-008 | Simular desconexión de red durante geocodificación y durante pronóstico; se muestra y limpia el estado de carga, se informa error controlado y se permite reintento manual. | RF-004, RF-007, RF-008 | Integración |
| CP-009 | Simular respuestas HTTP no exitosas 400, 429 y 500, tanto durante la geocodificación como durante la consulta meteorológica, y timeout de 10 segundos; se presenta un error comprensible y no hay reintento automático. | RF-004, RF-008, RNF-007 | Integración |
| CP-010 | Probar campos ausentes, tipos o valores inesperados, coordenadas fuera de rango y códigos meteorológicos desconocidos; los campos faltantes muestran «No disponible», códigos desconocidos «Condición no disponible», los ceros reales se conservan y el contenido externo no se interpreta como HTML. | RF-003, RF-004, RF-005, RF-006, RF-008, RNF-004 | Transformación de datos e integración |
| CP-011 | Ejecutar búsquedas consecutivas y resolver primero una respuesta antigua; el resultado visible corresponde a la solicitud más reciente. | RF-001, RF-007, RF-010, RNF-007 | Integración |
| CP-012 | Consultar una ubicación con zona horaria distinta a la del navegador; los días y horas corresponden a la localidad. | RF-005, RF-006, RNF-006 | Transformación de datos e integración |
| CP-013 | Verificar textos en español, distinción de datos actuales y diarios, interfaz desde 320 px y navegación mediante teclado. Confirmar etiquetas y nombres accesibles y que tecnologías de asistencia perciban los estados dinámicos de carga, error y ausencia de resultados. Revisar contraste conforme a los criterios aplicables de WCAG 2.2 AA, utilizando una herramienta de comprobación cuando corresponda. No declarar conformidad completa ni certificación. | RNF-001, RNF-002, RNF-003 | Manual |
| CP-014 | Antes de publicar, verificar condiciones de uso y límites vigentes del servicio gratuito de Open-Meteo y ausencia de servicios de pago obligatorios. Reproducir la ejecución local siguiendo las instrucciones documentadas y verificar publicación y funcionamiento mediante GitHub Pages. La herramienta de servidor HTTP local se definirá en Fase 2. | RF-011, RNF-004, RNF-006, RNF-009, RNF-010 | Manual de despliegue |
| CP-015 | Revisar errores de ejecución en versiones estables modernas de Chrome, Edge y Firefox y Safari si hay entorno; registrar las versiones exactas al ejecutar. La revisión estática del código debe comprobar separación de responsabilidades entre app.js, api.js y ui.js, dependencias coherentes con la arquitectura, ausencia de dependencias circulares o innecesarias y ausencia de bibliotecas externas sin justificación. | RF-008, RNF-005, RNF-006 | Manual, revisión estática e inspección de interfaz |
| CP-016 | Revisar solicitudes del navegador, almacenamiento y permisos: no solicitar geolocalización ni persistir datos personales; informar sobre envío directo al proveedor, posible recepción de IP/parámetros y atribución aplicable. | RF-011, RNF-004, RNF-008 | Manual y revisión |
| CP-017 | **Estados de carga durante solicitudes lentas.** Simular latencia controlada durante geocodificación e información meteorológica, incluyendo finalización correcta antes del timeout y una solicitud que alcanza el timeout configurado. | RF-007 | Integración y comprobación manual de interfaz |

Resultados esperados de CP-017:

- El indicador de carga aparece al comenzar la solicitud y permanece visible mientras está pendiente.
- No se presentan resultados anteriores como si correspondieran a la solicitud actual.
- El indicador desaparece al finalizar correctamente o producirse un error.
- Si se alcanza el timeout, se presenta un mensaje comprensible y se permite reintentar manualmente.
- La interfaz no queda bloqueada permanentemente.

**Estado de CP-017:** Pendiente.

## Trazabilidad requisito–prueba

Cada requisito obligatorio tiene al menos una estrategia de verificación. Las referencias a CP indican casos planificados, no resultados.

| Requisito | Casos |
|---|---|
| RF-001 | CP-001, CP-002, CP-003, CP-004, CP-005, CP-011 |
| RF-002 | CP-001, CP-002, CP-003, CP-006 |
| RF-003 | CP-001, CP-002, CP-003, CP-006, CP-010 |
| RF-004 | CP-006, CP-008, CP-009, CP-010 |
| RF-005 | CP-006, CP-007, CP-010, CP-012 |
| RF-006 | CP-006, CP-007, CP-010, CP-012 |
| RF-007 | CP-008, CP-011, CP-017 |
| RF-008 | CP-008, CP-009, CP-010, CP-015 |
| RF-009 | CP-004 |
| RF-010 | CP-011 |
| RF-011 | CP-006, CP-014, CP-016 |
| RNF-001 | CP-007, CP-013 |
| RNF-002 | CP-013 |
| RNF-003 | CP-013 |
| RNF-004 | CP-010, CP-014, CP-016 |
| RNF-005 | CP-015 |
| RNF-006 | CP-003, CP-007, CP-012, CP-014, CP-015 |
| RNF-007 | CP-005, CP-006, CP-009, CP-011 |
| RNF-008 | CP-016 |
| RNF-009 | CP-014 |
| RNF-010 | CP-014 |

## Criterios de cierre de pruebas

Un caso solo podrá marcarse como ejecutado cuando exista evidencia de su resultado. La revisión final deberá comprobar criterios de aceptación, errores y casos límite relevantes, comportamiento móvil y accesible, atribución, y que no queden errores de ejecución no controlados. El estado actual de todos los casos continúa pendiente.
