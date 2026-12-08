import React from 'react';
import { ChildAttendanceSummary } from '../types/parent.types';
import { Clock, CheckCircle2, AlertCircle, ChevronRight } from 'lucide-react';

interface AttendanceSummaryProps {
  summary: ChildAttendanceSummary | null;
  onViewMore?: () => void;
}

export const AttendanceSummary: React.FC<AttendanceSummaryProps> = ({ summary, onViewMore }) => {
  if (!summary) {
    return (
      <div className="bg-white p-5 rounded-2xl border border-slate-200 animate-pulse h-48" />
    );
  }

  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Chuyên cần & Điểm danh</h3>
              <p className="text-[11px] text-slate-400">{summary.semester} – {summary.academicYear}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-teal-50 text-teal-700 text-xs font-bold rounded-lg">
            {summary.attendanceRate}%
          </span>
        </div>

        <div className="grid grid-cols-3 gap-2 py-3 bg-slate-50 rounded-xl px-3 border border-slate-100 text-center">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Có mặt</div>
            <div className="text-base font-bold text-slate-900">{summary.presentCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Nghỉ phép</div>
            <div className="text-base font-bold text-blue-600">{summary.excusedAbsenceCount}</div>
          </div>
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Đi muộn</div>
            <div className="text-base font-bold text-amber-600">{summary.lateArrivalCount}</div>
          </div>
        </div>

        {summary.unexcusedAbsenceCount === 0 ? (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-emerald-600 font-medium">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>Không có buổi nghỉ không phép</span>
          </div>
        ) : (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-rose-600 font-medium">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>Có {summary.unexcusedAbsenceCount} buổi vắng không phép</span>
          </div>
        )}
      </div>

      {onViewMore && (
        <button
          onClick={onViewMore}
          className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer w-full"
        >
          <span>Xem chi tiết lịch sử điểm danh</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
