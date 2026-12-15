import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import type { ToastMessage } from '../types';

interface Props {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
}

export function ToastContainer({ toasts, onDismiss }: Props) {
  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 grid max-w-[380px] gap-2.5 max-sm:left-3.5 max-sm:right-3.5 max-sm:bottom-3.5 max-sm:max-w-none print:hidden"
      aria-live="polite"
    >
      {toasts.map((toast) => (
        <div
          key={toast.id}
          className="animate-enter flex items-center gap-2.5 rounded-xl bg-[#202124] px-3.5 py-3 text-sm font-medium text-white shadow-xl"
          role="status"
        >
          <span
            className={
              toast.type === 'success'
                ? 'text-[#81c995]'
                : toast.type === 'error'
                  ? 'text-[#f28b82]'
                  : 'text-[#8ab4f8]'
            }
          >
            {toast.type === 'success' && <CheckCircle2 size={18} />}
            {toast.type === 'error' && <AlertCircle size={18} />}
            {toast.type === 'info' && <Info size={18} />}
          </span>
          <span className="flex-1">{toast.message}</span>
          <button
            type="button"
            onClick={() => onDismiss(toast.id)}
            className="grid place-items-center text-[#bdc1c6] hover:text-white"
            aria-label="Dismiss notification"
          >
            <X size={16} />
          </button>
        </div>
      ))}
    </div>
  );
}
