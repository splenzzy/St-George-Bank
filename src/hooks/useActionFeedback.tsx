import React, { createContext, useCallback, useContext, useRef, useState } from 'react';
import { AlertCircle, CheckCircle2, Loader2, X } from 'lucide-react';

export type FeedbackToastKind = 'success' | 'error' | 'loading';

export interface FeedbackToast {
  id: number;
  kind: FeedbackToastKind;
  message: string;
}

interface ActionFeedbackContextValue {
  notifySuccess: (message: string) => void;
  notifyError: (message: string) => void;
  notifyLoading: (message: string) => number;
  dismissToast: (id: number) => void;
}

const ActionFeedbackContext = createContext<ActionFeedbackContextValue | null>(null);

export function ActionFeedbackProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<FeedbackToast[]>([]);
  const nextIdRef = useRef(1);
  const timersRef = useRef<Map<number, number>>(new Map());

  const dismissToast = useCallback((id: number) => {
    const existingTimer = timersRef.current.get(id);
    if (existingTimer) {
      window.clearTimeout(existingTimer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback(
    (kind: FeedbackToastKind, message: string, durationMs?: number) => {
      const id = nextIdRef.current++;
      setToasts((prev) => {
        const withoutOldLoading = kind === 'loading' ? prev : prev.filter((t) => t.kind !== 'loading');
        return [...withoutOldLoading.slice(-2), { id, kind, message }];
      });

      if (durationMs && durationMs > 0) {
        const timer = window.setTimeout(() => {
          dismissToast(id);
        }, durationMs);
        timersRef.current.set(id, timer);
      }
      return id;
    },
    [dismissToast]
  );

  const notifySuccess = useCallback(
    (message: string) => {
      pushToast('success', message, 3400);
    },
    [pushToast]
  );

  const notifyError = useCallback(
    (message: string) => {
      pushToast('error', message, 4400);
    },
    [pushToast]
  );

  const notifyLoading = useCallback(
    (message: string) => {
      return pushToast('loading', message);
    },
    [pushToast]
  );

  return (
    <ActionFeedbackContext.Provider
      value={{ notifySuccess, notifyError, notifyLoading, dismissToast }}
    >
      {children}

      {/* Floating Feedback Toasts */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          className="fixed bottom-20 lg:bottom-6 right-3 left-3 sm:left-auto sm:right-6 sm:w-[360px] z-[60] flex flex-col gap-2 pointer-events-none"
        >
          {toasts.map((toast) => {
            const isError = toast.kind === 'error';
            const isLoading = toast.kind === 'loading';
            return (
              <div
                key={toast.id}
                role={isError ? 'alert' : 'status'}
                className={`pointer-events-auto flex items-start gap-2.5 rounded-[5px] px-3.5 py-3 shadow-[0_10px_28px_rgba(12,35,22,0.22)] border text-xs sm:text-[13px] transition-all ${
                  isError
                    ? 'bg-[#FFF5F5] dark:bg-[#2A1415] border-[#D71518] text-[#8E0E10] dark:text-[#FCA5A5]'
                    : isLoading
                    ? 'bg-[#1C2B23] dark:bg-[#0D1410] border-[#74B71B] text-white'
                    : 'bg-[#F3FAEC] dark:bg-[#142619] border-[#5B9D12] text-[#143B1B] dark:text-[#B9EC94]'
                }`}
              >
                {isError ? (
                  <AlertCircle className="w-4 h-4 text-[#D71518] shrink-0 mt-0.5" />
                ) : isLoading ? (
                  <Loader2 className="w-4 h-4 text-[#89CF29] shrink-0 mt-0.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 text-[#0C7D26] shrink-0 mt-0.5" />
                )}

                <span className="flex-1 font-medium leading-snug">{toast.message}</span>

                {!isLoading && (
                  <button
                    type="button"
                    onClick={() => dismissToast(toast.id)}
                    aria-label="Dismiss notification"
                    className="p-0.5 rounded hover:bg-black/5 opacity-70 hover:opacity-100 cursor-pointer shrink-0"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ActionFeedbackContext.Provider>
  );
}

export function useActionFeedback() {
  const ctx = useContext(ActionFeedbackContext);
  if (!ctx) {
    return {
      notifySuccess: () => {},
      notifyError: () => {},
      notifyLoading: () => 0,
      dismissToast: () => {},
    };
  }
  return ctx;
}
