import { CATEGORIES, ORDERING_OPTIONS } from '../constants/products.js';
import { PlusIcon, RefreshIcon, SearchIcon } from './Icons.jsx';

export function Toolbar({
  filters,
  onFilterChange,
  onResetFilters,
  onCreateClick,
  onRefresh,
  loading,
}) {
  const hasActiveFilters =
    Boolean(filters.search) ||
    Boolean(filters.category) ||
    filters.is_available !== '' ||
    filters.ordering !== '-created_at';

  return (
    <div className="toolbar">
      <div className="toolbar-filters">
        <div className="search-field">
          <span className="search-icon">
            <SearchIcon />
          </span>
          <input
            type="text"
            className="input search-input"
            placeholder="Поиск по названию, артикулу..."
            value={filters.search}
            onChange={(e) => onFilterChange({ search: e.target.value })}
          />
        </div>

        <select
          className="select"
          aria-label="Категория"
          value={filters.category}
          onChange={(e) => onFilterChange({ category: e.target.value })}
        >
          <option value="">Все категории</option>
          {CATEGORIES.map((cat) => (
            <option key={cat.value} value={cat.value}>
              {cat.label}
            </option>
          ))}
        </select>

        <select
          className="select"
          aria-label="Наличие"
          value={filters.is_available}
          onChange={(e) => onFilterChange({ is_available: e.target.value })}
        >
          <option value="">Любой статус</option>
          <option value="true">В наличии</option>
          <option value="false">Скрыт / нет</option>
        </select>

        <select
          className="select"
          aria-label="Сортировка"
          value={filters.ordering}
          onChange={(e) => onFilterChange({ ordering: e.target.value })}
        >
          {ORDERING_OPTIONS.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>

        {hasActiveFilters && (
          <button type="button" className="btn btn-ghost" onClick={onResetFilters}>
            Сбросить
          </button>
        )}
      </div>

      <div className="toolbar-actions">
        <button
          type="button"
          className="btn btn-icon"
          title="Обновить список"
          onClick={onRefresh}
          disabled={loading}
        >
          <RefreshIcon />
        </button>
        <button type="button" className="btn btn-primary" onClick={onCreateClick}>
          <PlusIcon />
          Добавить товар
        </button>
      </div>
    </div>
  );
}
