// Pruebas del DOM real con Chrome/Edge ya instalado y CDP nativo. Sin paquetes externos.
// Ejecutar: node tests/browser.mjs [ruta-al-navegador]
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { spawn } from 'node:child_process';
import { tmpdir } from 'node:os';
import { resolve, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const browserPath = process.argv.slice(2).find(argument => argument !== '--live')
  ?? 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
const prefix = '/photo-weather-explorer/';
const profile = await mkdtemp(resolve(tmpdir(), 'photo-weather-tests-'));
const captures = await mkdtemp(resolve(tmpdir(), 'photo-weather-captures-'));
const errors = [];
let browser;
let socket;
const server = createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    if (!pathname.startsWith(prefix)) { response.writeHead(404).end(); return; }
    const relative = pathname.slice(prefix.length) || 'index.html';
    const path = resolve(root, relative);
    if (!path.startsWith(resolve(root) + sep)) { response.writeHead(403).end(); return; }
    const content = await readFile(path);
    const type = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css' }[extname(path)];
    response.writeHead(200, { 'Content-Type': `${type ?? 'application/octet-stream'}; charset=utf-8` }).end(content);
  } catch { response.writeHead(404).end(); }
});

try {
  await new Promise(resolveReady => server.listen(0, '127.0.0.1', resolveReady));
  const origin = `http://127.0.0.1:${server.address().port}`;
  browser = spawn(browserPath, [
    '--headless', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-background-networking', '--disable-component-update',
    '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
  ], { windowsHide: true, stdio: ['ignore', 'ignore', 'pipe'] });
  const endpoint = await new Promise((resolveReady, reject) => {
    const timer = setTimeout(() => reject(new Error('El navegador no inició CDP en 20 s.')), 20000);
    let output = '';
    browser.on('error', error => { clearTimeout(timer); reject(error); });
    browser.stderr.on('data', chunk => {
      output += chunk;
      const match = output.match(/DevTools listening on (ws:\/\/[^\s]+)/);
      if (match) { clearTimeout(timer); resolveReady(match[1]); }
    });
    browser.on('exit', code => { clearTimeout(timer); reject(new Error(`Navegador cerrado: ${code}. ${output.slice(-500)}`)); });
  });
  const cdpOrigin = new URL(endpoint).origin.replace('ws:', 'http:');
  const targets = await (await fetch(`${cdpOrigin}/json/list`)).json();
  socket = new WebSocket(targets.find(target => target.type === 'page').webSocketDebuggerUrl);
  await new Promise((resolveReady, reject) => {
    socket.addEventListener('open', resolveReady, { once: true });
    socket.addEventListener('error', reject, { once: true });
  });
  const pending = new Map();
  let sequence = 0;
  socket.addEventListener('message', event => {
    const message = JSON.parse(event.data);
    if (message.method === 'Runtime.exceptionThrown') errors.push(message.params.exceptionDetails.text);
    const callback = pending.get(message.id);
    if (callback) {
      pending.delete(message.id);
      if (message.error) callback.reject(new Error(JSON.stringify(message.error)));
      else callback.resolve(message.result);
    }
  });
  function command(method, params = {}) {
    return new Promise((resolveResult, reject) => {
      const id = ++sequence;
      pending.set(id, { resolve: resolveResult, reject });
      socket.send(JSON.stringify({ id, method, params }));
    });
  }
  async function evaluate(fn) {
    const result = await command('Runtime.evaluate', {
      expression: `(${fn.toString()})()`, awaitPromise: true, returnByValue: true,
    });
    if (result.exceptionDetails) throw new Error(result.exceptionDetails.exception?.description ?? result.exceptionDetails.text);
    return result.result.value;
  }
  await command('Runtime.enable');
  await command('Page.enable');
  await command('Page.navigate', { url: origin + prefix });
  for (let i = 0; i < 100; i += 1) {
    if (await evaluate(() => document.readyState === 'complete' && !!document.getElementById('location-input'))) break;
    await new Promise(resolveReady => setTimeout(resolveReady, 50));
  }
  await evaluate(() => {
    window.check = (value, message) => { if (!value) throw new Error(message); };
    window.byId = id => document.getElementById(id);
    window.waitFor = async (predicate, timeout = 2000) => {
      for (let i = 0; i < timeout / 10; i += 1) {
        if (predicate()) return;
        await new Promise(resolveReady => setTimeout(resolveReady, 10));
      }
      throw new Error('La interfaz no llegó al estado esperado.');
    };
    window.calls = [];
    window.queue = [];
    window.originalFetch = window.fetch;
    window.fetch = async (url, options) => {
      calls.push({ url: String(url), options });
      const next = queue.shift();
      if (typeof next === 'function') return next(options);
      if (next === undefined) throw new Error('Solicitud inesperada');
      return Response.json(next);
    };
    window.search = query => {
      byId('location-input').value = query;
      byId('search-form').requestSubmit();
    };
    window.type = query => {
      byId('location-input').focus();
      byId('location-input').value = query;
      byId('location-input').dispatchEvent(new Event('input', { bubbles: true }));
    };
    window.pause = milliseconds => new Promise(resolveReady => setTimeout(resolveReady, milliseconds));
    window.key = key => byId('location-input').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
    window.place = (name = 'Cabildo', latitude = -32.4267) => ({
      name, latitude, longitude: -71.0667, country: 'Chile', admin1: 'Valparaíso',
    });
    window.forecast = () => {
      const date = new Intl.DateTimeFormat('en-CA', { timeZone: 'Pacific/Kiritimati' }).format(new Date());
      const next = new Date(`${date}T00:00:00Z`);
      next.setUTCDate(next.getUTCDate() + 1);
      const tomorrow = next.toISOString().slice(0, 10);
      return { timezone: 'Pacific/Kiritimati',
        current: { time: `${date}T07:15`, temperature_2m: 0, relative_humidity_2m: 0,
          weather_code: 0, cloud_cover: 0, wind_speed_10m: 0 },
        daily: { time: [date, tomorrow], sunrise: [`${date}T06:31`, `${tomorrow}T06:32`],
          sunset: [`${date}T20:40`, `${tomorrow}T20:41`], precipitation_probability_max: [0, 50] } };
    };
  });
  let passed = 0;
  async function run(name, fn) {
    const details = await evaluate(fn);
    passed += 1;
    console.log(`OK ${name}${details ? `: ${JSON.stringify(details)}` : ''}`);
  }
  await run('CP-005: entrada inválida, normalización y doble envío', async () => {
    for (const query of ['', '   ', 'ab']) search(query);
    check(calls.length === 0, 'Entrada inválida hizo una consulta');
    check(byId('location-input').getAttribute('aria-invalid') === 'true', 'Falta estado inválido');
    queue.push(() => new Promise(resolveReady => { window.releaseSearch = resolveReady; }));
    search('  Cabildo  ');
    search('Cabildo');
    check(calls.length === 1, 'Doble envío duplicó consulta');
    check(new URL(calls[0].url).searchParams.get('name') === 'Cabildo', 'Falta recortar entrada');
    check(byId('status').textContent.includes('Buscando'), 'Falta carga');
    releaseSearch(Response.json({ results: [place()] }));
    await waitFor(() => !byId('search-results').hidden);
  });
  await run('CP-006, CP-007, CP-012: selección, tarjetas, ceros y horas del destino', async () => {
    queue.push(forecast());
    document.querySelector('.location-button').click();
    document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
    check(calls.length === 2, 'Selección duplicada');
    check(byId('temperature').textContent === '0 °C', 'Cero real perdido');
    check(byId('condition').textContent === 'Cielo despejado', 'WMO incorrecto');
    check(byId('current-time').textContent.includes('07:15'), 'Hora convertida');
    check(document.querySelector('.sun-times dd').textContent === '06:31', 'Amanecer convertido');
    check(document.querySelectorAll('.day-card').length === 2, 'No hay dos días');
    check(byId('timezone').textContent.includes('Pacific/Kiritimati'), 'Zona incorrecta');
    check(document.activeElement.id === 'destination-title', 'El resultado no recibió foco');
    check(document.querySelector('a[href="https://open-meteo.com/"]'), 'Falta atribución');
    check(document.querySelector('a[href="https://www.geonames.org/"]'), 'Falta GeoNames');
  });
  await run('CP-002, CP-003, CP-004: homónimos, país extranjero, límite y sin resultados', async () => {
    queue.push({ results: Array.from({ length: 7 }, (_, i) => ({ ...place('Santiago'), country: i ? 'España' : 'Chile', admin1: `Región ${i}` })) });
    search('Santiago');
    check(byId('weather').hidden, 'Muestra tiempo anterior mientras busca');
    await waitFor(() => document.querySelectorAll('.location-button').length === 5);
    check(document.querySelectorAll('.location-button')[1].textContent.includes('España'), 'Asume Chile');
    check(document.querySelectorAll('.location-button')[1].textContent.includes('Región 1'), 'Falta región');
    const before = calls.length;
    queue.push({});
    search('zzzinexistente');
    await waitFor(() => byId('status').textContent.includes('No se encontraron'));
    check(calls.length === before + 1, 'Pronóstico sin coincidencias');
    check(byId('error-panel').hidden, 'Sin resultados se considera error');
  });
  await run('CP-008, CP-009: red y HTTP en ambos pasos; reintento manual', async () => {
    for (const stage of ['search', 'weather']) {
      for (const failure of [400, 429, 500, 'network', 'json']) {
        if (stage === 'weather') {
          queue.push({ results: [place()] }); search(`Cabildo ${stage} ${failure}`);
          await waitFor(() => !byId('search-results').hidden);
        }
        const before = calls.length;
        queue.push(() => {
          if (failure === 'network') throw new TypeError('Sin conexión');
          return Promise.resolve(failure === 'json' ? new Response('{') : new Response('{}', { status: failure }));
        });
        if (stage === 'search') search(`Cabildo ${stage} ${failure}`);
        else document.querySelector('.location-button').click();
        await waitFor(() => !byId('error-panel').hidden);
        check(calls.length === before + 1, 'Reintento automático');
        check(byId('status').parentElement.dataset.loading === 'false', 'Carga no terminó');
        check(!byId('retry-button').hidden, 'No permite reintentar');
        queue.push(stage === 'search' ? { results: [place()] } : forecast());
        byId('retry-button').click();
        byId('retry-button').click();
        await waitFor(() => stage === 'search' ? !byId('search-results').hidden : !byId('weather').hidden);
        check(calls.length === before + 2, 'Reintento manual duplicado');
      }
    }
  });
  await run('CP-010: coordenadas inválidas, campos ausentes, código desconocido y texto seguro', async () => {
    const hostile = '<img src=x onerror="window.injected=true">';
    queue.push({ results: [place('Inválida', 91), place(hostile)] }); search('Prueba');
    await waitFor(() => !byId('search-results').hidden);
    const before = calls.length;
    document.querySelector('.location-button').click();
    check(!byId('error-panel').hidden, 'Coordenada inválida sin error');
    check(calls.length === before, 'Consulta con coordenada inválida');
    check(byId('retry-button').hidden, 'Ofrece repetir coordenadas inválidas');
    queue.push({ results: [place(hostile)] }); search('Otra coincidencia');
    await waitFor(() => !byId('search-results').hidden);
    const partial = forecast();
    partial.current.temperature_2m = null;
    partial.current.weather_code = 999;
    partial.daily.sunrise = [];
    queue.push(partial);
    document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
    check(byId('temperature').textContent === 'No disponible', 'Nulo convertido en cero');
    check(byId('condition').textContent === 'Condición no disponible', 'Código desconocido');
    check(document.querySelector('.sun-times dd').textContent === 'No disponible', 'Amanecer ausente');
    check(byId('destination-title').textContent === hostile, 'Texto externo modificado');
    check(!document.querySelector('#locations img, #weather img') && !window.injected, 'Se interpretó HTML externo');
  });
  await run('CP-011, CP-017: respuestas obsoletas y carga sin datos anteriores', async () => {
    queue.push(() => new Promise(resolveReady => { window.oldSearch = resolveReady; }));
    search('Antigua');
    check(byId('weather').hidden, 'Tiempo anterior visible');
    queue.push({ results: [place('Nueva')] }); search('Nueva');
    await waitFor(() => byId('locations').textContent.includes('Nueva'));
    oldSearch(Response.json({ results: [place('Antigua')] }));
    await new Promise(resolveReady => setTimeout(resolveReady, 30));
    check(byId('locations').textContent.includes('Nueva'), 'Búsqueda antigua sobrescribe');
    queue.push(() => new Promise(resolveReady => { window.oldWeather = resolveReady; }));
    document.querySelector('.location-button').click();
    check(byId('weather').getAttribute('aria-busy') === 'true', 'Sin estado de carga');
    queue.push({ results: [place('Última')] }); search('Última');
    await waitFor(() => byId('locations').textContent.includes('Última'));
    oldWeather(Response.json(forecast()));
    await new Promise(resolveReady => setTimeout(resolveReady, 30));
    check(byId('weather').hidden, 'Pronóstico obsoleto reapareció');
    queue.push(forecast()); document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
    check(byId('destination-title').textContent === 'Última', 'Destino incorrecto');
    queue.push(() => new Promise(resolveReady => { window.firstSearch = resolveReady; })); search('Primera');
    queue.push(() => new Promise(resolveReady => { window.secondSearch = resolveReady; })); search('Segunda');
    firstSearch(Response.json({ results: [place('Primera')] }));
    await new Promise(resolveReady => setTimeout(resolveReady, 30));
    check(byId('search-results').hidden, 'Respuesta antigua apareció mientras la nueva estaba pendiente');
    check(byId('status').parentElement.dataset.loading === 'true', 'Respuesta antigua borró carga');
    secondSearch(Response.json({ results: [place('Primera'), place('Segunda')] }));
    await waitFor(() => !byId('search-results').hidden);
    queue.push(() => new Promise(resolveReady => { window.firstWeather = resolveReady; }));
    document.querySelectorAll('.location-button')[0].click();
    queue.push({ results: [place('Segunda')] }); search('Otra selección');
    await waitFor(() => !byId('search-results').hidden);
    queue.push(forecast()); document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
    firstWeather(Response.json(forecast()));
    await new Promise(resolveReady => setTimeout(resolveReady, 30));
    check(byId('destination-title').textContent === 'Segunda', 'Pronóstico de selección antigua sobrescribe');
  });
  await run('CP-013, CP-016: semántica, anuncios y privacidad', () => {
    check(document.documentElement.lang === 'es', 'Idioma incorrecto');
    check(document.querySelector('label[for="location-input"]'), 'Falta etiqueta');
    check(byId('status').getAttribute('role') === 'status', 'Falta anuncio de estado');
    check(byId('error-message').getAttribute('role') === 'alert', 'Falta anuncio de error');
    check(document.querySelector('footer').textContent.includes('dirección IP'), 'Falta aviso de privacidad');
    check(localStorage.length === 0 && sessionStorage.length === 0, 'Almacenamiento inesperado');
  });
  await run('CP-013: contraste de los pares de texto principales (mínimo 4,5:1)', () => {
    const luminance = color => {
      const channels = color.match(/[\d.]+/g).slice(0, 3).map(value => {
        const part = Number(value) / 255;
        return part <= .04045 ? part / 12.92 : ((part + .055) / 1.055) ** 2.4;
      });
      return channels[0] * .2126 + channels[1] * .7152 + channels[2] * .0722;
    };
    const background = node => {
      const color = getComputedStyle(node).backgroundColor;
      return color === 'rgba(0, 0, 0, 0)' ? background(node.parentElement) : color;
    };
    for (const selector of ['h1', '.intro-copy', '.help', '#search-button', '.location-button',
      '.location-detail', '#status', '#timezone', '#temperature', '#current-time',
      '.current-metrics dt', '.current-metrics dd', '.day-date', '.sun-times dt', '.rain dt', 'footer']) {
      const node = document.querySelector(selector);
      const light = luminance(getComputedStyle(node).color);
      const dark = luminance(background(node));
      const ratio = (Math.max(light, dark) + .05) / (Math.min(light, dark) + .05);
      check(ratio >= 4.5, `${selector}: contraste ${ratio.toFixed(2)}:1`);
    }
    const field = byId('location-input');
    const border = luminance(getComputedStyle(field).borderTopColor);
    const contrast = node => {
      const base = luminance(background(node));
      return (Math.max(border, base) + .05) / (Math.min(border, base) + .05);
    };
    const outside = contrast(document.querySelector('.search-panel'));
    const inside = contrast(field);
    check(outside > 3.2 && inside > 3.2, 'El borde no supera claramente 3:1');
    return { bordeExterior: outside.toFixed(2), bordeInterior: inside.toFixed(2) };
  });
  await run('CP-009, CP-017: timeout de 10 segundos visible y reintento en ambos pasos', async () => {
    for (const stage of ['search', 'weather']) {
      if (stage === 'weather') {
          queue.push({ results: [place()] }); search(`Cabildo timeout ${stage}`);
        await waitFor(() => !byId('search-results').hidden);
      }
      queue.push(({ signal }) => new Promise((resolveReady, reject) => {
        signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')), { once: true });
      }));
      const before = calls.length;
      if (stage === 'search') search(`Cabildo timeout ${stage}`);
      else document.querySelector('.location-button').click();
      check(byId('status').parentElement.dataset.loading === 'true', 'No indica carga');
      await waitFor(() => !byId('error-panel').hidden, 12000);
      check(byId('error-message').textContent.includes('10 segundos'), 'Falta error de timeout');
      check(byId('status').parentElement.dataset.loading === 'false', 'Carga atascada');
      check(calls.length === before + 1, 'Reintenta automáticamente');
      queue.push(stage === 'search' ? { results: [place()] } : forecast());
      byId('retry-button').click();
      await waitFor(() => stage === 'search' ? !byId('search-results').hidden : !byId('weather').hidden);
    }
  });
  await run('CP-017: geocodificación y meteorología lentas con éxito y limpieza de estados', async () => {
    queue.push(() => new Promise(resolveReady => { window.slowSearch = resolveReady; }));
    search('Éxito lento');
    for (const id of ['search-results', 'locations', 'location-input']) {
      check(byId(id).getAttribute('aria-busy') === 'true', `${id} no indica carga`);
    }
    await pause(200);
    check(byId('status').parentElement.dataset.loading === 'true', 'Carga geográfica terminó antes de resolver');
    slowSearch(Response.json({ results: [place('Destino lento')] }));
    await waitFor(() => !byId('search-results').hidden);
    for (const id of ['search-results', 'locations', 'location-input']) {
      check(byId(id).getAttribute('aria-busy') === 'false', `${id} quedó ocupado`);
    }
    check(byId('status').parentElement.dataset.loading === 'false', 'Carga geográfica no terminó');
    queue.push(() => new Promise(resolveReady => { window.slowWeather = resolveReady; }));
    document.querySelector('.location-button').click();
    check(byId('weather').getAttribute('aria-busy') === 'true', 'No indica carga meteorológica');
    await pause(200);
    check(byId('status').parentElement.dataset.loading === 'true', 'Carga meteorológica terminó antes de resolver');
    check(byId('weather').hidden, 'Muestra datos anteriores durante carga');
    slowWeather(Response.json(forecast()));
    await waitFor(() => !byId('weather').hidden);
    check(byId('weather').getAttribute('aria-busy') === 'false', 'Pronóstico quedó ocupado');
    check(byId('status').parentElement.dataset.loading === 'false', 'Carga meteorológica no terminó');
  });
  await run('CP-018: 0/1/2 caracteres, escritura rápida y pausas mayores de 400 ms', async () => {
    const before = calls.length;
    for (const query of ['', 'a', 'ab']) { type(query); await pause(450); }
    check(calls.length === before, 'Consulta con menos de tres caracteres');
    queue.push({ results: [place()] });
    type('Cab'); await pause(100); type('Cabi'); await pause(100); type('Cabildo');
    await pause(200);
    check(calls.length === before, 'No respeta el debounce de 400 ms');
    await waitFor(() => !byId('search-results').hidden);
    check(calls.length === before + 1, 'Escritura rápida duplicó consultas');
    check(new URL(calls.at(-1).url).searchParams.get('name') === 'Cabildo', 'Consultó un prefijo obsoleto');
    check(!byId('location-input').hasAttribute('aria-activedescendant'), 'Seleccionó primera sugerencia');
    for (const query of ['San', 'Sant']) {
      queue.push({ results: [place(query)] }); type(query);
      await pause(450);
      await waitFor(() => byId('locations').textContent.includes(query));
    }
    check(calls.length === before + 3, 'No consulta textos distintos con pausas');
    check(calls.slice(before).every(call => call.url.includes('geocoding-api')), 'Consulta tiempo sin confirmar');
  });
  await run('CP-019: botón durante debounce y deduplicación pendiente/resuelta', async () => {
    const before = calls.length;
    queue.push(() => new Promise(resolveReady => { window.manualSearch = resolveReady; }));
    type('Manual'); await pause(100); search('Manual'); search('Manual');
    check(calls.length === before + 1, 'Botón no consulta inmediatamente o duplica');
    await pause(450);
    check(calls.length === before + 1, 'Debounce no fue cancelado');
    manualSearch(Response.json({ results: [place('Manual')] }));
    await waitFor(() => !byId('search-results').hidden);
    search('Manual');
    check(calls.length === before + 1, 'Botón duplica resultado automático/manual vigente');
    queue.push(() => new Promise(resolveReady => { window.autoPending = resolveReady; }));
    type('Automática pendiente');
    await waitFor(() => byId('status').parentElement.dataset.loading === 'true');
    const afterAutomatic = calls.length;
    search('Automática pendiente');
    check(calls.length === afterAutomatic, 'Botón duplica consulta automática pendiente');
    autoPending(Response.json({ results: [place('Automática pendiente')] }));
    await waitFor(() => !byId('search-results').hidden);
    search('Automática pendiente');
    check(calls.length === afterAutomatic, 'Botón duplica consulta automática resuelta');
    queue.push(forecast()); document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
    await pause(450);
    check(calls.length === afterAutomatic + 1 && calls.at(-1).url.includes('api.open-meteo.com/v1/forecast'), 'Seleccionar geocodifica');
  });
  await run('CP-020: invalidez inmediata antes del debounce, errores viejos y Escape', async () => {
    queue.push(() => new Promise(resolveReady => { window.obsolete = resolveReady; }));
    type('Antigua automática'); await waitFor(() => byId('status').parentElement.dataset.loading === 'true');
    const before = calls.length;
    const previousSignal = calls.at(-1).options.signal;
    type('Nueva automática');
    check(previousSignal.aborted, 'No cancela antes del debounce');
    check(byId('location-input').getAttribute('aria-busy') === 'false', 'Carga anterior persistió');
    obsolete(Response.json({ results: [place('Antigua')] }));
    await pause(50);
    check(byId('search-results').hidden && calls.length === before, 'Respuesta antigua reaparece durante debounce');
    queue.push({ results: [place('Nueva automática')] });
    await waitFor(() => !byId('search-results').hidden);
    queue.push(() => new Promise((resolveReady, reject) => { window.obsoleteError = reject; }));
    type('Pendiente'); await waitFor(() => byId('status').parentElement.dataset.loading === 'true');
    type('ab'); obsoleteError(new TypeError('Error obsoleto'));
    await pause(450);
    check(byId('search-results').hidden && byId('error-panel').hidden, 'Error viejo sobrescribe entrada inválida');
    check(byId('status').parentElement.dataset.loading === 'false', 'Carga inválida persistió');
    queue.push(() => new Promise(resolveReady => { window.invalidated = resolveReady; })); search('Válida pendiente');
    search('a'); invalidated(Response.json({ results: [place('No debe aparecer')] }));
    await pause(30);
    check(byId('input-error').hidden === false && byId('search-results').hidden, 'Hallazgo 6: resultado sobrescribió validación');
    queue.push(() => new Promise(resolveReady => { window.escapeSearch = resolveReady; }));
    type('Escape pendiente'); await waitFor(() => byId('status').parentElement.dataset.loading === 'true');
    key('Escape'); escapeSearch(Response.json({ results: [place()] })); await pause(30);
    check(byId('search-results').hidden && byId('location-input').getAttribute('aria-expanded') === 'false', 'Escape no impide reapertura');
    const afterEscape = calls.length;
    type('Escape debounce'); key('Escape'); await pause(450);
    check(calls.length === afterEscape, 'Escape dejó debounce activo');
    queue.push({ results: [place()] }); search('Tiempo que se cancela');
    await waitFor(() => !byId('search-results').hidden);
    queue.push(() => new Promise(resolveReady => { window.invalidWeather = resolveReady; }));
    document.querySelector('.location-button').click();
    const weatherSignal = calls.at(-1).options.signal;
    type('ab');
    check(weatherSignal.aborted, 'Edición inválida no canceló meteorología');
    invalidWeather(Response.json(forecast())); await pause(30);
    check(byId('weather').hidden && byId('weather').getAttribute('aria-busy') === 'false', 'Tiempo obsoleto reapareció');
  });
  await run('CP-021: combobox coherente, homónimos, flechas, Enter, Escape y ratón', async () => {
    queue.push({ results: [place('Santiago'), { ...place('Santiago'), country: 'España', admin1: 'Galicia' }] });
    byId('location-input').focus(); type('Santiago homónimos');
    await waitFor(() => !byId('search-results').hidden);
    check(byId('location-input').getAttribute('role') === 'combobox', 'Falta combobox');
    check(byId('locations').getAttribute('role') === 'listbox', 'Falta listbox');
    check([...byId('locations').children].every(option => option.getAttribute('role') === 'option'), 'Roles incompatibles');
    check(!byId('locations').querySelector('button'), 'Botones dentro de opciones');
    check(!byId('location-input').hasAttribute('aria-activedescendant'), 'Selección inicial automática');
    const before = calls.length;
    key('ArrowDown'); check(byId('location-input').getAttribute('aria-activedescendant') === 'location-option-0', 'Flecha abajo');
    key('ArrowDown'); key('ArrowUp'); key('ArrowDown');
    check(byId('location-option-1').getAttribute('aria-selected') === 'true', 'Opción activa no anunciada');
    check(document.activeElement.id === 'location-input', 'Foco salió del campo');
    check(calls.length === before, 'Tiempo antes de confirmar');
    queue.push(forecast()); key('Enter'); await waitFor(() => !byId('weather').hidden);
    check(byId('destination-detail').textContent.includes('España'), 'Eligió primer homónimo');
    check(byId('location-input').value === 'Santiago', 'No completa el campo');
    check(byId('search-results').hidden && !byId('location-input').hasAttribute('aria-activedescendant'), 'No cerró al seleccionar');
    await pause(450); check(calls.length === before + 1, 'Selección disparó geocodificación');
    queue.push({ results: [place('Ratón'), place('Ratón segundo')] }); type('Ratón');
    await waitFor(() => !byId('search-results').hidden);
    queue.push(forecast()); document.querySelectorAll('.location-button')[1].click();
    await waitFor(() => !byId('weather').hidden);
    check(byId('destination-title').textContent === 'Ratón segundo', 'Ratón eligió otra sugerencia');
    queue.push({ results: [place()] }); type('Cerrar opciones');
    await waitFor(() => !byId('search-results').hidden);
    const beforeClose = calls.length; key('ArrowDown'); key('Escape');
    check(byId('search-results').hidden && calls.length === beforeClose, 'Escape confirma una opción');
    search('Cerrar opciones'); key('Tab');
    check(byId('search-results').hidden && calls.length === beforeClose, 'Tab confirma o duplica');
  });
  await run('CP-022: autocompletado vacío, error, reintento y nueva búsqueda', async () => {
    queue.push({}); type('zzzinexistente automático');
    await waitFor(() => byId('status').textContent.includes('No se encontraron'));
    check(byId('error-panel').hidden && byId('search-results').hidden, 'Ausencia se confunde con error');
    queue.push(() => { throw new TypeError('Sin conexión'); }); type('Error automático');
    await waitFor(() => !byId('error-panel').hidden);
    const before = calls.length;
    queue.push({ results: [place('Recuperada')] }); byId('retry-button').click(); byId('retry-button').click();
    await waitFor(() => !byId('search-results').hidden);
    check(calls.length === before + 1, 'Reintento duplicado');
    queue.push(forecast()); document.querySelector('.location-button').click(); await waitFor(() => !byId('weather').hidden);
    queue.push({ results: [place('Nuevo destino')] }); type('Nuevo destino'); await waitFor(() => !byId('search-results').hidden);
    queue.push(forecast()); document.querySelector('.location-button').click(); await waitFor(() => !byId('weather').hidden);
    check(byId('destination-title').textContent === 'Nuevo destino', 'No permite otra búsqueda');
  });
  for (const width of [320, 375, 768, 1280]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    const overflow = await evaluate(() => document.documentElement.scrollWidth > window.innerWidth);
    assert.equal(overflow, false, `Desbordamiento horizontal a ${width}px`);
    console.log(`OK CP-013: sin desbordamiento a ${width}px`);
  }
  await evaluate(async () => {
    queue.push({ results: Array.from({ length: 5 }, () => place('LocalidadConUnNombreExtremadamenteExtensoSinEspacios')) });
    type('Responsive sugerencias'); await waitFor(() => !byId('search-results').hidden);
  });
  for (const width of [320, 375, 768, 1280]) {
    await command('Emulation.setDeviceMetricsOverride', { width, height: 1000, deviceScaleFactor: 1, mobile: false });
    assert.equal(await evaluate(() => document.documentElement.scrollWidth > window.innerWidth), false, `Sugerencias desbordan a ${width}px`);
    assert.equal(await evaluate(() => byId('search-results').getBoundingClientRect().top >= byId('search-form').getBoundingClientRect().bottom), true, 'Sugerencias superpuestas');
    console.log(`OK CP-022: sugerencias sin desbordamiento ni superposición a ${width}px`);
  }
  await run('CP-010, CP-013: datos ausentes y nombres extensos en móvil', async () => {
    queue.push({ results: [place('LocalidadConUnNombreExtremadamenteExtensoSinEspacios')] }); search('Extensa');
    await waitFor(() => !byId('search-results').hidden);
    const partial = forecast(); partial.current = {}; partial.daily.sunrise = []; partial.daily.sunset = [];
    partial.daily.precipitation_probability_max = [];
    queue.push(partial); document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
  });
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 1000, deviceScaleFactor: 1, mobile: false });
  const layout = await evaluate(() => ({
    width: window.innerWidth, scroll: document.documentElement.scrollWidth, scrollX: window.scrollX,
    overflowing: [...document.querySelectorAll('body *')].filter(node => node.getBoundingClientRect().right + window.scrollX > window.innerWidth)
      .map(node => ({ tag: node.tagName, id: node.id, className: String(node.className), right: node.getBoundingClientRect().right + window.scrollX })),
  }));
  assert.ok(layout.scroll <= layout.width, `Desbordamiento con datos ausentes o nombre extenso: ${JSON.stringify(layout)}`);
  await evaluate(async () => {
    queue.push({ results: [place()] }); search('Cabildo');
    await waitFor(() => !byId('search-results').hidden);
    queue.push(forecast()); document.querySelector('.location-button').click();
    await waitFor(() => !byId('weather').hidden);
  });
  await command('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1000, deviceScaleFactor: 1, mobile: false });
  // Captura de la interfaz con respuestas explícitamente simuladas por estas pruebas.
  const shot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile(resolve(captures, 'browser-desktop.png'), Buffer.from(shot.data, 'base64'));
  await command('Emulation.setDeviceMetricsOverride', { width: 320, height: 1000, deviceScaleFactor: 1, mobile: false });
  const mobileShot = await command('Page.captureScreenshot', { format: 'png', captureBeyondViewport: true });
  await writeFile(resolve(captures, 'browser-mobile.png'), Buffer.from(mobileShot.data, 'base64'));
  console.log(`Capturas temporales: ${captures}`);
  // Teclado real: Enter busca; Tab no selecciona; flecha + Enter confirma.
  await evaluate(() => { queue.push({ results: [place('Teclado')] }); byId('location-input').value = 'Teclado'; byId('location-input').focus(); });
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await evaluate(async () => { await waitFor(() => byId('locations').textContent.includes('Teclado')); });
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Tab', code: 'Tab', windowsVirtualKeyCode: 9 });
  assert.equal(await evaluate(() => document.activeElement.id), 'search-button');
  assert.equal(await evaluate(() => byId('search-results').hidden), true);
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await evaluate(() => byId('location-input').focus());
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  await evaluate(() => { queue.push(forecast()); });
  await command('Input.dispatchKeyEvent', { type: 'keyDown', key: 'Enter', code: 'Enter', text: '\r', windowsVirtualKeyCode: 13 });
  await command('Input.dispatchKeyEvent', { type: 'keyUp', key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13 });
  await evaluate(async () => { await waitFor(() => !byId('weather').hidden); });
  console.log('OK CP-013: búsqueda y selección mediante Enter/Tab');
  if (process.argv.includes('--live')) {
    const live = await evaluate(async () => {
      window.fetch = originalFetch;
      const results = [];
      for (const query of ['Cabildo', 'Santiago', 'Tokyo', 'zzzxxyyqlocalidadinexistente']) {
        // Tokio comprueba también el encadenamiento real desde input + debounce.
        if (query === 'Tokyo') type(query);
        else search(query);
        await waitFor(() => byId('status').parentElement.dataset.loading === 'false'
          && !byId('status').textContent.includes('Esperando a que'), 12000);
        check(byId('error-panel').hidden, `API real (${query}): ${byId('error-message').textContent}`);
        const count = document.querySelectorAll('.location-button').length;
        if (count) {
          const label = document.querySelector('.location-button').textContent;
          document.querySelector('.location-button').click();
          await waitFor(() => byId('status').parentElement.dataset.loading === 'false', 12000);
          check(!byId('weather').hidden, `Pronóstico real: ${byId('error-message').textContent}`);
          results.push({ query, count, label, temperature: byId('temperature').textContent,
            timezone: byId('timezone').textContent, reference: byId('current-time').textContent });
        } else {
          check(query.startsWith('zzzx'), 'Localidad real sin coincidencias');
          results.push({ query, count });
        }
      }
      return results;
    });
    console.log('APIs REALES desde origen HTTP local:', JSON.stringify(live, null, 2));
  }
  const version = await command('Browser.getVersion');
  assert.deepEqual(errors, [], 'Excepciones de ejecución en navegador');
  console.log(`${passed} grupos funcionales + 4 anchos + teclado aprobados. ${version.product}. Sin excepciones no controladas.`);
} finally {
  socket?.close();
  if (browser && browser.exitCode === null) {
    const exited = new Promise(resolveExit => browser.once('exit', resolveExit));
    browser.kill();
    await exited;
  }
  server.close();
  // Solo se elimina el perfil temporal creado por este proceso, dentro del directorio temporal.
  if (!resolve(profile).startsWith(resolve(tmpdir()) + sep)) throw new Error('Perfil temporal fuera del directorio permitido.');
  await rm(profile, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 });
}
