import React, { useState } from 'react';
import { X, AlertCircle, Send, CheckCircle2, Upload, FileText } from 'lucide-react';
import { SubjectGrade, CreateGradeDisputePayload, StudentGradeDispute } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface GradeDisputeModalProps {
  isOpen: boolean;
  onClose: () => void;
  subjects: SubjectGrade[];
  selectedSubject?: SubjectGrade | null;
  academicYear: string;
  semester: string;
  onSuccess: (newDispute: StudentGradeDispute) => void;
}

export const GradeDisputeModal: React.FC<GradeDisputeModalProps> = ({
  isOpen,
  onClose,
  subjects,
  selectedSubject,
  academicYear,
  semester,
  onSuccess
}) => {
  const [subjectCode, setSubjectCode] = useState<string>(selectedSubject?.subjectCode || subjects[0]?.subjectCode || 'TOAN');
  const [gradeComponent, setGradeComponent] = useState<string>('Cuối kỳ');
  const [currentScore, setCurrentScore] = useState<string>(selectedSubject?.ddgCk || '8.5');
  const [expectedScore, setExpectedScore] = useState<string>('9.0');
  const [reason, setReason] = useState<string>('');
  const [attachmentName, setAttachmentName] = useState<string>('');
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMsg, setErrorMsg] = useState<string>('');
  const [isSuccess, setIsSuccess] = useState<boolean>(false);

  // Sync when selectedSubject changes
  React.useEffect(() => {
    if (selectedSubject) {
      setSubjectCode(selectedSubject.subjectCode);
      setCurrentScore(selectedSubject.ddgCk || selectedSubject.ddgGk || '8.0');
    }
  }, [selectedSubject]);

  if (!isOpen) return null;

  const currentSubjectObj = subjects.find(s => s.subjectCode === subjectCode) || subjects[0];

  const handleComponentChange = (comp: string) => {
    setGradeComponent(comp);
    if (!currentSubjectObj) return;
    if (comp === 'Giữa kỳ') setCurrentScore(currentSubjectObj.ddgGk || '8.0');
    else if (comp === 'Cuối kỳ') setCurrentScore(currentSubjectObj.ddgCk || '8.5');
    else if (comp === 'TX1') setCurrentScore(currentSubjectObj.ddgTx1 || '8.0');
    else if (comp === 'TX2') setCurrentScore(currentSubjectObj.ddgTx2 || '8.5');
    else if (comp === 'TX3') setCurrentScore(currentSubjectObj.ddgTx3 || '8.5');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setAttachmentFile(e.target.files[0]);
      setAttachmentName(e.target.files[0].name);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reason.trim()) {
      setErrorMsg('Vui lòng nêu rõ lý do hoặc nội dung cần phúc khảo.');
      return;
    }

    try {
      setIsSubmitting(true);
      setErrorMsg('');

      let uploadedName = attachmentName || undefined;
      if (attachmentFile) {
        const uploaded = await studentApi.uploadFile(attachmentFile, 'grade-disputes');
        uploadedName = uploaded.fileName;
      }

      const payload: CreateGradeDisputePayload = {
        subjectCode: currentSubjectObj.subjectCode,
        subjectName: currentSubjectObj.subjectName,
        academicYear,
        semester,
        gradeComponent,
        currentScore: currentScore || '0',
        expectedScore: expectedScore || undefined,
        reason: reason.trim(),
        attachmentFileName: uploadedName
      };

      const created = await studentApi.createGradeDispute(payload);
      setIsSuccess(true);
      setTimeout(() => {
        setIsSuccess(false);
        onSuccess(created);
        onClose();
      }, 1200);
    } catch (err: any) {
      setErrorMsg(err.message || 'Không thể gửi đơn phúc khảo. Vui lòng thử lại sau.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-lg w-full overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-blue-600 to-indigo-600 px-6 py-4.5 text-white flex items-center justify-between">
          <div>
            <h3 className="font-black text-lg tracking-tight">Đơn Phúc Khảo / Thắc Mắc Điểm</h3>
            <p className="text-xs text-blue-100 font-medium mt-0.5">
              Gửi tới Giáo viên bộ môn & Tổ chuyên môn xét duyệt lại bài thi
            </p>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Modal Body */}
        {isSuccess ? (
          <div className="p-8 text-center space-y-3">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 mx-auto flex items-center justify-center">
              <CheckCircle2 className="w-9 h-9" />
            </div>
            <h4 className="text-xl font-black text-slate-900">Gửi Đơn Phúc Khảo Thành Công!</h4>
            <p className="text-sm text-slate-600 max-w-xs mx-auto">
              Đơn của bạn đã được chuyển tới Giáo viên bộ môn. Bạn có thể theo dõi tiến độ xét duyệt bất cứ lúc nào.
            </p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
            {errorMsg && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-700 flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0 text-rose-500" />
                <span>{errorMsg}</span>
              </div>
            )}

            {/* Subject & Component Selection */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Môn học <span className="text-rose-500">*</span>
                </label>
                <select
                  value={subjectCode}
                  onChange={(e) => {
                    setSubjectCode(e.target.value);
                    const sub = subjects.find(s => s.subjectCode === e.target.value);
                    if (sub) setCurrentScore(sub.ddgCk || sub.ddgGk || '8.0');
                  }}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  {subjects.map(s => (
                    <option key={s.subjectCode} value={s.subjectCode}>
                      {s.subjectName} ({s.subjectCode})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Bài kiểm tra <span className="text-rose-500">*</span>
                </label>
                <select
                  value={gradeComponent}
                  onChange={(e) => handleComponentChange(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-semibold text-slate-800 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                >
                  <option value="Cuối kỳ">Kiểm tra Cuối kỳ (Hệ số 3)</option>
                  <option value="Giữa kỳ">Kiểm tra Giữa kỳ (Hệ số 2)</option>
                  <option value="TX1">Thường xuyên 1 (Hệ số 1)</option>
                  <option value="TX2">Thường xuyên 2 (Hệ số 1)</option>
                  <option value="TX3">Thường xuyên 3 (Hệ số 1)</option>
                </select>
              </div>
            </div>

            {/* Current score & Expected score */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Điểm đã ghi nhận
                </label>
                <input
                  type="text"
                  value={currentScore}
                  onChange={(e) => setCurrentScore(e.target.value)}
                  className="w-full bg-slate-100 border border-slate-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-slate-700 text-center font-mono"
                  placeholder="8,0"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Điểm kỳ vọng (nếu có)
                </label>
                <input
                  type="text"
                  value={expectedScore}
                  onChange={(e) => setExpectedScore(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 text-xs sm:text-sm font-bold text-blue-700 text-center font-mono focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
                  placeholder="8,5 hoặc 9,0"
                />
              </div>
            </div>

            {/* Reason */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Lý do xin phúc khảo chi tiết <span className="text-rose-500">*</span>
              </label>
              <textarea
                rows={3}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Ví dụ: Em đã kiểm tra lại đáp án câu 4b hình học, bài làm của em có lập luận đầy đủ theo công thức nhưng chưa thấy được tính điểm thành phần phần này..."
                className="w-full bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs sm:text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500/20"
              />
            </div>

            {/* Attachments */}
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Đính kèm ảnh bài làm hoặc giấy nháp (tùy chọn)
              </label>
              <label className="flex items-center justify-center gap-2 p-3 border-2 border-dashed border-slate-200 rounded-xl bg-slate-50/60 hover:bg-slate-50 hover:border-blue-400 cursor-pointer transition-colors">
                <Upload className="w-4 h-4 text-slate-400" />
                <span className="text-xs font-semibold text-slate-600">
                  {attachmentName ? attachmentName : 'Tải lên ảnh chụp bài thi (JPG, PNG, PDF)'}
                </span>
                <input
                  type="file"
                  accept="image/*,application/pdf"
                  onChange={handleFileChange}
                  className="hidden"
                />
              </label>
              {attachmentName && (
                <div className="mt-1.5 flex items-center gap-1.5 text-xs text-blue-600 font-medium">
                  <FileText className="w-3.5 h-3.5" />
                  <span>Đã chọn: {attachmentName}</span>
                </div>
              )}
            </div>

            {/* Footer buttons */}
            <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl border border-slate-200 text-xs sm:text-sm font-bold text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-md shadow-blue-500/20 flex items-center gap-2 transition-all cursor-pointer disabled:opacity-50"
              >
                <Send className="w-4 h-4" />
                {isSubmitting ? 'Đang gửi...' : 'Nộp Đơn Phúc Khảo'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
