import React from 'react';
import { ParentLeaveRequest } from '../types/parent.types';
import { FileText, Plus, ChevronRight } from 'lucide-react';

interface LeaveRequestCardProps {
  requests: ParentLeaveRequest[];
  onCreateNew?: () => void;
  onViewAll?: () => void;
}

export const LeaveRequestCard: React.FC<LeaveRequestCardProps> = ({
  requests,
  onCreateNew,
  onViewAll
}) => {
  const statusBadge = (status: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 text-[10px] font-bold rounded-full border border-emerald-200">
            Đã duyệt
          </span>
        );
      case 'rejected':
        return (
          <span className="px-2 py-0.5 bg-rose-50 text-rose-700 text-[10px] font-bold rounded-full border border-rose-200">
            Từ chối
          </span>
        );
      default:
        return (
          <span className="px-2 py-0.5 bg-amber-50 text-amber-700 text-[10px] font-bold rounded-full border border-amber-200">
            Chờ duyệt
          </span>
        );
    }
  };

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <FileText className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Đơn xin nghỉ học</h3>
              <p className="text-[11px] text-slate-400">Theo dõi trạng thái đơn gửi GVCN</p>
            </div>
          </div>
          {onCreateNew && (
            <button
              onClick={onCreateNew}
              className="px-2.5 py-1.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Gửi đơn</span>
            </button>
          )}
        </div>

        <div className="space-y-2">
          {requests.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 italic">
              Chưa có đơn xin nghỉ học nào
            </div>
          ) : (
            requests.slice(0, 2).map((req) => (
              <div key={req.id} className="p-3 bg-slate-50 border border-slate-100 rounded-xl">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <span className="text-xs font-bold text-slate-900">
                    {req.startDate} {req.startDate !== req.endDate ? `đến ${req.endDate}` : ''}
                  </span>
                  {statusBadge(req.status)}
                </div>
                <p className="text-[11px] text-slate-600 line-clamp-1">
                  Lý do: {req.reason}
                </p>
                {req.responseNote && (
                  <p className="text-[10px] text-slate-400 mt-1 italic line-clamp-1">
                    GVCN: {req.responseNote}
                  </p>
                )}
              </div>
            ))
          )}
        </div>
      </div>

      {onViewAll && (
        <button
          onClick={onViewAll}
          className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer w-full"
        >
          <span>Xem tất cả lịch sử đơn xin nghỉ</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
