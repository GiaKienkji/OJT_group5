import React from 'react';
import { AlertCircle, CheckCircle2, Info, AlertTriangle, RefreshCw, X } from 'lucide-react';

export type StatusAlertVariant = 'error' | 'success' | 'warning' | 'info';

export interface StatusAlertProps {
  variant?: StatusAlertVariant;
  title?: string;
  message: string;
  onRetry?: () => void;
  retryLabel?: string;
  onDismiss?: () => void;
  className?: string;
}

const VARIANT_STYLES: Record<
  StatusAlertVariant,
  { container: string; iconColor: string; Icon: React.ComponentType<{ className?: string }> }
> = {
  error: {
    container: 'bg-rose-50 border-rose-200 text-rose-800',
    iconColor: 'text-rose-600',
    Icon: AlertCircle,
  },
  success: {
    container: 'bg-emerald-50 border-emerald-200 text-emerald-800',
    iconColor: 'text-emerald-600',
    Icon: CheckCircle2,
  },
  warning: {
    container: 'bg-amber-50 border-amber-200 text-amber-800',
    iconColor: 'text-amber-600',
    Icon: AlertTriangle,
  },
  info: {
    container: 'bg-blue-50 border-blue-200 text-blue-800',
    iconColor: 'text-blue-600',
    Icon: Info,
  },
};

export const StatusAlert: React.FC<StatusAlertProps> = ({
  variant = 'info',
  title,
  message,
  onRetry,
  retryLabel = 'Thử lại',
  onDismiss,
  className = '',
}) => {
  const { container, iconColor, Icon } = VARIANT_STYLES[variant];

  return (
    <div
      role={variant === 'error' ? 'alert' : 'status'}
      className={`flex items-start gap-3 rounded-xl border px-4 py-3 text-sm ${container} ${className}`}
    >
      <Icon className={`mt-0.5 h-5 w-5 shrink-0 ${iconColor}`} />
      <div className="min-w-0 flex-1">
        {title && <p className="font-semibold">{title}</p>}
        <p className={title ? 'mt-0.5 text-xs opacity-90' : 'font-medium'}>{message}</p>
      </div>
      <div className="flex shrink-0 items-center gap-2">
        {onRetry && (
          <button
            type="button"
            onClick={onRetry}
            className="inline-flex items-center gap-1 rounded-lg border border-current/25 bg-white/80 px-2.5 py-1 text-xs font-semibold hover:bg-white cursor-pointer"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{retryLabel}</span>
          </button>
        )}
        {onDismiss && (
          <button
            type="button"
            onClick={onDismiss}
            aria-label="Đóng thông báo"
            className="rounded-lg p-1 opacity-70 hover:opacity-100 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>
    </div>
  );
};
