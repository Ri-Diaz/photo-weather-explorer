const UNAVAILABLE = 'No disponible';

// Clasificación WMO de Open-Meteo. El texto siempre acompaña al icono decorativo.
const CONDITIONS = new Map([
  [0, ['Cielo despejado', 'sun']],
  [1, ['Principalmente despejado', 'partly']],
  [2, ['Parcialmente nublado', 'partly']],
  [3, ['Cubierto', 'cloud']],
  [45, ['Niebla', 'fog']],
  [48, ['Niebla con escarcha', 'fog']],
  [51, ['Llovizna ligera', 'rain']],
  [53, ['Llovizna moderada', 'rain']],
  [55, ['Llovizna intensa', 'rain']],
  [56, ['Llovizna helada ligera', 'rain']],
  [57, ['Llovizna helada intensa', 'rain']],
  [61, ['Lluvia ligera', 'rain']],
  [63, ['Lluvia moderada', 'rain']],
  [65, ['Lluvia intensa', 'rain']],
  [66, ['Lluvia helada ligera', 'rain']],
  [67, ['Lluvia helada intensa', 'rain']],
  [71, ['Nevada ligera', 'snow']],
  [73, ['Nevada moderada', 'snow']],
  [75, ['Nevada intensa', 'snow']],
  [77, ['Granos de nieve', 'snow']],
  [80, ['Chubascos ligeros', 'rain']],
  [81, ['Chubascos moderados', 'rain']],
  [82, ['Chubascos violentos', 'rain']],
  [85, ['Chubascos de nieve ligeros', 'snow']],
  [86, ['Chubascos de nieve intensos', 'snow']],
  [95, ['Tormenta', 'storm']],
  [96, ['Tormenta con granizo ligero', 'storm']],
  [97, ['Tormenta intensa', 'storm']],
  [99, ['Tormenta con granizo intenso', 'storm']],
]);

export function conditionFor(code) {
  const [description, icon] = CONDITIONS.get(code) ?? ['Condición no disponible', 'unknown'];
  return { description, icon };
}

export function formatValue(value, unit) {
  return typeof value === 'number' && Number.isFinite(value)
    ? `${new Intl.NumberFormat('es', { maximumFractionDigits: 1 }).format(value)} ${unit}` : UNAVAILABLE;
}

export function formatDate(value) {
  if (!value) return UNAVAILABLE;
  // UTC se usa solo como calendario para traducir una fecha sin cambiarla de día.
  return new Intl.DateTimeFormat('es', {
    timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric',
  }).format(new Date(`${value}T00:00:00Z`));
}

export function formatTime(value) {
  return value ? value.slice(11, 16) : UNAVAILABLE;
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

function weatherIcon(kind) {
  const ns = 'http://www.w3.org/2000/svg';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('viewBox', '0 0 48 48');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('stroke', 'currentColor');
  svg.setAttribute('stroke-width', '2');
  svg.setAttribute('stroke-linecap', 'round');
  svg.setAttribute('stroke-linejoin', 'round');
  svg.setAttribute('aria-hidden', 'true');
  const paths = {
    sun: 'M24 2v5m0 34v5M2 24h5m34 0h5M8 8l4 4m24 24 4 4M8 40l4-4m24-24 4-4M35 24a11 11 0 1 1-22 0 11 11 0 0 1 22 0',
    partly: 'M14 5v4M3 16h4m0-11 3 3m15-3-3 3M20 17a7 7 0 1 0-10 6M13 36a8 8 0 0 1 0-16 11 11 0 0 1 21 1 8 8 0 1 1 2 15Z',
    cloud: 'M11 34a9 9 0 0 1 0-18 12 12 0 0 1 23 2 8 8 0 1 1 2 16Z',
    fog: 'M11 25a7 7 0 0 1 0-14 11 11 0 0 1 21 2 6 6 0 0 1 4 12M5 32h38M9 39h30',
    rain: 'M11 29a8 8 0 0 1 0-16 11 11 0 0 1 21 2 7 7 0 1 1 3 14ZM14 35l-3 7m14-7-3 7m14-7-3 7',
    snow: 'M11 27a8 8 0 0 1 0-16 11 11 0 0 1 21 2 7 7 0 1 1 3 14ZM13 34v8m-4-4h8m14-4v8m-4-4h8',
    storm: 'M11 28a8 8 0 0 1 0-16 11 11 0 0 1 21 2 7 7 0 1 1 3 14ZM24 28l-7 10h8l-4 9 13-15h-9l4-4',
    unknown: 'M24 44a20 20 0 1 0 0-40 20 20 0 0 0 0 40M18 18a6 6 0 1 1 9 5c-3 1-3 3-3 5m0 6v1',
  };
  const path = document.createElementNS(ns, 'path');
  path.setAttribute('d', paths[kind] ?? paths.unknown);
  svg.append(path);
  return svg;
}

export function createUI() {
  const byId = id => document.getElementById(id);
  const form = byId('search-form');
  const input = byId('location-input');
  const results = byId('search-results');
  const locations = byId('locations');
  const weather = byId('weather');
  const status = byId('status');
  const errorPanel = byId('error-panel');
  const retry = byId('retry-button');
  let chooseLocation;
  let activeIndex = -1;

  function setActive(index) {
    const options = [...locations.children];
    activeIndex = index;
    options.forEach((option, itemIndex) => option.setAttribute('aria-selected', String(itemIndex === index)));
    if (options[index]) {
      input.setAttribute('aria-activedescendant', options[index].id);
      options[index].scrollIntoView({ block: 'nearest' });
    } else {
      input.removeAttribute('aria-activedescendant');
    }
  }

  function closeSuggestions() {
    results.hidden = true;
    input.setAttribute('aria-expanded', 'false');
    setActive(-1);
  }

  function searchBusy(busy) {
    results.setAttribute('aria-busy', String(busy));
    locations.setAttribute('aria-busy', String(busy));
    input.setAttribute('aria-busy', String(busy));
  }

  function clearError() {
    errorPanel.hidden = true;
    byId('error-message').textContent = '';
    retry.hidden = false;
  }

  function statusMessage(message, loading = false) {
    status.textContent = message;
    status.parentElement.dataset.loading = String(loading);
  }

  return {
    bind({ onSearch, onSelect, onRetry, onInput, onDismiss }) {
      chooseLocation = onSelect;
      form.addEventListener('submit', event => {
        event.preventDefault();
        onSearch(input.value);
      });
      input.addEventListener('input', event => {
        input.removeAttribute('aria-invalid');
        byId('input-error').hidden = true;
        onInput(input.value, event.isComposing);
      });
      input.addEventListener('compositionend', () => onInput(input.value));
      input.addEventListener('keydown', event => {
        if (event.isComposing) return;
        if (event.key === 'Escape') {
          event.preventDefault();
          onDismiss();
        } else if (event.key === 'Tab') {
          onDismiss();
        } else if (!results.hidden && (event.key === 'ArrowDown' || event.key === 'ArrowUp')) {
          event.preventDefault();
          const count = locations.children.length;
          const index = activeIndex < 0 ? (event.key === 'ArrowDown' ? 0 : count - 1)
            : (activeIndex + (event.key === 'ArrowDown' ? 1 : -1) + count) % count;
          setActive(index);
        } else if (event.key === 'Enter' && !results.hidden && activeIndex >= 0) {
          event.preventDefault();
          chooseLocation(activeIndex);
        }
      });
      retry.addEventListener('click', onRetry);
    },

    closeSuggestions,

    resetSearch() {
      closeSuggestions();
      locations.replaceChildren();
      searchBusy(false);
      weather.setAttribute('aria-busy', 'false');
      weather.hidden = true;
      clearError();
      input.removeAttribute('aria-invalid');
      byId('input-error').hidden = true;
      statusMessage('Escribe al menos 3 caracteres o busca otra localidad.');
    },

    waitForSearch() {
      statusMessage('Esperando a que termines de escribir…');
    },

    inputError() {
      input.setAttribute('aria-invalid', 'true');
      byId('input-error').textContent = 'Escribe al menos 3 caracteres, sin contar los espacios al inicio y al final.';
      byId('input-error').hidden = false;
      statusMessage('La búsqueda necesita al menos 3 caracteres.');
      input.focus();
    },

    startSearch(query) {
      input.value = query;
      input.removeAttribute('aria-invalid');
      byId('input-error').hidden = true;
      clearError();
      weather.hidden = true;
      weather.setAttribute('aria-busy', 'false');
      byId('welcome').hidden = true;
      locations.replaceChildren();
      closeSuggestions();
      searchBusy(true);
      statusMessage(`Buscando localidades para «${query}»…`, true);
    },

    showLocations(items) {
      searchBusy(false);
      results.hidden = items.length === 0;
      input.setAttribute('aria-expanded', String(items.length > 0));
      locations.replaceChildren();
      setActive(-1);
      items.forEach((location, index) => {
        const option = element('li', undefined, 'location-button');
        option.id = `location-option-${index}`;
        option.setAttribute('role', 'option');
        option.setAttribute('aria-selected', 'false');
        const label = element('span');
        label.append(element('span', location.name ?? UNAVAILABLE, 'location-name'));
        label.append(element('span', [location.admin1, location.country].filter(Boolean).join(' · ') || UNAVAILABLE, 'location-detail'));
        const arrow = element('span', '→', 'location-arrow');
        arrow.setAttribute('aria-hidden', 'true');
        option.append(label, arrow);
        option.addEventListener('mousedown', event => event.preventDefault());
        option.addEventListener('click', () => {
          if (!results.hidden) chooseLocation(index);
        });
        locations.append(option);
      });
      statusMessage(items.length
        ? `${items.length} ${items.length === 1 ? 'localidad encontrada' : 'localidades encontradas'}. Selecciona una para consultar el tiempo.`
        : 'No se encontraron localidades. Prueba con otro nombre.');
    },

    selectLocation(location) {
      closeSuggestions();
      searchBusy(false);
      input.value = location.name ?? input.value;
      return input.value.trim();
    },

    startWeather(location) {
      clearError();
      weather.hidden = true;
      weather.setAttribute('aria-busy', 'true');
      statusMessage(`Consultando el tiempo de ${location.name ?? 'la localidad seleccionada'}…`, true);
    },

    showError(message, canRetry = true) {
      searchBusy(false);
      weather.setAttribute('aria-busy', 'false');
      statusMessage('La consulta no pudo completarse.');
      errorPanel.hidden = false;
      byId('error-message').textContent = message;
      retry.hidden = !canRetry;
    },

    showWeather(location, forecast) {
      weather.setAttribute('aria-busy', 'false');
      weather.hidden = false;
      byId('destination-title').textContent = location.name ?? UNAVAILABLE;
      byId('destination-detail').textContent = [location.admin1, location.country].filter(Boolean).join(' · ') || UNAVAILABLE;
      byId('timezone').textContent = `Zona horaria: ${forecast.timezone ?? UNAVAILABLE}`;
      const current = forecast.current;
      const condition = conditionFor(current.weatherCode);
      byId('temperature').textContent = formatValue(current.temperature, '°C');
      byId('condition').textContent = condition.description;
      byId('weather-icon').replaceChildren(weatherIcon(condition.icon));
      byId('cloud-cover').textContent = formatValue(current.cloudCover, '%');
      byId('humidity').textContent = formatValue(current.humidity, '%');
      byId('wind').textContent = formatValue(current.wind, 'km/h');
      byId('current-time').textContent = current.time
        ? `Referencia local: ${formatDate(current.time.slice(0, 10))}, ${formatTime(current.time)}`
        : `Referencia local: ${UNAVAILABLE}`;
      const cards = forecast.days.map((day, index) => {
        const card = element('article', undefined, 'day-card');
        card.append(element('h3', index === 0 ? 'Hoy' : 'Mañana'));
        card.append(element('p', formatDate(day.date), 'day-date'));
        const times = element('dl', undefined, 'sun-times');
        [['Amanecer', day.sunrise], ['Atardecer', day.sunset]].forEach(([label, value]) => {
          const row = element('div');
          row.append(element('dt', label), element('dd', formatTime(value)));
          times.append(row);
        });
        const rain = element('dl', undefined, 'rain');
        rain.append(element('dt', 'Prob. máxima de precipitación'), element('dd', formatValue(day.precipitation, '%')));
        card.append(times, rain);
        return card;
      });
      byId('daily-cards').replaceChildren(...cards);
      statusMessage(`Información meteorológica de ${location.name ?? 'la localidad seleccionada'} disponible. Horas locales del destino.`);
      byId('destination-title').focus();
    },
  };
}
