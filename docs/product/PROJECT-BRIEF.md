# Resumen del proyecto

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado del documento:** En revisión para el cierre de la Fase 1.4
- **Idioma:** Español

## Propósito

Photo Weather Explorer es una aplicación web personal y educativa para ayudar a planificar salidas fotográficas mediante la consulta de localidades y su información meteorológica. También permite practicar y demostrar consumo de APIs REST, HTTP, JSON, JavaScript asíncrono y manejo de errores.

El proyecto servirá como evidencia técnica para una postulación al diplomado Desarrollador Fullstack de Agentes Conversacionales de Sistemas de Inteligencia Artificial de la Universidad del Desarrollo, mediante las Becas Capital Humano de CORFO.

## Problema y objetivo

Planificar una salida fotográfica requiere consultar la ubicación y condiciones meteorológicas pertinentes. El proyecto reunirá una búsqueda geográfica y una consulta meteorológica localizada en una interfaz en español, y permitirá estudiar cómo se construye, procesa y valida ese flujo desde el navegador.

**Objetivo:** entregar un MVP sencillo que permita buscar una localidad, seleccionar la coincidencia correcta y consultar las condiciones actuales y la planificación diaria de hoy y mañana en la zona horaria de esa localidad.

## Usuario

**Usuario principal:** persona que planifica una salida fotográfica y necesita consultar información meteorológica para una localidad.

El proyecto es además un ejercicio personal de aprendizaje. No se definen perfiles, roles ni cuentas de usuario.

## Alcance del MVP

La aplicación permitirá:

- Buscar localidades por nombre y presentar hasta cinco coincidencias geográficas.
- Distinguir coincidencias con nombre, país y región cuando esos datos estén disponibles.
- Seleccionar una localidad y validar sus coordenadas.
- Consultar Open-Meteo mediante solicitudes GET y procesar respuestas JSON.
- Mostrar condiciones meteorológicas actuales y planificación diaria para hoy y mañana.
- Gestionar carga, búsqueda vacía o sin resultados, errores de red, HTTP y datos inválidos.
- Consultar otra localidad sin recargar la página.
- Presentar una interfaz responsiva, accesible y en español, con atribución de fuentes.

Las condiciones actuales incluyen temperatura en °C, condición con texto e icono, nubosidad y humedad relativa en porcentaje, viento en km/h y fecha y hora de referencia. La planificación diaria incluye fecha, amanecer, atardecer y probabilidad máxima de precipitación del día. Las horas y fechas corresponden a la zona horaria de la localidad.

Las condiciones actuales se identificarán como actuales; no se presentarán como pronóstico de mañana.

## Fuera del alcance del MVP

- Horas dorada y azul, pronóstico extendido u horario.
- Favoritos, mapas interactivos o geolocalización del dispositivo.
- Autenticación, backend, base de datos o almacenamiento propio.
- Inteligencia artificial o integración con un portafolio fotográfico.
- Frameworks de frontend o arquitecturas complejas.

## Tecnologías e integraciones previstas

La aplicación será estática, con HTML5, CSS3, JavaScript nativo y ES Modules, Fetch API, async/await y JSON. Se prevé GitHub Pages como alojamiento. La herramienta para levantar un servidor HTTP estático local se decidirá durante la Fase 2.

Las integraciones previstas son las APIs de geocodificación y pronóstico de Open-Meteo. Se comprobarán en la Fase 2 la compatibilidad efectiva, disponibilidad de campos y comportamiento de los servicios. La atribución de Open-Meteo y GeoNames, según corresponda, y su texto definitivo se comprobarán antes de publicar.

## Restricciones y principios

- Clasificación: STATIC, con frontend interactivo y servicios externos.
- Las solicitudes se harán directamente desde el navegador hacia un proveedor externo. Este podría recibir la dirección IP y los parámetros de consulta.
- No se solicitará geolocalización ni se almacenarán datos personales en la aplicación.
- No se requieren credenciales privadas para las integraciones previstas; no se incorporarán archivos de entorno.
- El MVP no debe requerir pagos obligatorios.
- El alcance funcional y los criterios detallados se mantienen en REQUIREMENTS.md; la arquitectura y los contratos de integración, en ../architecture/ARCHITECTURE.md.

## Criterio general de éxito

El MVP estará listo para su revisión cuando cada requisito tenga criterios verificables, la implementación cumpla esos criterios y exista evidencia de las pruebas correspondientes. Este documento no afirma que la aplicación o sus pruebas estén completadas.
