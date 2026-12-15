# Photo Weather Explorer

Photo Weather Explorer es un proyecto web personal y educativo para planificar salidas fotográficas consultando localidades y su información meteorológica. Practica consumo de APIs REST, HTTP, JSON, JavaScript asíncrono y manejo de errores. También servirá como evidencia técnica para una postulación a un diplomado de desarrollo fullstack de agentes conversacionales mediante las Becas Capital Humano de CORFO.

## Estado

MVP implementado localmente para revisión, versión objetivo 1.0.0. Incluye búsqueda y selección de localidades, condiciones actuales y planificación de hoy y mañana. No se ha publicado la aplicación ni activado GitHub Pages.

La implementación integral fue autorizada el 14 de diciembre de 2026. El propietario comprobó el flujo local y comunicó una auditoría independiente de Antigravity con veredicto «APTO CON CORRECCIONES», sin hallazgos críticos ni altos. Esta intervención registra y aplica las seis correcciones y la ampliación autorizada de autocompletado (RF-012), sin alterar los identificadores existentes. La evidencia está en [TEST-STRATEGY.md](docs/engineering/TEST-STRATEGY.md).

## Funciones

Escribe al menos tres caracteres para recibir hasta cinco sugerencias después de 400 ms sin cambios. El botón permite buscar inmediatamente sin duplicar solicitudes. Recorre con flechas y confirma con Enter, o selecciona con ratón; Escape cierra y Tab continúa sin confirmar. Solo la selección explícita consulta el tiempo. Las tarjetas muestran temperatura, condición WMO, nubosidad, humedad y viento actuales, y amanecer, atardecer y precipitación de hoy y mañana en la hora del destino.

La interfaz en español admite teclado, comunica carga y errores y se adapta a dispositivos móviles. Los errores permiten reintento manual; cada solicitud tiene un timeout de 10 segundos. Los datos ausentes se muestran como «No disponible». No hay datos simulados de respaldo.

## Ejecutar localmente

Desde la raíz del repositorio, con Python instalado:

```powershell
python -m http.server 8000 --bind 127.0.0.1
```

Abre [http://127.0.0.1:8000](http://127.0.0.1:8000). Detén el servidor con `Ctrl+C`. Es necesario servir mediante HTTP: abrir `index.html` con `file://` no permite ejecutar correctamente los ES Modules. Las consultas requieren conexión a Internet.

En el entorno de validación se comprobó Python 3.14.9 con este comando (los alias de Windows `python` y `py` no eran accesibles en el entorno del asistente):

```powershell
& "$env:LOCALAPPDATA\Python\pythoncore-3.14-64\python.exe" -m http.server 8000 --bind 127.0.0.1
```

No se necesita instalación de paquetes, compilación, claves de API ni archivos `.env`.

## Estructura

```text
index.html          Estructura semántica y controles
css/styles.css      Presentación y diseño responsive
js/app.js           Flujo, selección, estado y concurrencia
js/api.js           GET, JSON, timeout y validación de datos
js/ui.js            DOM seguro, estados y presentación en español
tests/              Verificaciones sin dependencias externas
docs/               Especificaciones y evidencia
```

HTML5, CSS3, JavaScript nativo, ES Modules, Fetch API y async/await. El navegador consulta directamente Open-Meteo mediante HTTPS. No hay backend, persistencia, geolocalización ni dependencias de ejecución externas.

## Verificar

Con Node.js moderno instalado (ejecutado con 26.13.1):

```powershell
node --check js/api.js
node --check js/ui.js
node --check js/app.js
node --test tests/api.test.mjs
node tests/browser.mjs
git diff --check
git status --short
```

`tests/browser.mjs` utiliza Chrome instalado en su ruta habitual de Windows, un servidor HTTP temporal y el protocolo nativo de depuración. No instala herramientas. También acepta una ruta a otro navegador Chromium:

```powershell
node tests/browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"
node tests/browser.mjs --live
```

Las pruebas habituales usan respuestas controladas **solo en el entorno de pruebas**. `--live` añade consultas reales a ambas APIs desde el navegador local. El ejecutor comprueba rutas bajo `/photo-weather-explorer/`, combobox, debounce y deduplicación, teclado, éxito lento en ambas APIs, timeout real, contraste y anchos de 320, 375, 768 y 1280 px con tarjetas y con sugerencias. Guarda capturas en un directorio único del sistema (`tmpdir()`), imprime su ruta y elimina el perfil temporal del navegador; no escribe capturas en el repositorio. Incluye esperas reales de 10 segundos y 400 ms; la duración depende del equipo y, con --live, de la red.

Las fechas del pronóstico se basan en `current.time` y una ventana diaria coherente de Open-Meteo, sin depender del reloj del dispositivo. Las inconsistencias no asignan datos a otra fecha; la política completa está en ARCHITECTURE.md y se comprueba con CP-023.

Reproducibilidad: se requiere Node.js moderno con WebSocket nativo y un navegador Chromium instalado. La ruta predeterminada corresponde a Chrome en Windows; en otro sistema debe pasarse la ruta del ejecutable. Estas pruebas no sustituyen comprobaciones en Firefox/Safari, lectores de pantalla o el origen publicado. Las consultas reales pueden fallar por red, límites o disponibilidad del proveedor; no se reemplazan silenciosamente.

Pendientes: evaluación con lector de pantalla, revisión completa de accesibilidad, Firefox y Safari si está disponible, y publicación autorizada. No se declara certificación WCAG.

## Publicación prevista

Los recursos usan rutas relativas y son compatibles con el subdirectorio de un proyecto en GitHub Pages. Cuando se autorice, se podrá publicar la raíz de `main` desde **Settings → Pages → Deploy from a branch**, sin compilación. Después deberán comprobarse carga de módulos, ambas APIs y el flujo completo en la URL publicada. Este procedimiento no se ha ejecutado; no hay demo pública ni CI/CD configurado.

## Fuentes y privacidad

Datos meteorológicos de [Open-Meteo](https://open-meteo.com/) y localidades de [GeoNames](https://www.geonames.org/) vía Open-Meteo, con [licencia CC BY 4.0](https://open-meteo.com/en/licence). Se adaptan la presentación y las descripciones meteorológicas al español. Los iconos SVG se definen localmente.

Se revisaron los [parámetros de pronóstico y códigos WMO](https://open-meteo.com/en/docs), [geocodificación](https://open-meteo.com/en/docs/geocoding-api) y [condiciones de uso](https://open-meteo.com/en/terms) el 14 de diciembre de 2026. El servicio gratuito admite uso educativo no comercial dentro de sus límites; deben volver a comprobarse antes de publicar. No existe pago obligatorio para este uso del MVP.

La aplicación no guarda datos personales ni pide ubicación al dispositivo. El proveedor puede recibir la IP y los parámetros de las consultas directas desde el navegador. No se incorpora telemetría propia.

## Documentación

- [Resumen del proyecto](docs/product/PROJECT-BRIEF.md)
- [Requisitos y criterios de aceptación](docs/product/REQUIREMENTS.md)
- [Arquitectura y contratos de integración](docs/architecture/ARCHITECTURE.md)
- [Estrategia de pruebas](docs/engineering/TEST-STRATEGY.md)
- [Contexto del proyecto](PROJECT-CONTEXT.md)
- [Instrucciones para asistentes de desarrollo](AGENTS.md)

Los casos ejecutados, su alcance real y las comprobaciones manuales pendientes están registrados en la estrategia de pruebas.
