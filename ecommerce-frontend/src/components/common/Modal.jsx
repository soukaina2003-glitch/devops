import { useEffect } from 'react';
import { X } from 'lucide-react';

const Modal = ({ open, onClose, title, size = 'md', footer, children }) => {
  useEffect(() => {
    if (!open) return undefined;
    const handleKey = (e) => {
      if (e.key === 'Escape') onClose?.();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const sizeClass = size === 'lg' ? 'ef-modal-lg' : size === 'sm' ? 'ef-modal-sm' : '';

  return (
    <div className="ef-modal-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label={title}>
      <div className={`ef-modal ${sizeClass}`} onClick={(e) => e.stopPropagation()}>
        <div className="ef-modal-header">
          <h3 className="ef-modal-title">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="ef-btn ef-btn-ghost ef-btn-icon"
            aria-label="Fermer"
          >
            <X size={18} />
          </button>
        </div>
        <div className="ef-modal-body">{children}</div>
        {footer && <div className="ef-modal-footer">{footer}</div>}
      </div>
    </div>
  );
};

export default Modal;
