// RF-003, RF-004, RF-008: toda comunicación y validación externa vive aquí.
const GEOCODING_URL = 'https://geocoding-api.open-meteo.com/v1/search';
const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast';
const TIMEOUT_MS = 10_000;

export class ApiError extends Error {
  constructor(message, code) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
  }
}

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function text(value) {
  return typeof value === 'string' && value.trim() ? value.trim() : null;
}

function number(value, min = -Infinity, max = Infinity) {
  return typeof value === 'number' && Number.isFinite(value) && value >= min && value <= max
    ? value : null;
}

export function hasValidCoordinates(location) {
  return isObject(location)
    && number(location.latitude, -90, 90) !== null
    && number(location.longitude, -180, 180) !== null;
}

async function requestJSON(url, signal) {
  const controller = new AbortController();
  let timedOut = false;
  const cancel = () => controller.abort();
  if (signal?.aborted) controller.abort();
  signal?.addEventListener('abort', cancel, { once: true });
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, TIMEOUT_MS);

  try {
    const response = await fetch(url, { method: 'GET', signal: controller.signal });
    if (!response.ok) {
      const messages = {
        400: 'El servicio no pudo procesar la consulta (HTTP 400).',
        429: 'El servicio recibió demasiadas consultas (HTTP 429). Espera un momento antes de reintentar.',
        500: 'El servicio meteorológico tiene un problema temporal (HTTP 500).',
      };
      throw new ApiError(messages[response.status]
        ?? `El servicio no pudo responder (HTTP ${response.status}).`, 'http');
    }
    let data;
    try {
      data = await response.json();
    } catch (error) {
      if (controller.signal.aborted) throw error;
      throw new ApiError('El servicio devolvió una respuesta JSON ilegible. Reintenta la consulta.', 'json');
    }
    if (!isObject(data) || data.error) {
      throw new ApiError('El servicio devolvió una respuesta inválida. Reintenta la consulta.', 'structure');
    }
    return data;
  } catch (error) {
    if (timedOut) {
      throw new ApiError('La consulta superó los 10 segundos. Comprueba tu conexión y reintenta.', 'timeout');
    }
    if (controller.signal.aborted) throw new DOMException('Consulta cancelada.', 'AbortError');
    if (error instanceof ApiError) throw error;
    throw new ApiError('No se pudo conectar con Open-Meteo. Comprueba tu conexión y reintenta.', 'network');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', cancel);
  }
}

export async function searchLocations(query, { signal } = {}) {
  const name = typeof query === 'string' ? query.trim() : '';
  if ([...name].length < 3) {
    throw new ApiError('Escribe al menos 3 caracteres para buscar una localidad.', 'input');
  }
  const url = new URL(GEOCODING_URL);
  url.search = new URLSearchParams({ name, count: '5', language: 'es', format: 'json' });
  const data = await requestJSON(url, signal);
  // Open-Meteo omite results cuando no existen coincidencias.
  if (data.results === undefined) return [];
  if (!Array.isArray(data.results) || data.results.some(item => !isObject(item))) {
    throw new ApiError('El servicio devolvió una lista de localidades inválida. Reintenta la búsqueda.', 'structure');
  }
  return data.results.slice(0, 5).map(item => ({
    id: Number.isInteger(item.id) ? item.id : null,
    name: text(item.name),
    admin1: text(item.admin1),
    country: text(item.country),
    latitude: number(item.latitude, -90, 90),
    longitude: number(item.longitude, -180, 180),
    timezone: text(item.timezone),
  }));
}

// Las cadenas ISO sin offset ya están en la hora de la localidad; no usar new Date(cadena).
export function localDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? value : null;
}

export function localDateTime(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(value)) return null;
  if (!localDate(value.slice(0, 10))) return null;
  const hour = Number(value.slice(11, 13));
  const minute = Number(value.slice(14, 16));
  const second = value.length > 16 ? Number(value.slice(17, 19)) : 0;
  return hour < 24 && minute < 60 && second < 60 ? value : null;
}

function timezoneName(value) {
  if (!text(value)) return null;
  try {
    new Intl.DateTimeFormat('es', { timeZone: value }).format(0);
    return value;
  } catch {
    return null;
  }
}

function nextDate(date) {
  if (!date) return null;
  const value = new Date(`${date}T00:00:00Z`);
  value.setUTCDate(value.getUTCDate() + 1);
  return value.toISOString().slice(0, 10);
}

function referenceDate(currentTime, dates) {
  // Un par coherente permite recuperar la referencia sin confiar en el primer índice.
  const ordered = dates.filter(Boolean).slice().sort();
  const coherentPair = dates.length === 2 && ordered.length === 2 && nextDate(ordered[0]) === ordered[1];
  const currentDate = currentTime?.slice(0, 10) ?? null;
  if (!currentDate) return coherentPair ? ordered[0] : null;
  // Los datos actuales se actualizan por intervalos: pueden quedar en las 23 h
  // mientras la ventana diaria ya empieza al día siguiente.
  if (coherentPair && currentTime.slice(11, 13) === '23' && ordered[0] === nextDate(currentDate)) {
    return ordered[0];
  }
  return currentDate;
}

export function normalizeForecast(data) {
  if (!isObject(data) || data.error || (!isObject(data.current) && !isObject(data.daily))) {
    throw new ApiError('El servicio devolvió datos meteorológicos inválidos. Reintenta la consulta.', 'structure');
  }
  const current = isObject(data.current) ? data.current : {};
  const daily = isObject(data.daily) ? data.daily : {};
  const timezone = timezoneName(data.timezone);
  const currentTime = localDateTime(current.time);
  const dates = Array.isArray(daily.time) ? daily.time.map(localDate) : [];
  // current.time y daily.time ya están en la zona solicitada con timezone=auto.
  // El reloj del dispositivo nunca establece la fecha del pronóstico.
  const today = referenceDate(currentTime, dates);
  const withUnit = (key, unit, min, max) => {
    const receivedUnit = isObject(data.current_units) ? data.current_units[key] : undefined;
    return receivedUnit !== undefined && receivedUnit !== unit ? null : number(current[key], min, max);
  };
  const weatherCode = number(current.weather_code, 0);
  return {
    timezone,
    current: {
      time: currentTime,
      temperature: withUnit('temperature_2m', '°C', -273.15),
      humidity: withUnit('relative_humidity_2m', '%', 0, 100),
      cloudCover: withUnit('cloud_cover', '%', 0, 100),
      wind: withUnit('wind_speed_10m', 'km/h', 0),
      weatherCode: Number.isInteger(weatherCode) ? weatherCode : null,
    },
    days: [today, nextDate(today)].map(date => {
      // Fechas duplicadas son ambiguas: no asociar datos de cualquiera de sus filas.
      const index = date && dates.indexOf(date) === dates.lastIndexOf(date) ? dates.indexOf(date) : -1;
      const at = key => index >= 0 && Array.isArray(daily[key]) ? daily[key][index] : null;
      const sunTime = key => {
        const value = localDateTime(at(key));
        return value?.slice(0, 10) === date ? value : null;
      };
      const rainUnit = isObject(data.daily_units) ? data.daily_units.precipitation_probability_max : undefined;
      return {
        date,
        sunrise: sunTime('sunrise'),
        sunset: sunTime('sunset'),
        precipitation: rainUnit !== undefined && rainUnit !== '%' ? null
          : number(at('precipitation_probability_max'), 0, 100),
      };
    }),
  };
}

export async function getWeather(location, { signal } = {}) {
  if (!hasValidCoordinates(location)) {
    throw new ApiError('Esta localidad no tiene coordenadas válidas. Selecciona otra coincidencia.', 'coordinates');
  }
  const url = new URL(WEATHER_URL);
  url.search = new URLSearchParams({
    latitude: String(location.latitude),
    longitude: String(location.longitude),
    current: 'temperature_2m,relative_humidity_2m,weather_code,cloud_cover,wind_speed_10m',
    daily: 'sunrise,sunset,precipitation_probability_max',
    timezone: 'auto',
    forecast_days: '2',
    temperature_unit: 'celsius',
    wind_speed_unit: 'kmh',
    timeformat: 'iso8601',
  });
  return normalizeForecast(await requestJSON(url, signal));
}
