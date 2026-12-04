# Instrucciones para asistentes de desarrollo

Estas instrucciones se aplican a Photo Weather Explorer. El proyecto utiliza desarrollo incremental y SDD simplificado. Las fuentes y responsabilidades documentales aplicables están enumeradas en PROJECT-CONTEXT.md.

## Antes de cambiar el proyecto

1. Leer PROJECT-CONTEXT.md y docs/product/REQUIREMENTS.md.
2. Leer el documento pertinente al cambio: docs/product/PROJECT-BRIEF.md para alcance; docs/architecture/ARCHITECTURE.md para arquitectura e integraciones; docs/engineering/TEST-STRATEGY.md para validación.
3. Revisar la estructura y el estado actuales del repositorio. Distinguir planes de implementación de funcionalidades existentes.
4. Confirmar que la tarea corresponde a la fase autorizada. No avanzar de fase sin autorización del usuario.

Las responsabilidades de cada documento se describen en PROJECT-CONTEXT.md. Si los documentos parecen contradecirse, identificar el conflicto y respetar la autoridad temática correspondiente. No inventar decisiones permanentes.

## Forma de trabajo

- Trabajar de manera incremental, manteniendo simplicidad y el alcance aprobado.
- Mantener la trazabilidad requisito → criterio de aceptación → implementación → prueba → evidencia.
- Priorizar HTML, CSS y JavaScript nativo y las responsabilidades de módulos aprobadas.
- No agregar dependencias sin necesidad concreta, evaluación de alternativas y justificación.
- No incorporar frameworks, backend, persistencia, autenticación o funciones fuera del MVP.
- No introducir secretos ni credenciales en el frontend, el repositorio o archivos de entorno.
- No modificar archivos ajenos al alcance autorizado.
- Mantener documentación y mensajes de interfaz en español.
- No afirmar que una función está implementada o que una prueba pasó sin evidencia verificable.
- Explicar cambios relevantes y los comandos de validación ejecutados.
- No realizar commits, publicaciones, despliegues ni activar GitHub Pages sin autorización expresa.

## Integraciones, seguridad y datos

Las solicitudes previstas se realizan directamente desde el navegador hacia proveedores externos. Tratar las respuestas como datos no confiables: validar coordenadas y campos, presentar datos faltantes como «No disponible» y renderizar contenido externo de forma segura. No solicitar geolocalización ni almacenar datos personales. No añadir credenciales privadas; las APIs previstas no las requieren.

La disponibilidad, CORS, campos y comportamiento efectivo de los servicios deben comprobarse en la fase autorizada para ello. No documentar esas verificaciones como completadas antes de realizarlas.

## Pruebas y fases

Mantener los casos de prueba y su estado en docs/engineering/TEST-STRATEGY.md. Los casos existentes están pendientes hasta contar con evidencia de ejecución. Añadir o ejecutar validaciones solo dentro del alcance y fase autorizados. No seleccionar herramientas, instalar dependencias o configurar CI/CD sin necesidad aprobada.

La subfase 1.4 permanece abierta hasta que el usuario apruebe la revisión final de los documentos.
