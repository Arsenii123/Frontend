import { useCallback, useEffect, useRef, useState } from 'react';
import { DEFAULT_PAGE_SIZE } from '../api/client.js';
import { productsApi } from '../api/productsApi.js';

const INITIAL_FILTERS = {
  search: '',
  category: '',
  is_available: '',
  ordering: '-created_at',
  page: 1,
};

/**
 * Хук для управления списком товаров и операциями CRUD через productsApi.
 * Автоматически отменяет устаревшие запросы при быстром вводе в поиск (AbortController).
 */
export function useProducts() {
  const [filters, setFilters] = useState(INITIAL_FILTERS);
  const [items, setItems] = useState([]);
  const [count, setCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrevious, setHasPrevious] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [mutating, setMutating] = useState(false);

  const abortRef = useRef(null);

  const fetchProducts = useCallback(
    async (activeFilters = filters) => {
      if (abortRef.current) {
        abortRef.current.abort();
      }
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);

      try {
        const data = await productsApi.list(
          {
            search: activeFilters.search.trim(),
            category: activeFilters.category,
            is_available: activeFilters.is_available,
            ordering: activeFilters.ordering,
            page: activeFilters.page,
            page_size: DEFAULT_PAGE_SIZE,
          },
          { signal: controller.signal }
        );

        setItems(data.results);
        setCount(data.count);
        setHasNext(Boolean(data.next));
        setHasPrevious(Boolean(data.previous));
      } catch (err) {
        if (err.name === 'AbortError') return;
        setError(err.message || 'Не удалось загрузить товары');
      } finally {
        if (abortRef.current === controller) {
          setLoading(false);
        }
      }
    },
    [filters]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchProducts(filters);
    }, filters.search ? 250 : 0);

    return () => clearTimeout(timer);
  }, [filters, fetchProducts]);

  useEffect(() => {
    return () => {
      if (abortRef.current) abortRef.current.abort();
    };
  }, []);

  const updateFilter = useCallback((patch) => {
    setFilters((prev) => ({
      ...prev,
      ...patch,
      page: 'page' in patch ? patch.page : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(INITIAL_FILTERS);
  }, []);

  const createProduct = useCallback(
    async (payload) => {
      setMutating(true);
      try {
        const created = await productsApi.create(payload);
        // Переходим на первую страницу, чтобы сразу увидеть новый товар
        if (filters.page !== 1) {
          setFilters((prev) => ({ ...prev, page: 1 }));
        } else {
          await fetchProducts(filters);
        }
        return created;
      } finally {
        setMutating(false);
      }
    },
    [fetchProducts, filters]
  );

  const updateProduct = useCallback(
    async (id, payload) => {
      setMutating(true);
      try {
        const updated = await productsApi.update(id, payload);
        await fetchProducts(filters);
        return updated;
      } finally {
        setMutating(false);
      }
    },
    [fetchProducts, filters]
  );

  const toggleAvailability = useCallback(
    async (product) => {
      setMutating(true);
      try {
        const updated = await productsApi.partialUpdate(product.id, {
          is_available: !product.is_available,
        });
        setItems((prev) =>
          prev.map((item) => (item.id === product.id ? updated : item))
        );
        return updated;
      } finally {
        setMutating(false);
      }
    },
    []
  );

  const deleteProduct = useCallback(
    async (id) => {
      setMutating(true);
      try {
        await productsApi.remove(id);
        const shouldStepBack = items.length === 1 && filters.page > 1;
        if (shouldStepBack) {
          setFilters((prev) => ({ ...prev, page: prev.page - 1 }));
        } else {
          await fetchProducts(filters);
        }
      } finally {
        setMutating(false);
      }
    },
    [fetchProducts, filters, items.length]
  );

  const totalPages = Math.max(1, Math.ceil(count / DEFAULT_PAGE_SIZE));

  return {
    items,
    count,
    totalPages,
    hasNext,
    hasPrevious,
    loading,
    error,
    mutating,
    filters,
    pageSize: DEFAULT_PAGE_SIZE,
    updateFilter,
    resetFilters,
    refresh: () => fetchProducts(filters),
    createProduct,
    updateProduct,
    toggleAvailability,
    deleteProduct,
  };
}
