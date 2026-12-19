import { useEffect } from 'react';
import { CloseIcon } from './Icons.jsx';

export function Toast({ toast, onClose }) {
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(onClose, 3400);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  if (!toast) return null;

  return (
    <div className={`toast toast-${toast.type}`} role="status" aria-live="polite">
      <span>{toast.message}</span>
      <button type="button" className="toast-close" onClick={onClose} aria-label="Скрыть">
        <CloseIcon size={14} />
      </button>
    </div>
  );
}
