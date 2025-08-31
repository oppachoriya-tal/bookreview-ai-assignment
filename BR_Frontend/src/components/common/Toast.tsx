import React from 'react';
import { X, CheckCircle, AlertCircle, AlertTriangle, Info } from 'lucide-react';
import { ToastState } from '@/types';
import { useToastActions, useToasts } from '@/stores/toastStore';

interface ToastProps {
  toast: ToastState;
  onClose: (id: string) => void;
  className?: string;
}

export const Toast: React.FC<ToastProps> = ({ toast, onClose, className = '' }) => {
  const iconMap = {
    success: CheckCircle,
    error: AlertCircle,
    warning: AlertTriangle,
    info: Info,
  };

  const colorMap = {
    success: 'bg-success-50 border-success-200 text-success-800',
    error: 'bg-error-50 border-error-200 text-error-800',
    warning: 'bg-warning-50 border-warning-200 text-warning-800',
    info: 'bg-primary-50 border-primary-200 text-primary-800',
  };

  const iconColorMap = {
    success: 'text-success-500',
    error: 'text-error-500',
    warning: 'text-warning-500',
    info: 'text-primary-500',
  };

  const Icon = iconMap[toast.type];

  return (
    <div
      className={`
        relative p-4 rounded-lg border shadow-lg
        ${colorMap[toast.type]}
        ${className}
      `}
      role="alert"
      aria-live="assertive"
    >
      <div className="flex items-start gap-3">
        <Icon 
          className={`w-5 h-5 mt-0.5 flex-shrink-0 ${iconColorMap[toast.type]}`} 
          data-testid="toast-icon"
        />
        
        <div className="flex-1 min-w-0">
          <p className="text-sm font-medium">{toast.message}</p>
        </div>
        
        <button
          onClick={() => onClose(toast.id)}
          className={`
            flex-shrink-0 p-1 rounded-md hover:bg-black/10
            transition-colors duration-200
            ${iconColorMap[toast.type]}
          `}
          aria-label="Close toast"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

const ToastContainer: React.FC = () => {
  const toasts = useToasts();
  const { removeToast } = useToastActions();

  if (toasts.length === 0) return null;

  return (
    <div className="fixed top-4 right-4 z-50 space-y-2 max-w-sm">
      {toasts.map((toast) => (
        <Toast key={toast.id} toast={toast} onClose={removeToast} />
      ))}
    </div>
  );
};

export default ToastContainer;
