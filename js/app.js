import { ApiError, searchLocations, getWeather, hasValidCoordinates } from './api.js';
import { createUI } from './ui.js';

const ui = createUI();
let locations = [];
let selectedIndex = null;
let lastQuery = '';
let retryAction = null;
let activeController = null;
let requestId = 0;
let searchState = 'idle';
let inputQuery = '';
let debounceTimer = null;
let wasComposing = false;

function cancelDebounce() {
  clearTimeout(debounceTimer);
  debounceTimer = null;
}

function invalidateSearch() {
  cancelDebounce();
  activeController?.abort();
  requestId += 1;
  locations = [];
  selectedIndex = null;
  retryAction = null;
  lastQuery = '';
  searchState = 'idle';
  ui.resetSearch();
}

function inputChanged(rawQuery, isComposing = false) {
  const query = rawQuery.trim();
  const compositionEnded = wasComposing && !isComposing;
  wasComposing = isComposing;
  if (query === inputQuery && !compositionEnded) return;
  inputQuery = query;
  // Invalida antes de esperar: una respuesta vieja no puede reaparecer durante el debounce.
  invalidateSearch();
  if ([...query].length < 3 || isComposing) return;
  ui.waitForSearch();
  debounceTimer = setTimeout(() => search(query), 400);
}

function dismissSuggestions() {
  // Escape/Tab no cancelan el pronóstico de una localidad ya confirmada.
  if (selectedIndex !== null) {
    ui.closeSuggestions();
    return;
  }
  cancelDebounce();
  activeController?.abort();
  requestId += 1;
  if (searchState === 'pending') {
    searchState = 'idle';
    lastQuery = '';
  }
  retryAction = null;
  ui.resetSearch();
}

// Cancelación para ahorrar trabajo; identificador para descartar incluso respuestas ya resueltas.
function nextRequest() {
  activeController?.abort();
  activeController = new AbortController();
  requestId += 1;
  return { id: requestId, signal: activeController.signal };
}

function reportError(error) {
  ui.showError(error instanceof ApiError ? error.message
    : 'No se pudo completar la consulta. Reintenta o busca otra localidad.');
}

async function search(rawQuery, retry = false) {
  cancelDebounce();
  const query = rawQuery.trim();
  if ([...query].length < 3) {
    inputQuery = query;
    invalidateSearch();
    ui.inputError();
    return;
  }
  if (query === lastQuery && !retry) {
    if (searchState === 'pending') return;
    if (searchState === 'done') {
      ui.showLocations(locations);
      return;
    }
  }
  inputQuery = query;
  const request = nextRequest();
  lastQuery = query;
  locations = [];
  selectedIndex = null;
  retryAction = null;
  searchState = 'pending';
  ui.startSearch(query);
  try {
    const items = await searchLocations(query, { signal: request.signal });
    if (request.id !== requestId) return;
    locations = items;
    searchState = 'done';
    ui.showLocations(items);
  } catch (error) {
    if (request.id !== requestId) return;
    searchState = 'error';
    retryAction = () => search(query, true);
    reportError(error);
  }
}

async function select(index, retry = false) {
  const location = locations[index];
  if (!location || (selectedIndex === index && !retry)) return;
  cancelDebounce();
  const request = nextRequest();
  searchState = 'idle';
  lastQuery = '';
  selectedIndex = index;
  retryAction = null;
  inputQuery = ui.selectLocation(location);
  ui.startWeather(location);
  if (!hasValidCoordinates(location)) {
    ui.showError('Esta localidad no tiene coordenadas válidas. Selecciona otra coincidencia o realiza una nueva búsqueda.', false);
    return;
  }
  try {
    // Se conserva el objeto de geocodificación: las coordenadas de la cuadrícula del
    // pronóstico no reemplazan las coordenadas de la localidad elegida.
    const forecast = await getWeather(location, { signal: request.signal });
    if (request.id !== requestId) return;
    ui.showWeather(location, forecast);
  } catch (error) {
    if (request.id !== requestId) return;
    retryAction = () => select(index, true);
    reportError(error);
  }
}

ui.bind({
  onSearch: search,
  onInput: inputChanged,
  onDismiss: dismissSuggestions,
  onSelect: select,
  onRetry: () => {
    const action = retryAction;
    retryAction = null;
    action?.();
  },
});
