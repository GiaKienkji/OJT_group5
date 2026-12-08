import React from 'react';
import {
  X,
  Printer,
  Download,
  ShieldCheck,
  Award
} from 'lucide-react';
import { StudentDocumentRequest } from '../types/student.types';

interface DocumentPreviewCertificateModalProps {
  isOpen: boolean;
  onClose: () => void;
  documentRequest: StudentDocumentRequest | null;
}

export const DocumentPreviewCertificateModal: React.FC<DocumentPreviewCertificateModalProps> = ({
  isOpen,
  onClose,
  documentRequest
}) => {
  if (!isOpen || !documentRequest) return null;

  const handleDownload = () => {
    const content = `======================================================================
               CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM
                  Độc lập - Tự do - Hạnh phúc
               ---------------------------------

SỞ GIÁO DỤC VÀ ĐÀO TẠO
TRƯỜNG THPT CHUYÊN SOMS
Số: ${documentRequest.documentNumber || 'XN-11/2026/THPT-089'}

                    GIẤY XÁC NHẬN HỌC SINH

HIỆU TRƯỞNG TRƯỜNG THPT CHUYÊN SOMS XÁC NHẬN:

Em: NGUYỄN MINH ANH
Giới tính: Nữ
Ngày sinh: 15/08/2009                       Nơi sinh: TP. Hà Nội
Mã số học sinh: ${documentRequest.studentCode || 'HS230145'}
Hiện đang là học sinh Lớp: ${documentRequest.className || '11A1'} - Khối 11
Niên khóa: 2024 - 2027
Hệ đào tạo: Chính quy tập trung

MỤC ĐÍCH XÁC NHẬN:
${documentRequest.purpose}

Giấy xác nhận này có giá trị sử dụng trong thời hạn 06 tháng kể từ ngày ký.

                                Hà Nội, ngày 10 tháng 11 năm 2026
                                      HIỆU TRƯỞNG
                             (Đã ký số và đóng dấu điện tử)
======================================================================`;

    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Giay-Xac-Nhan-Hoc-Sinh-${documentRequest.requestCode}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/60 backdrop-blur-xs animate-fade-in overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white w-full max-w-2xl rounded-3xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh] animate-zoom-in my-auto">
        {/* Toolbar */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400">
              <Award className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-sm sm:text-base text-white">
                Bản Điện Tử: {documentRequest.serviceTitle}
              </h3>
              <p className="text-xs text-slate-400">
                Mã hồ sơ: {documentRequest.requestCode} • {documentRequest.documentNumber}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
              className="p-2 rounded-xl text-slate-300 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer"
              title="In văn bản"
            >
              <Printer className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-3.5 py-1.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors cursor-pointer shadow-xs"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Tải file</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 transition-colors cursor-pointer ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Certificate Paper Layout */}
        <div className="p-8 sm:p-12 overflow-y-auto bg-slate-50/60 font-serif text-slate-900 text-xs sm:text-sm leading-relaxed">
          <div className="bg-white p-6 sm:p-10 rounded-2xl shadow-sm border border-slate-200/80 space-y-6 max-w-xl mx-auto">
            {/* Header national title */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 border-b pb-4 text-center sm:text-left">
              <div>
                <p className="text-[11px] uppercase tracking-wider text-slate-600">SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI</p>
                <p className="font-bold text-xs uppercase text-slate-900">TRƯỜNG THPT CHUYÊN SOMS</p>
                <p className="text-[11px] text-slate-500 mt-1">Số: {documentRequest.documentNumber || 'XN-11/2026/THPT-089'}</p>
              </div>

              <div className="text-center sm:text-right">
                <p className="font-bold text-[11px] uppercase">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</p>
                <p className="text-[11px] font-semibold underline underline-offset-4">Độc lập - Tự do - Hạnh phúc</p>
                <p className="text-[10px] text-slate-400 italic mt-2">Hà Nội, ngày 10 tháng 11 năm 2026</p>
              </div>
            </div>

            {/* Title */}
            <div className="text-center space-y-1 pt-2">
              <h2 className="text-base sm:text-lg font-black tracking-wide text-slate-900 uppercase">
                GIẤY XÁC NHẬN HỌC SINH
              </h2>
              <p className="text-[11px] italic text-slate-500">
                (Dành cho học sinh đang theo học tại nhà trường)
              </p>
            </div>

            {/* Content text */}
            <div className="space-y-3 text-xs leading-loose text-slate-800 font-sans">
              <p className="font-bold">
                HIỆU TRƯỞNG TRƯỜNG THPT CHUYÊN SOMS XÁC NHẬN:
              </p>

              <div className="grid grid-cols-2 gap-2 pl-4">
                <p>Họ và tên học sinh: <strong className="text-slate-900 uppercase">{documentRequest.studentName}</strong></p>
                <p>Giới tính: <strong>Nữ</strong></p>
                <p>Ngày sinh: <strong>15/08/2009</strong></p>
                <p>Nơi sinh: <strong>Hà Nội</strong></p>
                <p>Mã học sinh: <strong>{documentRequest.studentCode}</strong></p>
                <p>Lớp học: <strong>{documentRequest.className}</strong> (Khối 11)</p>
                <p className="col-span-2">Niên khóa: <strong>2024 – 2027</strong> | Hệ đào tạo: <strong>Chính quy</strong></p>
              </div>

              <div className="p-3 rounded-xl bg-blue-50/60 border border-blue-100 text-[11px] space-y-1">
                <span className="font-bold text-blue-900">Mục đích cấp giấy xác nhận:</span>
                <p className="text-slate-700 font-medium">{documentRequest.purpose}</p>
              </div>

              <p className="text-[11px] italic text-slate-500">
                * Giấy xác nhận này có giá trị trong vòng 06 tháng kể từ ngày ký để học sinh thực hiện các thủ tục theo quy định.
              </p>
            </div>

            {/* Seal & Signature block */}
            <div className="pt-6 flex justify-between items-end">
              <div className="p-2.5 rounded-xl border border-emerald-200 bg-emerald-50 text-emerald-800 flex items-center gap-2 text-[11px] font-sans">
                <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0" />
                <div>
                  <p className="font-bold">XÁC THỰC KÝ SỐ CA</p>
                  <p className="text-[10px] text-emerald-700">Chữ ký số hợp lệ của THPT SOMS</p>
                </div>
              </div>

              <div className="text-center font-sans">
                <p className="font-bold text-xs uppercase text-slate-800">HIỆU TRƯỞNG</p>
                <div className="my-2 inline-flex items-center justify-center p-2 rounded-xl bg-rose-50 border border-rose-300 text-rose-700 text-[10px] font-black tracking-wider uppercase rotate-[-2deg] shadow-2xs">
                  [ĐÃ KÝ SỐ ĐIỆN TỬ]
                </div>
                <p className="font-bold text-xs text-slate-900">PGS. TS. Trần Đức Hoàng</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
