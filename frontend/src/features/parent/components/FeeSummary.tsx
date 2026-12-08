import React from 'react';
import { ChildFeeSummary } from '../types/parent.types';
import { Wallet, CheckCircle, AlertTriangle, ChevronRight } from 'lucide-react';

interface FeeSummaryProps {
  summary: ChildFeeSummary | null;
  onViewMore?: () => void;
}

export const FeeSummary: React.FC<FeeSummaryProps> = ({ summary, onViewMore }) => {
  if (!summary) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 animate-pulse h-48" />
    );
  }

  const formatVND = (num: number) => {
    return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(num);
  };

  const hasOutstanding = summary.outstandingBalance > 0;

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Khoản thu & Học phí</h3>
              <p className="text-[11px] text-slate-400">Tình trạng hoàn thành nghĩa vụ phí</p>
            </div>
          </div>
          <span className={`px-2.5 py-1 text-xs font-bold rounded-lg ${
            hasOutstanding ? 'bg-rose-50 text-rose-700' : 'bg-emerald-50 text-emerald-700'
          }`}>
            {hasOutstanding ? 'Còn nợ' : 'Đã hoàn thành'}
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-100 mb-3">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Đã thanh toán</div>
            <div className="text-xs sm:text-sm font-bold text-emerald-600">
              {formatVND(summary.totalPaid)}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Cần thanh toán</div>
            <div className="text-xs sm:text-sm font-bold text-rose-600">
              {formatVND(summary.outstandingBalance)}
            </div>
          </div>
        </div>

        {hasOutstanding ? (
          <div className="flex items-center gap-2 p-2 bg-rose-50/70 border border-rose-100 rounded-lg text-xs text-rose-700">
            <AlertTriangle className="w-4 h-4 shrink-0 text-rose-500" />
            <span className="text-[11px] leading-tight">Có khoản thu cần thanh toán trước hạn.</span>
          </div>
        ) : (
          <div className="flex items-center gap-2 p-2 bg-emerald-50/70 border border-emerald-100 rounded-lg text-xs text-emerald-700">
            <CheckCircle className="w-4 h-4 shrink-0 text-emerald-500" />
            <span className="text-[11px] leading-tight">Đã hoàn thành tất cả khoản thu hiện hành.</span>
          </div>
        )}
      </div>

      {onViewMore && (
        <button
          onClick={onViewMore}
          className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer w-full"
        >
          <span>Xem chi tiết danh sách khoản thu</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
