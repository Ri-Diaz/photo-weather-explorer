# Contexto del proyecto

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado del proyecto:** MVP aprobado para commit y publicación; ejecución del commit, publicación y validación del despliegue pendientes
- **Clasificación:** STATIC
- **Idioma:** español

## Propósito y objetivo

Photo Weather Explorer es una aplicación web personal y educativa para planificar salidas fotográficas mediante información meteorológica de localidades seleccionadas. El proyecto ejercita y demuestra consumo de APIs REST, HTTP, JSON, JavaScript, programación asíncrona y manejo de errores. También servirá como evidencia técnica para una postulación al diplomado Desarrollador Fullstack de Agentes Conversacionales de Sistemas de Inteligencia Artificial de la Universidad del Desarrollo, mediante las Becas Capital Humano de CORFO.

El MVP permitirá buscar una localidad, distinguir y seleccionar una coincidencia, validar coordenadas y consultar condiciones actuales y planificación de hoy y mañana, respetando la zona horaria de esa localidad. El alcance completo y las exclusiones se describen en docs/product/PROJECT-BRIEF.md.

## Estado y fases

- Fase 0: completada.
- Fase 1: completada.
- Subfases 1.1 a 1.6: completadas.
- Commit documental 090833b: publicado y sincronizado con origin/main.
- Codex: operativo en Visual Studio Code.
- Antigravity: auditoría inicial «APTO CON CORRECCIONES» seguida de auditoría diferencial final «APTO PARA PUBLICACIÓN», según confirmación del propietario. Los seis hallazgos originales están cerrados; cero hallazgos críticos, altos o medios.
- Ejercicios prácticos de ambas APIs con Fetch y async/await desde origen HTTP local realizados y encadenamiento comprobado, según el propietario y la evidencia de integración local.
- Aprendizaje pendiente integrado en la implementación; no se declaran nuevas fases cerradas automáticamente.
- Implementación del MVP local realizada; el propietario confirma diez pruebas de aceptación personal completadas satisfactoriamente. La evidencia automatizada y de integración está registrada en TEST-STRATEGY.md.
- Correcciones de los seis hallazgos y autocompletado aplicados en esta intervención autorizada. Se ejecutaron 13 pruebas de API y fechas y 16 grupos funcionales en Chrome y Edge, incluidos debounce, teclado, éxito lento y timeout; sin excepciones no controladas. El registro detallado está en TEST-STRATEGY.md.
- Cierre previo a publicación: auditoría diferencial confirma 13/13 pruebas automatizadas, 16 grupos funcionales en Chrome y Edge, cuatro anchos de pantalla y consultas reales a Open-Meteo. Este cierre es documental; no se repite la suite.
- MVP aprobado para commit y publicación; ambos pasos siguen pendientes de ejecución. GitHub Pages aún no está configurado ni operativo.
- Se conservan pendientes lector de pantalla y evaluación completa de accesibilidad, Firefox, Safari, permisos del perfil habitual y validación del despliegue público. No se declara certificación WCAG.

La aplicación está implementada localmente. Hay evidencia de APIs reales y pruebas automatizadas; su alcance individual y los pendientes están en TEST-STRATEGY.md. No se ha configurado ni activado GitHub Pages.

La documentación fue adaptada mediante Codex, revisada de forma independiente mediante Antigravity y corregida posteriormente.

## Arquitectura objetivo

Aplicación web estática ejecutada en el navegador, con HTML5, CSS3, JavaScript nativo, ES Modules, Fetch API, async/await y JSON. Las solicitudes HTTPS se harán directamente desde el navegador a Open-Meteo. No hay backend, base de datos, autenticación, geolocalización ni almacenamiento propio previstos.

La estructura implementada y los parámetros de integración están en docs/architecture/ARCHITECTURE.md:

- app.js coordina flujo, estados, debounce y concurrencia.
- api.js construye solicitudes y gestiona HTTP, JSON, timeout y validación.
- ui.js presenta información y actualiza el DOM de forma segura; administra interacción del combobox.

Las condiciones actuales y la planificación diaria se mantendrán diferenciadas. Fechas y horas corresponderán a la zona horaria de la localidad. El detalle de requisitos y criterios está en docs/product/REQUIREMENTS.md.

## Decisiones activas

- Requisitos RF-001 a RF-011 y RNF-001 a RNF-010: baseline aprobado, implementado con verificaciones locales y pendientes documentados. RF-012 añade autocompletado autorizado. CP-018 a CP-023 cubren la ampliación y la política temporal; el registro de pruebas distingue resultados previos y nuevos.
- Navegadores: versiones estables modernas de Chrome, Edge y Firefox; Safari se comprobará si hay entorno de prueba.
- Accesibilidad: WCAG 2.2 AA como referencia de diseño, sin afirmar conformidad total antes de evaluarla.
- Solicitudes: geocodificación con debounce de 400 ms o búsqueda manual inmediata, sin duplicar el mismo texto pendiente o resuelto en el flujo vigente; un pronóstico por selección explícita. Reintentos manuales, timeout de 10 segundos y cancelación/invalidez inmediata al editar.
- Búsquedas: recortar espacios y exigir tres caracteres; un identificador de flujo y AbortController impiden respuestas obsoletas, incluso durante el debounce o tras entrada inválida.
- Datos faltantes: «No disponible»; nunca se reemplazan artificialmente por cero. Código meteorológico desconocido: «Condición no disponible».
- Referencia temporal: fechas locales de current.time y ventana daily.time validada; no se usa el reloj del dispositivo para decidir hoy y mañana. El caso de medianoche y las inconsistencias están especificados y probados en CP-023.
- Ejecución local: servidor HTTP estático de Python comprobado. Despliegue previsto en GitHub Pages, aún pendiente.
- Privacidad: sin almacenamiento de datos personales ni geolocalización. Los proveedores externos podrían recibir la dirección IP y los parámetros de consulta.
- Atribución visible: Open-Meteo, GeoNames y CC BY 4.0. Según confirmación del propietario, las condiciones de Open-Meteo fueron revalidadas el 14 de diciembre de 2026 mediante las páginas oficiales de [términos](https://open-meteo.com/en/terms) y [precios](https://open-meteo.com/en/pricing).

La fuente detallada para comportamiento y aceptación es docs/product/REQUIREMENTS.md. La arquitectura y los contratos de integración están en docs/architecture/ARCHITECTURE.md. Los casos y evidencias previstas están en docs/engineering/TEST-STRATEGY.md.

## Estructura documental actual

- README.md: presentación pública y estado del proyecto.
- docs/product/PROJECT-BRIEF.md: problema, objetivos, usuario y alcance.
- docs/product/REQUIREMENTS.md: requisitos, reglas y criterios de aceptación.
- docs/architecture/ARCHITECTURE.md: arquitectura y contratos técnicos.
- docs/engineering/TEST-STRATEGY.md: validación y trazabilidad.
- AGENTS.md: instrucciones para asistentes de desarrollo.

Existen index.html, css/styles.css, js/app.js, js/api.js, js/ui.js y pruebas sin dependencias en tests/. No hay backend, persistencia ni CI/CD.
