import React from 'react';
import { SearchX, FilterX, RefreshCcw } from 'lucide-react';

interface EmptyStateProps {
  title?: string;
  description?: string;
  icon?: 'search' | 'filter' | 'custom';
  customIcon?: React.ReactNode;
  actionText?: string;
  onAction?: () => void;
  className?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  title = 'Không tìm thấy dữ liệu phù hợp',
  description = 'Vui lòng kiểm tra lại từ khóa tìm kiếm hoặc điều chỉnh bộ lọc để hiển thị kết quả.',
  icon = 'search',
  customIcon,
  actionText = 'Xóa bộ lọc & Đặt lại',
  onAction,
  className = ''
}) => {
  return (
    <div className={`p-10 sm:p-14 text-center bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-soft-xs flex flex-col items-center justify-center ${className}`}>
      {/* Decorative Modern SVG Illustration */}
      <div className="relative mb-5">
        <div className="w-20 h-20 rounded-3xl bg-blue-50 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/50 flex items-center justify-center text-blue-600 dark:text-blue-400 shadow-inner">
          {customIcon ? (
            customIcon
          ) : icon === 'filter' ? (
            <FilterX className="w-10 h-10 stroke-[1.6]" />
          ) : (
            <SearchX className="w-10 h-10 stroke-[1.6]" />
          )}
        </div>
        <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-amber-400 border-2 border-white dark:border-slate-900" />
      </div>

      <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 tracking-tight">
        {title}
      </h3>
      <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto mt-1.5 leading-relaxed">
        {description}
      </p>

      {onAction && (
        <div className="mt-5">
          <button
            type="button"
            onClick={onAction}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-blue-50 dark:bg-blue-950/50 hover:bg-blue-100 dark:hover:bg-blue-900 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800 text-xs font-semibold transition-all cursor-pointer shadow-xs active:scale-95"
          >
            <RefreshCcw className="w-3.5 h-3.5" />
            <span>{actionText}</span>
          </button>
        </div>
      )}
    </div>
  );
};
