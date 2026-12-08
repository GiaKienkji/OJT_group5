import React from 'react';
import { LinkedChild } from '../types/parent.types';
import { School, ChevronRight } from 'lucide-react';

interface ChildProfileCardProps {
  child: LinkedChild | null;
  onViewDetails?: () => void;
}

export const ChildProfileCard: React.FC<ChildProfileCardProps> = ({ child, onViewDetails }) => {
  if (!child) {
    return (
      <div className="bg-white p-6 rounded-2xl border border-slate-200 text-center text-slate-400">
        Đang tải thông tin con em...
      </div>
    );
  }

  return (
    <div className="bg-gradient-to-r from-blue-900 to-indigo-900 rounded-2xl p-5 sm:p-6 text-white shadow-lg relative overflow-hidden">
      {/* Decorative background glow */}
      <div className="absolute -right-10 -bottom-10 w-48 h-48 bg-blue-500/20 rounded-full blur-2xl pointer-events-none" />

      <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
        {/* Child Avatar & Name */}
        <div className="flex items-center gap-4">
          <img
            src={child.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
            alt={child.fullName}
            className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl object-cover ring-4 ring-white/20 shadow-md shrink-0"
          />
          <div>
            <div className="flex items-center gap-2 mb-1">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-xs text-blue-100 text-xs font-semibold">
                Lớp {child.className}
              </span>
              <span className="text-blue-200/80 text-xs">
                Mã: {child.studentCode}
              </span>
            </div>
            <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight text-white">
              {child.fullName}
            </h2>
            <p className="text-xs sm:text-sm text-blue-200 mt-0.5 flex items-center gap-1.5">
              <School className="w-4 h-4 shrink-0 text-blue-300" />
              <span>{child.schoolName}</span>
            </p>
          </div>
        </div>

        {/* Quick Details Chips */}
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 sm:gap-3 bg-white/10 backdrop-blur-md p-3 sm:p-3.5 rounded-xl border border-white/15">
          <div>
            <div className="text-[11px] text-blue-200 font-medium">Giáo viên chủ nhiệm</div>
            <div className="text-xs sm:text-sm font-bold text-white truncate" title={child.homeroomTeacher}>
              {child.homeroomTeacher}
            </div>
          </div>
          <div>
            <div className="text-[11px] text-blue-200 font-medium">Năm học</div>
            <div className="text-xs sm:text-sm font-bold text-white">
              {child.academicYear}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1">
            <div className="text-[11px] text-blue-200 font-medium">Quan hệ</div>
            <div className="text-xs sm:text-sm font-bold text-emerald-300">
              {child.relationship} (Giám hộ chính)
            </div>
          </div>
        </div>
      </div>

      {onViewDetails && (
        <div className="mt-4 pt-3 border-t border-white/15 flex justify-end">
          <button
            onClick={onViewDetails}
            className="text-xs font-bold text-blue-200 hover:text-white flex items-center gap-1 transition-colors cursor-pointer"
          >
            <span>Xem toàn bộ hồ sơ chi tiết</span>
            <ChevronRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
