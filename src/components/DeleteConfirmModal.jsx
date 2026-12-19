import { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export function DeleteConfirmModal({ product, deleting, onClose, onConfirm }) {
  useEffect(() => {
    if (!product) return;
    const handleKey = (e) => {
      if (e.key === 'Escape' && !deleting) onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [product, deleting, onClose]);

  if (!product) return null;

  return (
    <div
      className="modal-backdrop"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !deleting) onClose();
      }}
    >
      <div className="modal modal-sm" role="dialog" aria-modal="true" aria-labelledby="delete-modal-title">
        <div className="modal-header">
          <div>
            <h2 id="delete-modal-title">Удалить товар?</h2>
            <p className="modal-subtitle">DELETE /api/products/{product.id}/</p>
          </div>
          <button
            type="button"
            className="btn-icon-plain"
            aria-label="Закрыть"
            onClick={onClose}
            disabled={deleting}
          >
            <CloseIcon />
          </button>
        </div>

        <div className="modal-body">
          <p className="confirm-text">
            Вы действительно хотите удалить товар{' '}
            <strong>«{product.name}»</strong> ({product.sku})? Это действие нельзя
            отменить.
          </p>
        </div>

        <div className="modal-footer">
          <button
            type="button"
            className="btn btn-secondary"
            onClick={onClose}
            disabled={deleting}
          >
            Отмена
          </button>
          <button
            type="button"
            className="btn btn-danger"
            onClick={() => onConfirm(product)}
            disabled={deleting}
          >
            {deleting ? 'Удаление...' : 'Удалить'}
          </button>
        </div>
      </div>
    </div>
  );
}
