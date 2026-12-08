import React from 'react';
import { ChildGradesSummary } from '../types/parent.types';
import { Award, ChevronRight, TrendingUp } from 'lucide-react';

interface AcademicSummaryProps {
  summary: ChildGradesSummary | null;
  onViewMore?: () => void;
}

export const AcademicSummary: React.FC<AcademicSummaryProps> = ({ summary, onViewMore }) => {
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
            <div className="w-9 h-9 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Kết quả Học tập</h3>
              <p className="text-[11px] text-slate-400">{summary.semester} – {summary.academicYear}</p>
            </div>
          </div>
          <span className="px-2.5 py-1 bg-purple-50 text-purple-700 text-xs font-bold rounded-lg flex items-center gap-1">
            <TrendingUp className="w-3.5 h-3.5" />
            ĐTB: {summary.overallGpa}
          </span>
        </div>

        <div className="flex items-center justify-between bg-slate-50 rounded-xl px-3.5 py-2.5 mb-3 border border-slate-100">
          <div>
            <div className="text-[11px] text-slate-500 font-medium">Học lực / Hạnh kiểm</div>
            <div className="text-xs font-bold text-slate-900">{summary.academicRank} / {summary.conductRank}</div>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-slate-500 font-medium">Xếp hạng lớp</div>
            <div className="text-xs font-bold text-purple-700">Hạng {summary.classPosition} / {summary.totalStudents}</div>
          </div>
        </div>

        {/* Top 3 Subjects */}
        <div className="space-y-1.5">
          {summary.subjects.slice(0, 3).map((sub) => (
            <div key={sub.subjectCode} className="flex items-center justify-between text-xs py-1 px-1 border-b border-slate-50 last:border-0">
              <span className="font-medium text-slate-700">{sub.subjectName}</span>
              <div className="flex items-center gap-2">
                <span className="text-[11px] text-slate-400">{sub.evaluation}</span>
                <span className="font-bold text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded text-[11px]">
                  {sub.averageScore}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {onViewMore && (
        <button
          onClick={onViewMore}
          className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer w-full"
        >
          <span>Xem bảng điểm chi tiết các môn</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
