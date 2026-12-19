/**
 * Категории товаров.
 * На стороне DRF соответствует choices в модели Product.category
 * (или может приходить отдельным эндпоинтом GET /api/categories/).
 */
export const CATEGORIES = [
  { value: 'electronics', label: 'Электроника' },
  { value: 'clothing', label: 'Одежда' },
  { value: 'home', label: 'Дом и кухня' },
  { value: 'books', label: 'Книги' },
  { value: 'sports', label: 'Спорт' },
];

export const CATEGORY_LABELS = Object.fromEntries(
  CATEGORIES.map((c) => [c.value, c.label])
);

/**
 * Поля сортировки в формате DRF OrderingFilter (?ordering=...)
 */
export const ORDERING_OPTIONS = [
  { value: '-created_at', label: 'Сначала новые' },
  { value: 'created_at', label: 'Сначала старые' },
  { value: 'name', label: 'По названию (А–Я)' },
  { value: '-name', label: 'По названию (Я–А)' },
  { value: 'price', label: 'Сначала дешевле' },
  { value: '-price', label: 'Сначала дороже' },
  { value: '-stock', label: 'Больше на складе' },
  { value: 'stock', label: 'Меньше на складе' },
];
