import React from 'react';
import { X, Printer, QrCode, ShieldCheck, GraduationCap } from 'lucide-react';
import { ChildProfileDetail, LinkedChild } from '../types/parent.types';

interface StudentIdCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  child?: LinkedChild;
  detail: ChildProfileDetail | null;
}

export const StudentIdCardModal: React.FC<StudentIdCardModalProps> = ({
  isOpen,
  onClose,
  child,
  detail
}) => {
  if (!isOpen) return null;

  const studentCode = child?.studentCode || 'HS110045';
  const qrPayload = `SOMS|${studentCode}|${child?.fullName || 'Hoc sinh'}|${child?.className || ''}|${child?.academicYear || '2025-2026'}`;
  const qrImageUrl = `https://api.qrserver.com/v1/create-qr-code/?size=160x160&margin=4&data=${encodeURIComponent(qrPayload)}`;

  const handlePrintIdCard = () => {
    const win = window.open('', '_blank', 'width=720,height=640');
    if (!win) {
      window.print();
      return;
    }
    win.document.write(`<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>Thẻ Học sinh điện tử - ${studentCode}</title>
<style>
  body { font-family: Arial, sans-serif; padding: 28px; color: #0f172a; }
  .card { max-width: 540px; margin: 0 auto 20px; border-radius: 18px; padding: 22px; background: linear-gradient(135deg,#0B2A6F,#1D4ED8); color: #fff; }
  .row { display: flex; justify-content: space-between; align-items: center; gap: 16px; margin-top: 14px; }
  .qr { background: #fff; padding: 8px; border-radius: 12px; text-align: center; color: #334155; font-size: 11px; font-weight: bold; }
  .info { max-width: 540px; margin: 0 auto; border: 1px solid #cbd5e1; border-radius: 12px; padding: 16px; font-size: 13px; line-height: 1.7; }
</style>
</head>
<body>
  <div class="card">
    <div style="font-size:11px;letter-spacing:1px;opacity:.85;">CỔNG TRƯỜNG HỌC THÔNG MINH SOMS</div>
    <div style="font-size:16px;font-weight:800;margin-top:2px;">THẺ HỌC SINH ĐIỆN TỬ</div>
    <div class="row">
      <div>
        <div style="font-size:19px;font-weight:800;">${child?.fullName || 'Nguyễn Minh Anh'}</div>
        <div style="margin-top:6px;font-size:13px;">Mã HS: <strong>${studentCode}</strong></div>
        <div style="font-size:13px;">Lớp: <strong>${child?.className || '11A1'}</strong> • Năm học: <strong>${child?.academicYear || '2025 – 2026'}</strong></div>
        <div style="font-size:13px;">Ngày sinh: <strong>${child?.dateOfBirth || '15/08/2008'}</strong></div>
      </div>
      <div class="qr">
        <img src="${qrImageUrl}" width="92" height="92" alt="QR" />
        <div>${studentCode}</div>
      </div>
    </div>
  </div>
  <div class="info">
    <div><strong>Trường:</strong> ${detail?.schoolName || 'Trường THPT Chuyên SOMS'}</div>
    <div><strong>GVCN:</strong> ${detail?.homeroomTeacher || child?.homeroomTeacher || 'Đang cập nhật'}</div>
    <div><strong>Trạng thái:</strong> ${detail?.status || 'Đang theo học'}</div>
  </div>
  <script>window.onload = function(){ setTimeout(function(){ window.print(); }, 350); };</script>
</body>
</html>`);
    win.document.close();
  };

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
              onClick={handlePrintIdCard}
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
                <img
                  src={qrImageUrl}
                  alt={`QR ${studentCode}`}
                  className="w-16 h-16 rounded-md object-contain"
                />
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
