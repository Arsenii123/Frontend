# Products Frontend (React + Vite) под Django REST Framework

Фронтенд для CRUD-управления товарами, спроектированный под стандартный **Django REST Framework (DRF)** backend.

Пока бекенда нет, по умолчанию включён **локальный mock-режим** (`VITE_USE_MOCK=true`), который полностью имитирует ответы DRF (пагинацию, поиск, фильтрацию, сортировку и ошибки валидации `400`) и сохраняет изменения в `localStorage`.

---

## Быстрый старт

```bash
cd D:\products-frontend
npm install
npm run dev
```

Приложение откроется на `http://localhost:5173`.

---

## Как подключить реальный DRF backend

Отредактируйте файл `.env`:

```env
# Вариант 1: через Vite proxy (без проблем с CORS при локальной разработке)
VITE_API_URL=/api

# Вариант 2: напрямую
# VITE_API_URL=http://127.0.0.1:8000/api

VITE_USE_MOCK=false
VITE_PAGE_SIZE=6
```

После изменения `.env` перезапустите `npm run dev`.

---

## Контракт API (эндпоинты DRF)

Все запросы описаны в [src/api/productsApi.js](src/api/productsApi.js), базовый HTTP-клиент и разбор ошибок DRF — в [src/api/client.js](src/api/client.js).

| Действие | Метод | URL | Тело / Query | Ожидаемый ответ |
|---|---|---|---|---|
| Список товаров | `GET` | `/api/products/` | `?search=&category=&is_available=&ordering=&page=&page_size=` | `200 OK` `{ count, next, previous, results }` (или обычный массив `[...]`) |
| Один товар | `GET` | `/api/products/{id}/` | — | `200 OK` `{ ...product }` |
| Создать товар | `POST` | `/api/products/` | `{ name, sku, description, category, price, stock, is_available }` | `201 Created` `{ ...product }` |
| Обновить полностью | `PUT` | `/api/products/{id}/` | `{ name, sku, description, category, price, stock, is_available }` | `200 OK` `{ ...product }` |
| Обновить частично | `PATCH` | `/api/products/{id}/` | Например `{ is_available: false }` | `200 OK` `{ ...product }` |
| Удалить товар | `DELETE` | `/api/products/{id}/` | — | `204 No Content` |

### Пример объекта товара

```json
{
  "id": 1,
  "name": "Механическая клавиатура KeyPro",
  "sku": "KB-1042",
  "description": "Компактная 75% клавиатура...",
  "category": "electronics",
  "price": "8990.00",
  "stock": 14,
  "is_available": true,
  "created_at": "2026-12-01T10:15:00Z",
  "updated_at": "2026-12-10T12:30:00Z"
}
```

### Поддержка ошибок DRF

Клиент автоматически разбирает стандартные форматы ошибок DRF:
- Ошибки полей (`400`): `{ "sku": ["Товар с таким артикулом уже существует."], "price": ["..."] }` — подсвечиваются прямо под соответствующими полями формы.
- Общие ошибки: `{ "detail": "Не найдено." }` и `{ "non_field_errors": ["..."] }`.

---

## Готовый пример для Django REST Framework

### `models.py`

```python
from django.db import models

class Product(models.Model):
    CATEGORY_CHOICES = [
        ("electronics", "Электроника"),
        ("clothing", "Одежда"),
        ("home", "Дом и кухня"),
        ("books", "Книги"),
        ("sports", "Спорт"),
    ]

    name = models.CharField(max_length=255)
    sku = models.CharField(max_length=64, unique=True)
    description = models.TextField(blank=True, default="")
    category = models.CharField(max_length=32, choices=CATEGORY_CHOICES)
    price = models.DecimalField(max_digits=12, decimal_places=2)
    stock = models.PositiveIntegerField(default=0)
    is_available = models.BooleanField(default=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.name} ({self.sku})"
```

### `serializers.py`

```python
from rest_framework import serializers
from .models import Product

class ProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = [
            "id",
            "name",
            "sku",
            "description",
            "category",
            "price",
            "stock",
            "is_available",
            "created_at",
            "updated_at",
        ]
        read_only_fields = ["id", "created_at", "updated_at"]

    def validate_price(self, value):
        if value <= 0:
            raise serializers.ValidationError("Цена должна быть больше 0.")
        return value
```

### `views.py`

```python
from rest_framework import viewsets, filters
from rest_framework.pagination import PageNumberPagination
from django_filters.rest_framework import DjangoFilterBackend
from .models import Product
from .serializers import ProductSerializer

class ProductPagination(PageNumberPagination):
    page_size = 6
    page_size_query_param = "page_size"
    max_page_size = 100

class ProductViewSet(viewsets.ModelViewSet):
    queryset = Product.objects.all().order_by("-created_at")
    serializer_class = ProductSerializer
    pagination_class = ProductPagination
    filter_backends = [DjangoFilterBackend, filters.SearchFilter, filters.OrderingFilter]
    filterset_fields = ["category", "is_available"]
    search_fields = ["name", "sku", "description"]
    ordering_fields = ["created_at", "name", "price", "stock"]
    ordering = ["-created_at"]
```

### `urls.py`

```python
from django.urls import path, include
from rest_framework.routers import DefaultRouter
from .views import ProductViewSet

router = DefaultRouter()
router.register("products", ProductViewSet, basename="product")

urlpatterns = [
    path("api/", include(router.urls)),
]
```

### Авторизация (по желанию)

В [src/api/client.js](src/api/client.js) уже оставлены закомментированные строки для:
- JWT / DRF Token (`Authorization: Bearer <token>` или `Token <token>`)
- SessionAuthentication (`credentials: 'include'`)
