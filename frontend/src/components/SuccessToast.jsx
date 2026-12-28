import { useEffect } from 'react';
import { LuX } from 'react-icons/lu';

export default function SuccessToast({ message, onClose, duration = 5000 }) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => {
      onClose?.();
    }, duration);
    return () => clearTimeout(timer);
  }, [message, onClose, duration]);

  if (!message) return null;

  return (
    <div className="alert alert-success toast-floating" role="status">
      <span>{message}</span>
      <button
        type="button"
        className="btn btn-ghost"
        style={{ padding: '0.15rem', color: 'inherit' }}
        onClick={onClose}
        aria-label="Dismiss notification"
      >
        <LuX size={15} />
      </button>
    </div>
  );
}
