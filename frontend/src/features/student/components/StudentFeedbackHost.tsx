import React, { useState, useEffect } from 'react';
import { CheckCircle2, AlertTriangle, Info, XCircle, X } from 'lucide-react';

export type ToastTone = 'info' | 'success' | 'warning' | 'error';

interface ToastItem {
  id: string;
  message: string;
  tone: ToastTone;
}

export interface ConfirmOptions {
  title?: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  tone?: 'danger' | 'primary';
}

interface PendingConfirm extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

type ToastListener = (toast: ToastItem) => void;
type ConfirmListener = (req: PendingConfirm) => void;

const toastListeners = new Set<ToastListener>();
const confirmListeners = new Set<ConfirmListener>();

export function studentToast(message: string, tone: ToastTone = 'info'): void {
  const item: ToastItem = {
    id: `toast-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    message,
    tone
  };
  toastListeners.forEach((fn) => fn(item));
}

export function studentConfirm(options: string | ConfirmOptions): Promise<boolean> {
  const opts: ConfirmOptions = typeof options === 'string' ? { message: options } : options;
  return new Promise<boolean>((resolve) => {
    if (confirmListeners.size === 0) {
      resolve(true);
      return;
    }
    const req: PendingConfirm = { ...opts, resolve };
    confirmListeners.forEach((fn) => fn(req));
  });
}

export const StudentFeedbackHost: React.FC = () => {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirm | null>(null);

  useEffect(() => {
    const onToast: ToastListener = (item) => {
      setToasts((prev) => [...prev.slice(-3), item]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== item.id));
      }, 4200);
    };

    const onConfirm: ConfirmListener = (req) => {
      setPendingConfirm(req);
    };

    toastListeners.add(onToast);
    confirmListeners.add(onConfirm);

    return () => {
      toastListeners.delete(onToast);
      confirmListeners.delete(onConfirm);
    };
  }, []);

  const handleCloseConfirm = (accepted: boolean) => {
    if (pendingConfirm) {
      pendingConfirm.resolve(accepted);
      setPendingConfirm(null);
    }
  };

  return (
    <>
      {/* Toast Stack */}
      {toasts.length > 0 && (
        <div className="fixed top-5 right-5 z-[100] flex flex-col gap-2.5 max-w-sm w-[calc(100vw-2.5rem)] pointer-events-none font-['Plus_Jakarta_Sans',sans-serif]">
          {toasts.map((t) => {
            const styles =
              t.tone === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                : t.tone === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-900'
                : t.tone === 'warning'
                ? 'bg-amber-50 border-amber-200 text-amber-900'
                : 'bg-white border-blue-200 text-slate-800';

            const Icon =
              t.tone === 'success'
                ? CheckCircle2
                : t.tone === 'error'
                ? XCircle
                : t.tone === 'warning'
                ? AlertTriangle
                : Info;

            const iconColor =
              t.tone === 'success'
                ? 'text-emerald-600'
                : t.tone === 'error'
                ? 'text-rose-600'
                : t.tone === 'warning'
                ? 'text-amber-600'
                : 'text-blue-600';

            return (
              <div
                key={t.id}
                className={`pointer-events-auto flex items-start gap-2.5 p-3.5 rounded-2xl border shadow-lg backdrop-blur-sm animate-fade-in ${styles}`}
              >
                <Icon className={`w-4 h-4 shrink-0 mt-0.5 ${iconColor}`} />
                <p className="text-xs font-semibold leading-relaxed flex-1">{t.message}</p>
                <button
                  type="button"
                  onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
                  className="text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
                  aria-label="Đóng thông báo"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            );
          })}
        </div>
      )}

      {/* Confirm Modal */}
      {pendingConfirm && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-fade-in font-['Plus_Jakarta_Sans',sans-serif]">
          <div className="w-full max-w-md bg-white rounded-3xl border border-slate-200 shadow-2xl overflow-hidden animate-zoom-in">
            <div className="p-6 space-y-3">
              <div className="flex items-start gap-3">
                <div
                  className={`w-10 h-10 rounded-2xl flex items-center justify-center shrink-0 ${
                    pendingConfirm.tone === 'danger'
                      ? 'bg-rose-50 text-rose-600'
                      : 'bg-blue-50 text-blue-600'
                  }`}
                >
                  <AlertTriangle className="w-5 h-5" />
                </div>
                <div className="space-y-1 flex-1">
                  <h3 className="text-sm font-extrabold text-slate-900">
                    {pendingConfirm.title || 'Xác nhận thao tác'}
                  </h3>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {pendingConfirm.message}
                  </p>
                </div>
              </div>
            </div>
            <div className="px-6 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => handleCloseConfirm(false)}
                className="px-4 py-2 rounded-xl bg-white hover:bg-slate-100 text-slate-700 border border-slate-200 text-xs font-bold transition-colors cursor-pointer"
              >
                {pendingConfirm.cancelText || 'Hủy bỏ'}
              </button>
              <button
                type="button"
                onClick={() => handleCloseConfirm(true)}
                className={`px-4 py-2 rounded-xl text-white text-xs font-bold shadow-xs transition-colors cursor-pointer ${
                  pendingConfirm.tone === 'danger'
                    ? 'bg-rose-600 hover:bg-rose-700'
                    : 'bg-blue-600 hover:bg-blue-700'
                }`}
              >
                {pendingConfirm.confirmText || 'Xác nhận'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
