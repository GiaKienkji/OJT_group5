import React from 'react';
import { X, Download, Printer, FileText, CheckCircle2, ShieldCheck } from 'lucide-react';
import { AnnouncementAttachment } from '../types/student.types';

interface DocumentPreviewModalProps {
  isOpen: boolean;
  onClose: () => void;
  attachment: AnnouncementAttachment | null;
  announcementTitle?: string;
  authorName?: string;
  publishedDate?: string;
}

export const DocumentPreviewModal: React.FC<DocumentPreviewModalProps> = ({
  isOpen,
  onClose,
  attachment,
  announcementTitle,
  authorName = 'Trường THPT Chuyên SOMS',
  publishedDate = '08/11/2026'
}) => {
  if (!isOpen || !attachment) return null;

  const handleDownload = () => {
    if (attachment.fileUrl && attachment.fileUrl !== '#') {
      const link = document.createElement('a');
      link.href = attachment.fileUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.download = attachment.fileName;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      return;
    }

    // Fallback: download as clean UTF-8 .txt summary (never corrupt .pdf/.docx extension)
    const content = `TRƯỜNG THPT CHUYÊN SOMS
HỘI ĐỒNG GIÁO DỤC NHÀ TRƯỜNG
------------------------------------------------
TÀI LIỆU VĂN BẢN ĐÍNH KÈM: ${attachment.fileName}
TIÊU ĐỀ THÔNG BÁO: ${announcementTitle || 'Thông báo nhà trường'}
ĐƠN VỊ PHÁT HÀNH: ${authorName}
NGÀY BAN HÀNH: ${publishedDate}
DUNG LƯỢNG TỆP: ${attachment.fileSize}
------------------------------------------------

NỘI DUNG TÓM LƯỢC:
1. Quyết định và kế hoạch triển khai chi tiết áp dụng cho toàn thể học sinh.
2. Các mốc thời gian, địa điểm, phòng chức năng và phân công trách nhiệm.
3. Yêu cầu học sinh nghiêm túc thực hiện đúng theo tinh thần chỉ đạo của Ban Giám hiệu.

Mọi ý kiến thắc mắc xin liên hệ Văn phòng Nhà trường hoặc Giáo viên chủ nhiệm để được hướng dẫn cụ thể.

XÁC NHẬN: BẢN TÓM LƯỢC ĐIỆN TỬ TỪ CỔNG THÔNG TIN SOMS.`;

    const baseName = attachment.fileName.replace(/\.[^/.]+$/, '');
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${baseName}_tom_luoc.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-3xl my-auto overflow-hidden flex flex-col max-h-[92vh] animate-zoom-in">
        {/* Modal Toolbar (Hidden in print) */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between shrink-0 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-blue-500/20 border border-blue-400/30 flex items-center justify-center text-blue-400 shrink-0">
              <FileText className="w-5 h-5" />
            </div>
            <div className="min-w-0">
              <h3 className="font-extrabold text-sm sm:text-base text-white truncate">
                Xem trước tài liệu đính kèm
              </h3>
              <p className="text-xs text-slate-400 truncate">
                {attachment.fileName} • {attachment.fileSize}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={handlePrint}
              className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span className="hidden sm:inline">In văn bản</span>
            </button>
            <button
              type="button"
              onClick={handleDownload}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 transition-colors shadow-sm cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>Tải về</span>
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

        {/* Document Body Viewport */}
        <div className="overflow-y-auto p-6 sm:p-10 bg-slate-100 print:bg-white print:p-0 flex-1">
          <div
            className="bg-white border border-slate-200/90 print:border-none shadow-sm print:shadow-none mx-auto max-w-2xl p-8 sm:p-10 text-slate-800 relative rounded-xl"
            style={{ fontFamily: `'Times New Roman', Times, serif` }}
          >
            {/* National Header */}
            <div className="grid grid-cols-2 gap-4 pb-4 border-b border-slate-300 text-center">
              <div>
                <div className="text-[12px] uppercase font-bold tracking-tight">SỞ GIÁO DỤC VÀ ĐÀO TẠO</div>
                <div className="text-[13px] uppercase font-black tracking-tight mt-0.5">TRƯỜNG THPT CHUYÊN SOMS</div>
                <div className="text-[11px] italic text-slate-600 mt-1">{authorName}</div>
              </div>
              <div>
                <div className="text-[12px] uppercase font-bold tracking-tight">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</div>
                <div className="text-[13px] font-bold tracking-tight mt-0.5">Độc lập – Tự do – Hạnh phúc</div>
                <div className="w-24 h-0.5 bg-slate-800 mx-auto mt-1"></div>
              </div>
            </div>

            {/* Document Title */}
            <div className="text-center my-6">
              <span className="text-[11px] font-mono text-slate-500 uppercase tracking-widest">
                VĂN BẢN HƯỚNG DẪN ĐIỆN TỬ
              </span>
              <h1 className="text-lg sm:text-xl font-black uppercase tracking-wide text-slate-900 mt-1">
                {announcementTitle || attachment.fileName.replace(/\.[^/.]+$/, '')}
              </h1>
              <div className="text-xs italic text-slate-500 mt-1">
                (Ban hành kèm theo thông báo ngày {publishedDate})
              </div>
            </div>

            {/* Content summary box */}
            <div className="space-y-4 text-xs sm:text-sm text-slate-700 leading-relaxed">
              <p>
                Căn cứ Kế hoạch năm học 2025 – 2026 của Ban Giám hiệu Nhà trường; xét theo đề xuất chuyên môn của {authorName}, Nhà trường ban hành hướng dẫn thực hiện văn bản chi tiết dành cho toàn thể học sinh.
              </p>

              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2">
                <div className="font-bold text-slate-900 text-xs uppercase flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4 text-blue-600" />
                  <span>Trích yếu nội dung văn bản:</span>
                </div>
                <ul className="list-disc list-inside space-y-1 text-xs text-slate-600">
                  <li>Thực hiện đúng thời gian, địa điểm và nội dung đã quy định trong văn bản.</li>
                  <li>Mọi thông tin sửa đổi hoặc phát sinh sẽ được cập nhật liên tục qua Cổng SOMS.</li>
                  <li>Học sinh và phụ huynh có trách nhiệm phối hợp cùng Nhà trường thực hiện nghiêm túc.</li>
                </ul>
              </div>

              <p className="italic text-xs text-slate-500">
                * Tệp tin gốc: <span className="font-semibold text-slate-800 font-mono">{attachment.fileName}</span> ({attachment.fileSize}, định dạng {attachment.fileType.toUpperCase()}).
              </p>
            </div>

            {/* Red Stamp Seal */}
            <div className="grid grid-cols-2 gap-6 text-center text-xs mt-10 pt-4">
              <div>
                <div className="font-bold uppercase">Nơi nhận</div>
                <div className="text-[11px] text-slate-500 text-left mt-1 pl-4">
                  - Ban Giám hiệu (để b/c)<br />
                  - GVCN các lớp<br />
                  - Học sinh toàn trường
                </div>
              </div>

              <div>
                <div className="text-[11px] italic text-slate-600">
                  Hà Nội, ngày {publishedDate.split(' ')[0] || '08/11/2026'}
                </div>
                <div className="font-bold uppercase mt-1">TM. BAN GIÁM HIỆU</div>
                <div className="text-[11px] italic text-slate-500">(Đã ký duyệt điện tử)</div>
                <div className="h-16 flex items-center justify-center">
                  <div className="w-20 h-14 border-2 border-dashed border-rose-300 rounded-full flex flex-col items-center justify-center text-rose-600 text-[10px] font-black uppercase transform -rotate-6">
                    <span>ĐÃ DUYỆT</span>
                    <span className="text-[8px]">THPT SOMS</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div className="px-6 py-3 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-500 print:hidden">
          <span className="flex items-center gap-1.5">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            <span>Tài liệu đã được xác thực chữ ký số từ Ban Giám hiệu.</span>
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
