import React from 'react';
import { X, Printer, QrCode, ShieldCheck, GraduationCap } from 'lucide-react';
import { ChildProfileDetail, LinkedChild } from '../types/parent.types';

interface StudentIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  child?: LinkedChild;
  detail: ChildProfileDetail | null;
}

function buildQrCells(seed: string): boolean[] {
  const cells: boolean[] = [];
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  for (let i = 0; i < 49; i++) {
    h ^= i + 31;
    h = Math.imul(h, 16777619);
    cells.push((h & 1) === 1);
  }
  return cells;
}

export const StudentIdCardModal: React.FC<StudentIdCardModalProps> = ({
  isOpen,
  onClose,
  child,
  detail
}) => {
  if (!isOpen) return null;

  const studentCode = child?.studentCode || 'HS110045';
  const qrCells = buildQrCells(`SOMS-ID-${studentCode}`);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
            <GraduationCap className="w-4 h-4 text-blue-600" />
            <span>Thẻ Học sinh điện tử &amp; Lý lịch tóm tắt</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => window.print()}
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

        <div className="p-6 overflow-y-auto space-y-5">
          {/* Digital ID Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#0B2A6F] via-[#133D96] to-[#1D4ED8] text-white p-5 shadow-lg relative overflow-hidden">
            <div className="absolute -right-10 -bottom-10 w-40 h-40 rounded-full bg-white/10 blur-xl pointer-events-none" />
            <div className="flex items-center justify-between border-b border-white/15 pb-3 mb-4">
              <div>
                <div className="text-[10px] uppercase tracking-widest text-blue-200 font-bold">
                  Cổng Trường học Thông minh SOMS
                </div>
                <div className="text-sm font-extrabold tracking-wide">THẺ HỌC SINH ĐIỆN TỬ</div>
              </div>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/30 text-[10px] font-bold text-emerald-200">
                <ShieldCheck className="w-3 h-3" />
                Hợp lệ
              </span>
            </div>

            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-4 min-w-0">
                <img
                  src={
                    child?.avatarUrl ||
                    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'
                  }
                  alt={child?.fullName || 'Học sinh'}
                  className="w-16 h-20 rounded-xl object-cover border-2 border-white/40 shrink-0"
                />
                <div className="space-y-1 min-w-0 text-xs">
                  <div className="text-base font-black truncate">{child?.fullName || 'Nguyễn Minh Anh'}</div>
                  <div className="text-blue-100">
                    Mã HS: <strong className="text-white font-mono">{studentCode}</strong>
                  </div>
                  <div className="text-blue-100">
                    Lớp: <strong className="text-white">{child?.className || '11A1'}</strong> • Năm học:{' '}
                    <strong className="text-white">{child?.academicYear || '2025 – 2026'}</strong>
                  </div>
                  <div className="text-blue-100">
                    Ngày sinh: <strong className="text-white">{child?.dateOfBirth || '15/08/2008'}</strong>
                  </div>
                </div>
              </div>

              <div className="flex flex-col items-center gap-1 bg-white p-2 rounded-xl shrink-0">
                <div className="grid grid-cols-7 gap-0.5 w-14 h-14">
                  {qrCells.map((filled, idx) => (
                    <div key={idx} className={filled ? 'bg-slate-900 rounded-[1px]' : 'bg-white'} />
                  ))}
                </div>
                <span className="inline-flex items-center gap-0.5 text-[9px] font-bold text-slate-600">
                  <QrCode className="w-2.5 h-2.5" />
                  {studentCode}
                </span>
              </div>
            </div>
          </div>

          {/* Printable Summary */}
          <div className="rounded-xl border border-slate-200 p-4 space-y-2 text-xs">
            <div className="font-bold text-slate-900 pb-1 border-b border-slate-100">
              Thông tin xác thực hồ sơ
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-slate-600">
              <div>
                GVCN: <strong className="text-slate-900">{child?.homeroomTeacher || 'Cô Lê Thu Hà'}</strong>
              </div>
              <div>
                Giới tính: <strong className="text-slate-900">{detail?.gender || 'Nữ'}</strong>
              </div>
              <div className="sm:col-span-2">
                Địa chỉ: <strong className="text-slate-900">{detail?.contactAddress || 'Đang cập nhật'}</strong>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
