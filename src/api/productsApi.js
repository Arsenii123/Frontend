import { DEFAULT_PAGE_SIZE, USE_MOCK, httpRequest } from './client.js';
import { mockProductsApi } from './mockProducts.js';

/**
 * Слой API-запросов для CRUD товаров (Django REST Framework).
 *
 * Эндпоинты (DRF DefaultRouter: router.register('products', ProductViewSet)):
 * - GET    /api/products/?search=&category=&is_available=&ordering=&page=&page_size=
 * - GET    /api/products/{id}/
 * - POST   /api/products/
 * - PUT    /api/products/{id}/
 * - PATCH  /api/products/{id}/
 * - DELETE /api/products/{id}/
 *
 * Чтобы переключиться с мок-режима на реальный DRF, укажите в .env:
 *   VITE_USE_MOCK=false
 *   VITE_API_URL=http://127.0.0.1:8000/api
 */

const RESOURCE = '/products/';

/**
 * Нормализация payload перед отправкой на DRF.
 * DecimalField принимает строку формата "1234.50" или число.
 */
function serializeProductPayload(payload, { partial = false } = {}) {
  const result = {};

  if (!partial || 'name' in payload) {
    result.name = String(payload.name ?? '').trim();
  }
  if (!partial || 'sku' in payload) {
    result.sku = String(payload.sku ?? '').trim().toUpperCase();
  }
  if (!partial || 'description' in payload) {
    result.description = String(payload.description ?? '').trim();
  }
  if (!partial || 'image' in payload) {
    result.image = payload.image ?? '';
  }
  if (!partial || 'category' in payload) {
    result.category = payload.category;
  }
  if (!partial || 'price' in payload) {
    const num = Number(payload.price);
    result.price = Number.isFinite(num) ? num.toFixed(2) : payload.price;
  }
  if (!partial || 'stock' in payload) {
    result.stock = Number(payload.stock);
  }
  if (!partial || 'is_available' in payload) {
    result.is_available = Boolean(payload.is_available);
  }

  return result;
}

/**
 * Приводит ответ GET /api/products/ к единому формату,
 * даже если на DRF ещё не включена пагинация (приходит обычный массив).
 */
function normalizeListResponse(data) {
  if (Array.isArray(data)) {
    return {
      count: data.length,
      next: null,
      previous: null,
      results: data,
    };
  }
  return {
    count: Number(data?.count ?? 0),
    next: data?.next ?? null,
    previous: data?.previous ?? null,
    results: Array.isArray(data?.results) ? data.results : [],
  };
}

const realProductsApi = {
  /** GET /api/products/?search=&category=&is_available=&ordering=&page=&page_size= */
  async list(params = {}, { signal } = {}) {
    const data = await httpRequest(RESOURCE, {
      method: 'GET',
      params: {
        search: params.search,
        category: params.category,
        is_available: params.is_available,
        ordering: params.ordering,
        page: params.page,
        page_size: params.page_size ?? DEFAULT_PAGE_SIZE,
      },
      signal,
    });
    return normalizeListResponse(data);
  },

  /** GET /api/products/{id}/ */
  retrieve(id, { signal } = {}) {
    return httpRequest(`${RESOURCE}${id}/`, {
      method: 'GET',
      signal,
    });
  },

  /** POST /api/products/ */
  create(payload) {
    return httpRequest(RESOURCE, {
      method: 'POST',
      body: serializeProductPayload(payload),
    });
  },

  /** PUT /api/products/{id}/ — полное обновление */
  update(id, payload) {
    return httpRequest(`${RESOURCE}${id}/`, {
      method: 'PUT',
      body: serializeProductPayload(payload),
    });
  },

  /** PATCH /api/products/{id}/ — частичное обновление (например, только статус наличия) */
  partialUpdate(id, payload) {
    return httpRequest(`${RESOURCE}${id}/`, {
      method: 'PATCH',
      body: serializeProductPayload(payload, { partial: true }),
    });
  },

  /** DELETE /api/products/{id}/ */
  remove(id) {
    return httpRequest(`${RESOURCE}${id}/`, {
      method: 'DELETE',
    });
  },
};

export const productsApi = USE_MOCK ? mockProductsApi : realProductsApi;

/**
 * Полезно для отладки/документации прямо из кода.
 */
export const isMockMode = USE_MOCK;
export const resetMockData = USE_MOCK ? () => mockProductsApi.resetSeed() : null;
