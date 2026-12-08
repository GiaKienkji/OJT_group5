import React from 'react';
import { X, Printer, ShieldCheck, CheckCircle2, QrCode } from 'lucide-react';
import { UnifiedProcedureItem } from './ProcedureDetailModal';

interface ProcedureResultCertificateModalProps {
  item: UnifiedProcedureItem | null;
  onClose: () => void;
}

function buildDeterministicGrid(seed: string): boolean[] {
  const cells: boolean[] = [];
  let hash = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    hash ^= seed.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  for (let i = 0; i < 49; i++) {
    hash ^= i + 17;
    hash = Math.imul(hash, 16777619);
    cells.push((hash & 1) === 1);
  }
  return cells;
}

export const ProcedureResultCertificateModal: React.FC<ProcedureResultCertificateModalProps> = ({
  item,
  onClose
}) => {
  if (!item) return null;

  const verificationCode = `SOMS-${item.code}-${item.rawId.slice(0, 6).toUpperCase()}`;
  const qrCells = buildDeterministicGrid(verificationCode);

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Modal Toolbar */}
        <div className="px-6 py-3.5 border-b border-slate-100 flex items-center justify-between bg-slate-50 print:hidden">
          <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Phiếu kết quả &amp; Xác nhận điện tử</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handlePrint}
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

        {/* Printable Document Body */}
        <div className="p-6 sm:p-8 overflow-y-auto bg-white space-y-6">
          <div className="border-2 border-slate-800 rounded-xl p-6 space-y-5 relative">
            {/* Header */}
            <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4 border-b border-slate-200 pb-4">
              <div className="space-y-1">
                <div className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  Cổng Dịch vụ Một cửa Học đường — SOMS
                </div>
                <h2 className="text-lg font-extrabold text-slate-900 uppercase">
                  Giấy xác nhận kết quả thủ tục
                </h2>
                <div className="text-xs text-slate-500">
                  Mã xác thực: <span className="font-mono font-bold text-slate-800">{verificationCode}</span>
                </div>
              </div>

              {/* Deterministic QR Matrix */}
              <div className="flex flex-col items-center gap-1 shrink-0">
                <div className="p-1.5 border border-slate-300 rounded-lg bg-white">
                  <div className="grid grid-cols-7 gap-0.5 w-14 h-14">
                    {qrCells.map((filled, idx) => (
                      <div
                        key={idx}
                        className={filled ? 'bg-slate-900 rounded-[1px]' : 'bg-white'}
                      />
                    ))}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-500">
                  <QrCode className="w-3 h-3" />
                  QR Tra cứu
                </span>
              </div>
            </div>

            {/* Details */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-slate-400 text-[11px]">Loại thủ tục</div>
                <div className="font-bold text-slate-900 mt-0.5">{item.categoryLabel}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100">
                <div className="text-slate-400 text-[11px]">Bộ phận phê duyệt</div>
                <div className="font-bold text-slate-900 mt-0.5">{item.department}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 sm:col-span-2">
                <div className="text-slate-400 text-[11px]">Tiêu đề hồ sơ</div>
                <div className="font-bold text-slate-900 mt-0.5">{item.title}</div>
              </div>
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-100 sm:col-span-2">
                <div className="text-slate-400 text-[11px]">Nội dung chi tiết</div>
                <div className="text-slate-700 mt-0.5 leading-relaxed">{item.summary}</div>
              </div>
            </div>

            {/* Official Result */}
            <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start gap-3">
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-emerald-900 uppercase">
                  Trạng thái: {item.statusTextVi}
                </div>
                <p className="text-xs text-emerald-800 leading-relaxed">
                  {item.responseNote || 'Hồ sơ đã được bộ phận chuyên môn thẩm định và phê duyệt hợp lệ trên hệ thống SOMS.'}
                </p>
              </div>
            </div>

            {/* Footer Signature */}
            <div className="flex items-end justify-between pt-3 border-t border-slate-200 text-xs">
              <div className="text-[11px] text-slate-500">
                Ngày cấp: {new Date().toLocaleDateString('vi-VN')}
              </div>
              <div className="text-right">
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-emerald-300 bg-emerald-50 text-emerald-700 text-[11px] font-bold">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Đã ký số điện tử — {item.department}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
