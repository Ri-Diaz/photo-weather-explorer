# Arquitectura

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado de arquitectura:** Aprobada; implementación pendiente
- **Perfil:** STATIC

Esta arquitectura aprobada describe el objetivo de diseño, no un sistema ya implementado. Los requisitos de comportamiento y aceptación están en ../product/REQUIREMENTS.md.

## Estilo y límites del sistema

Aplicación web estática con frontend modular ejecutado en el navegador. El navegador consulta directamente las APIs HTTPS de Open-Meteo. GitHub Pages es el destino previsto de archivos estáticos; no está activado.

No se contempla servidor propio, backend, base de datos, autenticación, almacenamiento de datos ni credenciales privadas. No se incorporarán frameworks ni dependencias de ejecución para el MVP sin una necesidad aprobada.

Flujo de alto nivel:

Persona usuaria → interfaz del navegador → módulo de aplicación → módulo API → servicios Open-Meteo → validación y transformación de respuesta → módulo de interfaz.

## Estructura objetivo

La estructura prevista para una fase posterior es:

- index.html: estructura semántica de la página.
- css/styles.css: estilos y comportamiento responsivo.
- js/app.js: coordinación del flujo, estados de búsqueda y control de solicitudes vigentes.
- js/api.js: construcción de solicitudes, Fetch, timeout, manejo HTTP, parseo JSON y validación de respuestas externas.
- js/ui.js: presentación de información, interacción y actualización segura del DOM.
- assets/: recursos visuales locales, si se requieren.

Esta estructura todavía no existe y no se crearán sus archivos durante la consolidación documental.

### Responsabilidades y dependencias

| Módulo | Responsabilidad | Puede depender de |
|---|---|---|
| app.js | Coordinar búsqueda, selección, consulta, estados y prevención de resultados obsoletos. | api.js, ui.js |
| api.js | Construir URLs, solicitar datos, aplicar timeout de 10 segundos, comprobar HTTP y validar JSON. | Fetch API y funciones nativas |
| ui.js | Mostrar coincidencias, datos, estados y mensajes; manejar interacción y renderizar texto externo con seguridad. | DOM y CSS |
| index.html y styles.css | Proveer estructura semántica y presentación responsiva. | Recursos locales |

La interfaz no construye solicitudes a los proveedores; app.js coordina el caso de uso y api.js concentra la comunicación externa.

## Integraciones externas

Las consultas usan GET y JSON directamente desde el navegador. Los parámetros definidos aquí son el contrato previsto para la Fase 2; su compatibilidad y disponibilidad efectiva deben comprobarse antes de declararlos validados.

### Geocoding API

- Endpoint: https://geocoding-api.open-meteo.com/v1/search
- Parámetros: name (entrada recortada), count=5, language=es, format=json.
- Datos usados: id, name, latitude, longitude, country, admin1 cuando esté disponible y timezone cuando esté disponible.
- Documentación de referencia para verificar en Fase 2: https://open-meteo.com/en/docs/geocoding-api.
- Respuesta sin coincidencias: resultados vacíos; no se consulta el pronóstico.
- Se solicita una vez por búsqueda válida. No se envía la consulta si, tras quitar espacios externos, tiene menos de tres caracteres.

### Weather Forecast API

- Endpoint: https://api.open-meteo.com/v1/forecast
- Parámetros: latitude y longitude validadas; timezone=auto; forecast_days=2; temperature_unit=celsius; wind_speed_unit=kmh; timeformat=iso8601.
- Variables actuales: temperature_2m, relative_humidity_2m, weather_code, cloud_cover y wind_speed_10m.
- Variables diarias: sunrise, sunset y precipitation_probability_max.
- La fecha y hora de las respuestas se interpretan en la zona horaria de la localidad proporcionada por el servicio.
- Se solicita una vez por localidad seleccionada, excepto reintento manual.
- Documentación y condiciones de uso que se revisarán antes de validar o publicar: https://open-meteo.com/en/docs y https://open-meteo.com/en/terms.

Las unidades de presentación son °C, %, km/h y fechas y horas locales. Para códigos meteorológicos se usará la clasificación WMO documentada por Open-Meteo; si el código no se reconoce, se mostrará «Condición no disponible». Los campos faltantes o inválidos se mostrarán como «No disponible», nunca como cero artificial.

La atribución visible identificará Open-Meteo y GeoNames cuando corresponda. El texto definitivo se verificará contra las condiciones y recomendaciones de los proveedores antes de publicar.

## Flujo de solicitudes y estados

1. La interfaz recibe una entrada, elimina espacios externos y valida que tenga al menos tres caracteres.
2. app.js solicita a api.js la búsqueda geográfica. La interfaz informa carga y presenta coincidencias diferenciables.
3. La persona elige una localidad. Se validan latitud y longitud finitas y dentro de sus rangos geográficos.
4. api.js solicita el pronóstico con los parámetros previstos y valida HTTP, JSON, estructura y valores.
5. app.js impide que una respuesta de una acción anterior reemplace el estado de una búsqueda posterior. El mecanismo (por ejemplo, invalidar resultados por identificador de solicitud o cancelación) se definirá durante la implementación.
6. ui.js presenta condiciones actuales y datos diarios en secciones distintas, o un mensaje de error o dato no disponible según corresponda.

Cada solicitud tiene timeout inicial de 10 segundos. Los errores de red, timeout, respuestas HTTP no exitosas —incluidos 400, 429 y 500—, JSON ilegible y estructuras inesperadas se convierten en estados controlados. La persona puede reintentar manualmente; no se reintenta automáticamente. El timeout y la política se revisarán con las pruebas de integración.

## Seguridad y privacidad

- Toda comunicación externa debe usar HTTPS.
- La respuesta del proveedor es dato no confiable: validar coordenadas, tipos y rangos; no insertar texto externo como HTML.
- No incluir secretos, tokens ni credenciales en JavaScript, el repositorio o la configuración del frontend.
- No solicitar geolocalización ni persistir datos personales en almacenamiento del navegador.
- Informar que las solicitudes parten directamente del navegador y que el proveedor puede recibir dirección IP y parámetros de consulta, incluida la localidad o coordenadas.
- No se añade telemetría, analítica ni registro propio en el MVP.

## Riesgos y verificaciones pendientes

| Riesgo | Tratamiento previsto | Estado |
|---|---|---|
| Disponibilidad, límites o cambios del proveedor | Mostrar error controlado, permitir reintento manual y revisar condiciones antes de publicar. | Pendiente de Fase 2 |
| CORS o restricciones del navegador | Probar solicitudes desde un navegador mediante HTTPS antes de fijar el contrato operativo. | Pendiente de Fase 2 |
| Error de red, HTTP, timeout o respuesta inválida | Validar y presentar un estado comprensible; probar desconexión, 400, 429, 500 y datos inesperados. | Pendiente |
| Zona horaria o cambio de fecha local | Usar la zona horaria informada por el pronóstico y comprobar una ubicación en otro huso. | Pendiente |
| Respuestas fuera de orden | Descartar resultados de búsquedas anteriores al actualizar la búsqueda más reciente. | Requisito aprobado; implementación pendiente |

## Ejecución y publicación

En local se utilizará un servidor HTTP estático para servir ES Modules; la herramienta concreta se definirá en la Fase 2. Se prevé GitHub Pages para alojar los archivos estáticos. No se ha configurado ni activado el despliegue.

No se define CI/CD ni una infraestructura de servidor. Los procedimientos reproducibles se completarán cuando la implementación y la configuración del alojamiento se realicen y verifiquen.
