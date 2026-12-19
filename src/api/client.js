/**
 * Базовый HTTP-клиент для Django REST Framework (DRF).
 *
 * Особенности DRF, учтённые здесь:
 * 1. Завершающий слэш (/) в эндпоинтах (по умолчанию в DefaultRouter).
 * 2. Стандартная обработка ошибок DRF:
 *    - ошибки полей: { name: ["Это поле обязательно."], price: [...] }
 *    - общие ошибки: { detail: "..." } или { non_field_errors: [...] }
 * 3. Статус 204 No Content (при DELETE) возвращается как null.
 * 4. Готовая точка подключения JWT / Token-авторизации.
 */

export const API_BASE_URL = (
  import.meta.env.VITE_API_URL || 'http://127.0.0.1:8000/api'
).replace(/\/+$/, '');

export const USE_MOCK =
  String(import.meta.env.VITE_USE_MOCK ?? 'true').toLowerCase() !== 'false';

export const DEFAULT_PAGE_SIZE = Number(import.meta.env.VITE_PAGE_SIZE) || 6;

/**
 * Единый класс ошибки API — хранит HTTP-статус, общее сообщение
 * и ошибки по отдельным полям для подсветки инпутов в форме.
 */
export class ApiError extends Error {
  constructor(message, { status = 0, fieldErrors = {}, raw = null } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.fieldErrors = fieldErrors;
    this.raw = raw;
  }
}

/**
 * Разбор JSON-ответа с ошибкой от DRF в удобный объект { message, fieldErrors }.
 */
export function parseDrfError(data, status) {
  if (!data || typeof data !== 'object') {
    return {
      message: status ? `Ошибка сервера (HTTP ${status})` : 'Не удалось выполнить запрос',
      fieldErrors: {},
    };
  }

  // { "detail": "Учетные данные не были предоставлены." }
  if (typeof data.detail === 'string') {
    return { message: data.detail, fieldErrors: {} };
  }

  // { "non_field_errors": ["..."] }
  const fieldErrors = {};
  const messages = [];

  for (const [key, value] of Object.entries(data)) {
    const text = Array.isArray(value) ? value.join(' ') : String(value);
    if (key === 'non_field_errors') {
      messages.push(text);
    } else {
      fieldErrors[key] = text;
    }
  }

  if (messages.length > 0) {
    return { message: messages.join(' '), fieldErrors };
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      message: 'Проверьте корректность заполнения полей формы.',
      fieldErrors,
    };
  }

  return {
    message: status ? `Ошибка сервера (HTTP ${status})` : 'Неизвестная ошибка',
    fieldErrors: {},
  };
}

/**
 * Сборка query string с отбрасыванием пустых значений (undefined / null / '').
 */
export function buildQueryString(params = {}) {
  const searchParams = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      searchParams.append(key, String(value));
    }
  }
  const qs = searchParams.toString();
  return qs ? `?${qs}` : '';
}

/**
 * Получение заголовков запроса (включая заготовку под JWT / DRF Token).
 */
function buildHeaders(customHeaders = {}, hasJsonBody = false) {
  const headers = {
    Accept: 'application/json',
    ...customHeaders,
  };

  if (hasJsonBody && !headers['Content-Type']) {
    headers['Content-Type'] = 'application/json';
  }

  // Когда добавите авторизацию на DRF (SimpleJWT или TokenAuth):
  // const token = localStorage.getItem('access_token');
  // if (token) {
  //   headers.Authorization = `Bearer ${token}`; // или `Token ${token}`
  // }

  return headers;
}

/**
 * Универсальная обёртка над fetch.
 */
export async function httpRequest(path, options = {}) {
  const { method = 'GET', params, body, headers, signal } = options;
  const normalizedPath = path.startsWith('/') ? path : `/${path}`;
  const url = `${API_BASE_URL}${normalizedPath}${buildQueryString(params)}`;

  const isFormData = body instanceof FormData;
  const hasJsonBody = body !== undefined && !isFormData;

  let response;
  try {
    response = await fetch(url, {
      method,
      headers: buildHeaders(headers, hasJsonBody),
      body: isFormData ? body : hasJsonBody ? JSON.stringify(body) : undefined,
      signal,
      // Раскомментируйте при использовании SessionAuthentication + cookies:
      // credentials: 'include',
    });
  } catch (err) {
    if (err.name === 'AbortError') throw err;
    throw new ApiError(
      `Нет связи с сервером (${API_BASE_URL}). Проверьте, запущен ли DRF.`,
      { status: 0, raw: err }
    );
  }

  // DELETE в DRF обычно возвращает 204 No Content
  if (response.status === 204) {
    return null;
  }

  const contentType = response.headers.get('content-type') || '';
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : await response.text().catch(() => null);

  if (!response.ok) {
    const { message, fieldErrors } = parseDrfError(data, response.status);
    throw new ApiError(message, {
      status: response.status,
      fieldErrors,
      raw: data,
    });
  }

  return data;
}
