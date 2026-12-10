import React from 'react';
import { LoadingState } from './LoadingState';
import { StatusAlert } from './StatusAlert';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  className?: string;
  render: (row: T, index: number) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  rowKey: (row: T, index: number) => string;
  loading?: boolean;
  error?: string | null;
  onRetry?: () => void;
  emptyTitle?: string;
  emptyDescription?: string;
  className?: string;
}

export function DataTable<T>({
  columns,
  data,
  rowKey,
  loading = false,
  error = null,
  onRetry,
  emptyTitle = 'Chưa có dữ liệu hiển thị',
  emptyDescription = 'Hãy thay đổi điều kiện lọc hoặc thêm mới dữ liệu.',
  className = '',
}: DataTableProps<T>) {
  if (loading) {
    return (
      <div className={`rounded-2xl border border-slate-200 bg-white p-4 ${className}`}>
        <LoadingState variant="skeleton" rows={5} />
      </div>
    );
  }

  if (error) {
    return (
      <StatusAlert
        variant="error"
        title="Không thể tải dữ liệu"
        message={error}
        onRetry={onRetry}
        className={className}
      />
    );
  }

  if (data.length === 0) {
    return (
      <div
        className={`flex flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white px-6 py-12 text-center ${className}`}
      >
        <p className="text-sm font-semibold text-slate-800">{emptyTitle}</p>
        <p className="mt-1 text-xs text-slate-500">{emptyDescription}</p>
      </div>
    );
  }

  const alignClass = (align?: 'left' | 'center' | 'right') =>
    align === 'right' ? 'text-right' : align === 'center' ? 'text-center' : 'text-left';

  return (
    <div className={`overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xs ${className}`}>
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-200 text-sm">
          <thead className="bg-slate-50">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  scope="col"
                  className={`whitespace-nowrap px-4 py-3 text-xs font-bold uppercase tracking-wider text-slate-600 ${alignClass(col.align)} ${col.className ?? ''}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 bg-white">
            {data.map((row, idx) => (
              <tr key={rowKey(row, idx)} className="hover:bg-slate-50/80 transition-colors">
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={`px-4 py-3 text-slate-700 ${alignClass(col.align)} ${col.className ?? ''}`}
                  >
                    {col.render(row, idx)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
