# Estrategia de pruebas

- **Versión del documento:** 1.0
- **Versión objetivo del producto:** 1.0.0
- **Perfil:** STATIC
- **Estado:** Auditoría diferencial final «APTO PARA PUBLICACIÓN»; MVP aprobado para commit y publicación, con limitaciones pendientes documentadas

Esta estrategia define la evidencia necesaria para verificar los requisitos de ../product/REQUIREMENTS.md. El 14 de diciembre de 2026 se autorizó la implementación integral del MVP y su verificación inicial. Los casos conservan sus criterios aprobados; los resultados reales se registran al final de este documento.

## Enfoque

La validación será proporcional al riesgo y combinará:

- **Pruebas manuales de flujo:** búsquedas, selección, presentación, teclado, tamaños de pantalla y publicación.
- **Pruebas de transformación de datos:** validación de coordenadas, normalización de campos, fechas locales, códigos meteorológicos, valores faltantes y desconocidos.
- **Pruebas de integración:** solicitudes HTTP exitosas, fallidas, lentas, inválidas y fuera de orden. Las respuestas controladas permiten repetir fallos; la integración real ya tiene evidencia local y se vuelve a comprobar explícitamente con --live.
- **Revisión documental y de implementación:** seguridad del renderizado, ausencia de almacenamiento o geolocalización, atribución y separación modular.

El servidor local es Python (`python -m http.server 8000 --bind 127.0.0.1`). Para las pruebas se usan Node.js y Chrome/Edge ya instalados, sin paquetes adicionales. No se requiere Internet real salvo al ejecutar explícitamente `--live` y al verificar publicación.

## Casos de prueba

El estado individual y la evidencia están en la sección «Registro de ejecución». Un resultado parcial mantiene pendientes los aspectos indicados; no equivale a aprobación completa del caso.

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
| CP-014 | Antes de publicar, verificar condiciones de uso y límites del servicio gratuito y ausencia de pagos obligatorios. Reproducir ejecución local con el servidor HTTP de Python documentado y verificar publicación y funcionamiento en GitHub Pages cuando se autorice. | RF-011, RNF-004, RNF-006, RNF-009, RNF-010 | Manual de despliegue |
| CP-015 | Revisar errores de ejecución en versiones estables modernas de Chrome, Edge y Firefox y Safari si hay entorno; registrar las versiones exactas al ejecutar. La revisión estática del código debe comprobar separación de responsabilidades entre app.js, api.js y ui.js, dependencias coherentes con la arquitectura, ausencia de dependencias circulares o innecesarias y ausencia de bibliotecas externas sin justificación. | RF-008, RNF-005, RNF-006 | Manual, revisión estática e inspección de interfaz |
| CP-016 | Revisar solicitudes del navegador, almacenamiento y permisos: no solicitar geolocalización ni persistir datos personales; informar sobre envío directo al proveedor, posible recepción de IP/parámetros y atribución aplicable. | RF-011, RNF-004, RNF-008 | Manual y revisión |
| CP-017 | **Estados de carga durante solicitudes lentas.** Simular latencia controlada durante geocodificación e información meteorológica, incluyendo finalización correcta antes del timeout y una solicitud que alcanza el timeout configurado. | RF-007 | Integración y comprobación manual de interfaz |
| CP-018 | input vacío y de 1/2 caracteres no consulta; escritura rápida produce una sola consulta después de 400 ms; pausas mayores producen una consulta por texto distinto. | RF-001, RF-012, RNF-007 | Navegador |
| CP-019 | Envío manual durante debounce consulta inmediatamente y cancela la espera; envío durante consulta o tras resultados del mismo texto no duplica. | RF-001, RF-012, RNF-007 | Navegador |
| CP-020 | Editar cancela e invalida antes del debounce; entrada inválida y Escape impiden reapertura por respuestas antiguas, tanto exitosas como fallidas; se limpian carga y aria-busy. | RF-007, RF-012, RNF-007 | Navegador |
| CP-021 | Combobox/listbox/option coherentes; ninguna opción activa inicialmente; flechas, Enter, Escape y Tab; foco visible y selección explícita por ratón/teclado sin geocodificación secundaria ni tiempo antes de confirmar. | RF-002, RF-012, RNF-003, RNF-007 | Navegador y manual |
| CP-022 | Autocompletado sin coincidencias; error de red y reintento manual; homónimos distinguibles; nueva búsqueda después de seleccionar; sin desbordamiento ni superposición desde 320 px. | RF-008, RF-009, RF-010, RF-012, RNF-002 | Navegador |
| CP-023 | Reloj desfasado no altera fechas del proveedor; zonas en distinto día, medianoche y año nuevo; datos ausentes, duplicados, desordenados o inconsistentes no se atribuyen a otro día. | RF-005, RF-006 | Transformación de datos |

CP-018 a CP-023 se registran antes de implementar la ampliación autorizada. Estado inicial: pendientes; sus resultados se añadirán después de ejecutarlos. CP-017 se amplía con éxito lento explícito en ambas APIs y comprobación de aria-busy y dataset.loading antes y después.

Resultados esperados de CP-017:

- El indicador de carga aparece al comenzar la solicitud y permanece visible mientras está pendiente.
- No se presentan resultados anteriores como si correspondieran a la solicitud actual.
- El indicador desaparece al finalizar correctamente o producirse un error.
- Si se alcanza el timeout, se presenta un mensaje comprensible y se permite reintentar manualmente.
- La interfaz no queda bloqueada permanentemente.

**Estado de CP-017:** El baseline tenía cobertura parcial de éxito lento, según la auditoría. La ampliación exige resolver explícitamente ambas promesas lentas y comprobar aria-busy y dataset.loading; consultar el registro de correcciones para el resultado actual.

## Trazabilidad requisito–prueba

Cada requisito obligatorio tiene al menos una estrategia de verificación. Las referencias siguientes relacionan requisitos y casos; sus resultados se consultan en el registro de ejecución.

| Requisito | Casos |
|---|---|
| RF-001 | CP-001, CP-002, CP-003, CP-004, CP-005, CP-011, CP-018, CP-019, CP-020 |
| RF-002 | CP-001, CP-002, CP-003, CP-006, CP-021, CP-022 |
| RF-003 | CP-001, CP-002, CP-003, CP-006, CP-010 |
| RF-004 | CP-006, CP-008, CP-009, CP-010 |
| RF-005 | CP-006, CP-007, CP-010, CP-012, CP-023 |
| RF-006 | CP-006, CP-007, CP-010, CP-012, CP-023 |
| RF-007 | CP-008, CP-011, CP-017, CP-020 |
| RF-008 | CP-008, CP-009, CP-010, CP-015, CP-022 |
| RF-009 | CP-004, CP-022 |
| RF-010 | CP-011, CP-022 |
| RF-011 | CP-006, CP-014, CP-016 |
| RF-012 | CP-018, CP-019, CP-020, CP-021, CP-022 |
| RNF-001 | CP-007, CP-013 |
| RNF-002 | CP-013, CP-022 |
| RNF-003 | CP-013, CP-021 |
| RNF-004 | CP-010, CP-014, CP-016 |
| RNF-005 | CP-015 |
| RNF-006 | CP-003, CP-007, CP-012, CP-014, CP-015 |
| RNF-007 | CP-005, CP-006, CP-009, CP-011, CP-018, CP-019, CP-020, CP-021 |
| RNF-008 | CP-016 |
| RNF-009 | CP-014 |
| RNF-010 | CP-014 |

## Criterios de cierre de pruebas

Un caso solo podrá marcarse como ejecutado cuando exista evidencia de su resultado. La revisión final deberá comprobar criterios de aceptación, errores y casos límite relevantes, comportamiento móvil y accesible, atribución, y que no queden errores de ejecución no controlados. La ejecución local no cierra las revisiones manuales ni autoriza publicación.

## Registro inicial de ejecución — 14 de diciembre de 2026

Este registro conserva la evidencia del MVP anterior a las correcciones de auditoría y al autocompletado. El registro de la intervención posterior se encuentra al final; sus resultados y política temporal sustituyen las afirmaciones afectadas del baseline.

### Entorno y reproducción

- Windows; Node.js 26.13.1; Python 3.14.9.
- Chrome 158.0.8127.108 y Edge 159.0.4402.55: regresión final aprobada en ambos, 10 grupos funcionales + 4 anchos + teclado; sin excepciones no controladas. Ejecución real de APIs aprobada en Chrome.
- No se instalaron dependencias, herramientas ni extensiones, ni se configuró CI/CD.
- `node --check js/api.js`, `node --check js/ui.js` y `node --check js/app.js`: sin errores de sintaxis.
- `node --test tests/api.test.mjs`: 10 pruebas aprobadas, 0 fallidas. Incluye espera real de 10 segundos en ambas APIs, sin acelerar el reloj.
- `node tests/browser.mjs`: ejecuta la aplicación real mediante HTTP bajo `/photo-weather-explorer/`, con respuestas controladas inyectadas únicamente en el navegador de prueba. Usa CDP nativo, un perfil temporal y un servidor de prueba que se cierran al finalizar. Las capturas se guardan en `tmp/`, ignorado por Git.
- `node tests/browser.mjs --live`: añade las consultas reales indicadas más abajo; estas no se sustituyen por respuestas simuladas.
- `node tests/browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"`: repite la batería en Edge instalado.
- Revisión estática: módulos con responsabilidades aprobadas, URLs HTTPS de proveedor, DOM construido con textContent/createElement/replaceChildren, sin inserción de HTML externo, secretos, almacenamiento, geolocalización ni dependencias externas. El namespace SVG `http://www.w3.org/2000/svg` es un identificador, no una solicitud de red.

### Resultados por caso

| Caso | Estado observado | Implementación y evidencia |
|---|---|---|
| CP-001 | Aprobado en integración local | api.js/app.js/ui.js; consulta real de Cabildo: 5 coincidencias; selección y pronóstico. Coordenadas validadas en pruebas de API. |
| CP-002 | Aprobado en integración local | Coincidencias diferenciadas por región y país en DOM; Santiago real: 5 resultados y selección de Santiago de Chile. |
| CP-003 | Aprobado en integración local | Tokio real: 5 resultados, país Japón y zona Asia/Tokyo; pruebas no asumen Chile. |
| CP-004 | Aprobado en integración local | Respuesta sin results y búsqueda real inexistente: aviso propio, 0 coincidencias, sin pronóstico. |
| CP-005 | Aprobado | Pruebas de API y DOM: entradas vacías/cortas sin Fetch, recorte de espacios, una solicitud válida y protección frente a doble envío pendiente. |
| CP-006 | Aprobado en integración local | Contrato GET completo comprobado; selección explícita, una solicitud por selección, tarjetas actuales/diarias, ceros reales y atribución. APIs reales encadenadas. |
| CP-007 | Aprobado en alcance local | api.js normaliza fechas y ui.js presenta horas sin conversión; pruebas deterministas con fechas conocidas y DOM, además de referencia local de Tokio real. |
| CP-008 | Aprobado con fallos controlados | Fetch rechaza con TypeError en ambas APIs; DOM muestra error, limpia carga y permite un reintento manual. No se desconectó físicamente el dispositivo. |
| CP-009 | Aprobado con fallos controlados | HTTP 400/429/500, JSON ilegible y timeout real de 10 s en ambos pasos; sin reintentos automáticos; reintento manual comprobado. |
| CP-010 | Aprobado en datos y DOM | Coordenadas inválidas no consultan; nulos/tipos/rangos/unidades incorrectos se normalizan; ceros permanecen; código desconocido y cadena HTML hostil se presentan como texto. Regresión a 320 px con datos ausentes y nombre extenso aprobada. |
| CP-011 | Aprobado con respuestas controladas | Respuestas antiguas resueltas antes y después de la nueva; búsqueda invalida pronóstico y cambio de selección descarta el pronóstico anterior, incluso si el doble de Fetch ignora la cancelación. |
| CP-012 | Aprobado en alcance local | Pacific/Kiritimati en otro día; calendario validado, cambio de año y fechas inválidas. Tokio real en el día siguiente a Chile; no se convierten HH:mm a la zona del navegador. |
| CP-013 | Parcial; revisión manual pendiente | Teclado real mediante eventos CDP Enter/Tab; anchos 320/375/768/1280 sin desbordamiento, también a 320 px con nombre extenso y datos ausentes; contraste de 16 pares principales de texto ≥ 4,5:1. Capturas de escritorio y móvil inspeccionadas. Falta lector de pantalla y evaluación completa de contraste/estados/zoom. No se declara conformidad WCAG. |
| CP-014 | Parcial; publicación no autorizada | Python sirvió index.html, CSS y los 3 módulos: HTTP 200, tipos text/html, text/css y text/javascript correctos. Condiciones/licencia revisadas. GitHub Pages y verificación sobre el origen publicado pendientes. |
| CP-015 | Parcial; compatibilidad incompleta | Sintaxis y revisión modular sin hallazgos; batería headless aprobada en Chrome 158.0.8127.108 y Edge 159.0.4402.55, sin excepciones no controladas. Firefox no está instalado en la ruta habitual; Safari no está disponible. No se instaló ninguno. |
| CP-016 | Parcial; inspección manual de permisos pendiente | Revisión del código, privacidad/atribución visibles y localStorage/sessionStorage vacíos en navegador de prueba. Falta revisión manual de permisos y almacenamiento en el perfil habitual del usuario. |
| CP-017 | Parcial en el baseline auditado | Se comprobaban promesas pendientes, timeout y reintento; faltaban aserciones explícitas de resolución meteorológica lenta exitosa y limpieza de los indicadores. Se completa en la intervención posterior. |

### Integración real observada en Chrome

Origen HTTP de prueba local; solicitudes HTTPS de geocodificación y pronóstico desde el navegador, sin claves y sin errores CORS. Valores observados durante esta ejecución, no datos fijos ni garantía de disponibilidad posterior:

| Consulta | Coincidencias | Selección / temperatura | Zona y referencia local |
|---|---|---|---|
| Cabildo | 5 | Cabildo, Región de Valparaíso, Chile; 22,2 °C | America/Santiago; 14-12-2026 20:15 |
| Santiago | 5 | Santiago de Chile, Región Metropolitana de Santiago de Chile, Chile; 23,9 °C | America/Santiago; 14-12-2026 20:15 |
| Tokyo | 5 | Tokio, Japón; 6,2 °C | Asia/Tokyo; 15-12-2026 08:15 |
| zzzxxyyqlocalidadinexistente | 0 | Aviso sin resultados | No se solicitó pronóstico |

La primera batería de navegador pasó los flujos principales y detectó un problema en la simulación de Enter del ejecutor. Se corrigió enviando el carácter de retorno en el evento CDP; búsqueda y selección mediante teclado pasaron después. Una ampliación de CP-013 detectó desbordamiento con nombres sin espacios y datos ausentes; se corrigieron las reglas de ajuste de texto y las columnas flexibles. La regresión final aprobó ese caso y el resto de la batería tanto en Chrome como en Edge.

### Revisión final del repositorio

- Los siete archivos nuevos de aplicación y pruebas se revisaron: LF, salto final y ausencia de espacios finales.
- `git diff --check`: sin salida, código 0. También se revisaron los archivos nuevos, que Git aún muestra como no rastreados y no incluye en ese diff.
- `git status --short`: cambios en README.md, ARCHITECTURE.md y este documento; archivos nuevos index.html, css/, js/ y tests/. PROJECT-CONTEXT.md ya estaba modificado antes de esta intervención y no se editó: su hash Git permaneció `49a6fdfc9f8d216a6b1065988b6131f8a1a9668d`, coincidente con el diff inicial.
- No se modificaron los requisitos aprobados. No se realizaron commits, push, publicaciones ni activación de Pages. El servidor y los navegadores de prueba se cerraron al terminar.

### Fuentes revisadas y límites

El contrato y los códigos WMO se contrastaron con [Forecast API](https://open-meteo.com/en/docs) y [Geocoding API](https://open-meteo.com/en/docs/geocoding-api). La atribución identifica a Open-Meteo y GeoNames y enlaza CC BY 4.0 según la [licencia](https://open-meteo.com/en/licence).

Las [condiciones vigentes consultadas](https://open-meteo.com/en/terms) permiten uso educativo no comercial del servicio gratuito dentro de sus límites (menos de 10 000 consultas/día, 5 000/hora y 600/minuto). Se deben revisar nuevamente antes de publicar. El uso educativo descrito no requiere pagos obligatorios.

Quedan pendientes las verificaciones manuales de CP-013 y CP-016, compatibilidad en Firefox/Safari y CP-014 sobre GitHub Pages cuando se autorice. Los requisitos aprobados no se modificaron ni se marcaron globalmente como certificados a partir de estas pruebas.

## Registro de correcciones de auditoría y autocompletado autorizado

El propietario informa ejecución satisfactoria del MVP local y auditoría inicial independiente de Antigravity «APTO CON CORRECCIONES», con cuatro hallazgos medios y dos bajos, sin críticos ni altos. Se registra RF-012 antes de implementar la ampliación, conservando los identificadores previos. Posteriormente, el propietario confirma la auditoría diferencial final «APTO PARA PUBLICACIÓN», registrada en el cierre siguiente.

### Ejecuciones y resultados actuales

- Sintaxis: `node --check` para js/app.js, js/api.js, js/ui.js, tests/api.test.mjs y tests/browser.mjs, sin errores.
- API y fechas: `node --test tests/api.test.mjs`: **13 aprobadas, 0 fallidas**, incluidos timeout real en ambas APIs, reloj desfasado a 1999/2099, otra zona, año nuevo, medianoche, fechas ausentes/desordenadas/duplicadas/incompatibles y correspondencia exacta de filas diarias.
- Navegador: `node tests/browser.mjs --live` con **Chrome 158.0.8127.108** y `node tests/browser.mjs "C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe"` con **Edge 159.0.4402.55**: **16 grupos funcionales aprobados en cada navegador**, sin excepciones no controladas. Los cuatro anchos 320/375/768/1280 se verificaron tanto con tarjetas como con sugerencias visibles. También pasó la búsqueda y selección mediante eventos reales de teclado CDP.
- CP-017: promesas de ambas APIs retenidas explícitamente durante 200 ms y resueltas con éxito antes del timeout. Se verificó carga durante la espera, aria-busy de campo/lista/resultados y sección meteorológica, y dataset.loading=false después del éxito. Se conservan los casos de cancelación, error y timeout real de 10 segundos.
- CP-013/CP-022: 16 pares principales de texto ≥ 4,5:1; borde #768c80 con **3,60:1** respecto de blanco y **3,50:1** respecto del fondo #fbfcf9. Sugerencias en el flujo del documento, sin superposición con el formulario ni desbordamiento horizontal; también se probó nombre extenso sin espacios. Capturas de escritorio y móvil inspeccionadas sin cambios de identidad visual.
- Se revisan separadamente los siete archivos todavía no rastreados: UTF-8, LF, salto final, sin espacios finales. El control final de Git se registra al terminar.

| Caso | Estado actual | Evidencia concreta |
|---|---|---|
| CP-017 | Aprobado en pruebas de navegador | Éxito lento explícito en geocodificación y meteorología, indicadores antes y después; timeout real, error y cancelación conservados. |
| CP-018 | Aprobado en Chrome y Edge | 0/1/2 caracteres sin solicitudes; escritura rápida termina en una sola consulta; pausas de más de 400 ms consultan cada texto distinto. No hay pronóstico antes de confirmar. |
| CP-019 | Aprobado en Chrome y Edge | Botón durante debounce envía inmediatamente; no reaparece el temporizador. No duplica el mismo texto pendiente o resuelto, tanto si la consulta comenzó por input como manualmente. |
| CP-020 | Aprobado en Chrome y Edge | AbortSignal cancelado antes del debounce; respuesta vieja durante la espera descartada; entrada inválida descarta éxito/error y meteorología antiguos. Escape cancela la espera y evita reapertura. aria-busy y carga se restablecen. |
| CP-021 | Aprobado en alcance automatizado | Roles coherentes y sin botones en option; foco en el campo, ninguna opción inicial; flechas y aria-activedescendant; Enter y ratón confirman explícitamente, completan campo y cierran lista sin nueva geocodificación. Escape y Tab no seleccionan. Lector de pantalla sigue pendiente. |
| CP-022 | Aprobado en alcance automatizado | Vacío, red y reintento manual, homónimos de Chile/España y otra búsqueda tras seleccionar. Sugerencias y tarjetas verificadas en cuatro anchos, sin superposición. |
| CP-023 | Aprobado en pruebas de API/fechas | Referencia del proveedor independiente del reloj; cruce de medianoche/año nuevo, datos parciales e inconsistentes tratados sin atribuir valores a otro día. |

### Política temporal verificada

current.time válido aporta la fecha local de referencia. daily.time se cruza por fecha, nunca por posición ni por el día del navegador. Si current.time se encuentra en las 23 h y dos fechas diarias válidas, distintas y consecutivas comienzan al día siguiente, se interpreta como cambio de fecha entre los bloques de la respuesta. Sin current.time solo ese par coherente permite obtener una referencia, ordenándolo si hace falta; no se acepta ciegamente el primer índice. Con current.time válido y días incompatibles se conserva su fecha y se presentan los datos diarios no asociados como «No disponible». Sin referencia suficiente las fechas también son «No disponible». Fechas duplicadas no aportan valores diarios ambiguos. No se comprueba la antigüedad absoluta de la respuesta usando el reloj del dispositivo.

### Integración, temporales y límites de reproducción

Las dos APIs reales se volvieron a consultar desde HTTP local en Chrome: Cabildo (20,4 °C) y Santiago de Chile (22,2 °C), referencia America/Santiago 14-12-2026 21:15; Tokio (6,4 °C), Asia/Tokyo 15-12-2026 09:15; cinco coincidencias para cada búsqueda, y cero para la localidad inexistente. Tokio se inició mediante input + debounce real y selección posterior; las otras búsquedas usaron envío manual. Son observaciones de ejecución, no datos incluidos en la aplicación. La comprobación real del origen GitHub Pages sigue pendiente.

El ejecutor guarda capturas en un directorio único de tmpdir() e imprime la ruta; conserva esas imágenes para inspección y elimina únicamente su propio perfil temporal de navegador, comprobando que está dentro del directorio temporal. No escribe capturas nuevas en el repositorio. Las imágenes antiguas que ya existían en tmp/ no se eliminan. Se conserva el argumento de ruta del navegador; el valor predeterminado es Chrome instalado en Windows.

Se requiere Node.js moderno con WebSocket nativo (ejecutado con 26.13.1), Chrome o Edge instalado y permisos para iniciar headless/abrir un puerto local. --live depende de Internet, CORS, disponibilidad y límites del proveedor. El ejecutor CDP no verifica Firefox ni Safari; no se instalan herramientas. Las versiones registradas son las efectivamente ejecutadas, sin asumir que sean las últimas disponibles.

Pendientes sin cambios: lector de pantalla y evaluación completa de accesibilidad (CP-013/CP-021), revisión manual de permisos del perfil habitual (CP-016), Firefox/Safari y publicación/validación sobre el origen público (CP-014/CP-015). No se declara certificación WCAG ni publicación completada.

### Cierre de los seis hallazgos en esta intervención

| Hallazgo | Estado local | Evidencia |
|---|---|---|
| 1. Contexto desactualizado | Corregido | PROJECT-CONTEXT.md refleja fases 0/1, ejercicios, encadenamiento, MVP local, auditoría reportada, pruebas reales y despliegue pendiente. |
| 2. CP-017 incompleto | Corregido | Ambas promesas lentas resueltas con éxito y estados antes/después comprobados en Chrome y Edge, conservando timeout/cancelación/error. |
| 3. Reloj del dispositivo | Corregido | Referencia local del proveedor y CP-023; sin Date.now ni construcción de fecha actual para elegir tarjetas. |
| 4. Borde del campo | Corregido | #768c80, contraste exterior 3,60:1 e interior 3,50:1 en ambos navegadores. |
| 5. Referencias obsoletas | Corregido | Servidor Python e integración local ya comprobados; despliegue se mantiene pendiente en los documentos vigentes. El registro inicial se identifica como histórico. |
| 6. Estados y temporales | Corregido | Entrada inválida invalida geocodificación y meteorología; capturas nuevas en tmpdir(), ruta de navegador configurable y límites documentados. |

Revisión final: git diff --check sin salida y código 0; también se comprobaron separadamente los siete archivos nuevos no rastreados (UTF-8/LF, salto final y sin espacios finales). git status --short muestra seis documentos modificados y los archivos de aplicación/pruebas todavía no rastreados. Sin commits, push ni publicación.

## Cierre previo a publicación — auditoría diferencial final

Según confirmación del propietario, la auditoría diferencial independiente emitió el veredicto **APTO PARA PUBLICACIÓN**. Los seis hallazgos originales están cerrados y no hay hallazgos críticos, altos ni medios. Se confirma el resultado de 13/13 pruebas automatizadas, 16 grupos funcionales en Chrome y Edge, cuatro anchos de pantalla y consultas reales a Open-Meteo. El propietario completó satisfactoriamente diez pruebas de aceptación personal; no se les asignan identificadores CP ni se infieren verificaciones adicionales sin su detalle.

Se corrigió la omisión de RNF-007 en la columna Requisitos de CP-021, que ahora coincide con la matriz de trazabilidad. Según confirmación del propietario, las condiciones de Open-Meteo fueron revalidadas el **14 de diciembre de 2026** mediante sus páginas oficiales de [términos](https://open-meteo.com/en/terms) y [precios](https://open-meteo.com/en/pricing). Esta revalidación actualiza el pendiente de condiciones registrado en las etapas anteriores.

El MVP queda **aprobado para commit y publicación**. El commit y la publicación no se han ejecutado; GitHub Pages todavía no está operativo y la validación de su origen público sigue pendiente. Se mantienen las limitaciones de lector de pantalla y evaluación completa de accesibilidad, Firefox, Safari y permisos del perfil habitual. Las aceptaciones personales y el veredicto final no implican certificación WCAG ni cierre de esas verificaciones.

Este cierre modifica únicamente PROJECT-CONTEXT.md y TEST-STRATEGY.md, sin cambios de código ni repetición de la suite. Se revisó el inventario de archivos rastreados y no rastreados no ignorados: no se detectaron secretos, credenciales, correos, rutas personales ni datos personales de usuarios. Se conserva la atribución pública del autor en LICENSE. No hay temporales ni capturas entre los archivos candidatos; tmp/ permanece ignorado por Git. Se comprueban git diff --check y git status --short antes de entregar el cierre. No se realizan commits, push ni publicación.
