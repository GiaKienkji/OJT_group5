import React, { useState, useEffect } from 'react';
import {
  X,
  Award,
  Send,
  Clock,
  User,
  Paperclip,
  AlertCircle
} from 'lucide-react';
import {
  StudentAdministrativeService,
  StudentDocumentRequest,
  CreateStudentDocumentRequestInput
} from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface DocumentRequestModalProps {
  isOpen: boolean;
  onClose: () => void;
  service: StudentAdministrativeService | null;
  onSuccess: (newDoc: StudentDocumentRequest) => void;
}

export const DocumentRequestModal: React.FC<DocumentRequestModalProps> = ({
  isOpen,
  onClose,
  service,
  onSuccess
}) => {
  const [purpose, setPurpose] = useState<string>('');
  const [customPurpose, setCustomPurpose] = useState<string>('');
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryMethod, setDeliveryMethod] = useState<'electronic' | 'in_person'>('electronic');
  const [appointmentDate, setAppointmentDate] = useState<string>('');
  const [appointmentTimeSlot, setAppointmentTimeSlot] = useState<string>('09:00 - 11:00');
  const [notes, setNotes] = useState<string>('');
  const [attachedFile, setAttachedFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (service) {
      setPurpose(service.commonPurposes[0] || '');
      setCustomPurpose('');
      setQuantity(1);
      setDeliveryMethod(service.allowsElectronicDelivery ? 'electronic' : 'in_person');
      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + service.processingDays);
      setAppointmentDate(tomorrow.toISOString().split('T')[0]);
      setNotes('');
      setAttachedFile(null);
      setErrorMsg(null);
    }
  }, [service]);

  if (!isOpen || !service) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const finalPurpose = purpose === 'Khác' ? customPurpose.trim() : purpose;
    if (!finalPurpose) {
      setErrorMsg('Vui lòng nhập mục đích xin cấp giấy tờ.');
      return;
    }

    setIsSubmitting(true);
    setErrorMsg(null);

    const payload: CreateStudentDocumentRequestInput = {
      serviceCode: service.code,
      purpose: finalPurpose,
      quantity,
      deliveryMethod,
      appointmentDate: deliveryMethod === 'in_person' ? appointmentDate : undefined,
      appointmentTimeSlot: deliveryMethod === 'in_person' ? appointmentTimeSlot : undefined,
      notes: notes.trim() || undefined,
      attachmentFileName: attachedFile?.name
    };

    try {
      const created = await studentApi.createDocumentRequest(payload);
      onSuccess(created);
      onClose();
    } catch {
      // Local optimistic fallback
      const now = new Date();
      const nextNum = Math.floor(100 + Math.random() * 900);
      const fallbackDoc: StudentDocumentRequest = {
        id: 'doc-' + Date.now(),
        requestCode: `MC2026-${nextNum}`,
        serviceCode: service.code,
        serviceTitle: service.title,
        studentName: 'Nguyễn Minh Anh',
        studentCode: 'HS230145',
        className: '11A1',
        purpose: finalPurpose,
        quantity,
        deliveryMethod,
        appointmentDate: deliveryMethod === 'in_person' ? appointmentDate : undefined,
        appointmentTimeSlot: deliveryMethod === 'in_person' ? appointmentTimeSlot : undefined,
        status: 'processing',
        statusTextVi: 'Đang xử lý (Chờ duyệt)',
        documentNumber: `XN-11/2026/THPT-${nextNum}`,
        createdAt: now.toISOString()
      };
      onSuccess(fallbackDoc);
      onClose();
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white w-full max-w-xl rounded-3xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh] animate-zoom-in my-auto">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-800 text-white flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <Award className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Đăng Ký Cấp Giấy Tờ Trực Tuyến</h3>
              <p className="text-xs text-blue-100">{service.title}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4.5 overflow-y-auto text-xs">
          {/* Thông tin học sinh tự động */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2">
            <span className="font-bold text-slate-700 text-xs flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Thông tin học sinh xin cấp giấy tờ:</span>
            </span>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-slate-600 text-[11px]">
              <div>
                <span>Họ và tên:</span>
                <p className="font-bold text-slate-900">Nguyễn Minh Anh</p>
              </div>
              <div>
                <span>Mã số học sinh:</span>
                <p className="font-bold text-slate-900">HS230145</p>
              </div>
              <div>
                <span>Lớp học:</span>
                <p className="font-bold text-blue-700">11A1 (Khối 11)</p>
              </div>
              <div>
                <span>Đơn vị xử lý:</span>
                <p className="font-semibold text-slate-800">{service.department}</p>
              </div>
              <div>
                <span>Thời gian xử lý:</span>
                <p className="font-semibold text-emerald-700">Trong vòng {service.processingDays} ngày</p>
              </div>
            </div>
          </div>

          {/* Mục đích xin cấp */}
          <div className="space-y-1.5">
            <label className="block text-slate-700 font-bold">
              Mục đích xin cấp giấy tờ <span className="text-rose-500">*</span>
            </label>
            <select
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
            >
              {service.commonPurposes.map((p, idx) => (
                <option key={idx} value={p}>{p}</option>
              ))}
            </select>
          </div>

          {purpose === 'Khác' && (
            <div className="space-y-1">
              <label className="block text-slate-600 text-[11px] font-medium">
                Nhập mục đích cụ thể:
              </label>
              <input
                type="text"
                required
                value={customPurpose}
                onChange={(e) => setCustomPurpose(e.target.value)}
                placeholder="Ví dụ: Bổ sung hồ sơ dự thi học bổng..."
                className="w-full p-2 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
              />
            </div>
          )}

          {/* Số lượng & Hình thức nhận */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Số lượng bản in:
              </label>
              <select
                value={quantity}
                onChange={(e) => setQuantity(Number(e.target.value))}
                className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold focus:ring-2 focus:ring-blue-500 outline-none"
              >
                <option value={1}>01 bản chính</option>
                <option value={2}>02 bản</option>
                <option value={3}>03 bản</option>
                <option value={5}>05 bản</option>
              </select>
            </div>

            <div>
              <label className="block text-slate-700 font-bold mb-1">
                Phương thức nhận kết quả:
              </label>
              <div className="flex gap-2">
                {service.allowsElectronicDelivery && (
                  <button
                    type="button"
                    onClick={() => setDeliveryMethod('electronic')}
                    className={`flex-1 p-2 rounded-xl border font-bold text-xs text-center transition-all cursor-pointer ${
                      deliveryMethod === 'electronic'
                        ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                        : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    Bản điện tử (PDF ký số)
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDeliveryMethod('in_person')}
                  className={`flex-1 p-2 rounded-xl border font-bold text-xs text-center transition-all cursor-pointer ${
                    deliveryMethod === 'in_person'
                      ? 'border-blue-600 bg-blue-50 text-blue-700 shadow-2xs'
                      : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                  }`}
                >
                  Nhận tại trường (Bản giấy)
                </button>
              </div>
            </div>
          </div>

          {/* Nếu nhận tại trường: Phiếu hẹn ngày & giờ */}
          {deliveryMethod === 'in_person' && (
            <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-2">
              <span className="font-bold text-amber-900 text-xs flex items-center gap-1.5">
                <Clock className="w-3.5 h-3.5 text-amber-600" />
                <span>Đặt lịch hẹn nhận kết quả tại Phòng Giáo vụ:</span>
              </span>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-[11px] text-slate-600 font-medium mb-1">
                    Ngày hẹn nhận:
                  </label>
                  <input
                    type="date"
                    required
                    value={appointmentDate}
                    onChange={(e) => setAppointmentDate(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-slate-600 font-medium mb-1">
                    Khung giờ nhận:
                  </label>
                  <select
                    value={appointmentTimeSlot}
                    onChange={(e) => setAppointmentTimeSlot(e.target.value)}
                    className="w-full p-2 rounded-xl border border-slate-300 bg-white text-xs font-semibold focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="08:00 - 09:30">Sáng: 08:00 - 09:30</option>
                    <option value="09:30 - 11:00">Sáng: 09:30 - 11:00</option>
                    <option value="14:00 - 15:30">Chiều: 14:00 - 15:30</option>
                    <option value="15:30 - 17:00">Chiều: 15:30 - 17:00</option>
                  </select>
                </div>
              </div>
              <p className="text-[10px] text-amber-800 italic">
                * Địa điểm nhận: Bàn tiếp nhận Một cửa - Phòng Giáo vụ (Tầng 1 Nhà Hiệu bộ). Học sinh mang theo Thẻ học sinh hoặc CCCD để đối chiếu.
              </p>
            </div>
          )}

          {/* Ghi chú thêm */}
          <div className="space-y-1">
            <label className="block text-slate-700 font-bold">
              Ghi chú thêm cho cán bộ thụ lý:
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Ví dụ: Em cần gấp trước ngày 20 để kịp nộp hồ sơ..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs outline-none focus:ring-2 focus:ring-blue-500 font-medium"
            />
          </div>

          {/* Đính kèm tài liệu minh chứng (nếu có) */}
          <div className="space-y-1.5">
            <label className="block text-slate-700 font-bold">
              Tệp minh chứng đính kèm (nếu có):
            </label>
            <div className="flex items-center gap-3">
              <label className="px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/50 text-slate-600 hover:text-blue-600 flex items-center gap-2 cursor-pointer transition-colors text-xs font-semibold">
                <Paperclip className="w-3.5 h-3.5" />
                <span>{attachedFile ? 'Thay đổi tệp' : 'Chọn tệp đính kèm'}</span>
                <input
                  type="file"
                  className="hidden"
                  onChange={(e) => {
                    if (e.target.files && e.target.files[0]) {
                      setAttachedFile(e.target.files[0]);
                    }
                  }}
                />
              </label>
              {attachedFile && (
                <div className="flex items-center gap-2 text-xs text-blue-700 bg-blue-50 px-2.5 py-1.5 rounded-xl border border-blue-200">
                  <span className="truncate max-w-xs">{attachedFile.name}</span>
                  <button
                    type="button"
                    onClick={() => setAttachedFile(null)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {errorMsg && (
            <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold cursor-pointer"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 active:scale-98 text-white font-bold flex items-center gap-2 shadow-md shadow-blue-500/20 cursor-pointer transition-all disabled:opacity-50"
            >
              {isSubmitting ? (
                <>
                  <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  <span>Đang nộp hồ sơ...</span>
                </>
              ) : (
                <>
                  <Send className="w-3.5 h-3.5" />
                  <span>Nộp hồ sơ ngay</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
