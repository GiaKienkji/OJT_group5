import React, { useState } from 'react';
import { X, AlertCircle, Send, CheckCircle2, Upload, FileText, Calendar } from 'lucide-react';
import { ExamItem, CreateExamPostponementPayload, StudentExamPostponement } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface ExamPostponementModalProps {
  isOpen: boolean;
  onClose: () => void;
  exams: ExamItem[];
  selectedExam?: ExamItem | null;
  existingPostponements?: StudentExamPostponement[];
  onSuccess: (newPostponement: StudentExamPostponement) => void;
}

export const ExamPostponementModal: React.FC<ExamPostponementModalProps> = ({
  isOpen,
  onClose,
  exams,
  selectedExam,
  existingPostponements = [],
  onSuccess
}) => {
  const [subjectCode, setSubjectCode] = useState<string>(selectedExam?.subjectCode || exams[0]?.subjectCode || 'TOAN11');
  const [reasonCategory, setReasonCategory] = useState<'medical' | 'family' | 'accident' | 'other'>('medical');
  const [reason, setReason] = useState<string>('');
  const [parentPhone, setParentPhone] = useState<string>('');
  const [attachmentFileName, setAttachmentFileName] = useState<string>('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  React.useEffect(() => {
    if (selectedExam) {
      setSubjectCode(selectedExam.subjectCode || 'TOAN11');
    }
  }, [selectedExam]);

  if (!isOpen) return null;

  const currentExamObj = exams.find(e => e.subjectCode === subjectCode) || exams[0];

  const getActivePostponementForExam = (exam?: ExamItem) => {
    if (!exam) return undefined;
    return existingPostponements.find(
      p =>
        (p.status === 'pending' || p.status === 'approved') &&
        ((p.subjectCode && exam.subjectCode && p.subjectCode.toLowerCase() === exam.subjectCode.toLowerCase()) ||
          p.subjectName.trim().toLowerCase() === exam.subjectName.trim().toLowerCase())
    );
  };

  const activePostponement = getActivePostponementForExam(currentExamObj);
  const isAlreadyPastExam = Boolean(
    currentExamObj?.endsAt && Number.isFinite(new Date(currentExamObj.endsAt).getTime()) && Date.now() >= new Date(currentExamObj.endsAt).getTime()
  );

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachmentFile(e.target.files[0]);
      setAttachmentFileName(e.target.files[0].name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activePostponement) {
      setErrorMsg(`Bạn đã có đơn xin hoãn thi (${activePostponement.status === 'approved' ? 'đã duyệt' : 'đang chờ duyệt'}) cho môn ${currentExamObj?.subjectName}.`);
      return;
    }
    if (!reason.trim()) {
      setErrorMsg('Vui lòng nhập rõ lý do xin hoãn thi hoặc đăng ký thi bù.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      let uploadedUrl: string | undefined;
      let uploadedName = attachmentFileName || undefined;
      if (attachmentFile) {
        const uploaded = await studentApi.uploadFile(attachmentFile, 'postponements');
        uploadedUrl = uploaded.url;
        uploadedName = uploaded.fileName;
      }

      const payload: CreateExamPostponementPayload = {
        subjectCode: currentExamObj.subjectCode || subjectCode,
        subjectName: currentExamObj.subjectName,
        examTitle: currentExamObj.examTitle || `Kiểm tra ${currentExamObj.examType} môn ${currentExamObj.subjectName}`,
        originalExamDate: currentExamObj.examDateFormatted || 'Đang cập nhật',
        reasonCategory,
        reason: reason.trim(),
        parentPhone: parentPhone.trim(),
        attachmentFileName: uploadedName,
        attachmentUrl: uploadedUrl
      };

      const result = await studentApi.createExamPostponement(payload);
      setIsSuccess(true);
      setTimeout(() => {
        onSuccess(result);
        setIsSuccess(false);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Gửi đơn thất bại. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-rose-50/50 dark:bg-rose-950/20">
          <div className="flex items-center gap-3">
            <div className="p-2 rounded-xl bg-rose-600 text-white shadow-md shadow-rose-500/20">
              <Calendar className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100">
                Đơn Xin Hoãn Thi / Đăng Ký Thi Bù Đợt 2
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Gửi tới Ban Giám hiệu &amp; Hội đồng coi thi Trường THPT Chuyên “Học Lại”
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {errorMsg && (
            <div className="flex items-center gap-2 p-3 text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl dark:bg-rose-950/30 dark:border-rose-900/40 dark:text-rose-300">
              <AlertCircle className="w-4 h-4 flex-shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          {isSuccess && (
            <div className="flex items-center gap-2 p-3 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl dark:bg-emerald-950/30 dark:border-emerald-900/40 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>Đơn xin hoãn thi đã được gửi thành công đến Hội đồng thi!</span>
            </div>
          )}

          {/* Subject Selector */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Chọn môn thi cần xin hoãn / thi bù <span className="text-rose-500">*</span>
            </label>
            <select
              value={subjectCode}
              onChange={(e) => {
                setSubjectCode(e.target.value);
                setErrorMsg('');
              }}
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800 dark:text-slate-200 font-semibold"
            >
              {exams.map(e => {
                const existing = getActivePostponementForExam(e);
                return (
                  <option key={e.id} value={e.subjectCode} disabled={Boolean(existing)}>
                    {e.subjectName} ({e.examType}) – Ngày thi: {e.examDateFormatted}
                    {existing ? (existing.status === 'approved' ? ' [Đã duyệt thi bù]' : ' [Đang chờ duyệt]') : ''}
                  </option>
                );
              })}
            </select>
            {activePostponement && (
              <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                Môn {currentExamObj?.subjectName} đã có đơn xin hoãn thi. Vui lòng chọn môn khác.
              </p>
            )}
            {!activePostponement && isAlreadyPastExam && (
              <p className="mt-1.5 text-[11px] font-semibold text-amber-700">
                Lưu ý: Ca thi này đã qua giờ kết thúc — đơn xin thi bù bổ sung cần đính kèm minh chứng lý do đột xuất (giấy viện / xác nhận y tế).
              </p>
            )}
          </div>

          {/* Exam Details Card */}
          {currentExamObj && (
            <div className="p-3 rounded-xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/80 dark:border-slate-800 text-xs space-y-1 text-slate-600 dark:text-slate-300">
              <div className="flex justify-between">
                <span>Hình thức &amp; Thời lượng:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{currentExamObj.durationFormatted} ({currentExamObj.examFormat})</span>
              </div>
              <div className="flex justify-between">
                <span>Phòng thi chính thức:</span>
                <span className="font-semibold text-slate-800 dark:text-slate-200">{currentExamObj.roomName} (Bàn {currentExamObj.seatNumber || 12})</span>
              </div>
            </div>
          )}

          {/* Reason Category */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Lý do xin hoãn thi <span className="text-rose-500">*</span>
            </label>
            <div className="grid grid-cols-2 gap-2">
              {[
                { id: 'medical', label: 'Ốm đau / Nhập viện' },
                { id: 'family', label: 'Việc gia đình đặc biệt' },
                { id: 'accident', label: 'Sự cố / Tai nạn trên đường' },
                { id: 'other', label: 'Lý do chính đáng khác' }
              ].map(cat => (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setReasonCategory(cat.id as any)}
                  className={`p-2.5 text-xs rounded-xl border text-left transition-all ${
                    reasonCategory === cat.id
                      ? 'bg-rose-50 border-rose-300 text-rose-700 dark:bg-rose-950/40 dark:border-rose-800 dark:text-rose-300 font-bold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-400 hover:bg-slate-50'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Detailed Reason */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Trình bày chi tiết lý do <span className="text-rose-500">*</span>
            </label>
            <textarea
              rows={3}
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Nhập chi tiết tình trạng sức khỏe, thời gian điều trị hoặc lý do bất khả kháng..."
              className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800 dark:text-slate-200"
            />
          </div>

          {/* Parent Phone */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Số điện thoại Phụ huynh xác nhận <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={parentPhone}
              onChange={(e) => setParentPhone(e.target.value)}
              placeholder="Ví dụ: 0988 123 456"
              className="w-full px-3.5 py-2.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-rose-500/20 text-slate-800 dark:text-slate-200 font-medium"
            />
          </div>

          {/* Attachment Upload */}
          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              Minh chứng đính kèm (Giấy khám bệnh, Giấy ra viện hoặc Đơn phụ huynh)
            </label>
            <div className="relative border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-xl p-3.5 text-center hover:bg-slate-50/50 dark:hover:bg-slate-800/50 transition-colors">
              <input
                type="file"
                accept=".pdf,.png,.jpg,.jpeg"
                onChange={handleFileChange}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              />
              <div className="flex flex-col items-center justify-center gap-1 text-xs text-slate-500 dark:text-slate-400">
                <Upload className="w-5 h-5 text-slate-400" />
                {attachmentFileName ? (
                  <span className="font-semibold text-rose-600 dark:text-rose-400 flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" /> {attachmentFileName}
                  </span>
                ) : (
                  <span>Kéo thả file hoặc <strong>chọn tài liệu</strong> (PDF, JPG, PNG tối đa 10MB)</span>
                )}
              </div>
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors"
            >
              Hủy bỏ
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-sm shadow-rose-500/20 flex items-center gap-1.5 transition-colors disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Đang gửi...' : 'Gửi đơn xin hoãn thi'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
