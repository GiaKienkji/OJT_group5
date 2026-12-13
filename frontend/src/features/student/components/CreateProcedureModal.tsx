import React, { useState } from 'react';
import {
  X,
  Send,
  CalendarOff,
  CalendarCheck,
  BarChart2,
  Wallet,
  Paperclip,
  AlertCircle,
  CheckCircle2
} from 'lucide-react';
import { studentApi } from '../services/studentApi';

export type CreatableProcedureType = 'leave' | 'exam' | 'grade' | 'fee';

interface CreateProcedureModalProps {
  isOpen: boolean;
  initialType?: CreatableProcedureType;
  onClose: () => void;
  onCreated: () => void;
}

const PROCEDURE_TYPES: {
  id: CreatableProcedureType;
  label: string;
  shortDesc: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  {
    id: 'leave',
    label: 'Xin nghỉ học',
    shortDesc: 'Nghỉ 1 buổi hoặc cả ngày có phép',
    icon: CalendarOff
  },
  {
    id: 'exam',
    label: 'Xin hoãn thi',
    shortDesc: 'Hoãn kiểm tra định kỳ / cuối kỳ',
    icon: CalendarCheck
  },
  {
    id: 'grade',
    label: 'Phúc khảo điểm',
    shortDesc: 'Đề nghị rà soát lại điểm thành phần/thi',
    icon: BarChart2
  },
  {
    id: 'fee',
    label: 'Miễn giảm học phí',
    shortDesc: 'Hồ sơ chính sách & hoàn cảnh khó khăn',
    icon: Wallet
  }
];

const FEE_POLICIES = [
  { code: 'poor_household', name: 'Hộ nghèo theo chuẩn quy định', discount: 100 },
  { code: 'near_poor', name: 'Hộ cận nghèo', discount: 50 },
  { code: 'policy_family', name: 'Con thương binh, liệt sĩ, người có công', discount: 100 },
  { code: 'hardship', name: 'Hoàn cảnh gia đình khó khăn đột xuất', discount: 30 }
];

export const CreateProcedureModal: React.FC<CreateProcedureModalProps> = ({
  isOpen,
  initialType = 'leave',
  onClose,
  onCreated
}) => {
  const [procType, setProcType] = useState<CreatableProcedureType>(initialType);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Common attachment
  const [attachmentFile, setAttachmentFile] = useState<File | null>(null);
  const [attachmentFileName, setAttachmentFileName] = useState<string>('');

  // Leave state
  const [leaveDate, setLeaveDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [leavePeriod, setLeavePeriod] = useState<string>('Cả ngày (Tiết 1 - 5)');
  const [leaveSubject, setLeaveSubject] = useState<string>('');
  const [leaveCategory, setLeaveCategory] = useState<'medical' | 'family' | 'official' | 'other'>('medical');
  const [leaveParentPhone, setLeaveParentPhone] = useState<string>('');
  const [leaveReason, setLeaveReason] = useState<string>('');

  // Exam postponement state
  const [examTitle, setExamTitle] = useState<string>('Kiểm tra giữa kỳ I');
  const [examSubjectCode, setExamSubjectCode] = useState<string>('TOAN11');
  const [examSubjectName, setExamSubjectName] = useState<string>('Toán học');
  const [examDate, setExamDate] = useState<string>(() => new Date().toISOString().split('T')[0]);
  const [examCategory, setExamCategory] = useState<'medical' | 'family' | 'accident' | 'other'>('medical');
  const [examParentPhone, setExamParentPhone] = useState<string>('');
  const [examReason, setExamReason] = useState<string>('');

  // Grade dispute state
  const [gradeSubjectCode, setGradeSubjectCode] = useState<string>('VAN11');
  const [gradeSubjectName, setGradeSubjectName] = useState<string>('Ngữ văn');
  const [gradeYear, setGradeYear] = useState<string>('2026-2027');
  const [gradeSemester, setGradeSemester] = useState<string>('Học kỳ I');
  const [gradeComponent, setGradeComponent] = useState<string>('Kiểm tra giữa kỳ');
  const [gradeCurrentScore, setGradeCurrentScore] = useState<string>('');
  const [gradeExpectedScore, setGradeExpectedScore] = useState<string>('');
  const [gradeReason, setGradeReason] = useState<string>('');

  // Fee exemption state
  const [feePolicyCode, setFeePolicyCode] = useState<string>(FEE_POLICIES[0].code);
  const [feeYear, setFeeYear] = useState<string>('2026-2027');
  const [feeSemester, setFeeSemester] = useState<string>('Học kỳ I');
  const [feeReason, setFeeReason] = useState<string>('');

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachmentFile(file);
      setAttachmentFileName(file.name);
    }
  };

  // Phase 4: Business rule & deadline checks
  const getBusinessRuleWarning = (): string | null => {
    const todayStr = new Date().toISOString().split('T')[0];
    if (procType === 'leave' && leaveDate && leaveDate < todayStr) {
      return 'Lưu ý: Bạn đang chọn ngày nghỉ trong quá khứ. Đơn xin nghỉ bổ sung cần đính kèm minh chứng hoặc xác nhận của phụ huynh.';
    }
    if (procType === 'exam' && examDate) {
      if (examDate < todayStr) {
        return 'Cảnh báo: Ngày thi gốc đã qua. Theo quy chế, đơn xin hoãn thi nộp sau giờ thi cần có giấy xác nhận nhập viện/sự cố bất khả kháng.';
      }
      if (examDate === todayStr) {
        return 'Lưu ý: Kỳ thi diễn ra trong hôm nay (dưới 24h). Vui lòng liên hệ thêm GVCN hoặc Phòng Giáo vụ sau khi gửi đơn.';
      }
    }
    if (procType === 'grade') {
      return 'Quy định phúc khảo: Học sinh nộp đơn trong vòng 07 ngày kể từ ngày công bố điểm chính thức.';
    }
    return null;
  };

  const businessRuleWarning = getBusinessRuleWarning();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (procType === 'grade') {
      const scoreNum = Number(gradeCurrentScore);
      if (Number.isNaN(scoreNum) || scoreNum < 0 || scoreNum > 10) {
        setErrorMsg('Điểm hiện tại phải là số hợp lệ trong khoảng từ 0 đến 10.');
        return;
      }
    }

    setIsSubmitting(true);

    try {
      let uploadedFileName = attachmentFileName || undefined;
      let uploadedUrl: string | undefined;
      if (attachmentFile) {
        const uploadCategory =
          procType === 'exam'
            ? 'postponements'
            : procType === 'grade'
            ? 'grade-disputes'
            : procType === 'fee'
            ? 'exemptions'
            : 'general';
        const uploaded = await studentApi.uploadFile(attachmentFile, uploadCategory);
        uploadedFileName = uploaded.fileName || attachmentFile.name;
        uploadedUrl = uploaded.url;
      }

      if (procType === 'leave') {
        if (!leaveReason.trim()) throw new Error('Vui lòng nhập lý do xin nghỉ học.');
        await studentApi.createLeaveRequest({
          date: leaveDate,
          periodRange: leavePeriod.trim() || undefined,
          subjectName: leaveSubject.trim() || undefined,
          reasonCategory: leaveCategory,
          parentPhone: leaveParentPhone.trim() || undefined,
          reason: leaveReason.trim(),
          note: uploadedFileName ? `Đính kèm: ${uploadedFileName}${uploadedUrl ? ` (${uploadedUrl})` : ''}` : undefined
        });
      } else if (procType === 'exam') {
        if (!examReason.trim() || !examSubjectName.trim()) {
          throw new Error('Vui lòng nhập đầy đủ môn thi và lý do xin hoãn.');
        }
        await studentApi.createExamPostponement({
          examTitle: examTitle.trim(),
          subjectCode: examSubjectCode.trim() || 'MON',
          subjectName: examSubjectName.trim(),
          originalExamDate: examDate,
          reasonCategory: examCategory,
          parentPhone: examParentPhone.trim() || undefined,
          reason: examReason.trim(),
          attachmentFileName: uploadedFileName
        });
      } else if (procType === 'grade') {
        if (!gradeSubjectName.trim() || !gradeCurrentScore.trim() || !gradeReason.trim()) {
          throw new Error('Vui lòng nhập môn học, điểm hiện tại và lý do phúc khảo.');
        }
        await studentApi.createGradeDispute({
          subjectCode: gradeSubjectCode.trim() || 'MON',
          subjectName: gradeSubjectName.trim(),
          academicYear: gradeYear,
          semester: gradeSemester,
          gradeComponent: gradeComponent.trim(),
          currentScore: gradeCurrentScore.trim(),
          expectedScore: gradeExpectedScore.trim() || undefined,
          reason: gradeReason.trim(),
          attachmentFileName: uploadedFileName
        });
      } else if (procType === 'fee') {
        if (!feeReason.trim()) throw new Error('Vui lòng nhập lý do / hoàn cảnh đề nghị miễn giảm.');
        const policy = FEE_POLICIES.find((p) => p.code === feePolicyCode) || FEE_POLICIES[0];
        await studentApi.createFeeExemption({
          academicYear: feeYear,
          semester: feeSemester,
          policyType: policy.code,
          policyTypeName: policy.name,
          discountPercentage: policy.discount,
          reason: feeReason.trim(),
          attachmentFileName: uploadedFileName
        });
      }

      onCreated();
      onClose();
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể gửi đơn lúc này. Vui lòng thử lại.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
      <div className="bg-white w-full max-w-2xl rounded-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/70 to-white">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
              <Send className="w-4 h-4" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm sm:text-base">Tạo đơn &amp; Thủ tục mới</h3>
              <p className="text-[11px] text-slate-500">Chọn loại đơn và điền thông tin trực tiếp tại cổng Một cửa</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {/* Type Selector */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {PROCEDURE_TYPES.map((t) => {
              const Icon = t.icon;
              const active = procType === t.id;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => {
                    setProcType(t.id);
                    setErrorMsg(null);
                  }}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    active
                      ? 'border-blue-600 bg-blue-50/80 ring-2 ring-blue-500/15'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <Icon className={`w-4 h-4 mb-1.5 ${active ? 'text-blue-600' : 'text-slate-500'}`} />
                  <div className={`text-xs font-bold ${active ? 'text-blue-900' : 'text-slate-800'}`}>
                    {t.label}
                  </div>
                  <div className="text-[10px] text-slate-500 mt-0.5 line-clamp-2">{t.shortDesc}</div>
                </button>
              );
            })}
          </div>

          {businessRuleWarning && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />
              <span>{businessRuleWarning}</span>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {/* Dynamic Fields */}
          {procType === 'leave' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày xin nghỉ *</label>
                  <input
                    type="date"
                    value={leaveDate}
                    onChange={(e) => setLeaveDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Buổi / Tiết học</label>
                  <input
                    type="text"
                    value={leavePeriod}
                    onChange={(e) => setLeavePeriod(e.target.value)}
                    placeholder="VD: Cả ngày, hoặc Tiết 1-2"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nhóm lý do</label>
                  <select
                    value={leaveCategory}
                    onChange={(e) => setLeaveCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="medical">Ốm đau / Khám bệnh</option>
                    <option value="family">Việc gia đình</option>
                    <option value="official">Công tác trường / Đội</option>
                    <option value="other">Lý do khác</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Môn học (nếu nghỉ tiết)</label>
                  <input
                    type="text"
                    value={leaveSubject}
                    onChange={(e) => setLeaveSubject(e.target.value)}
                    placeholder="Không bắt buộc"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">SĐT Phụ huynh xác nhận</label>
                  <input
                    type="tel"
                    value={leaveParentPhone}
                    onChange={(e) => setLeaveParentPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do chi tiết *</label>
                <textarea
                  rows={3}
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  required
                  placeholder="Trình bày rõ lý do xin nghỉ phép..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {procType === 'exam' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Kỳ kiểm tra / Kỳ thi *</label>
                  <input
                    type="text"
                    value={examTitle}
                    onChange={(e) => setExamTitle(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Ngày thi gốc *</label>
                  <input
                    type="date"
                    value={examDate}
                    onChange={(e) => setExamDate(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã môn</label>
                  <input
                    type="text"
                    value={examSubjectCode}
                    onChange={(e) => setExamSubjectCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tên môn thi *</label>
                  <input
                    type="text"
                    value={examSubjectName}
                    onChange={(e) => setExamSubjectName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Nhóm lý do</label>
                  <select
                    value={examCategory}
                    onChange={(e) => setExamCategory(e.target.value as any)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="medical">Bệnh lý / Nhập viện</option>
                    <option value="family">Tang sự / Việc gia đình</option>
                    <option value="accident">Tai nạn / Sự cố</option>
                    <option value="other">Lý do bất khả kháng khác</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">SĐT Phụ huynh liên hệ</label>
                <input
                  type="tel"
                  value={examParentPhone}
                  onChange={(e) => setExamParentPhone(e.target.value)}
                  placeholder="09xx xxx xxx"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do xin hoãn thi *</label>
                <textarea
                  rows={3}
                  value={examReason}
                  onChange={(e) => setExamReason(e.target.value)}
                  required
                  placeholder="Nêu rõ lý do và đề xuất thi bù..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {procType === 'grade' && (
            <div className="space-y-3.5">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Mã môn</label>
                  <input
                    type="text"
                    value={gradeSubjectCode}
                    onChange={(e) => setGradeSubjectCode(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Tên môn học *</label>
                  <input
                    type="text"
                    value={gradeSubjectName}
                    onChange={(e) => setGradeSubjectName(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Đầu điểm *</label>
                  <input
                    type="text"
                    value={gradeComponent}
                    onChange={(e) => setGradeComponent(e.target.value)}
                    required
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Năm học</label>
                  <input
                    type="text"
                    value={gradeYear}
                    onChange={(e) => setGradeYear(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Học kỳ</label>
                  <input
                    type="text"
                    value={gradeSemester}
                    onChange={(e) => setGradeSemester(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm hiện tại *</label>
                  <input
                    type="text"
                    value={gradeCurrentScore}
                    onChange={(e) => setGradeCurrentScore(e.target.value)}
                    required
                    placeholder="VD: 6.5"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Điểm kỳ vọng</label>
                  <input
                    type="text"
                    value={gradeExpectedScore}
                    onChange={(e) => setGradeExpectedScore(e.target.value)}
                    placeholder="VD: 7.5"
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Lý do đề nghị phúc khảo *</label>
                <textarea
                  rows={3}
                  value={gradeReason}
                  onChange={(e) => setGradeReason(e.target.value)}
                  required
                  placeholder="Mô tả câu hỏi hoặc phần bài làm cần kiểm tra lại..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {procType === 'fee' && (
            <div className="space-y-3.5">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Đối tượng chính sách *</label>
                <select
                  value={feePolicyCode}
                  onChange={(e) => setFeePolicyCode(e.target.value)}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white focus:outline-none focus:border-blue-500"
                >
                  {FEE_POLICIES.map((p) => (
                    <option key={p.code} value={p.code}>
                      {p.name} (Đề xuất giảm {p.discount}%)
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Năm học</label>
                  <input
                    type="text"
                    value={feeYear}
                    onChange={(e) => setFeeYear(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Học kỳ</label>
                  <input
                    type="text"
                    value={feeSemester}
                    onChange={(e) => setFeeSemester(e.target.value)}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Trình bày hoàn cảnh / Lý do *</label>
                <textarea
                  rows={3}
                  value={feeReason}
                  onChange={(e) => setFeeReason(e.target.value)}
                  required
                  placeholder="Nêu rõ hoàn cảnh gia đình và giấy tờ xác nhận kèm theo..."
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          )}

          {/* Attachment Picker */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-dashed border-slate-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <Paperclip className="w-4 h-4 text-slate-500 shrink-0" />
              <div className="min-w-0">
                <div className="text-xs font-semibold text-slate-700 truncate">
                  {attachmentFileName ? (
                    <span className="inline-flex items-center gap-1 text-emerald-700">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      Đã chọn: {attachmentFileName}
                    </span>
                  ) : (
                    'Đính kèm minh chứng (Giấy khám bệnh, ảnh chụp, PDF...)'
                  )}
                </div>
                <div className="text-[11px] text-slate-400">Không bắt buộc, tối đa 5MB</div>
              </div>
            </div>
            <label className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0">
              <span>Chọn tệp</span>
              <input
                type="file"
                accept="image/*,.pdf,.doc,.docx"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>
          </div>

          {/* Footer Actions */}
          <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold shadow-sm cursor-pointer"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Đang gửi hồ sơ...' : 'Gửi đơn ngay'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
