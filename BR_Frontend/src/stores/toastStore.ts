import { create } from 'zustand';
import { ToastState } from '@/types';

interface ToastStore {
  toasts: ToastState[];
  addToast: (toast: Omit<ToastState, 'id'>) => void;
  removeToast: (id: string) => void;
  clearToasts: () => void;
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],

  addToast: (toast) => {
    const id = Math.random().toString(36).substr(2, 9);
    const newToast: ToastState = {
      ...toast,
      id,
      duration: toast.duration || 5000,
    };

    set((state) => ({
      toasts: [...state.toasts, newToast],
    }));

    // Auto-remove toast after duration
    if (newToast.duration !== Infinity) {
      setTimeout(() => {
        get().removeToast(id);
      }, newToast.duration);
    }
  },

  removeToast: (id) => {
    set((state) => ({
      toasts: state.toasts.filter((toast) => toast.id !== id),
    }));
  },

  clearToasts: () => {
    set({ toasts: [] });
  },
}));

// Convenience methods
export const toast = {
  success: (message: string, duration?: number) => {
    useToastStore.getState().addToast({
      type: 'success',
      message,
      duration,
    });
  },

  error: (message: string, duration?: number) => {
    useToastStore.getState().addToast({
      type: 'error',
      message,
      duration,
    });
  },

  warning: (message: string, duration?: number) => {
    useToastStore.getState().addToast({
      type: 'warning',
      message,
      duration,
    });
  },

  info: (message: string, duration?: number) => {
    useToastStore.getState().addToast({
      type: 'info',
      message,
      duration,
    });
  },
};

// Selectors
export const useToasts = () => useToastStore((state) => state.toasts);
export const useToastActions = () => useToastStore((state) => ({
  addToast: state.addToast,
  removeToast: state.removeToast,
  clearToasts: state.clearToasts,
}));
