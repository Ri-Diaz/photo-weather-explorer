# Arquitectura

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Estado de arquitectura:** Aprobada; estructura del MVP implementada localmente
- **Perfil:** STATIC

Esta arquitectura aprobada se conserva en la implementación integral autorizada el 14 de diciembre de 2026. Los requisitos de comportamiento y aceptación están en ../product/REQUIREMENTS.md. La evidencia de verificación y sus límites están en ../engineering/TEST-STRATEGY.md.

## Estilo y límites del sistema

Aplicación web estática con frontend modular ejecutado en el navegador. El navegador consulta directamente las APIs HTTPS de Open-Meteo. GitHub Pages es el destino previsto de archivos estáticos; no está activado.

No se contempla servidor propio, backend, base de datos, autenticación, almacenamiento de datos ni credenciales privadas. No se incorporarán frameworks ni dependencias de ejecución para el MVP sin una necesidad aprobada.

Flujo de alto nivel:

Persona usuaria → interfaz del navegador → módulo de aplicación → módulo API → servicios Open-Meteo → validación y transformación de respuesta → módulo de interfaz.

## Estructura objetivo

La estructura implementada es:

- index.html: estructura semántica de la página.
- css/styles.css: estilos y comportamiento responsivo.
- js/app.js: coordinación del flujo, estados de búsqueda y control de solicitudes vigentes.
- js/api.js: construcción de solicitudes, Fetch, timeout, manejo HTTP, parseo JSON y validación de respuestas externas.
- js/ui.js: presentación de información, interacción y actualización segura del DOM.
- assets/: recursos visuales locales, si se requieren.

Los recursos SVG se definen localmente en HTML y ui.js; no se requiere assets/. Se añade tests/ únicamente para verificaciones con funciones nativas de Node.js y un navegador instalado, sin dependencias externas ni cambios en las responsabilidades de los módulos.

### Responsabilidades y dependencias

| Módulo | Responsabilidad | Puede depender de |
|---|---|---|
| app.js | Coordinar búsqueda, selección, consulta, estados y prevención de resultados obsoletos. | api.js, ui.js |
| api.js | Construir URLs, solicitar datos, aplicar timeout de 10 segundos, comprobar HTTP y validar JSON. | Fetch API y funciones nativas |
| ui.js | Mostrar coincidencias, datos, estados y mensajes; manejar interacción y renderizar texto externo con seguridad. | DOM y CSS |
| index.html y styles.css | Proveer estructura semántica y presentación responsiva. | Recursos locales |

La interfaz no construye solicitudes a los proveedores; app.js coordina el caso de uso y api.js concentra la comunicación externa.

## Integraciones externas

Las consultas usan GET y JSON directamente desde el navegador. El contrato siguiente se implementó y se comprobó desde un origen HTTP local con las dos APIs reales; la evidencia está en TEST-STRATEGY.md. Esto no valida todavía el origen de GitHub Pages.

### Geocoding API

- Endpoint: https://geocoding-api.open-meteo.com/v1/search
- Parámetros: name (entrada recortada), count=5, language=es, format=json.
- Datos usados: id, name, latitude, longitude, country, admin1 cuando esté disponible y timezone cuando esté disponible.
- Documentación de referencia del contrato comprobado localmente: https://open-meteo.com/en/docs/geocoding-api.
- Respuesta sin coincidencias: resultados vacíos; no se consulta el pronóstico.
- input usa debounce de 400 ms en app.js; el envío manual cancela esa espera y consulta inmediatamente. Ambas vías comparten searchLocations y no duplican un texto normalizado pendiente o resuelto en el flujo vigente. Una edición cancela e invalida inmediatamente, antes del siguiente debounce. Menos de tres caracteres limpia las sugerencias sin consultar. El reintento tras error sigue siendo manual.

### Weather Forecast API

- Endpoint: https://api.open-meteo.com/v1/forecast
- Parámetros: latitude y longitude validadas; timezone=auto; forecast_days=2; temperature_unit=celsius; wind_speed_unit=kmh; timeformat=iso8601.
- Variables actuales: temperature_2m, relative_humidity_2m, weather_code, cloud_cover y wind_speed_10m.
- Variables diarias: sunrise, sunset y precipitation_probability_max.
- La fecha y hora de las respuestas se interpretan en la zona horaria de la localidad proporcionada por el servicio.
- Se solicita una vez por localidad seleccionada, excepto reintento manual.
- Documentación del contrato revisado localmente y condiciones que deben volver a comprobarse antes de publicar: https://open-meteo.com/en/docs y https://open-meteo.com/en/terms.

Las unidades de presentación son °C, %, km/h y fechas y horas locales. Para códigos meteorológicos se usará la clasificación WMO documentada por Open-Meteo; si el código no se reconoce, se mostrará «Condición no disponible». Los campos faltantes o inválidos se mostrarán como «No disponible», nunca como cero artificial.

La atribución visible identifica Open-Meteo, GeoNames y CC BY 4.0. La documentación y condiciones se revisaron el 14 de diciembre de 2026; deberán volver a comprobarse antes de publicar.

## Flujo de solicitudes y estados

1. La interfaz recibe una entrada, elimina espacios externos y valida que tenga al menos tres caracteres.
2. app.js solicita a api.js la búsqueda geográfica. La interfaz informa carga y presenta coincidencias diferenciables.
3. La persona elige una localidad. Se validan latitud y longitud finitas y dentro de sus rangos geográficos.
4. api.js solicita el pronóstico con los parámetros previstos y valida HTTP, JSON, estructura y valores.
5. app.js cancela la solicitud previa con AbortController e incrementa un identificador de flujo al editar, antes del debounce, incluso con entrada inválida. Antes de modificar el DOM comprueba ese identificador. También invalida el pronóstico anterior. El envío manual del mismo texto pendiente o resuelto reutiliza el flujo vigente; solo el reintento manual tras error permite repetirlo. No hay caché persistente: cambiar el texto inicia otro flujo.
6. ui.js presenta condiciones actuales y datos diarios en secciones distintas, o un mensaje de error o dato no disponible según corresponda.

Cada solicitud tiene timeout de 10 segundos, que cubre Fetch y la lectura del cuerpo JSON mediante AbortController. Los errores de red, timeout, respuestas HTTP no exitosas —incluidos 400, 429 y 500—, JSON ilegible y estructuras inesperadas se convierten en estados controlados. La persona puede reintentar manualmente; no se reintenta automáticamente.

api.js valida números finitos, rangos de coordenadas y porcentajes, unidades recibidas y cadenas ISO locales. Mantiene los ceros reales. Una estructura global inválida produce error; campos parciales inválidos se normalizan a null. Las coordenadas seleccionadas se conservan aunque el pronóstico corresponda al centro de otra celda meteorológica.

La referencia diaria se obtiene del proveedor, sin usar el reloj del dispositivo: current.time local válido tiene prioridad. daily.time se relaciona por fecha exacta, no por posición. Si current.time está en las 23 h y daily.time contiene un par coherente de dos fechas consecutivas que empieza al día siguiente, se adopta ese par como cruce de medianoche. Sin current.time solo se acepta un par de fechas válidas, distintas y consecutivas; si está desordenado se ordena para determinar la referencia, conservando el índice original de cada dato. Arreglos ambiguos, duplicados o con huecos no proporcionan referencia por sí solos. Las horas ISO sin offset se muestran como HH:mm en la zona del destino; UTC solo sirve para aritmética y traducción de calendario. Si faltan referencias no se inventa la fecha usando el dispositivo.

El autocompletado autorizado añade coordinación de debounce/deduplicación en app.js e interacción ARIA en ui.js; api.js conserva las integraciones existentes. El campo usa combobox editable, aria-autocomplete=list y aria-controls sobre una lista con roles listbox/option. La opción activa se comunica con aria-activedescendant y aria-selected, sin botones dentro de option ni foco DOM en las opciones. Flechas recorren; Enter confirma; Escape cierra y cancela sugerencias pendientes; Tab sale sin confirmar. La selección por ratón conserva el foco del campo hasta confirmarse, cierra la lista y completa el valor sin generar input. Las sugerencias permanecen en el flujo de la página, preservando el diseño responsive.

La interacción sigue el [patrón de combobox editable con selección manual de WAI-ARIA APG](https://www.w3.org/WAI/ARIA/apg/patterns/combobox/). Las pruebas de roles y teclado no constituyen una evaluación completa con tecnologías de asistencia.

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
| Disponibilidad, límites o cambios del proveedor | Error controlado y reintento manual; revisión de condiciones. | Revisado localmente; volver a comprobar antes de publicar |
| CORS o restricciones del navegador | Solicitudes HTTPS desde navegador con origen HTTP local. | Comprobado localmente en Chrome; Pages pendiente |
| Error de red, HTTP, timeout o respuesta inválida | Pruebas reproducibles de 400, 429, 500, JSON, red y timeout. | Ejecuciones registradas en TEST-STRATEGY.md |
| Zona horaria o cambio de fecha local | Pruebas de calendario y consulta real de Tokio. | Ejecuciones registradas en TEST-STRATEGY.md |
| Respuestas fuera de orden | Cancelación e identificador de flujo. | Implementado; evidencia en TEST-STRATEGY.md |

## Ejecución y publicación

En local se utiliza Python mediante `python -m http.server 8000 --bind 127.0.0.1` para servir ES Modules. README.md documenta el comando alternativo comprobado en este entorno. Se prevé GitHub Pages para alojar los archivos estáticos, usando rutas relativas. No se ha configurado ni activado el despliegue.

No se define CI/CD ni una infraestructura de servidor. La ejecución local y las verificaciones son reproducibles siguiendo README.md. El alojamiento y su validación requieren autorización posterior.
