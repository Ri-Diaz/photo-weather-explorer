# Contexto del proyecto

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado del proyecto:** consolidación documental completada; aplicación no implementada
- **Clasificación:** STATIC
- **Idioma:** español

## Propósito y objetivo

Photo Weather Explorer es una aplicación web personal y educativa para planificar salidas fotográficas mediante información meteorológica de localidades seleccionadas. El proyecto ejercita y demuestra consumo de APIs REST, HTTP, JSON, JavaScript, programación asíncrona y manejo de errores. También servirá como evidencia técnica para una postulación al diplomado Desarrollador Fullstack de Agentes Conversacionales de Sistemas de Inteligencia Artificial de la Universidad del Desarrollo, mediante las Becas Capital Humano de CORFO.

El MVP permitirá buscar una localidad, distinguir y seleccionar una coincidencia, validar coordenadas y consultar condiciones actuales y planificación de hoy y mañana, respetando la zona horaria de esa localidad. El alcance completo y las exclusiones se describen en docs/product/PROJECT-BRIEF.md.

## Estado y fases

- Fase 0: completada.
- Fase 1.1: completada.
- Fase 1.2: completada.
- Fase 1.3: completada.
- Fase 1.4: completada.
- Fase 1.5: en curso; corresponde al primer commit documental y su publicación en GitHub.
- Fase 1.6: pendiente.
- Fases 2 a 6: pendientes.

La aplicación aún no está implementada. No se han verificado las APIs ni ejecutado los casos de prueba. No se ha configurado ni activado GitHub Pages.

La documentación fue adaptada mediante Codex, revisada de forma independiente mediante Antigravity y corregida posteriormente.

## Arquitectura objetivo

Aplicación web estática ejecutada en el navegador, con HTML5, CSS3, JavaScript nativo, ES Modules, Fetch API, async/await y JSON. Las solicitudes HTTPS se harán directamente desde el navegador a Open-Meteo. No hay backend, base de datos, autenticación, geolocalización ni almacenamiento propio previstos.

La estructura de implementación futura y los parámetros de integración están en docs/architecture/ARCHITECTURE.md:

- app.js coordinará flujo, estados y concurrencia.
- api.js construirá solicitudes y gestionará HTTP, JSON, timeout y validación.
- ui.js presentará información y actualizará el DOM de forma segura.

Las condiciones actuales y la planificación diaria se mantendrán diferenciadas. Fechas y horas corresponderán a la zona horaria de la localidad. El detalle de requisitos y criterios está en docs/product/REQUIREMENTS.md.

## Decisiones activas

- Requisitos RF-001 a RF-011 y RNF-001 a RNF-010: aprobados, pendientes de implementación y verificación. Los 17 casos CP-001 a CP-017 están pendientes de ejecución.
- Navegadores: versiones estables modernas de Chrome, Edge y Firefox; Safari se comprobará si hay entorno de prueba.
- Accesibilidad: WCAG 2.2 AA como referencia de diseño, sin afirmar conformidad total antes de evaluarla.
- Solicitudes: una geocodificación por búsqueda válida y un pronóstico por localidad seleccionada, salvo reintento manual. Timeout inicial de 10 segundos; no hay reintentos automáticos.
- Búsquedas: recortar espacios y exigir tres caracteres como mínimo. Una respuesta antigua no puede reemplazar una solicitud más reciente; el mecanismo se decidirá durante la implementación.
- Datos faltantes: «No disponible»; nunca se reemplazan artificialmente por cero. Código meteorológico desconocido: «Condición no disponible».
- Ejecución local: servidor HTTP estático; herramienta pendiente de definición en Fase 2. Despliegue previsto en GitHub Pages.
- Privacidad: sin almacenamiento de datos personales ni geolocalización. Los proveedores externos podrían recibir la dirección IP y los parámetros de consulta.
- Atribución: Open-Meteo y GeoNames según corresponda; texto definitivo pendiente de comprobación antes de publicar.

La fuente detallada para comportamiento y aceptación es docs/product/REQUIREMENTS.md. La arquitectura y los contratos de integración están en docs/architecture/ARCHITECTURE.md. Los casos y evidencias previstas están en docs/engineering/TEST-STRATEGY.md.

## Estructura documental actual

- README.md: presentación pública y estado del proyecto.
- docs/product/PROJECT-BRIEF.md: problema, objetivos, usuario y alcance.
- docs/product/REQUIREMENTS.md: requisitos, reglas y criterios de aceptación.
- docs/architecture/ARCHITECTURE.md: arquitectura y contratos técnicos.
- docs/engineering/TEST-STRATEGY.md: validación y trazabilidad.
- AGENTS.md: instrucciones para asistentes de desarrollo.

No existen archivos de aplicación, suites de pruebas, backend, persistencia ni CI/CD.
