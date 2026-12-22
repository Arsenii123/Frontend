import { useCallback, useState } from 'react';
import { API_BASE_URL } from './api/client.js';
import { isMockMode, resetMockData } from './api/productsApi.js';
import { DeleteConfirmModal } from './components/DeleteConfirmModal.jsx';
import { BoxIcon, RotateCcwIcon } from './components/Icons.jsx';
import { Pagination } from './components/Pagination.jsx';
import { ProductFormModal } from './components/ProductFormModal.jsx';
import { ProductTable } from './components/ProductTable.jsx';
import { Toast } from './components/Toast.jsx';
import { Toolbar } from './components/Toolbar.jsx';
import { useHashRoute } from './hooks/useHashRoute.js';
import { useProducts } from './hooks/useProducts.js';
import { FileUploadPage } from './pages/FileUploadPage.jsx';

export function App() {
  const {
    items,
    count,
    totalPages,
    hasNext,
    hasPrevious,
    loading,
    error,
    mutating,
    filters,
    pageSize,
    updateFilter,
    resetFilters,
    refresh,
    createProduct,
    updateProduct,
    toggleAvailability,
    deleteProduct,
  } = useProducts();

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState(null);
  const [deletingProduct, setDeletingProduct] = useState(null);
  const [toast, setToast] = useState(null);
  const route = useHashRoute();

  const showToast = useCallback((message, type = 'success') => {
    setToast({ message, type, id: Date.now() });
  }, []);

  const openCreateModal = () => {
    setEditingProduct(null);
    setFormModalOpen(true);
  };

  const openEditModal = (product) => {
    setEditingProduct(product);
    setFormModalOpen(true);
  };

  const closeFormModal = () => {
    setFormModalOpen(false);
    setEditingProduct(null);
  };

  const handleFormSubmit = async (payload) => {
    if (editingProduct) {
      await updateProduct(editingProduct.id, payload);
      showToast(`Товар «${payload.name}» обновлён.`);
    } else {
      await createProduct(payload);
      showToast(`Товар «${payload.name}» добавлен.`);
    }
    closeFormModal();
  };

  const handleToggleAvailability = async (product) => {
    try {
      const updated = await toggleAvailability(product);
      showToast(
        updated.is_available
          ? `«${updated.name}» снова в продаже.`
          : `«${updated.name}» скрыт с витрины.`
      );
    } catch (err) {
      showToast(err.message || 'Не удалось обновить статус.', 'error');
    }
  };

  const handleDeleteConfirm = async (product) => {
    try {
      await deleteProduct(product.id);
      setDeletingProduct(null);
      showToast(`Товар «${product.name}» удалён.`);
    } catch (err) {
      showToast(err.message || 'Не удалось удалить товар.', 'error');
    }
  };

  const handleResetDemo = () => {
    if (!resetMockData) return;
    resetMockData();
    resetFilters();
    refresh();
    showToast('Тестовые данные восстановлены.');
  };

  const activeOnPage = items.filter((p) => p.is_available).length;
  const lowStockOnPage = items.filter((p) => p.stock <= 5).length;

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-icon">
              <BoxIcon size={20} />
            </div>
            <div>
              <h1>Каталог товаров</h1>
              <p className="brand-subtitle">
                CRUD-интерфейс под Django REST Framework
              </p>
            </div>
          </div>

          <nav className="main-nav" aria-label="Разделы">
            <a href="#/" className={`nav-link ${route !== '/upload' ? 'is-active' : ''}`}>
              Товары
            </a>
            <a href="#/upload" className={`nav-link ${route === '/upload' ? 'is-active' : ''}`}>
              Файлы
            </a>
          </nav>

          <div className="topbar-right">
            <span
              className={`mode-badge ${isMockMode ? 'mode-mock' : 'mode-live'}`}
              title={
                isMockMode
                  ? 'Запросы перехватываются локальным мок-адаптером (localStorage). Для реального DRF укажите VITE_USE_MOCK=false в .env'
                  : `Подключено к ${API_BASE_URL}`
              }
            >
              <span className="mode-dot" />
              {isMockMode ? 'Mock DRF' : `Live: ${API_BASE_URL}`}
            </span>

            {isMockMode && (
              <button
                type="button"
                className="btn btn-ghost btn-sm"
                title="Сбросить демо-товары к исходному набору"
                onClick={handleResetDemo}
              >
                <RotateCcwIcon />
                Сбросить демо
              </button>
            )}
          </div>
        </div>
      </header>

      {route === '/upload' ? (
        <main className="container">
          <FileUploadPage onToast={showToast} />
        </main>
      ) : (
      <main className="container">
        <section className="stats-row" aria-label="Сводка">
          <div className="stat-card">
            <span className="stat-label">Всего по фильтру</span>
            <strong className="stat-value">{count}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">В продаже на странице</span>
            <strong className="stat-value">{activeOnPage}</strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Заканчивается (≤ 5 шт.)</span>
            <strong className={`stat-value ${lowStockOnPage > 0 ? 'stat-warn' : ''}`}>
              {lowStockOnPage}
            </strong>
          </div>
          <div className="stat-card">
            <span className="stat-label">Эндпоинт API</span>
            <code className="stat-code">/api/products/</code>
          </div>
        </section>

        <Toolbar
          filters={filters}
          onFilterChange={updateFilter}
          onResetFilters={resetFilters}
          onCreateClick={openCreateModal}
          onRefresh={refresh}
          loading={loading}
        />

        {error && (
          <div className="alert alert-error error-banner">
            <span>{error}</span>
            <button type="button" className="btn btn-secondary btn-sm" onClick={refresh}>
              Повторить
            </button>
          </div>
        )}

        <ProductTable
          products={items}
          loading={loading}
          mutating={mutating}
          onEdit={openEditModal}
          onDelete={setDeletingProduct}
          onToggleAvailability={handleToggleAvailability}
          onCreateClick={openCreateModal}
        />

        <Pagination
          page={filters.page}
          totalPages={totalPages}
          count={count}
          pageSize={pageSize}
          hasNext={hasNext}
          hasPrevious={hasPrevious}
          onPageChange={(page) => updateFilter({ page })}
        />
      </main>
      )}

      <ProductFormModal
        isOpen={formModalOpen}
        initialProduct={editingProduct}
        submitting={mutating}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        product={deletingProduct}
        deleting={mutating}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleDeleteConfirm}
      />

      <Toast toast={toast} onClose={() => setToast(null)} />
    </div>
  );
}

export default App;
