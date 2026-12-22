import { useEffect, useState } from 'react';
import { CATEGORIES } from '../constants/products.js';
import { CloseIcon } from './Icons.jsx';
import { ImagePicker } from './ImagePicker.jsx';

const EMPTY_FORM = {
  name: '',
  sku: '',
  description: '',
  image: '',
  category: CATEGORIES[0].value,
  price: '',
  stock: '0',
  is_available: true,
};

export function ProductFormModal({ isOpen, initialProduct, submitting, onClose, onSubmit }) {
  const isEdit = Boolean(initialProduct);
  const [form, setForm] = useState(EMPTY_FORM);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [imageBusy, setImageBusy] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    if (initialProduct) {
      setForm({
        name: initialProduct.name ?? '',
        sku: initialProduct.sku ?? '',
        description: initialProduct.description ?? '',
        image: initialProduct.image ?? '',
        category: initialProduct.category ?? CATEGORIES[0].value,
        price: initialProduct.price ?? '',
        stock: String(initialProduct.stock ?? 0),
        is_available: Boolean(initialProduct.is_available),
      });
    } else {
      setForm(EMPTY_FORM);
    }
    setFieldErrors({});
    setFormError('');
  }, [isOpen, initialProduct]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !submitting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [isOpen, submitting, onClose]);

  if (!isOpen) return null;

  const updateField = (name, value) => {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError('');
    setFieldErrors({});

    // Лёгкая клиентская проверка перед отправкой на DRF
    const localErrors = {};
    if (!form.name.trim()) localErrors.name = 'Введите название товара.';
    if (!form.sku.trim()) localErrors.sku = 'Введите артикул (SKU).';
    if (form.price === '' || Number.isNaN(Number(form.price)) || Number(form.price) <= 0) {
      localErrors.price = 'Цена должна быть больше 0.';
    }
    if (
      form.stock === '' ||
      !Number.isInteger(Number(form.stock)) ||
      Number(form.stock) < 0
    ) {
      localErrors.stock = 'Укажите целое число ≥ 0.';
    }
    if (!form.category) localErrors.category = 'Выберите категорию.';

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      return;
    }

    try {
      await onSubmit({
        name: form.name.trim(),
        sku: form.sku.trim().toUpperCase(),
        description: form.description.trim(),
        image: form.image,
        category: form.category,
        price: form.price,
        stock: Number(form.stock),
        is_available: form.is_available,
      });
    } catch (err) {
      // Отображаем ошибки валидации прямо от DRF (HTTP 400)
      if (err.fieldErrors && Object.keys(err.fieldErrors).length > 0) {
        setFieldErrors(err.fieldErrors);
      }
      setFormError(err.message || 'Не удалось сохранить товар.');
    }
  };

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !submitting) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-labelledby="product-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="product-modal-title">
              {isEdit ? 'Редактировать товар' : 'Новый товар'}
            </h2>
            <p className="modal-subtitle">
              {isEdit
                ? `PUT /api/products/${initialProduct.id}/`
                : 'POST /api/products/'}
            </p>
          </div>
          <button
            type="button"
            className="btn-icon-plain"
            aria-label="Закрыть"
            onClick={onClose}
            disabled={submitting}
          >
            <CloseIcon />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate>
          <div className="modal-body">
            {formError && <div className="alert alert-error">{formError}</div>}

            <div className="form-grid">
              <div className="field field-full">
                <label htmlFor="prod-name">
                  Название <span className="req">*</span>
                </label>
                <input
                  id="prod-name"
                  type="text"
                  className={`input ${fieldErrors.name ? 'input-error' : ''}`}
                  placeholder="Например: Механическая клавиатура"
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  autoFocus
                />
                {fieldErrors.name && <span className="field-error">{fieldErrors.name}</span>}
              </div>

              <div className="field">
                <label htmlFor="prod-sku">
                  Артикул (SKU) <span className="req">*</span>
                </label>
                <input
                  id="prod-sku"
                  type="text"
                  className={`input ${fieldErrors.sku ? 'input-error' : ''}`}
                  placeholder="KB-1042"
                  value={form.sku}
                  onChange={(e) => updateField('sku', e.target.value)}
                />
                {fieldErrors.sku && <span className="field-error">{fieldErrors.sku}</span>}
              </div>

              <div className="field">
                <label htmlFor="prod-category">
                  Категория <span className="req">*</span>
                </label>
                <select
                  id="prod-category"
                  className={`select ${fieldErrors.category ? 'input-error' : ''}`}
                  value={form.category}
                  onChange={(e) => updateField('category', e.target.value)}
                >
                  {CATEGORIES.map((cat) => (
                    <option key={cat.value} value={cat.value}>
                      {cat.label}
                    </option>
                  ))}
                </select>
                {fieldErrors.category && (
                  <span className="field-error">{fieldErrors.category}</span>
                )}
              </div>

              <div className="field">
                <label htmlFor="prod-price">
                  Цена, ₴ <span className="req">*</span>
                </label>
                <input
                  id="prod-price"
                  type="number"
                  step="0.01"
                  min="0"
                  className={`input ${fieldErrors.price ? 'input-error' : ''}`}
                  placeholder="1990.00"
                  value={form.price}
                  onChange={(e) => updateField('price', e.target.value)}
                />
                {fieldErrors.price && <span className="field-error">{fieldErrors.price}</span>}
              </div>

              <div className="field">
                <label htmlFor="prod-stock">
                  Остаток на складе <span className="req">*</span>
                </label>
                <input
                  id="prod-stock"
                  type="number"
                  step="1"
                  min="0"
                  className={`input ${fieldErrors.stock ? 'input-error' : ''}`}
                  value={form.stock}
                  onChange={(e) => updateField('stock', e.target.value)}
                />
                {fieldErrors.stock && <span className="field-error">{fieldErrors.stock}</span>}
              </div>

              <div className="field field-full">
                <label htmlFor="prod-desc">Описание</label>
                <textarea
                  id="prod-desc"
                  rows={3}
                  className={`textarea ${fieldErrors.description ? 'input-error' : ''}`}
                  placeholder="Краткие характеристики товара..."
                  value={form.description}
                  onChange={(e) => updateField('description', e.target.value)}
                />
                {fieldErrors.description && (
                  <span className="field-error">{fieldErrors.description}</span>
                )}
              </div>

              <ImagePicker
                value={form.image}
                onChange={(image) => updateField('image', image)}
                onBusyChange={setImageBusy}
                disabled={submitting}
              />
              {fieldErrors.image && (
                <span className="field-error field-full">{fieldErrors.image}</span>
              )}

              <div className="field field-full">
                <label className="checkbox-row">
                  <input
                    type="checkbox"
                    checked={form.is_available}
                    onChange={(e) => updateField('is_available', e.target.checked)}
                  />
                  <span>Товар доступен к продаже</span>
                </label>
              </div>
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={submitting}
            >
              Отмена
            </button>
            <button type="submit" className="btn btn-primary" disabled={submitting || imageBusy}>
              {submitting
                ? 'Сохранение...'
                : isEdit
                ? 'Сохранить изменения'
                : 'Создать товар'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
