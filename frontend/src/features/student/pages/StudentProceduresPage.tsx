import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardList,
  FileText,
  Clock,
  CheckCircle2,
  XCircle,
  Search,
  ExternalLink,
  CalendarOff,
  CalendarCheck,
  BarChart2,
  Wallet,
  Award,
  Info,
  ChevronDown,
  RefreshCw,
  ArrowRight,
  Plus,
  BellRing,
  BookOpen
} from 'lucide-react';
import { AdministrativeServicesSection } from '../components/AdministrativeServicesSection';
import { CreateProcedureModal, CreatableProcedureType } from '../components/CreateProcedureModal';
import {
  ProcedureDetailModal,
  UnifiedProcedureItem,
  ProcedureCategory,
  StatusGroup
} from '../components/ProcedureDetailModal';
import { getParentConfirmations } from '../utils/procedureSync';
import { studentApi } from '../services/studentApi';
import {
  StudentDocumentRequest,
  StudentLeaveRequest,
  StudentExamPostponement,
  StudentGradeDispute,
  StudentFeeExemptionRequest
} from '../types/student.types';

interface StudentProceduresPageProps {
  onNavigate?: (route: string) => void;
}

const PROCEDURE_FAQS = [
  {
    q: 'Thời gian xử lý trung bình cho một thủ tục là bao lâu?',
    a: 'Các giấy xác nhận điện tử thường được xử lý trong 1–2 ngày làm việc. Đơn hoãn thi, phúc khảo điểm hoặc miễn giảm học phí sẽ theo lịch duyệt của Hội đồng/Phòng Giáo vụ (2–5 ngày làm việc).'
  },
  {
    q: 'Đơn xin nghỉ học hoặc hoãn thi có cần xác nhận từ phụ huynh không?',
    a: 'Với đơn nghỉ học hoặc hoãn thi, nhà trường khuyến khích cung cấp số điện thoại phụ huynh và đính kèm giấy khám bệnh/minh chứng để GVCN và Phòng Giáo vụ xác minh nhanh hơn.'
  },
  {
    q: 'Tôi có thể theo dõi tất cả đơn từ đã gửi ở các mục khác tại đây không?',
    a: 'Có. Tab "Hồ sơ đã nộp (Tổng hợp)" tự động gom toàn bộ đơn bạn đã gửi từ Thời khóa biểu, Chuyên cần, Kết quả học tập, Lịch kiểm tra và Khoản thu về một chỗ.'
  }
];

const CATEGORY_META: Record<
  ProcedureCategory,
  { label: string; icon: React.ComponentType<{ className?: string }>; badgeClass: string }
> = {
  document: {
    label: 'Giấy tờ hành chính',
    icon: Award,
    badgeClass: 'bg-blue-50 text-blue-700 border-blue-200'
  },
  leave: {
    label: 'Xin nghỉ học',
    icon: CalendarOff,
    badgeClass: 'bg-amber-50 text-amber-700 border-amber-200'
  },
  exam: {
    label: 'Hoãn thi',
    icon: CalendarCheck,
    badgeClass: 'bg-purple-50 text-purple-700 border-purple-200'
  },
  grade: {
    label: 'Phúc khảo điểm',
    icon: BarChart2,
    badgeClass: 'bg-indigo-50 text-indigo-700 border-indigo-200'
  },
  fee: {
    label: 'Miễn giảm học phí',
    icon: Wallet,
    badgeClass: 'bg-emerald-50 text-emerald-700 border-emerald-200'
  }
};

function mapStatusGroup(status: string): StatusGroup {
  const normalized = (status || '').toLowerCase();
  if (normalized === 'approved' || normalized === 'completed' || normalized === 'ready') {
    return 'approved';
  }
  if (normalized === 'rejected' || normalized === 'cancelled') {
    return 'rejected';
  }
  return 'pending';
}

function formatDateVi(isoString: string): string {
  if (!isoString) return '—';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return isoString;
  return date.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric'
  });
}

export const StudentProceduresPage: React.FC<StudentProceduresPageProps> = ({ onNavigate }) => {
  const [activeTab, setActiveTab] = useState<'services' | 'all_requests' | 'guide'>('services');
  const [unifiedItems, setUnifiedItems] = useState<UnifiedProcedureItem[]>([]);
  const [isLoadingRequests, setIsLoadingRequests] = useState<boolean>(true);
  const [categoryFilter, setCategoryFilter] = useState<'all' | ProcedureCategory>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | StatusGroup>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [openFaqIndex, setOpenFaqIndex] = useState<number | null>(null);
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [createInitialType, setCreateInitialType] = useState<CreatableProcedureType>('leave');
  const [selectedProcedure, setSelectedProcedure] = useState<UnifiedProcedureItem | null>(null);

  const loadAllProcedures = async () => {
    setIsLoadingRequests(true);
    try {
      const token = localStorage.getItem('soms_access_token');
      const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
      const [docs, leaves, exams, grades, fees, dbConfirms] = await Promise.all([
        studentApi.getDocumentRequests().catch(() => [] as StudentDocumentRequest[]),
        studentApi.getLeaveRequests().catch(() => [] as StudentLeaveRequest[]),
        studentApi.getExamPostponements().catch(() => [] as StudentExamPostponement[]),
        studentApi.getGradeDisputes().catch(() => [] as StudentGradeDispute[]),
        studentApi.getFeeExemptions().catch(() => [] as StudentFeeExemptionRequest[]),
        fetch(`${apiBase}/procedures/parent-confirmations`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {}
        })
          .then(r => (r.ok ? r.json() : {}))
          .catch(() => ({} as Record<string, { parentName: string; confirmedAt: string }>))
      ]);

      const parentConfirms: Record<string, { parentName?: string; confirmedAt?: string }> = {
        ...getParentConfirmations(),
        ...((dbConfirms as Record<string, { parentName?: string; confirmedAt?: string }>) || {})
      };

      const normalized: UnifiedProcedureItem[] = [
        ...docs.map((d): UnifiedProcedureItem => ({
          id: `doc-${d.id}`,
          rawId: d.id,
          code: d.requestCode || d.serviceCode || 'HC',
          category: 'document',
          categoryLabel: CATEGORY_META.document.label,
          title: d.serviceTitle,
          summary: `${d.purpose} • Số lượng: ${d.quantity} (${d.deliveryMethod === 'electronic' ? 'Nhận bản điện tử' : 'Nhận trực tiếp'})`,
          statusGroup: mapStatusGroup(d.status),
          statusTextVi: d.statusTextVi || 'Đang xử lý',
          createdAt: d.createdAt,
          responseNote: d.rejectionReason || (d.documentNumber ? `Số hiệu văn bản: ${d.documentNumber}` : undefined),
          department: 'Văn phòng Nhà trường',
          requiresParentConfirm: false,
          feeAmountText:
            d.serviceTitle.toLowerCase().includes('thẻ') || d.serviceTitle.toLowerCase().includes('bản sao')
              ? 'Kiểm tra lệ phí tại Khoản thu'
              : undefined,
          sourceRoute: '/student/procedures',
          sourceLabel: 'Dịch vụ một cửa'
        })),
        ...leaves.map((l): UnifiedProcedureItem => {
          const syncKey = `leave-${l.id}`;
          const conf = parentConfirms[syncKey];
          return {
            id: syncKey,
            rawId: l.id,
            code: 'NGHỈ',
            category: 'leave',
            categoryLabel: CATEGORY_META.leave.label,
            title: `Đơn xin nghỉ học (${formatDateVi(l.date)})`,
            summary: `${l.subjectName ? `Môn ${l.subjectName} • ` : ''}${l.periodRange ? `Tiết ${l.periodRange} • ` : ''}${l.reason}`,
            statusGroup: mapStatusGroup(l.status),
            statusTextVi: l.statusTextVi || 'Chờ duyệt',
            createdAt: l.createdAt,
            responseNote: l.note,
            department: 'Giáo viên chủ nhiệm',
            requiresParentConfirm: true,
            parentConfirmed: Boolean(conf) || Boolean(l.parentPhone && l.status !== 'pending'),
            parentConfirmedAt: conf?.confirmedAt,
            sourceRoute: '/student/attendance',
            sourceLabel: 'Trang Chuyên cần'
          };
        }),
        ...exams.map((e): UnifiedProcedureItem => {
          const syncKey = `exam-${e.id}`;
          const conf = parentConfirms[syncKey];
          return {
            id: syncKey,
            rawId: e.id,
            code: e.subjectCode || 'THI',
            category: 'exam',
            categoryLabel: CATEGORY_META.exam.label,
            title: `Xin hoãn thi: ${e.subjectName} (${e.examTitle})`,
            summary: `Ngày thi gốc: ${formatDateVi(e.originalExamDate)} • Lý do: ${e.reason}`,
            statusGroup: mapStatusGroup(e.status),
            statusTextVi: e.statusTextVi || 'Chờ duyệt',
            createdAt: e.createdAt,
            attachmentFileName: e.attachmentFileName,
            responseNote: e.makeupExamDate
              ? `Lịch thi bù: ${formatDateVi(e.makeupExamDate)}${e.makeupRoomName ? ` tại ${e.makeupRoomName}` : ''}`
              : e.reviewerNote,
            department: 'Phòng Giáo vụ',
            requiresParentConfirm: true,
            parentConfirmed: Boolean(conf) || e.status !== 'pending',
            parentConfirmedAt: conf?.confirmedAt,
            sourceRoute: '/student/exams',
            sourceLabel: 'Trang Lịch kiểm tra'
          };
        }),
        ...grades.map((g): UnifiedProcedureItem => ({
          id: `grade-${g.id}`,
          rawId: g.id,
          code: g.subjectCode || 'ĐIỂM',
          category: 'grade',
          categoryLabel: CATEGORY_META.grade.label,
          title: `Phúc khảo điểm: ${g.subjectName} (${g.gradeComponent})`,
          summary: `Điểm hiện tại: ${g.currentScore}${g.expectedScore ? ` → Kỳ vọng: ${g.expectedScore}` : ''} • ${g.reason}`,
          statusGroup: mapStatusGroup(g.status),
          statusTextVi: g.statusTextVi || 'Đang xem xét',
          createdAt: g.createdAt,
          attachmentFileName: g.attachmentFileName,
          responseNote: g.newScore ? `Điểm sau phúc khảo: ${g.newScore}` : g.resolutionNote,
          department: 'Phòng Giáo vụ & Tổ chuyên môn',
          requiresParentConfirm: false,
          sourceRoute: '/student/grades',
          sourceLabel: 'Trang Kết quả học tập'
        })),
        ...fees.map((f): UnifiedProcedureItem => {
          const syncKey = `fee-${f.id}`;
          const conf = parentConfirms[syncKey];
          return {
            id: syncKey,
            rawId: f.id,
            code: f.categoryCode || 'HP',
            category: 'fee',
            categoryLabel: CATEGORY_META.fee.label,
            title: `Miễn giảm học phí: ${f.policyTypeName} (${f.discountPercentage}%)`,
            summary: `${f.academicYear} - ${f.semester} • ${f.reason}`,
            statusGroup: mapStatusGroup(f.status),
            statusTextVi: f.statusTextVi || 'Chờ duyệt',
            createdAt: f.createdAt,
            attachmentFileName: f.attachmentFileName,
            responseNote: f.reviewNotes || (f.approvedDiscountAmount > 0 ? `Mức giảm duyệt: ${f.approvedDiscountAmountFormatted}` : undefined),
            department: 'Phòng Kế toán',
            requiresParentConfirm: true,
            parentConfirmed: Boolean(conf) || f.status !== 'pending',
            parentConfirmedAt: conf?.confirmedAt,
            feeAmountText: f.approvedDiscountAmount > 0 ? `Đã giảm ${f.approvedDiscountAmountFormatted}` : 'Liên thông Khoản thu',
            sourceRoute: '/student/fees',
            sourceLabel: 'Trang Khoản thu'
          };
        })
      ];

      normalized.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setUnifiedItems(normalized);
    } finally {
      setIsLoadingRequests(false);
    }
  };

  useEffect(() => {
    loadAllProcedures();
  }, []);

  const stats = useMemo(() => {
    const pending = unifiedItems.filter((i) => i.statusGroup === 'pending').length;
    const approved = unifiedItems.filter((i) => i.statusGroup === 'approved').length;
    const waitingParent = unifiedItems.filter(
      (i) => i.statusGroup === 'pending' && i.requiresParentConfirm && !i.parentConfirmed
    ).length;
    return {
      total: unifiedItems.length,
      pending,
      approved,
      waitingParent
    };
  }, [unifiedItems]);

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return unifiedItems.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (statusFilter !== 'all' && item.statusGroup !== statusFilter) return false;
      if (q) {
        const haystack = `${item.code} ${item.title} ${item.summary} ${item.categoryLabel}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }
      return true;
    });
  }, [unifiedItems, categoryFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0B2A6F] via-[#123A8F] to-[#1D4ED8] rounded-2xl p-6 text-white shadow-lg relative overflow-hidden">
        <div className="absolute -right-10 -top-10 w-48 h-48 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-blue-100 text-xs font-semibold backdrop-blur-xs">
              <ClipboardList className="w-3.5 h-3.5" />
              <span>Cổng Dịch vụ Một cửa Học sinh</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
              Thủ tục &amp; Đơn từ Học vụ
            </h1>
            <p className="text-sm text-blue-100/90 leading-relaxed">
              Đăng ký giấy xác nhận, tải biểu mẫu hành chính và theo dõi tập trung toàn bộ đơn từ (Nghỉ học, Hoãn thi, Phúc khảo, Miễn giảm học phí) tại một nơi duy nhất.
            </p>
          </div>

          <div className="grid grid-cols-3 gap-2.5 sm:gap-3 shrink-0">
            <div className="bg-white/10 backdrop-blur-xs border border-white/15 rounded-xl px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold">{stats.total}</div>
              <div className="text-[11px] text-blue-100 font-medium mt-0.5">Tổng hồ sơ</div>
            </div>
            <div className="bg-amber-400/15 backdrop-blur-xs border border-amber-300/25 rounded-xl px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-amber-200">{stats.pending}</div>
              <div className="text-[11px] text-amber-100 font-medium mt-0.5">Đang xử lý</div>
            </div>
            <div className="bg-emerald-400/15 backdrop-blur-xs border border-emerald-300/25 rounded-xl px-4 py-3 text-center">
              <div className="text-xl sm:text-2xl font-extrabold text-emerald-200">{stats.approved}</div>
              <div className="text-[11px] text-emerald-100 font-medium mt-0.5">Đã hoàn tất</div>
            </div>
          </div>
        </div>
      </div>

      {/* Phase 4: Smart Notification & Reminder Strip */}
      {(stats.approved > 0 || stats.waitingParent > 0) && (
        <div className="bg-gradient-to-r from-amber-50 via-white to-emerald-50 border border-amber-200/80 rounded-2xl p-3.5 sm:px-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-start sm:items-center gap-2.5 text-xs text-slate-700">
            <div className="w-8 h-8 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <BellRing className="w-4 h-4" />
            </div>
            <div className="space-y-0.5">
              <div className="font-bold text-slate-900">Nhắc việc thủ tục tự động</div>
              <div className="text-slate-600 flex flex-wrap gap-x-3 gap-y-1">
                {stats.approved > 0 && (
                  <span>
                    • Có <strong className="text-emerald-700">{stats.approved} hồ sơ đã duyệt</strong> sẵn sàng xem &amp; tải phiếu kết quả QR.
                  </span>
                )}
                {stats.waitingParent > 0 && (
                  <span>
                    • Có <strong className="text-amber-700">{stats.waitingParent} đơn</strong> đang chờ Phụ huynh ký xác nhận.
                  </span>
                )}
              </div>
            </div>
          </div>
          <button
            onClick={() => setActiveTab('all_requests')}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-white border border-slate-200 hover:border-blue-300 text-xs font-bold text-blue-600 shrink-0 cursor-pointer"
          >
            <span>Kiểm tra ngay</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main Navigation Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-2 sm:p-2.5 rounded-2xl border border-slate-100 shadow-xs">
        <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
          <button
            onClick={() => setActiveTab('services')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'services'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Award className="w-4 h-4" />
            <span>Dịch vụ hành chính &amp; Biểu mẫu</span>
          </button>

          <button
            onClick={() => setActiveTab('all_requests')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'all_requests'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <FileText className="w-4 h-4" />
            <span>Hồ sơ đã nộp (Tổng hợp)</span>
            <span
              className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold ${
                activeTab === 'all_requests' ? 'bg-white/20 text-white' : 'bg-slate-100 text-slate-600'
              }`}
            >
              {stats.total}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('guide')}
            className={`flex items-center gap-2 px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              activeTab === 'guide'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-500/20'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BookOpen className="w-4 h-4" />
            <span>Hướng dẫn &amp; Quy định</span>
          </button>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => {
              setCreateInitialType('leave');
              setIsCreateModalOpen(true);
            }}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-700 text-white shadow-xs transition-colors cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Tạo đơn mới</span>
          </button>

          <button
            onClick={loadAllProcedures}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold text-slate-600 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
            title="Làm mới danh sách hồ sơ"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingRequests ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        </div>
      </div>

      {/* TAB 1: SERVICES & QUICK GUIDE */}
      {activeTab === 'services' ? (
        <div className="space-y-6">
          <AdministrativeServicesSection onRequestCreated={loadAllProcedures} />
        </div>
      ) : activeTab === 'guide' ? (
        /* TAB 3: DEDICATED PROCEDURE GUIDE & REGULATIONS */
        <div className="space-y-6">
          {/* 4-step workflow */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs">
            <div className="flex items-center gap-2 text-slate-900 font-bold text-base mb-4">
              <Info className="w-5 h-5 text-blue-600" />
              <h2>Quy trình 4 bước thực hiện thủ tục trực tuyến</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {[
                { step: '01', title: 'Chọn loại thủ tục', desc: 'Chọn dịch vụ hành chính hoặc bấm "Tạo đơn mới" cho đơn học vụ.' },
                { step: '02', title: 'Điền đơn & Đính kèm', desc: 'Nhập đầy đủ lý do, thời gian và đính kèm ảnh/PDF minh chứng.' },
                { step: '03', title: 'Phụ huynh & Nhà trường duyệt', desc: 'Phụ huynh ký xác nhận (nếu cần), sau đó GVCN / Phòng ban thụ lý.' },
                { step: '04', title: 'Nhận kết quả QR / PDF', desc: 'Theo dõi tiến độ và tải phiếu kết quả điện tử có mã xác thực.' }
              ].map((s, idx) => (
                <div key={s.step} className="flex items-start gap-3 p-3.5 rounded-xl bg-slate-50/80 border border-slate-100">
                  <span className="w-7 h-7 rounded-lg bg-blue-600 text-white text-xs font-extrabold flex items-center justify-center shrink-0">
                    {s.step}
                  </span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold text-slate-800 flex items-center gap-1">
                      <span>{s.title}</span>
                      {idx < 3 && <ArrowRight className="w-3 h-3 text-slate-300 hidden lg:inline" />}
                    </div>
                    <p className="text-[11px] text-slate-500 mt-0.5 leading-relaxed">{s.desc}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Per-procedure detailed guide cards */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Hướng dẫn chi tiết theo từng loại thủ tục</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Kiểm tra thời hạn nộp, giấy tờ cần chuẩn bị và bộ phận xét duyệt trước khi gửi hồ sơ.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {[
                {
                  type: 'leave' as CreatableProcedureType,
                  title: 'Đơn xin nghỉ học (Có phép)',
                  sla: 'Xử lý trong ngày',
                  docs: 'SĐT phụ huynh hoặc ảnh giấy khám bệnh (nếu nghỉ ốm).',
                  approver: 'Phụ huynh xác nhận → Giáo viên chủ nhiệm duyệt.'
                },
                {
                  type: 'exam' as CreatableProcedureType,
                  title: 'Đơn xin hoãn thi / Thi bổ sung',
                  sla: 'Nộp trước giờ thi ít nhất 24h (trừ trường hợp cấp cứu)',
                  docs: 'Giấy nhập viện, đơn xác nhận của phụ huynh.',
                  approver: 'Phụ huynh xác nhận → Phòng Giáo vụ xếp lịch thi bù.'
                },
                {
                  type: 'grade' as CreatableProcedureType,
                  title: 'Đơn phúc khảo điểm kiểm tra / thi',
                  sla: 'Trong vòng 07 ngày kể từ ngày công bố điểm',
                  docs: 'Ghi rõ đầu điểm, điểm hiện tại và lý do đề nghị chấm lại.',
                  approver: 'Phòng Giáo vụ & Tổ chuyên môn chấm thẩm định.'
                },
                {
                  type: 'fee' as CreatableProcedureType,
                  title: 'Đơn xin miễn giảm học phí',
                  sla: '2–5 ngày làm việc theo đợt xét duyệt',
                  docs: 'Sổ hộ nghèo/cận nghèo, giấy xác nhận đối tượng chính sách.',
                  approver: 'Phụ huynh xác nhận → Phòng Kế toán thẩm định & giảm trừ.'
                }
              ].map((g) => (
                <div key={g.type} className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 flex flex-col justify-between gap-3">
                  <div className="space-y-2">
                    <div className="text-sm font-bold text-slate-900">{g.title}</div>
                    <div className="text-xs text-slate-600 space-y-1">
                      <div><strong className="text-slate-700">Thời hạn / Xử lý:</strong> {g.sla}</div>
                      <div><strong className="text-slate-700">Hồ sơ cần có:</strong> {g.docs}</div>
                      <div><strong className="text-slate-700">Luồng duyệt:</strong> {g.approver}</div>
                    </div>
                  </div>
                  <button
                    onClick={() => {
                      setCreateInitialType(g.type);
                      setIsCreateModalOpen(true);
                    }}
                    className="self-start inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Nộp đơn này ngay</span>
                  </button>
                </div>
              ))}
            </div>
          </div>

          {/* FAQs */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-slate-800">Câu hỏi thường gặp về thủ tục</h3>
            <div className="divide-y divide-slate-100">
              {PROCEDURE_FAQS.map((faq, idx) => {
                const isOpen = openFaqIndex === idx;
                return (
                  <div key={faq.q} className="py-2.5 first:pt-0 last:pb-0">
                    <button
                      onClick={() => setOpenFaqIndex(isOpen ? null : idx)}
                      className="w-full flex items-center justify-between gap-3 text-left text-xs sm:text-sm font-semibold text-slate-700 hover:text-blue-600 cursor-pointer py-1"
                    >
                      <span>{faq.q}</span>
                      <ChevronDown className={`w-4 h-4 shrink-0 transition-transform ${isOpen ? 'rotate-180 text-blue-600' : 'text-slate-400'}`} />
                    </button>
                    {isOpen && (
                      <p className="text-xs text-slate-500 leading-relaxed mt-1.5 pl-1">
                        {faq.a}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : (
        /* TAB 2: UNIFIED SUBMITTED REQUESTS */
        <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-bold text-slate-900">Toàn bộ đơn từ &amp; hồ sơ đã nộp</h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Tự động tổng hợp từ Dịch vụ một cửa, Chuyên cần, Lịch kiểm tra, Kết quả học tập và Khoản thu.
              </p>
            </div>
            <div className="relative w-full md:w-72">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm theo mã, tên đơn, nội dung..."
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
              />
            </div>
          </div>

          {/* Filters */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1 border-t border-slate-100">
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Tất cả loại đơn' },
                  { id: 'document', label: 'Giấy tờ' },
                  { id: 'leave', label: 'Nghỉ học' },
                  { id: 'exam', label: 'Hoãn thi' },
                  { id: 'grade', label: 'Phúc khảo' },
                  { id: 'fee', label: 'Miễn giảm HP' }
                ] as const
              ).map((cat) => (
                <button
                  key={cat.id}
                  onClick={() => setCategoryFilter(cat.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                    categoryFilter === cat.id
                      ? 'bg-slate-900 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {cat.label}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Mọi trạng thái' },
                  { id: 'pending', label: 'Đang xử lý' },
                  { id: 'approved', label: 'Đã duyệt' },
                  { id: 'rejected', label: 'Từ chối' }
                ] as const
              ).map((st) => (
                <button
                  key={st.id}
                  onClick={() => setStatusFilter(st.id)}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                    statusFilter === st.id
                      ? 'bg-blue-600 text-white'
                      : 'bg-slate-50 text-slate-600 border border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {st.label}
                </button>
              ))}
            </div>
          </div>

          {/* List */}
          {isLoadingRequests ? (
            <div className="py-12 text-center text-xs text-slate-500">Đang tải danh sách hồ sơ...</div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 text-center space-y-2 border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
              <FileText className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-600">Chưa có hồ sơ nào phù hợp</p>
              <p className="text-xs text-slate-400">
                Bạn có thể đăng ký thủ tục mới ở tab &ldquo;Dịch vụ hành chính &amp; Biểu mẫu&rdquo; hoặc tại các trang chức năng tương ứng.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredItems.map((item) => {
                const meta = CATEGORY_META[item.category];
                const Icon = meta.icon;
                return (
                  <div
                    key={item.id}
                    onClick={() => setSelectedProcedure(item)}
                    className="p-4 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:bg-blue-50/30 transition-all flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold border ${meta.badgeClass}`}>
                          <Icon className="w-3 h-3" />
                          {item.categoryLabel}
                        </span>
                        <span className="text-[11px] font-mono font-semibold text-slate-400">
                          #{item.code}
                        </span>
                        <span className="text-[11px] text-slate-400">
                          • Ngày gửi: {formatDateVi(item.createdAt)}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 truncate">{item.title}</h3>
                      <p className="text-xs text-slate-600 line-clamp-2">{item.summary}</p>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        <span className="text-[11px] text-slate-500 font-medium">
                          Thụ lý: <strong className="text-slate-700">{item.department}</strong>
                        </span>
                        {item.requiresParentConfirm && (
                          <span
                            className={`text-[11px] font-semibold px-2 py-0.5 rounded-md ${
                              item.parentConfirmed
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-amber-50 text-amber-700'
                            }`}
                          >
                            {item.parentConfirmed ? '✓ Phụ huynh đã xác nhận' : '⏳ Chờ phụ huynh xác nhận'}
                          </span>
                        )}
                      </div>

                      {item.responseNote && (
                        <div className="text-[11px] text-slate-600 bg-slate-50 border border-slate-200/70 rounded-lg px-2.5 py-1.5 mt-1">
                          <span className="font-semibold text-slate-700">Phản hồi: </span>
                          {item.responseNote}
                        </div>
                      )}
                    </div>

                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          item.statusGroup === 'approved'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : item.statusGroup === 'rejected'
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {item.statusGroup === 'approved' ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : item.statusGroup === 'rejected' ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        {item.statusTextVi}
                      </span>

                      <div className="flex items-center gap-3">
                        <span className="text-[11px] font-semibold text-slate-500">
                          Xem tiến độ →
                        </span>
                        {onNavigate && item.sourceRoute !== '/student/procedures' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              onNavigate(item.sourceRoute);
                            }}
                            className="inline-flex items-center gap-1 text-[11px] font-semibold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                          >
                            <span>{item.sourceLabel}</span>
                            <ExternalLink className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Phase 2 Modals */}
      <CreateProcedureModal
        isOpen={isCreateModalOpen}
        initialType={createInitialType}
        onClose={() => setIsCreateModalOpen(false)}
        onCreated={() => {
          loadAllProcedures();
          setActiveTab('all_requests');
        }}
      />

      <ProcedureDetailModal
        item={selectedProcedure}
        onClose={() => setSelectedProcedure(null)}
        onCancelled={(itemId) => {
          setUnifiedItems((prev) => prev.filter((x) => x.id !== itemId));
        }}
        onNavigate={onNavigate}
      />
    </div>
  );
};
