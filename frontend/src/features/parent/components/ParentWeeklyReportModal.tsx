import React from 'react';
import { X, Printer, GraduationCap, CalendarCheck, Award, MessageSquare } from 'lucide-react';
import {
  LinkedChild,
  ChildAttendanceSummary,
  ChildGradesSummary,
  ParentTeacherMessage
} from '../types/parent.types';

interface ParentWeeklyReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  child?: LinkedChild;
  attendanceSummary: ChildAttendanceSummary | null;
  gradesSummary: ChildGradesSummary | null;
  latestTeacherMessage: ParentTeacherMessage | null;
  earlyWarnings: string[];
}

export const ParentWeeklyReportModal: React.FC<ParentWeeklyReportModalProps> = ({
  isOpen,
  onClose,
  child,
  attendanceSummary,
  gradesSummary,
  latestTeacherMessage,
  earlyWarnings
}) => {
  const reportBodyRef = React.useRef<HTMLDivElement>(null);

  if (!isOpen) return null;

  const handlePrintReport = () => {
    const content = reportBodyRef.current?.innerHTML;
    const win = window.open('', '_blank', 'width=840,height=920');
    if (!win || !content) {
      window.print();
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Sổ liên lạc điện tử - ${child?.fullName || 'Học sinh'}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 24px; color: #0f172a; line-height: 1.5; }
  h1, h2, h3 { margin: 4px 0; }
  table { width: 100%; border-collapse: collapse; margin: 12px 0; }
  th, td { border: 1px solid #e2e8f0; padding: 6px 8px; font-size: 12px; text-align: left; }
</style>
</head>
<body>${content}<script>window.onload=function(){setTimeout(function(){window.print();},250);};</script></body>
</html>`);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Sổ liên lạc điện tử tổng hợp</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrintReport}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer shadow-xs"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>In / Lưu PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-200/60 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Report Body */}
        <div ref={reportBodyRef} className="p-6 sm:p-8 overflow-y-auto space-y-5 bg-white">
          <div className="border-b border-slate-200 pb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider text-blue-700">
                Cổng Thông tin Phụ huynh SOMS
              </div>
              <h2 className="text-lg font-extrabold text-slate-900 mt-0.5">
                PHIẾU BÁO TÌNH HÌNH HỌC TẬP &amp; RÈN LUYỆN
              </h2>
            </div>
            <div className="text-xs text-slate-500">
              Ngày xuất: <strong>{new Date().toLocaleDateString('vi-VN')}</strong>
            </div>
          </div>

          {/* Student Info */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs bg-slate-50 p-4 rounded-xl border border-slate-100">
            <div>
              <div className="text-slate-400 text-[11px]">Học sinh</div>
              <div className="font-bold text-slate-900 mt-0.5">{child?.fullName || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[11px]">Lớp</div>
              <div className="font-bold text-slate-900 mt-0.5">{child?.className || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[11px]">Mã học sinh</div>
              <div className="font-bold text-slate-900 mt-0.5">{child?.studentCode || '—'}</div>
            </div>
            <div>
              <div className="text-slate-400 text-[11px]">GVCN</div>
              <div className="font-bold text-slate-900 mt-0.5">{child?.homeroomTeacher || '—'}</div>
            </div>
          </div>

          {/* Academic & Attendance KPIs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-blue-100 bg-blue-50/40 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-blue-900">
                <Award className="w-4 h-4 text-blue-600" />
                <span>Kết quả học tập ({gradesSummary?.semester || 'Học kỳ hiện tại'})</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-slate-500 text-[11px]">GPA</div>
                  <div className="font-extrabold text-blue-700 text-base">
                    {gradesSummary?.overallGpa?.toFixed(2) ?? '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[11px]">Học lực</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {gradesSummary?.academicRank || '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[11px]">Hạnh kiểm</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {gradesSummary?.conductRank || '—'}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-xl border border-emerald-100 bg-emerald-50/40 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-bold text-emerald-900">
                <CalendarCheck className="w-4 h-4 text-emerald-600" />
                <span>Tình hình chuyên cần</span>
              </div>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div>
                  <div className="text-slate-500 text-[11px]">Tỷ lệ</div>
                  <div className="font-extrabold text-emerald-700 text-base">
                    {attendanceSummary ? `${attendanceSummary.attendanceRate}%` : '—'}
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[11px]">Nghỉ KP</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {attendanceSummary?.unexcusedAbsenceCount ?? 0} buổi
                  </div>
                </div>
                <div>
                  <div className="text-slate-500 text-[11px]">Đi muộn</div>
                  <div className="font-bold text-slate-900 mt-0.5">
                    {attendanceSummary?.lateArrivalCount ?? 0} lần
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Teacher Comment */}
          <div className="p-4 rounded-xl border border-indigo-100 bg-indigo-50/40 space-y-1.5">
            <div className="flex items-center gap-1.5 text-xs font-bold text-indigo-900">
              <MessageSquare className="w-4 h-4 text-indigo-600" />
              <span>Nhận xét của Giáo viên chủ nhiệm</span>
            </div>
            <p className="text-xs text-slate-700 leading-relaxed">
              {latestTeacherMessage?.message ||
                `Em ${child?.fullName || 'học sinh'} tham gia học tập đầy đủ, chấp hành tốt nội quy lớp học.`}
            </p>
          </div>

          {/* Warnings */}
          {earlyWarnings.length > 0 && (
            <div className="p-4 rounded-xl border border-amber-200 bg-amber-50/60 space-y-1.5">
              <div className="text-xs font-bold text-amber-900">Điểm cần phụ huynh phối hợp nhắc nhở</div>
              <ul className="text-xs text-amber-900/90 list-disc list-inside space-y-0.5">
                {earlyWarnings.map((w) => (
                  <li key={w}>{w}</li>
                ))}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
