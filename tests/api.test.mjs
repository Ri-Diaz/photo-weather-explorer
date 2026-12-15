import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  searchLocations, getWeather, hasValidCoordinates, localDate, localDateTime, normalizeForecast,
} from '../js/api.js';
import { conditionFor, formatDate, formatTime, formatValue } from '../js/ui.js';

const location = { name: 'Cabildo', latitude: -32.4267, longitude: -71.0667 };
const fixture = () => ({
  timezone: 'America/Santiago',
  current: { time: '2026-12-14T09:00', temperature_2m: 0, relative_humidity_2m: 0,
    cloud_cover: 0, wind_speed_10m: 0, weather_code: 0 },
  daily: { time: ['2026-12-14', '2026-12-15'], sunrise: ['2026-12-14T06:30', '2026-12-15T06:31'],
    sunset: ['2026-12-14T20:40', '2026-12-15T20:41'], precipitation_probability_max: [0, 30] },
});

test('CP-005: recorta la entrada y no consulta por menos de tres caracteres', async t => {
  const calls = [];
  t.mock.method(globalThis, 'fetch', async url => {
    calls.push(url);
    return Response.json({ results: [] });
  });
  for (const query of ['', '   ', 'ab', ' a ']) {
    await assert.rejects(searchLocations(query), { code: 'input' });
  }
  assert.equal(calls.length, 0);
  assert.deepEqual(await searchLocations('  Cabildo  '), []);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].searchParams.get('name'), 'Cabildo');
  assert.equal(calls[0].searchParams.get('count'), '5');
  assert.equal(calls[0].searchParams.get('language'), 'es');
  assert.equal(calls[0].searchParams.get('format'), 'json');
});

test('CP-004, CP-010: ausencia de results, límite de cinco y estructuras geográficas inválidas', async t => {
  let payload = {};
  t.mock.method(globalThis, 'fetch', async () => Response.json(payload));
  assert.deepEqual(await searchLocations('Cabildo'), []);
  payload = { results: Array.from({ length: 8 }, () => ({ ...location, country: 'Chile', admin1: 'Valparaíso' })) };
  const results = await searchLocations('Cabildo');
  assert.equal(results.length, 5);
  assert.equal(results[0].country, 'Chile');
  assert.equal(results[0].admin1, 'Valparaíso');
  for (const invalid of [null, [], 'texto', { results: {} }, { results: [null] }, { error: true }]) {
    payload = invalid;
    await assert.rejects(searchLocations('Cabildo'), { code: 'structure' });
  }
});

test('CP-003, CP-010: coordenadas numéricas finitas y límites inclusivos', async t => {
  const fetchMock = t.mock.method(globalThis, 'fetch', () => { throw new Error('No debe consultar'); });
  for (const value of [null, {}, { latitude: '0', longitude: 0 }, { latitude: NaN, longitude: 0 },
    { latitude: 91, longitude: 0 }, { latitude: 0, longitude: -181 }, { latitude: Infinity, longitude: 0 }]) {
    assert.equal(hasValidCoordinates(value), false);
    await assert.rejects(getWeather(value), { code: 'coordinates' });
  }
  assert.equal(fetchMock.mock.callCount(), 0);
  assert.equal(hasValidCoordinates({ latitude: -90, longitude: 180 }), true);
  assert.equal(hasValidCoordinates({ latitude: 0, longitude: 0 }), true);
});

test('CP-006: GET y contrato meteorológico exacto; no reemplaza coordenadas seleccionadas', async t => {
  let requested;
  t.mock.method(globalThis, 'fetch', async (url, options) => {
    requested = { url, options };
    return Response.json({ ...fixture(), latitude: -32.4, longitude: -71.1 });
  });
  await getWeather(location);
  assert.equal(requested.options.method, 'GET');
  assert.equal(requested.url.origin, 'https://api.open-meteo.com');
  assert.deepEqual(Object.fromEntries(requested.url.searchParams), {
    latitude: '-32.4267', longitude: '-71.0667',
    current: 'temperature_2m,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m',
    daily: 'sunrise,sunset,precipitation_probability_max', timezone: 'auto', forecast_days: '2',
    temperature_unit: 'celsius', wind_speed_unit: 'kmh', timeformat: 'iso8601',
  });
  assert.equal(location.latitude, -32.4267);
  assert.equal(location.longitude, -71.0667);
});

test('CP-008, CP-009: red, HTTP 400/429/500 y JSON ilegible en ambas APIs sin reintentos', async t => {
  let failure;
  let count = 0;
  t.mock.method(globalThis, 'fetch', async () => {
    count += 1;
    if (failure === 'network') throw new TypeError('sin conexión');
    if (failure === 'json') return new Response('{');
    return new Response('{}', { status: failure });
  });
  for (const request of [() => searchLocations('Cabildo'), () => getWeather(location)]) {
    for (const status of [400, 429, 500, 'network', 'json']) {
      failure = status;
      const before = count;
      await assert.rejects(request(), error => {
        assert.equal(error.code, typeof status === 'number' ? 'http' : status);
        if (typeof status === 'number') assert.match(error.message, new RegExp(String(status)));
        return true;
      });
      assert.equal(count, before + 1);
    }
  }
});

test('CP-009, CP-017: timeout real de 10 segundos y cancelación manual', async t => {
  t.mock.method(globalThis, 'fetch', async (url, { signal }) => new Promise((resolve, reject) => {
    if (signal.aborted) reject(new DOMException('Cancelada', 'AbortError'));
    signal.addEventListener('abort', () => reject(new DOMException('Cancelada', 'AbortError')), { once: true });
  }));
  const start = performance.now();
  await Promise.all([
    assert.rejects(searchLocations('Cabildo'), { code: 'timeout' }),
    assert.rejects(getWeather(location), { code: 'timeout' }),
  ]);
  assert.ok(performance.now() - start >= 9900);
  const controller = new AbortController();
  const pending = getWeather(location, { signal: controller.signal });
  controller.abort();
  await assert.rejects(pending, { name: 'AbortError' });
});

test('CP-010: conserva ceros reales y normaliza nulos, tipos, rangos y unidades incorrectas', () => {
  const valid = normalizeForecast(fixture());
  assert.equal(valid.current.temperature, 0);
  assert.equal(valid.current.humidity, 0);
  assert.equal(valid.current.cloudCover, 0);
  assert.equal(valid.current.wind, 0);
  assert.equal(valid.current.weatherCode, 0);
  assert.equal(valid.days[0].precipitation, 0);
  const invalid = fixture();
  Object.assign(invalid.current, { temperature_2m: '20', relative_humidity_2m: 101,
    cloud_cover: null, wind_speed_10m: -1, weather_code: 1.5 });
  invalid.daily.precipitation_probability_max = [null, 101];
  const result = normalizeForecast(invalid);
  for (const key of ['temperature', 'humidity', 'cloudCover', 'wind', 'weatherCode']) assert.equal(result.current[key], null);
  assert.equal(result.days[0].precipitation, null);
  assert.equal(result.days[1].precipitation, null);
  assert.equal(normalizeForecast({ current: {} }).current.temperature, null);
  assert.throws(() => normalizeForecast({}), { code: 'structure' });
  const units = fixture();
  units.current_units = { temperature_2m: '°F' };
  units.daily_units = { precipitation_probability_max: 'mm' };
  assert.equal(normalizeForecast(units).current.temperature, null);
  assert.equal(normalizeForecast(units).days[0].precipitation, null);
  assert.equal(formatValue(null, '%'), 'No disponible');
  assert.equal(formatValue(0, '%'), '0 %');
});

test('CP-007, CP-012: fecha del destino en otro día; horas locales sin conversión', () => {
  const data = fixture();
  data.timezone = 'Pacific/Kiritimati';
  data.current.time = '2026-12-15T02:00';
  const result = normalizeForecast(data);
  assert.equal(result.days[0].date, '2026-12-15');
  assert.equal(result.days[0].sunrise, '2026-12-15T06:31');
  assert.equal(result.days[1].date, '2026-12-16');
  assert.equal(result.days[1].sunrise, null);
  assert.equal(formatTime(result.days[0].sunrise), '06:31');
  assert.equal(formatDate('2026-12-15'), '15 de diciembre de 2026');
  assert.equal(result.current.time, '2026-12-15T02:00');
  data.timezone = 'Zona/Inválida';
  const fallback = normalizeForecast(data);
  assert.equal(fallback.timezone, null);
  assert.equal(fallback.days[0].date, '2026-12-15');
  const missingReference = normalizeForecast({ daily: { time: [null, '2026-12-15'] } });
  assert.equal(missingReference.days[0].date, null, 'Sin referencia local no se etiqueta el segundo día como hoy');
});

test('CP-007, CP-010: fechas inválidas, años bisiestos, medianoche y cambio de año', () => {
  for (const value of ['2026-02-29', '2026-13-01', 'ayer', null, 0]) assert.equal(localDate(value), null);
  assert.equal(localDate('2028-02-29'), '2028-02-29');
  for (const value of ['2026-12-14T24:00', '2026-12-14T00:60', '2026-12-14T00:00:60', '2026-12-14T00:00Z']) {
    assert.equal(localDateTime(value), null);
  }
  assert.equal(localDateTime('2026-12-14T00:00'), '2026-12-14T00:00');
  const data = fixture();
  data.current.time = '2026-12-31T12:00';
  const result = normalizeForecast(data);
  assert.equal(result.days[1].date, '2027-01-01');
  assert.equal(result.days[0].sunrise, null);
});

test('CP-023: reloj del dispositivo desfasado no cambia fechas válidas del proveedor', t => {
  const RealDate = Date;
  const expected = normalizeForecast(fixture());
  for (const skew of ['1999-01-01T00:00:00Z', '2099-12-31T23:59:00Z']) {
    const clock = t.mock.method(globalThis, 'Date', function (...args) {
      return new RealDate(...(args.length ? args : [skew]));
    });
    assert.deepEqual(normalizeForecast(fixture()), expected);
    clock.mock.restore();
  }
});

test('CP-023: cruce de medianoche, año nuevo y correspondencia por fecha', () => {
  const result = normalizeForecast({ timezone: 'Asia/Tokyo', current: { time: '2026-12-31T23:45' },
    daily: { time: ['2027-01-02', '2027-01-01'], sunrise: ['2027-01-02T06:32', '2027-01-01T06:31'] } });
  assert.equal(result.days[0].date, '2027-01-01');
  assert.equal(result.days[0].sunrise, '2027-01-01T06:31');
  assert.equal(result.days[1].date, '2027-01-02');
  const recent = fixture();
  recent.current.time = '2026-12-15T00:00';
  const afterMidnight = normalizeForecast(recent);
  assert.equal(afterMidnight.days[0].date, '2026-12-15');
  assert.equal(afterMidnight.days[0].sunrise, '2026-12-15T06:31');
  assert.equal(afterMidnight.days[1].sunrise, null);
});

test('CP-023: fechas ausentes, duplicadas o incompatibles no inventan datos diarios', () => {
  for (const time of [undefined, [], [null, '2026-12-15'], ['2026-12-14'],
    ['2026-12-14', '2026-12-14'], ['2026-12-14', '2026-12-16']]) {
    const result = normalizeForecast({ timezone: 'America/Santiago', daily: { time } });
    assert.equal(result.days[0].date, null);
    assert.equal(result.days[1].sunrise, null);
  }
  const coherent = normalizeForecast({ daily: { time: ['2026-12-15', '2026-12-14'] } });
  assert.equal(coherent.days[0].date, '2026-12-14');
  const conflict = fixture();
  conflict.daily.time = ['2030-01-01', '2030-01-02'];
  const result = normalizeForecast(conflict);
  assert.equal(result.days[0].date, '2026-12-14');
  assert.equal(result.days[0].sunrise, null);
  const duplicate = fixture(); duplicate.daily.time = ['2026-12-14', '2026-12-14'];
  assert.equal(normalizeForecast(duplicate).days[0].precipitation, null);
});

test('CP-010: códigos WMO conocidos, desconocidos y nulos', () => {
  for (const code of [0, 1, 2, 3, 45, 48, 51, 53, 55, 56, 57, 61, 63, 65, 66, 67,
    71, 73, 75, 77, 80, 81, 82, 85, 86, 95, 96, 97, 99]) {
    assert.notEqual(conditionFor(code).description, 'Condición no disponible');
  }
  for (const code of [null, undefined, 999, '0']) {
    assert.equal(conditionFor(code).description, 'Condición no disponible');
  }
});
