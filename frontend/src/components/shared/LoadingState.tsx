import React from 'react';
import { Loader2 } from 'lucide-react';

export interface LoadingStateProps {
  message?: string;
  variant?: 'spinner' | 'skeleton';
  rows?: number;
  className?: string;
}

export const LoadingState: React.FC<LoadingStateProps> = ({
  message = 'Đang tải dữ liệu...',
  variant = 'spinner',
  rows = 4,
  className = '',
}) => {
  if (variant === 'skeleton') {
    return (
      <div className={`space-y-3 ${className}`} aria-busy="true" aria-label={message}>
        {Array.from({ length: Math.max(1, rows) }).map((_, idx) => (
          <div
            key={idx}
            className="h-11 w-full animate-pulse rounded-xl bg-slate-100 border border-slate-200/70"
          />
        ))}
      </div>
    );
  }

  return (
    <div
      className={`flex flex-col items-center justify-center gap-2.5 py-10 text-slate-500 ${className}`}
      role="status"
      aria-busy="true"
    >
      <Loader2 className="h-7 w-7 animate-spin text-blue-600" />
      <p className="text-sm font-medium">{message}</p>
    </div>
  );
};
