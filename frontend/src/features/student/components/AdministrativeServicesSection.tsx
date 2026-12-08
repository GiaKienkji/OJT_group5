import React, { useState, useEffect } from 'react';
import {
  Award,
  CreditCard,
  FileText,
  ShieldAlert,
  Send,
  Download,
  Eye,
  Clock,
  FolderDown
} from 'lucide-react';
import {
  StudentAdministrativeService,
  StudentDocumentRequest,
  AdministrativeFormTemplate
} from '../types/student.types';
import { studentApi } from '../services/studentApi';
import { DocumentRequestModal } from './DocumentRequestModal';
import { DocumentPreviewCertificateModal } from './DocumentPreviewCertificateModal';

const SERVICE_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  award: Award,
  'credit-card': CreditCard,
  'file-text': FileText,
  'shield-alert': ShieldAlert
};

interface AdministrativeServicesSectionProps {
  onRequestCreated?: () => void;
}

export const AdministrativeServicesSection: React.FC<AdministrativeServicesSectionProps> = ({
  onRequestCreated
}) => {
  const [services, setServices] = useState<StudentAdministrativeService[]>([]);
  const [documentRequests, setDocumentRequests] = useState<StudentDocumentRequest[]>([]);
  const [formTemplates, setFormTemplates] = useState<AdministrativeFormTemplate[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  // Modals
  const [selectedServiceForApply, setSelectedServiceForApply] = useState<StudentAdministrativeService | null>(null);
  const [previewingDoc, setPreviewingDoc] = useState<StudentDocumentRequest | null>(null);
  const [activeSubTab, setActiveSubTab] = useState<'services' | 'requests' | 'templates'>('services');

  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    Promise.all([
      studentApi.getAdministrativeServices().catch(() => []),
      studentApi.getDocumentRequests().catch(() => []),
      studentApi.getFormTemplates().catch(() => [])
    ]).then(([srvs, reqs, tmpls]) => {
      if (!isMounted) return;
      if (srvs && srvs.length > 0) setServices(srvs);
      if (reqs && reqs.length > 0) setDocumentRequests(reqs);
      if (tmpls && tmpls.length > 0) setFormTemplates(tmpls);
    }).finally(() => {
      if (isMounted) setIsLoading(false);
    });

    return () => {
      isMounted = false;
    };
  }, []);

  const handleApplySuccess = (newDoc: StudentDocumentRequest) => {
    setDocumentRequests((prev) => [newDoc, ...prev]);
    setActiveSubTab('requests');
    onRequestCreated?.();
  };

  const handleDownloadTemplate = (template: AdministrativeFormTemplate) => {
    const htmlDoc = `<!DOCTYPE html>
<html lang="vi">
<head>
<meta charset="utf-8" />
<title>${template.code} - ${template.title}</title>
<style>
  body { font-family: "Times New Roman", serif; font-size: 13pt; line-height: 1.6; margin: 2cm; color: #111; }
  .header { text-align: center; margin-bottom: 20px; }
  .header h3 { margin: 0; font-size: 13pt; text-transform: uppercase; }
  .header p { margin: 4px 0; font-weight: bold; }
  .title { text-align: center; font-size: 15pt; font-weight: bold; margin: 24px 0 8px; text-transform: uppercase; }
  .meta { text-align: center; font-size: 11pt; color: #555; margin-bottom: 20px; }
  .section { margin: 14px 0; }
  .sign { width: 100%; margin-top: 36px; border-collapse: collapse; }
  .sign td { width: 50%; text-align: center; vertical-align: top; }
</style>
</head>
<body>
  <div class="header">
    <h3>CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h3>
    <p>Độc lập - Tự do - Hạnh phúc</p>
    <p>─── ★ ───</p>
  </div>
  <div class="title">${template.title}</div>
  <div class="meta">Mã biểu mẫu: ${template.code} • Trường THPT Chuyên SOMS</div>
  <div class="section">
    <p><strong>Kính gửi:</strong> Ban Giám hiệu Trường THPT Chuyên SOMS và Phòng Giáo vụ / Bộ phận Một cửa</p>
  </div>
  <div class="section">
    <p><strong>1. Thông tin học sinh / Người làm đơn:</strong></p>
    <p>- Họ và tên học sinh: ........................................................................</p>
    <p>- Ngày sinh: ......./......./........... &nbsp;&nbsp; Mã học sinh: ...................... &nbsp;&nbsp; Lớp: .............</p>
    <p>- Họ và tên phụ huynh: .......................................................................</p>
    <p>- Số điện thoại liên hệ: .......................................................................</p>
  </div>
  <div class="section">
    <p><strong>2. Nội dung đề nghị:</strong></p>
    <p>${template.description}</p>
    <p>Lý do chi tiết: .....................................................................................</p>
    <p>...........................................................................................................</p>
  </div>
  <div class="section">
    <p><strong>3. Hồ sơ / minh chứng kèm theo:</strong></p>
    <p>1. ........................................................................................................</p>
    <p>2. ........................................................................................................</p>
  </div>
  <p>Gia đình và học sinh xin cam kết thông tin trên là hoàn toàn chính xác.</p>
  <table class="sign">
    <tr>
      <td><strong>Ý KIẾN CHA MẸ HỌC SINH</strong><br/><em>(Ký và ghi rõ họ tên)</em></td>
      <td><em>Ngày ...... tháng ...... năm 2026</em><br/><strong>NGƯỜI LÀM ĐƠN</strong><br/><em>(Ký và ghi rõ họ tên)</em></td>
    </tr>
  </table>
</body>
</html>`;

    const safeFileName = `${template.code || 'bieu-mau'}.doc`;
    const blob = new Blob(['\ufeff', htmlDoc], { type: 'application/msword;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = safeFileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Sub-tab Navigation */}
      <div className="bg-white rounded-2xl border border-slate-100 p-2 shadow-2xs flex flex-wrap items-center justify-between gap-2 text-xs font-bold">
        <div className="flex items-center gap-1.5 overflow-x-auto">
          <button
            type="button"
            onClick={() => setActiveSubTab('services')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'services'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Thủ tục & Cấp giấy tờ trực tuyến</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('requests')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'requests'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>Hồ sơ một cửa đã nộp</span>
            <span className={`px-2 py-0.2 rounded-full text-[10px] ${
              activeSubTab === 'requests' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-700'
            }`}>
              {documentRequests.length}
            </span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('templates')}
            className={`px-4 py-2 rounded-xl transition-all cursor-pointer whitespace-nowrap flex items-center gap-1.5 ${
              activeSubTab === 'templates'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <FolderDown className="w-4 h-4" />
            <span>Kho biểu mẫu tải về ({formTemplates.length})</span>
          </button>
        </div>

        <span className="text-[11px] text-slate-400 font-medium px-2 hidden sm:inline">
          Dịch vụ công trực tuyến THPT SOMS
        </span>
      </div>

      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-12 text-center text-slate-400">
          <div className="w-8 h-8 border-3 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
          <p className="text-xs font-semibold">Đang tải dữ liệu Dịch vụ Một cửa...</p>
        </div>
      ) : (
        <>
          {/* Content for Tab 1: Available Services */}
          {activeSubTab === 'services' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {services.map((srv) => {
              const IconComp = SERVICE_ICONS[srv.icon] || FileText;
              return (
                <div
                  key={srv.id}
                  className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs hover:shadow-md hover:border-blue-200 transition-all flex flex-col justify-between group space-y-4"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-3">
                        <div className="w-11 h-11 rounded-2xl bg-blue-50 text-blue-600 border border-blue-100 flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform shadow-xs">
                          <IconComp className="w-5 h-5" />
                        </div>
                        <div>
                          <h4 className="font-extrabold text-slate-900 text-sm group-hover:text-blue-600 transition-colors">
                            {srv.title}
                          </h4>
                          <span className="text-[11px] text-slate-400 font-medium">
                            {srv.department}
                          </span>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700 border border-emerald-200 text-[11px] font-bold shrink-0">
                        ⏱️ {srv.processingDays} ngày
                      </span>
                    </div>

                    <p className="text-xs text-slate-600 leading-relaxed font-normal">
                      {srv.description}
                    </p>

                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {srv.commonPurposes.slice(0, 3).map((p, pIdx) => (
                        <span key={pIdx} className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-slate-600 text-[10px] font-semibold">
                          • {p}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                    <span className="text-[11px] text-slate-400">
                      {srv.allowsElectronicDelivery ? '✓ Hỗ trợ bản điện tử có chữ ký số' : 'Nhận bản cứng tại trường'}
                    </span>

                    <button
                      type="button"
                      onClick={() => setSelectedServiceForApply(srv)}
                      className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm shadow-blue-500/20 transition-all cursor-pointer active:scale-98"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>Nộp hồ sơ ngay</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Content for Tab 2: Submitted Document Requests History */}
      {activeSubTab === 'requests' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
                <span>Hồ Sơ Một Cửa Của Học Sinh</span>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700">
                  {documentRequests.length} hồ sơ
                </span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Theo dõi tiến độ ký duyệt, phiếu hẹn và nhận bản điện tử có dấu mộc
              </p>
            </div>

            <button
              type="button"
              onClick={() => setActiveSubTab('services')}
              className="px-3.5 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
            >
              <span>+ Nộp thủ tục mới</span>
            </button>
          </div>

          {documentRequests.length === 0 ? (
            <div className="py-12 text-center text-slate-400 text-xs space-y-2">
              <Award className="w-8 h-8 mx-auto text-slate-300" />
              <p>Em chưa nộp hồ sơ xin cấp giấy tờ hành chính nào.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {documentRequests.map((doc) => {
                const isReady = doc.status === 'ready';
                const isCompleted = doc.status === 'completed';
                const isProcessing = doc.status === 'processing';

                return (
                  <div
                    key={doc.id}
                    className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-blue-200 transition-all flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-2xs"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-blue-700 bg-blue-50 border border-blue-200/80 px-2 py-0.5 rounded-md text-xs">
                          {doc.requestCode}
                        </span>
                        <h4 className="font-bold text-slate-900 text-sm">
                          {doc.serviceTitle}
                        </h4>
                        <span className={`px-2 py-0.5 rounded-full text-[11px] font-bold ${
                          isReady
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isCompleted
                            ? 'bg-slate-100 text-slate-600 border border-slate-200'
                            : 'bg-blue-50 text-blue-600 border border-blue-200'
                        }`}>
                          {doc.statusTextVi}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 space-y-0.5">
                        <p>
                          <span className="text-slate-400">Mục đích:</span> <strong>{doc.purpose}</strong> ({doc.quantity} bản)
                        </p>
                        <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-400">
                          <span>Hình thức: {doc.deliveryMethod === 'electronic' ? 'Bản điện tử (PDF ký số)' : 'Nhận bản giấy'}</span>
                          {doc.appointmentDate && (
                            <>
                              <span>•</span>
                              <span className="text-amber-700 font-semibold flex items-center gap-1">
                                <Clock className="w-3 h-3" /> Hẹn: {doc.appointmentDate} ({doc.appointmentTimeSlot})
                              </span>
                            </>
                          )}
                          {doc.documentNumber && (
                            <>
                              <span>•</span>
                              <span className="text-slate-700 font-bold">Số văn bản: {doc.documentNumber}</span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0 w-full sm:w-auto justify-end">
                      {isReady && (
                        <>
                          <button
                            type="button"
                            onClick={() => setPreviewingDoc(doc)}
                            className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            <span>Xem trước</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => setPreviewingDoc(doc)}
                            className="px-3.5 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer shadow-xs"
                          >
                            <Download className="w-3.5 h-3.5" />
                            <span>Tải PDF có dấu</span>
                          </button>
                        </>
                      )}

                      {isProcessing && (
                        <span className="text-[11px] text-blue-600 bg-blue-50 px-3 py-1.5 rounded-xl font-semibold flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5 animate-spin" />
                          <span>Chuyên viên đang thẩm tra</span>
                        </span>
                      )}

                      {isCompleted && (
                        <button
                          type="button"
                          onClick={() => setPreviewingDoc(doc)}
                          className="px-3 py-1.5 rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50 font-bold text-xs flex items-center gap-1 transition-colors cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          <span>Xem lại văn bản</span>
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Content for Tab 3: Downloadable Standard Form Templates */}
      {activeSubTab === 'templates' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="font-extrabold text-sm text-slate-900 flex items-center gap-2">
              <FolderDown className="w-4 h-4 text-indigo-600" />
              <span>Kho Biểu Mẫu Hành Chính Chuẩn Của Nhà Trường</span>
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Tải về biểu mẫu chuẩn để điền tay hoặc tham khảo hướng dẫn làm thủ tục chính sách
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {formTemplates.map((tmpl) => (
              <div
                key={tmpl.id}
                className="p-4 rounded-2xl border border-slate-200/90 bg-white hover:border-indigo-200 hover:bg-indigo-50/20 transition-all flex items-start justify-between gap-3 shadow-2xs group"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-700 border border-indigo-100 flex items-center justify-center font-black text-xs shrink-0 group-hover:scale-105 transition-transform">
                    {tmpl.fileType}
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-slate-100 text-slate-600">
                        {tmpl.code}
                      </span>
                      <h4 className="font-bold text-slate-900 text-xs truncate group-hover:text-indigo-700 transition-colors">
                        {tmpl.title}
                      </h4>
                    </div>
                    <p className="text-[11px] text-slate-500 leading-relaxed font-normal">
                      {tmpl.description}
                    </p>
                    <span className="text-[10px] text-slate-400 font-medium">
                      Dung lượng: {tmpl.fileSize}
                    </span>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => handleDownloadTemplate(tmpl)}
                  className="px-3 py-1.5 rounded-xl bg-indigo-50 hover:bg-indigo-600 text-indigo-700 hover:text-white font-bold text-xs flex items-center gap-1 transition-all cursor-pointer shrink-0 shadow-2xs"
                  title="Tải biểu mẫu này"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Tải về</span>
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
      </>
      )}

      {/* Modal 1: Đăng ký dịch vụ một cửa */}
      <DocumentRequestModal
        isOpen={Boolean(selectedServiceForApply)}
        onClose={() => setSelectedServiceForApply(null)}
        service={selectedServiceForApply}
        onSuccess={handleApplySuccess}
      />

      {/* Modal 2: Xem trước giấy xác nhận điện tử có dấu ký số */}
      <DocumentPreviewCertificateModal
        isOpen={Boolean(previewingDoc)}
        onClose={() => setPreviewingDoc(null)}
        documentRequest={previewingDoc}
      />
    </div>
  );
};
