import React from 'react';
import { X, Printer, Download, CheckCircle, AlertTriangle } from 'lucide-react';
import { ExamItem } from '../types/student.types';

interface ExamAdmitCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  exams: ExamItem[];
  academicYear: string;
  semester: string;
  studentName?: string;
  studentId?: string;
  className?: string;
}

export const ExamAdmitCardModal: React.FC<ExamAdmitCardModalProps> = ({
  isOpen,
  onClose,
  exams,
  academicYear,
  semester,
  studentName = 'Nguyễn Minh Anh',
  studentId = '230145',
  className = '11A1'
}) => {
  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-150 overflow-y-auto">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-4xl my-auto overflow-hidden flex flex-col max-h-[95vh]">
        {/* Header toolbar (Hidden in print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <Printer className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base text-white">
                Phiếu Báo Dự Thi Chính Quy Chuẩn A4
              </h3>
              <p className="text-xs text-slate-400">
                Kỳ kiểm tra {semester} • Năm học {academicYear}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>In phiếu báo thi</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải PDF</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white flex items-center justify-center transition-colors ml-1 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Printable Admit Card Document */}
        <div className="overflow-y-auto p-6 sm:p-10 bg-slate-50/60 print:bg-white print:p-0 flex-1">
          <div
            id="admit-card-page"
            className="bg-white border border-slate-200/90 print:border-none shadow-sm print:shadow-none mx-auto max-w-3xl p-8 sm:p-10 text-slate-800 relative rounded-xl"
            style={{ fontFamily: `'Times New Roman', Times, serif` }}
          >
            {/* National Header */}
            <div className="grid grid-cols-2 gap-4 pb-4 border-b-2 border-slate-800 text-center">
              <div>
                <div className="text-[12px] uppercase font-bold tracking-tight">SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HÀ NỘI</div>
                <div className="text-[13px] uppercase font-black tracking-tight mt-0.5">TRƯỜNG THPT CHUYÊN SOMS</div>
                <div className="text-[11px] italic text-slate-600 mt-1">Hội đồng thi kiểm tra định kỳ</div>
              </div>
              <div>
                <div className="text-[12px] uppercase font-bold tracking-tight">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div className="text-[13px] font-bold tracking-tight mt-0.5">Độc lập – Tự do – Hạnh phúc</div>
                <div className="w-24 h-0.5 bg-slate-800 mx-auto mt-1"></div>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center my-6">
              <h1 className="text-xl sm:text-2xl font-black uppercase tracking-wide text-slate-900">
                PHIẾU BÁO DỰ THI
              </h1>
              <div className="text-sm font-bold uppercase mt-1 text-slate-700">
                KỲ KIỂM TRA ĐỊNH KỲ – {semester.toUpperCase()} (NĂM HỌC {academicYear})
              </div>
              <div className="text-xs italic text-slate-500 mt-0.5">
                (Thí sinh mang theo phiếu này và Thẻ học sinh khi vào phòng thi)
              </div>
            </div>

            {/* Student Info Box */}
            <div className="grid grid-cols-3 gap-4 p-4 rounded-xl border border-slate-300 bg-slate-50/70 text-xs mb-6">
              <div className="space-y-1.5 col-span-2">
                <div>
                  Họ và tên thí sinh: <strong className="text-sm uppercase text-blue-900">{studentName}</strong>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>Lớp: <strong>{className}</strong></div>
                  <div>Ngày sinh: <strong>15/09/2008</strong></div>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>Mã định danh: <strong>HS{studentId}</strong></div>
                  <div>Giới tính: <strong>Nữ</strong></div>
                </div>
                <div>
                  Địa điểm thi: <strong>Trường THPT Chuyên SOMS – Cơ sở 1</strong>
                </div>
              </div>

              {/* SBD & QR Code Box */}
              <div className="border-l border-slate-200 pl-4 flex flex-col items-center justify-center text-center">
                <span className="text-[11px] font-bold text-slate-500 uppercase">Số báo danh (SBD)</span>
                <span className="text-2xl font-black font-mono text-blue-700 tracking-wider my-0.5">
                  {studentId}
                </span>
                {/* Simulated QR Code */}
                <div className="w-16 h-16 bg-white border border-slate-300 p-1 rounded-lg flex items-center justify-center mt-1">
                  <svg className="w-full h-full text-slate-900" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M2 2h8v8H2V2zm2 2v4h4V4H4zm10-2h8v8h-8V2zm2 2v4h4V4h-4zM2 14h8v8H2v-8zm2 2v4h4v-4H4zm14-2h4v4h-4v-4zm-4 4h4v4h-4v-4zm4 0h2v2h-2v-2zm-6-4h2v2h-2v-2zm4-2h2v2h-2v-2zm2 2h2v2h-2v-2z" />
                  </svg>
                </div>
                <span className="text-[9px] text-slate-400 mt-0.5">Mã tra cứu điện tử</span>
              </div>
            </div>

            {/* Exam Schedule Table */}
            <div className="mb-6">
              <div className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">
                Lịch chi tiết các môn kiểm tra:
              </div>
              <table className="w-full text-[11px] border-collapse border border-slate-400">
                <thead>
                  <tr className="bg-slate-100 font-bold text-center">
                    <th className="border border-slate-400 p-1.5 w-8">STT</th>
                    <th className="border border-slate-400 p-1.5 text-left">Môn thi</th>
                    <th className="border border-slate-400 p-1.5">Hình thức</th>
                    <th className="border border-slate-400 p-1.5">Ngày thi</th>
                    <th className="border border-slate-400 p-1.5">Giờ có mặt</th>
                    <th className="border border-slate-400 p-1.5">Giờ thi</th>
                    <th className="border border-slate-400 p-1.5">Phòng thi</th>
                    <th className="border border-slate-400 p-1.5">Số bàn</th>
                  </tr>
                </thead>
                <tbody>
                  {exams.map((e, idx) => (
                    <tr key={e.id} className="text-center hover:bg-slate-50">
                      <td className="border border-slate-400 p-1.5 font-bold">{idx + 1}</td>
                      <td className="border border-slate-400 p-1.5 text-left font-bold">{e.subjectName}</td>
                      <td className="border border-slate-400 p-1.5">{e.examType}</td>
                      <td className="border border-slate-400 p-1.5">{e.examDateFormatted}</td>
                      <td className="border border-slate-400 p-1.5 text-blue-700 font-semibold">{e.gateOpenTime || '07:15'}</td>
                      <td className="border border-slate-400 p-1.5 font-bold">{e.startExamTime || '07:30'} ({e.durationFormatted})</td>
                      <td className="border border-slate-400 p-1.5 font-bold">{e.roomName}</td>
                      <td className="border border-slate-400 p-1.5 font-mono font-bold text-indigo-700">{e.seatNumber || 12}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Regulations notes */}
            <div className="p-3.5 rounded-lg border border-amber-200 bg-amber-50/50 text-[10.5px] leading-relaxed text-amber-950 mb-6">
              <div className="font-bold uppercase flex items-center gap-1 text-amber-900 mb-1">
                <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                <span>Trách nhiệm của thí sinh:</span>
              </div>
              <ul className="list-disc list-inside space-y-0.5 text-slate-700">
                <li>Có mặt tại phòng thi trước giờ làm bài 15 phút. Thí sinh đến muộn quá 15 phút sau khi phát đề sẽ không được dự thi.</li>
                <li>Chỉ được mang vào phòng thi: Thẻ học sinh, bút viết, bút chì, compa, thước kẻ, máy tính cầm tay không có chức năng soạn thảo văn bản và không có thẻ nhớ.</li>
                <li>Tuyệt đối không mang điện thoại di động, đồng hồ thông minh, tài liệu chưa được phép vào phòng thi. Vi phạm sẽ bị đình chỉ thi và nhận điểm 0.</li>
              </ul>
            </div>

            {/* Signature Block */}
            <div className="grid grid-cols-2 gap-6 text-center text-xs mt-8 pt-4">
              <div>
                <div className="font-bold uppercase">Thí sinh dự thi</div>
                <div className="text-[11px] italic text-slate-500">(Ký và ghi rõ họ tên)</div>
                <div className="h-16 flex items-center justify-center italic text-slate-400">
                  Nguyễn Minh Anh
                </div>
                <div className="font-bold">{studentName}</div>
              </div>

              <div>
                <div className="text-[11px] italic text-slate-600">
                  Hà Nội, ngày 10 tháng 11 năm 2025
                </div>
                <div className="font-bold uppercase mt-1">TM. HỘI ĐỒNG THI – HIỆU TRƯỞNG</div>
                <div className="text-[11px] italic text-slate-500">(Đã ký, đóng dấu xác nhận)</div>
                <div className="h-16 flex items-center justify-center">
                  <div className="w-20 h-14 border-2 border-dashed border-rose-300 rounded-full flex flex-col items-center justify-center text-rose-600 text-[10px] font-black uppercase transform -rotate-6">
                    <span>ĐÃ XÁC NHẬN</span>
                    <span className="text-[8px]">THPT SOMS</span>
                  </div>
                </div>
                <div className="font-bold">PGS. TS. Lê Văn Tuấn</div>
              </div>
            </div>
          </div>
        </div>

        {/* Footer info bar */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 print:hidden">
          <span className="flex items-center gap-1.5">
            <CheckCircle className="w-4 h-4 text-emerald-600" />
            <span>Phiếu dự thi điện tử có giá trị tương đương phiếu giấy chính quy.</span>
          </span>
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 font-bold text-slate-700 transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
