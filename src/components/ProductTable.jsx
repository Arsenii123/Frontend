import { CATEGORY_LABELS } from '../constants/products.js';
import { BoxIcon, EditIcon, TrashIcon } from './Icons.jsx';
import { Thumb } from './ImagePicker.jsx';

const currencyFormatter = new Intl.NumberFormat('uk-UA', {
  style: 'currency',
  currency: 'UAH',
  currencyDisplay: 'narrowSymbol',
  minimumFractionDigits: 2,
});

function formatPrice(value) {
  const num = Number(value);
  return Number.isFinite(num) ? currencyFormatter.format(num) : `${value} ₴`;
}

function formatDate(iso) {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function ProductTable({
  products,
  loading,
  mutating,
  onEdit,
  onDelete,
  onToggleAvailability,
  onCreateClick,
}) {
  if (loading && products.length === 0) {
    return (
      <div className="table-card">
        <div className="skeleton-list">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="skeleton-row" />
          ))}
        </div>
      </div>
    );
  }

  if (products.length === 0) {
    return (
      <div className="table-card">
        <div className="empty-state">
          <div className="empty-icon">
            <BoxIcon size={28} />
          </div>
          <h3>Товары не найдены</h3>
          <p>Измените параметры поиска или добавьте первый товар в каталог.</p>
          <button type="button" className="btn btn-primary" onClick={onCreateClick}>
            Добавить товар
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className={`table-card ${loading ? 'is-refetching' : ''}`}>
      <div className="table-scroll">
        <table className="products-table">
          <thead>
            <tr>
              <th>Товар</th>
              <th>Категория</th>
              <th className="num-col">Цена</th>
              <th className="num-col">Остаток</th>
              <th>Статус</th>
              <th>Обновлён</th>
              <th className="actions-col">Действия</th>
            </tr>
          </thead>
          <tbody>
            {products.map((product) => (
              <tr key={product.id}>
                <td>
                  <div className="product-row">
                    <Thumb blobName={product.image} />
                    <div className="product-cell">
                      <div className="product-name">{product.name}</div>
                      <div className="product-meta">
                        <span className="sku-badge">{product.sku}</span>
                        {product.description && (
                          <span className="product-desc">{product.description}</span>
                        )}
                      </div>
                    </div>
                  </div>
                </td>
                <td>
                  <span className="category-pill">
                    {CATEGORY_LABELS[product.category] || product.category}
                  </span>
                </td>
                <td className="num-col price-cell">{formatPrice(product.price)}</td>
                <td className="num-col">
                  <span
                    className={
                      product.stock === 0
                        ? 'stock-text stock-zero'
                        : product.stock <= 5
                        ? 'stock-text stock-low'
                        : 'stock-text'
                    }
                  >
                    {product.stock} шт.
                  </span>
                </td>
                <td>
                  <button
                    type="button"
                    className={`status-toggle ${
                      product.is_available ? 'is-active' : 'is-inactive'
                    }`}
                    title="Быстро переключить статус (PATCH /api/products/{id}/)"
                    disabled={mutating}
                    onClick={() => onToggleAvailability(product)}
                  >
                    <span className="status-dot" />
                    {product.is_available ? 'В продаже' : 'Скрыт'}
                  </button>
                </td>
                <td className="date-cell">{formatDate(product.updated_at || product.created_at)}</td>
                <td className="actions-col">
                  <div className="row-actions">
                    <button
                      type="button"
                      className="btn-row"
                      title="Редактировать"
                      onClick={() => onEdit(product)}
                    >
                      <EditIcon />
                    </button>
                    <button
                      type="button"
                      className="btn-row btn-row-danger"
                      title="Удалить"
                      onClick={() => onDelete(product)}
                    >
                      <TrashIcon />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
