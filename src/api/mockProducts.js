import { ApiError, DEFAULT_PAGE_SIZE } from './client.js';

/**
 * Локальная имитация Django REST Framework backend (хранение в localStorage).
 *
 * Возвращает точно такую же структуру ответов, как DRF:
 * - Пагинация: { count, next, previous, results }
 * - Ошибки валидации 400: { sku: ["..."], price: ["..."] }
 * - DecimalField `price` сериализуется строкой ("8990.00")
 * - Даты в формате ISO 8601 (UTC)
 */

const STORAGE_KEY = 'drf_products_mock_v1';

const SEED_PRODUCTS = [
  {
    id: 1,
    name: 'Механическая клавиатура KeyPro',
    sku: 'KB-1042',
    description: 'Компактная 75% клавиатура с тактильными переключателями и горячей заменой свичей.',
    category: 'electronics',
    price: '8990.00',
    stock: 14,
    is_available: true,
    created_at: '2026-12-01T10:15:00Z',
    updated_at: '2026-12-10T12:30:00Z',
  },
  {
    id: 2,
    name: 'Беспроводная мышь AirClick',
    sku: 'MS-2088',
    description: 'Лёгкий корпус 58 г, сенсор 26 000 DPI, зарядка через USB-C.',
    category: 'electronics',
    price: '4590.00',
    stock: 27,
    is_available: true,
    created_at: '2026-12-02T14:20:00Z',
    updated_at: '2026-12-11T09:05:00Z',
  },
  {
    id: 3,
    name: 'Худи из плотного хлопка',
    sku: 'CL-3011',
    description: 'Свободный крой oversize, плотность 420 г/м², мягкий начёс внутри.',
    category: 'clothing',
    price: '3890.00',
    stock: 8,
    is_available: true,
    created_at: '2026-12-03T11:00:00Z',
    updated_at: '2026-12-12T16:40:00Z',
  },
  {
    id: 4,
    name: 'Электрический чайник Kettle One',
    sku: 'HM-4105',
    description: 'Объём 1.5 л, точный выбор температуры от 40°C до 100°C, корпус из стали.',
    category: 'home',
    price: '5490.00',
    stock: 0,
    is_available: false,
    created_at: '2026-12-04T08:45:00Z',
    updated_at: '2026-12-13T11:10:00Z',
  },
  {
    id: 5,
    name: 'Чистая архитектура (Р. Мартин)',
    sku: 'BK-5001',
    description: 'Практическое руководство по проектированию масштабируемых программных систем.',
    category: 'books',
    price: '1290.00',
    stock: 35,
    is_available: true,
    created_at: '2026-12-05T17:30:00Z',
    updated_at: '2026-12-14T15:00:00Z',
  },
  {
    id: 6,
    name: 'Коврик для йоги GripMax',
    sku: 'SP-6024',
    description: 'Толщина 6 мм, нескользящее покрытие, ремень для переноски в комплекте.',
    category: 'sports',
    price: '2190.00',
    stock: 19,
    is_available: true,
    created_at: '2026-12-06T09:10:00Z',
    updated_at: '2026-12-15T10:20:00Z',
  },
  {
    id: 7,
    name: 'Монитор 27" IPS QHD',
    sku: 'MN-7700',
    description: 'Разрешение 2560×1440, частота 165 Гц, охват 99% sRGB.',
    category: 'electronics',
    price: '26990.00',
    stock: 5,
    is_available: true,
    created_at: '2026-12-07T13:50:00Z',
    updated_at: '2026-12-16T18:15:00Z',
  },
  {
    id: 8,
    name: 'Термокружка Steel 450 мл',
    sku: 'HM-4190',
    description: 'Держит тепло до 6 часов, герметичная крышка с кнопкой.',
    category: 'home',
    price: '1690.00',
    stock: 42,
    is_available: true,
    created_at: '2026-12-08T07:25:00Z',
    updated_at: '2026-12-17T08:00:00Z',
  },
];

function delay(ms = 220) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function readDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_PRODUCTS));
      return [...SEED_PRODUCTS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_PRODUCTS];
  } catch {
    return [...SEED_PRODUCTS];
  }
}

function writeDb(items) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // ignore storage quota errors
  }
}

function validateProduct(payload, items, currentId = null, partial = false) {
  const fieldErrors = {};

  if (!partial || 'name' in payload) {
    const name = String(payload.name ?? '').trim();
    if (!name) {
      fieldErrors.name = 'Это поле не может быть пустым.';
    } else if (name.length < 2) {
      fieldErrors.name = 'Минимум 2 символа.';
    }
  }

  if (!partial || 'sku' in payload) {
    const sku = String(payload.sku ?? '').trim();
    if (!sku) {
      fieldErrors.sku = 'Укажите артикул (SKU).';
    } else {
      const duplicate = items.some(
        (item) =>
          item.sku.toLowerCase() === sku.toLowerCase() && item.id !== currentId
      );
      if (duplicate) {
        fieldErrors.sku = 'Товар с таким артикулом уже существует.';
      }
    }
  }

  if (!partial || 'price' in payload) {
    const price = Number(payload.price);
    if (payload.price === '' || payload.price === null || payload.price === undefined || Number.isNaN(price)) {
      fieldErrors.price = 'Введите корректную цену.';
    } else if (price <= 0) {
      fieldErrors.price = 'Цена должна быть больше 0.';
    }
  }

  if (!partial || 'stock' in payload) {
    const stock = Number(payload.stock);
    if (payload.stock === '' || payload.stock === null || payload.stock === undefined || !Number.isInteger(stock)) {
      fieldErrors.stock = 'Укажите целое число.';
    } else if (stock < 0) {
      fieldErrors.stock = 'Остаток не может быть отрицательным.';
    }
  }

  if (!partial || 'category' in payload) {
    if (!payload.category) {
      fieldErrors.category = 'Выберите категорию.';
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    throw new ApiError('Проверьте корректность заполнения полей формы.', {
      status: 400,
      fieldErrors,
    });
  }
}

function compareByOrdering(a, b, ordering) {
  if (!ordering) return 0;
  const desc = ordering.startsWith('-');
  const field = desc ? ordering.slice(1) : ordering;
  const dir = desc ? -1 : 1;

  if (field === 'price') {
    return (Number(a.price) - Number(b.price)) * dir;
  }
  if (field === 'stock' || field === 'id') {
    return (Number(a[field]) - Number(b[field])) * dir;
  }
  return String(a[field] ?? '').localeCompare(String(b[field] ?? ''), 'ru') * dir;
}

export const mockProductsApi = {
  async list(params = {}) {
    await delay();
    let items = readDb();

    // Фильтр search (?search=...)
    const search = String(params.search ?? '').trim().toLowerCase();
    if (search) {
      items = items.filter(
        (item) =>
          item.name.toLowerCase().includes(search) ||
          item.sku.toLowerCase().includes(search) ||
          (item.description || '').toLowerCase().includes(search)
      );
    }

    // Фильтр category (?category=...)
    if (params.category) {
      items = items.filter((item) => item.category === params.category);
    }

    // Фильтр is_available (?is_available=true|false)
    if (params.is_available === true || params.is_available === 'true') {
      items = items.filter((item) => item.is_available);
    } else if (params.is_available === false || params.is_available === 'false') {
      items = items.filter((item) => !item.is_available);
    }

    // Сортировка (?ordering=...)
    const ordering = params.ordering || '-created_at';
    items.sort((a, b) => compareByOrdering(a, b, ordering));

    // Пагинация DRF PageNumberPagination
    const page = Math.max(1, Number(params.page) || 1);
    const pageSize = Math.max(1, Number(params.page_size) || DEFAULT_PAGE_SIZE);
    const count = items.length;
    const totalPages = Math.max(1, Math.ceil(count / pageSize));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * pageSize;
    const results = items.slice(start, start + pageSize);

    return {
      count,
      next: safePage < totalPages ? `?page=${safePage + 1}&page_size=${pageSize}` : null,
      previous: safePage > 1 ? `?page=${safePage - 1}&page_size=${pageSize}` : null,
      results,
    };
  },

  async retrieve(id) {
    await delay(150);
    const items = readDb();
    const found = items.find((item) => item.id === Number(id));
    if (!found) {
      throw new ApiError('Страница не найдена.', { status: 404 });
    }
    return found;
  },

  async create(payload) {
    await delay(260);
    const items = readDb();
    validateProduct(payload, items, null, false);

    const nextId = items.reduce((max, item) => Math.max(max, item.id), 0) + 1;
    const now = new Date().toISOString();

    const created = {
      id: nextId,
      image: payload.image ?? '',
      name: String(payload.name).trim(),
      sku: String(payload.sku).trim().toUpperCase(),
      description: String(payload.description ?? '').trim(),
      category: payload.category,
      price: Number(payload.price).toFixed(2),
      stock: Number(payload.stock),
      is_available: Boolean(payload.is_available),
      created_at: now,
      updated_at: now,
    };

    writeDb([created, ...items]);
    return created;
  },

  async update(id, payload) {
    await delay(260);
    const items = readDb();
    const index = items.findIndex((item) => item.id === Number(id));
    if (index === -1) {
      throw new ApiError('Товар не найден.', { status: 404 });
    }

    validateProduct(payload, items, Number(id), false);

    const updated = {
      ...items[index],
      image: payload.image ?? '',
      name: String(payload.name).trim(),
      sku: String(payload.sku).trim().toUpperCase(),
      description: String(payload.description ?? '').trim(),
      category: payload.category,
      price: Number(payload.price).toFixed(2),
      stock: Number(payload.stock),
      is_available: Boolean(payload.is_available),
      updated_at: new Date().toISOString(),
    };

    items[index] = updated;
    writeDb(items);
    return updated;
  },

  async partialUpdate(id, payload) {
    await delay(180);
    const items = readDb();
    const index = items.findIndex((item) => item.id === Number(id));
    if (index === -1) {
      throw new ApiError('Товар не найден.', { status: 404 });
    }

    validateProduct(payload, items, Number(id), true);

    const updated = {
      ...items[index],
      ...payload,
      ...(payload.name !== undefined ? { name: String(payload.name).trim() } : {}),
      ...(payload.sku !== undefined ? { sku: String(payload.sku).trim().toUpperCase() } : {}),
      ...(payload.description !== undefined
        ? { description: String(payload.description).trim() }
        : {}),
      ...(payload.price !== undefined ? { price: Number(payload.price).toFixed(2) } : {}),
      ...(payload.stock !== undefined ? { stock: Number(payload.stock) } : {}),
      updated_at: new Date().toISOString(),
    };

    items[index] = updated;
    writeDb(items);
    return updated;
  },

  async remove(id) {
    await delay(220);
    const items = readDb();
    const exists = items.some((item) => item.id === Number(id));
    if (!exists) {
      throw new ApiError('Товар не найден.', { status: 404 });
    }
    writeDb(items.filter((item) => item.id !== Number(id)));
    return null;
  },

  resetSeed() {
    writeDb(SEED_PRODUCTS);
    return SEED_PRODUCTS;
  },
};
