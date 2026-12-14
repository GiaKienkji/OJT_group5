import React, { useEffect, useState } from 'react';
import { 
  Check, 
  X, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  AlertCircle, 
  History, 
  User, 
  XCircle, 
  Inbox,
  FileText,
  Paperclip,
  Download,
  ShieldCheck,
  Clock,
  Layers
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ApprovalRequestItem, ApprovalDelegationItem } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';
import { EmptyState } from '../../../components/EmptyState';
import { useAuth } from '../../../context/AuthContext';
import { academicRequest } from '../../academic/services/classApi';
import { TeacherLeaveReviewQueue } from './TeacherLeaveReviewQueue';
import { AssignmentReviewQueue } from '../../academic/pages/AssignmentReviewQueue';

type TimetableReview = { versionId: string; schoolId: string; schoolName: string; semesterId: string;
  semesterName: string; academicYear: string; versionNo: number };

interface ApprovalCenterPageProps {
  initialRequestId?: string;
  onOpenTimetable: (query: URLSearchParams) => void;
}

const quickRejectReasons = [
  'Hồ sơ chưa có ý kiến thẩm định của Tổ trưởng chuyên môn theo quy định',
  'Trùng lịch giảng dạy hoặc phòng học chuyên đề với lớp khác trong thời khóa biểu',
  'Đề xuất kinh phí vượt định mức phân bổ cho phép học kỳ I',
  'Hồ sơ minh chứng y tế chưa đủ điều kiện xác thực từ cơ sở khám chữa bệnh',
  'Nội dung kế hoạch chưa bám sát khung thời gian năm học của nhà trường'
];

const REQUEST_TYPE_OPTIONS = [
  { value: '', label: '-- Tất cả nhóm văn bản --' },
  { value: 'academic_year_plan', label: 'Kế hoạch Năm học & Học kỳ' },
  { value: 'department_plan', label: 'Kế hoạch Tổ Chuyên môn' },
  { value: 'teaching_assignment', label: 'Phân công Chuyên môn GV' },
  { value: 'timetable_approval', label: 'Phê duyệt Thời khóa biểu' },
  { value: 'extracurricular_plan', label: 'Kế hoạch Ngoại khóa & Trải nghiệm' },
  { value: 'facility_purchase', label: 'Bảo trì & Mua sắm CSVC' },
  { value: 'finance_budget', label: 'Dự toán Thu chi & Tài chính' },
  { value: 'teacher_leave', label: 'Đơn xin nghỉ phép & Dạy thay' },
  { value: 'student_leave', label: 'Học sinh nghỉ học dài ngày' },
  { value: 'room_change', label: 'Điều chỉnh phòng học & TKB' },
  { value: 'grade_change', label: 'Đề xuất sửa đổi điểm số' }
];

export const ApprovalCenterPage: React.FC<ApprovalCenterPageProps> = ({ initialRequestId, onOpenTimetable }) => {
  const { showToast } = useToast();
  const { hasPermission } = useAuth();
  const canReviewTimetable = hasPermission('timetables.approve');
  const [timetableReviews, setTimetableReviews] = useState<TimetableReview[]>();
  const [timetableError, setTimetableError] = useState('');
  const [timetableRefresh, setTimetableRefresh] = useState(0);
  useEffect(() => {
    if (!canReviewTimetable) return;
    const controller = new AbortController();
    setTimetableError(''); setTimetableReviews(undefined);
    academicRequest<TimetableReview[]>('timetables/review-queue', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setTimetableReviews(data); })
      .catch(error => { if (!controller.signal.aborted) setTimetableError(error.message); });
    return () => controller.abort();
  }, [canReviewTimetable, timetableRefresh]);
  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [priorityFilter, setPriorityFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequestItem | null>(null);

  // Delegation State
  const [delegations, setDelegations] = useState<ApprovalDelegationItem[]>([]);
  const [showDelegationModal, setShowDelegationModal] = useState(false);
  const [showAddDelegationModal, setShowAddDelegationModal] = useState(false);
  const [newDelDelegatee, setNewDelDelegatee] = useState('Lê Phó Hiệu Trưởng');
  const [newDelRole, setNewDelRole] = useState('Phó Hiệu trưởng Đào tạo');
  const [newDelTypes, setNewDelTypes] = useState<string[]>(['teacher_leave', 'room_change']);
  const [newDelReason, setNewDelReason] = useState('');

  // Decision Modals
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveNote, setApproveNote] = useState('Đồng ý phê duyệt tờ trình theo đúng quy chế.');
  const [signerRole, setSignerRole] = useState<'principal' | 'delegatee'>('principal');
  const [rejectReason, setRejectReason] = useState('');

  const loadRequests = () => {
    const list = schoolDataStore.getApprovals({
      status: statusFilter || undefined,
      requestType: typeFilter || undefined
    });
    setRequests(list);
    setDelegations(schoolDataStore.getDelegations());

    if (initialRequestId) {
      const match = list.find(r => r.id === initialRequestId);
      if (match) setSelectedRequest(match);
      else if (list.length > 0 && !selectedRequest) setSelectedRequest(list[0]);
    } else if (list.length > 0) {
      if (!selectedRequest || !list.find(r => r.id === selectedRequest.id)) {
        setSelectedRequest(list[0]);
      } else {
        const refreshed = list.find(r => r.id === selectedRequest.id);
        if (refreshed) setSelectedRequest(refreshed);
      }
    } else {
      setSelectedRequest(null);
    }
  };

  useEffect(() => {
    loadRequests();
    return schoolDataStore.subscribe(loadRequests);
  }, [statusFilter, typeFilter, initialRequestId]);

  const filteredRequests = requests.filter(r => {
    if (priorityFilter && r.priority !== priorityFilter) return false;
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      r.title.toLowerCase().includes(term) || 
      r.requesterName.toLowerCase().includes(term) || 
      r.requestCode.toLowerCase().includes(term) ||
      (r.requestTypeNameVi && r.requestTypeNameVi.toLowerCase().includes(term))
    );
  });

  // Check if current request falls under an active delegation
  const activeDelegationForSelected = selectedRequest
    ? delegations.find(d => d.isActive && d.requestTypes.includes(selectedRequest.requestType))
    : undefined;

  // Handle Approve
  const handleConfirmApprove = () => {
    if (!selectedRequest) return;
    const isDelegated = signerRole === 'delegatee' && !!activeDelegationForSelected;
    const actorName = isDelegated 
      ? activeDelegationForSelected!.delegateeName 
      : 'Thầy Trần Hiệu Trưởng';
    const actorRole = isDelegated 
      ? 'Phó Hiệu trưởng (Ký thay theo Ủy quyền)' 
      : 'Hiệu trưởng';

    schoolDataStore.processApprovalDecision(
      selectedRequest.id,
      'approved',
      approveNote,
      actorName,
      actorRole,
      isDelegated
    );

    showToast(`Đã ký duyệt điện tử hồ sơ [${selectedRequest.requestCode}] thành công!`, 'success');
    setShowApproveModal(false);
  };

  // Handle Reject
  const handleConfirmReject = () => {
    if (!selectedRequest) return;
    if (!rejectReason.trim()) {
      showToast('Bắt buộc phải nhập lý do từ chối hồ sơ', 'error');
      return;
    }

    const isDelegated = signerRole === 'delegatee' && !!activeDelegationForSelected;
    const actorName = isDelegated 
      ? activeDelegationForSelected!.delegateeName 
      : 'Thầy Trần Hiệu Trưởng';
    const actorRole = isDelegated 
      ? 'Phó Hiệu trưởng (Ủy quyền)' 
      : 'Hiệu trưởng';

    schoolDataStore.processApprovalDecision(
      selectedRequest.id,
      'rejected',
      rejectReason.trim(),
      actorName,
      actorRole,
      isDelegated
    );

    showToast(`Đã từ chối hồ sơ [${selectedRequest.requestCode}]. Lý do: "${rejectReason.trim()}"`, 'warning');
    setShowRejectModal(false);
    setRejectReason('');
  };

  // Toggle delegation
  const handleToggleDelegation = (id: string) => {
    schoolDataStore.toggleDelegation(id);
    setDelegations(schoolDataStore.getDelegations());
    showToast('Cập nhật trạng thái văn bản ủy quyền thành công!', 'info');
  };

  // Add new delegation
  const handleAddDelegationSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newDelReason.trim() || newDelTypes.length === 0) {
      showToast('Vui lòng nhập lý do và chọn ít nhất một loại văn bản ủy quyền', 'error');
      return;
    }

    const typeNames = newDelTypes.map(t => {
      const opt = REQUEST_TYPE_OPTIONS.find(o => o.value === t);
      return opt ? opt.label : t;
    });

    schoolDataStore.addDelegation({
      principalId: 'u1',
      principalName: 'Trần Hiệu Trưởng',
      delegateeId: 'u2',
      delegateeName: newDelDelegatee,
      delegateeRole: newDelRole,
      requestTypes: newDelTypes,
      requestTypeNamesVi: typeNames,
      startDate: new Date().toISOString().split('T')[0],
      endDate: '2027-05-31',
      isActive: true,
      reason: newDelReason.trim()
    });

    showToast('Đã thiết lập văn bản ủy quyền mới cho Phó Hiệu trưởng!', 'success');
    setShowAddDelegationModal(false);
    setNewDelReason('');
    setDelegations(schoolDataStore.getDelegations());
  };

  const pendingCount = schoolDataStore.getApprovals({ status: 'pending' }).length;
  const approvedCount = schoolDataStore.getApprovals({ status: 'approved' }).length;
  const rejectedCount = schoolDataStore.getApprovals({ status: 'rejected' }).length;

  return (
    <div className="space-y-6">
      {/* Header with Stats & Delegation Setup Button */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900 tracking-tight">Trung tâm Xét duyệt Hồ sơ & Đơn từ</h2>
          </div>
          <p className="text-xs text-slate-500 mt-0.5">
            Quy trình phê duyệt điện tử đa cấp, quản lý ủy quyền BGH và lưu trữ vết kiểm toán lịch sử xử lý.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => setShowDelegationModal(true)}
            className="px-3.5 py-2 bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 rounded-xl text-xs font-bold flex items-center gap-2 transition-all shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-purple-500/40"
          >
            <ShieldCheck className="w-4 h-4 text-purple-600" aria-hidden="true" />
            <span className="tabular-nums">Ủy quyền Phê duyệt ({delegations.filter(d => d.isActive).length})</span>
          </button>

          <button
            type="button"
            onClick={() => { loadRequests(); setTimetableRefresh(value => value + 1); }}
            aria-label="Tải lại danh sách hồ sơ"
            className="p-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl transition-all shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
            title="Tải lại danh sách"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {(canReviewTimetable || hasPermission('workflow.approve')) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {canReviewTimetable && (
            <section
              className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs"
              aria-label="Thời khóa biểu chờ phê duyệt"
            >
              <h3 className="font-semibold text-slate-900">Thời khóa biểu chờ phê duyệt</h3>
              {timetableError && <p className="text-rose-600" role="alert">{timetableError}</p>}
              {!timetableError && !timetableReviews && <p className="text-slate-500" role="status">Đang tải thời khóa biểu.</p>}
              {timetableReviews?.length === 0 && <p className="text-slate-500">Chưa có thời khóa biểu cần duyệt.</p>}
              {!!timetableReviews?.length && (
                <ul className="divide-y">
                  {timetableReviews.map(review => (
                    <li key={review.versionId} className="flex flex-wrap items-center justify-between gap-2 py-1.5">
                      <span>{review.schoolName} · {review.academicYear} · {review.semesterName} · Phiên bản {review.versionNo}</span>
                      <button
                        type="button"
                        className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                        onClick={() => {
                          const query = new URLSearchParams({ schoolId: review.schoolId, semesterId: review.semesterId, versionId: review.versionId });
                          onOpenTimetable(query);
                        }}
                      >
                        Xét duyệt TKB
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {hasPermission('workflow.approve') && <TeacherLeaveReviewQueue refresh={timetableRefresh} />}
          {hasPermission('workflow.approve') && <AssignmentReviewQueue refresh={timetableRefresh} />}
        </div>
      )}

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs space-y-3">
        {/* Row 1: Status Tabs & Counter */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Lọc trạng thái hồ sơ">
            {[
              { id: 'pending', label: 'Chờ BGH duyệt', count: pendingCount, color: 'bg-rose-500' },
              { id: 'approved', label: 'Đã phê duyệt', count: approvedCount, color: 'bg-emerald-600' },
              { id: 'rejected', label: 'Đã từ chối', count: rejectedCount, color: 'bg-slate-500' },
              { id: '', label: 'Tất cả hồ sơ', count: pendingCount + approvedCount + rejectedCount, color: 'bg-blue-600' }
            ].map((tab) => (
              <button
                key={tab.id}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.id}
                onClick={() => setStatusFilter(tab.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                  statusFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <span>{tab.label}</span>
                {tab.count !== undefined && (
                  <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
                    statusFilter === tab.id ? 'bg-white text-blue-700' : `${tab.color} text-white`
                  }`}>
                    {tab.count}
                  </span>
                )}
              </button>
            ))}
          </div>

          <div className="text-[11px] text-slate-500 flex items-center gap-1.5 tabular-nums">
            <Clock className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
            <span>Hiển thị <strong>{filteredRequests.length}</strong> / {requests.length} hồ sơ</span>
          </div>
        </div>

        {/* Row 2: Search, Category Filter, Priority Filter */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 items-center">
          <div className="sm:col-span-5 relative">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo mã văn bản (PT-2026), tiêu đề, người làm đơn..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          <div className="sm:col-span-4">
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none font-medium truncate"
            >
              {REQUEST_TYPE_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>{opt.label}</option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value)}
              className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none font-medium"
            >
              <option value="">-- Mọi mức ưu tiên --</option>
              <option value="urgent">Khẩn cấp (Hỏa tốc)</option>
              <option value="high">Ưu tiên cao</option>
              <option value="medium">Bình thường</option>
              <option value="low">Thấp</option>
            </select>
          </div>
        </div>
      </div>

      {/* Content Split: List on Left, Official Document on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Request List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden max-h-[820px] overflow-y-auto">
          {filteredRequests.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="Không tìm thấy hồ sơ nào"
              description="Không có tờ trình nào phù hợp với bộ lọc tìm kiếm hoặc từ khóa hiện tại."
              actionButton={{
                label: "Đặt lại bộ lọc",
                onClick: () => {
                  setStatusFilter('');
                  setTypeFilter('');
                  setPriorityFilter('');
                  setSearchTerm('');
                }
              }}
            />
          ) : (
            filteredRequests.map((r) => {
              const isSelected = selectedRequest?.id === r.id;
              const hasDelegation = delegations.some(d => d.isActive && d.requestTypes.includes(r.requestType));

              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRequest(r)}
                  className={`p-4 cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-blue-50/80 border-l-4 border-blue-600 shadow-inner' 
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono text-[11px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                        {r.requestCode}
                      </span>
                      {hasDelegation && (
                        <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-purple-50 text-purple-700 border border-purple-200" title="Đã có văn bản ủy quyền cho Phó Hiệu trưởng">
                          Ủy quyền PHT
                        </span>
                      )}
                    </div>
                    <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      r.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : r.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}>
                      {r.status === 'pending' ? 'Chờ BGH duyệt' : r.status === 'approved' ? 'Đã phê duyệt' : 'Từ chối'}
                    </span>
                  </div>

                  <h4 className="font-bold text-xs text-slate-900 line-clamp-2 leading-relaxed">{r.title}</h4>

                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                    <span className="font-medium text-slate-700 truncate max-w-[200px]">
                      {r.requesterName} <span className="text-slate-400">({r.requesterRole || 'Cán bộ'})</span>
                    </span>
                    <span className="font-mono text-[10px] text-slate-400">{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
                  </div>

                  {/* Multi-step progress bar hint */}
                  <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between text-[10px]">
                    <span className="text-slate-500 font-medium flex items-center gap-1">
                      <Layers className="w-3 h-3 text-slate-400" />
                      <span>Bước {r.currentStep || 2}/{r.totalSteps || 2}:</span>
                      <strong className="text-slate-700">{r.stepNameVi || 'Chờ phê duyệt'}</strong>
                    </span>
                    <span className={`font-bold px-1.5 py-0.2 rounded text-[9px] ${
                      r.priority === 'urgent' ? 'bg-rose-100 text-rose-700 font-extrabold' :
                      r.priority === 'high' ? 'bg-amber-100 text-amber-800' : 'bg-slate-100 text-slate-600'
                    }`}>
                      {r.priority === 'urgent' ? 'HỎA TỐC' : r.priority === 'high' ? 'ƯU TIÊN CAO' : 'BÌNH THƯỜNG'}
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right Column: Official Document View & Timeline */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          {selectedRequest ? (
            <div>
              {/* Document Header & Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex flex-wrap items-center gap-2 mb-1.5">
                    <span className="font-mono text-xs font-bold text-blue-600 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                      {selectedRequest.requestCode}
                    </span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-700">
                      {selectedRequest.requestTypeNameVi}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      selectedRequest.priority === 'urgent'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : selectedRequest.priority === 'high'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      {selectedRequest.priority === 'urgent' ? '⚡ Khẩn cấp / Hỏa tốc' : selectedRequest.priority === 'high' ? 'Ưu tiên cao' : 'Bình thường'}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">{selectedRequest.title}</h3>
                </div>

                {/* Approve/Reject Action Buttons */}
                {selectedRequest.status === 'pending' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-rose-200 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                      <span>Không duyệt</span>
                    </button>

                    <button
                      onClick={() => setShowApproveModal(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                    >
                      <Check className="w-4 h-4" />
                      <span>Phê duyệt</span>
                    </button>
                  </div>
                ) : (
                  <div className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 ${
                    selectedRequest.status === 'approved' 
                      ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-50 text-rose-700 border border-rose-200'
                  }`}>
                    {selectedRequest.status === 'approved' ? (
                      <>
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        <span>Đã phê duyệt vào {selectedRequest.finalDecisionAt ? new Date(selectedRequest.finalDecisionAt).toLocaleString('vi-VN') : ''}</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-4 h-4 text-rose-600" />
                        <span>Đã từ chối vào {selectedRequest.finalDecisionAt ? new Date(selectedRequest.finalDecisionAt).toLocaleString('vi-VN') : ''}</span>
                      </>
                    )}
                  </div>
                )}
              </div>

              {/* Delegation Notice Banner if applicable */}
              {activeDelegationForSelected && selectedRequest.status === 'pending' && (
                <div className="my-3 p-3 bg-purple-50/70 border border-purple-200 rounded-xl flex items-center justify-between text-xs text-purple-900">
                  <div className="flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-purple-600 shrink-0" />
                    <span>
                      Hồ sơ này thuộc thẩm quyền ủy quyền phê duyệt cho: <strong>{activeDelegationForSelected.delegateeName}</strong>
                    </span>
                  </div>
                  <span className="text-[10px] font-mono font-semibold text-purple-700">Quyết định Ủy quyền hiệu lực</span>
                </div>
              )}

              {/* Requester Identity Info */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 my-4 p-3 bg-slate-50/80 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block">Người làm đơn</span>
                  <span className="font-bold text-slate-800">{selectedRequest.requesterName}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Vị trí / Đơn vị</span>
                  <span className="font-medium text-slate-700">{selectedRequest.requesterRole || 'Giáo viên'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Ngày nộp văn bản</span>
                  <span className="font-mono text-slate-700">{new Date(selectedRequest.createdAt).toLocaleString('vi-VN')}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Quy trình xử lý</span>
                  <span className="font-bold text-blue-700">Bước {selectedRequest.currentStep || 2} / {selectedRequest.totalSteps || 2}</span>
                </div>
              </div>

              {/* Official Document Body */}
              <div className="space-y-3 pb-5 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
                  Nội dung tờ trình chi tiết
                </span>
                <div className="p-4 bg-slate-50/60 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                  {selectedRequest.description}
                </div>

                {/* Attachments Section */}
                {selectedRequest.attachments && selectedRequest.attachments.length > 0 && (
                  <div className="pt-2">
                    <span className="text-[11px] font-bold text-slate-600 flex items-center gap-1.5 mb-2">
                      <Paperclip className="w-3.5 h-3.5 text-slate-400" />
                      <span>Hồ sơ & Tài liệu minh chứng đính kèm ({selectedRequest.attachments.length}):</span>
                    </span>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {selectedRequest.attachments.map((file, idx) => (
                        <div 
                          key={idx} 
                          className="flex items-center justify-between p-2.5 rounded-xl bg-slate-100/70 border border-slate-200 text-xs hover:bg-slate-100 transition-colors"
                        >
                          <div className="flex items-center gap-2 truncate pr-2">
                            <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                            <div className="truncate">
                              <div className="font-semibold text-slate-800 truncate" title={file.name}>{file.name}</div>
                              <div className="text-[10px] text-slate-400 font-mono">{file.size}</div>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => showToast(`Đang tải tệp: ${file.name}`, 'info')}
                            className="p-1.5 rounded-lg text-slate-500 hover:text-blue-600 hover:bg-white transition-colors cursor-pointer"
                            title="Tải về tệp này"
                          >
                            <Download className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* TIMELINE LỊCH SỬ XỬ LÝ */}
              <div className="pt-4 space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <History className="w-4 h-4 text-blue-600" />
                    <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                      Timeline Lịch sử Xử lý & Phê duyệt
                    </h4>
                  </div>
                  <span className="text-[11px] text-slate-400">Vết kiểm toán điện tử</span>
                </div>

                <div className="relative pl-6 space-y-4 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {selectedRequest.histories.map((hist, idx) => {
                    const isInitiate = hist.action === 'KHỞI_TẠO';
                    const isApprove = hist.action.includes('PHÊ_DUYỆT') || hist.action.includes('DUYỆT');
                    const isReject = hist.action.includes('TỪ_CHỐI');
                    const isDelegated = hist.action.includes('ỦY_QUYỀN');

                    return (
                      <div key={hist.id || idx} className="relative group">
                        {/* Dot indicator */}
                        <div className={`absolute -left-[19px] top-1.5 w-3.5 h-3.5 rounded-full border-2 border-white ring-2 flex items-center justify-center ${
                          isReject
                            ? 'bg-rose-600 ring-rose-200'
                            : isApprove
                            ? 'bg-emerald-600 ring-emerald-200'
                            : isDelegated
                            ? 'bg-purple-600 ring-purple-200'
                            : 'bg-blue-600 ring-blue-200'
                        }`} />

                        <div className="bg-slate-50/80 p-3.5 rounded-xl border border-slate-200/80 text-xs space-y-1.5">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900 flex items-center gap-1.5">
                              {isInitiate ? (
                                <span>1. Nộp hồ sơ khởi tạo tờ trình</span>
                              ) : isReject ? (
                                <span className="text-rose-700">Ban Giám Hiệu Không phê duyệt</span>
                              ) : isDelegated ? (
                                <span className="text-purple-700">Phó Hiệu trưởng Phê duyệt theo Ủy quyền</span>
                              ) : isApprove && idx === selectedRequest.histories.length - 1 && selectedRequest.status === 'approved' ? (
                                <span className="text-emerald-700">Hiệu trưởng Phê duyệt chính thức</span>
                              ) : (
                                <span>Thẩm định của Tổ Chuyên môn / Giáo vụ</span>
                              )}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(hist.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600 flex items-center justify-between">
                            <div className="flex items-center gap-1.5">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              <span>Người thực hiện: <strong className="text-slate-800">{hist.actorName}</strong></span>
                              {hist.actorRole && (
                                <span className="text-slate-400 font-light">({hist.actorRole})</span>
                              )}
                            </div>
                            {hist.stepNumber && (
                              <span className="text-[10px] text-slate-400 font-mono">Cấp {hist.stepNumber}</span>
                            )}
                          </div>

                          {hist.note && (
                            <div className={`text-[11px] p-2.5 rounded-lg border mt-1 leading-relaxed ${
                              isReject 
                                ? 'bg-rose-50/70 border-rose-200 text-rose-800 font-medium' 
                                : 'bg-white border-slate-200 text-slate-700'
                            }`}>
                              <strong>Ý kiến chỉ đạo / Lý do:</strong> "{hist.note}"
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : (
            <div className="p-16 text-center text-slate-400 text-xs">
              Vui lòng chọn một hồ sơ bên danh sách để xem chi tiết văn bản và lịch sử duyệt.
            </div>
          )}
        </div>
      </div>

      {/* MODAL 1: Phê duyệt tờ trình */}
      {showApproveModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Xác nhận Phê duyệt Điện tử</h3>
                  <p className="text-xs text-slate-500 font-mono">Mã: {selectedRequest.requestCode}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowApproveModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <p className="text-slate-600 leading-relaxed">
                Bạn đang phê duyệt hồ sơ: <strong className="text-slate-900">{selectedRequest.title}</strong> của <strong>{selectedRequest.requesterName}</strong>.
              </p>

              {/* Signing authority selection */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">Tư cách ký duyệt điện tử *</label>
                <div className="space-y-2">
                  <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                    signerRole === 'principal' 
                      ? 'bg-blue-50/70 border-blue-500 text-blue-900 font-semibold ring-1 ring-blue-500' 
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}>
                    <input
                      type="radio"
                      name="signerRole"
                      checked={signerRole === 'principal'}
                      onChange={() => setSignerRole('principal')}
                      className="text-blue-600"
                    />
                    <div>
                      <div className="font-bold">Thầy Trần Hiệu Trưởng</div>
                      <div className="text-[11px] text-slate-500 font-normal">Hiệu trưởng trực tiếp phê duyệt</div>
                    </div>
                  </label>

                  {activeDelegationForSelected && (
                    <label className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                      signerRole === 'delegatee' 
                        ? 'bg-purple-50/70 border-purple-500 text-purple-900 font-semibold ring-1 ring-purple-500' 
                        : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                    }`}>
                      <input
                        type="radio"
                        name="signerRole"
                        checked={signerRole === 'delegatee'}
                        onChange={() => setSignerRole('delegatee')}
                        className="text-purple-600"
                      />
                      <div>
                        <div className="font-bold">{activeDelegationForSelected.delegateeName}</div>
                        <div className="text-[11px] text-purple-700 font-normal">Ký thay theo Văn bản Ủy quyền hiệu lực</div>
                      </div>
                    </label>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ý kiến chỉ đạo / Ghi chú phê duyệt</label>
                <textarea
                  rows={3}
                  value={approveNote}
                  onChange={e => setApproveNote(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-emerald-500"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowApproveModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="px-5 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
              >
                <Check className="w-4 h-4" />
                <span>Ký duyệt ngay</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: BẮT BUỘC NHẬP LÝ DO TỪ CHỐI */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Từ chối Hồ sơ & Bắt buộc Ghi rõ Lý do</h3>
                  <p className="text-xs text-slate-500 font-mono">Mã: {selectedRequest.requestCode}</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs">
                Để đảm bảo tính minh bạch, Ban Giám Hiệu <strong>bắt buộc phải ghi rõ lý do từ chối</strong> để người làm đơn ({selectedRequest.requesterName}) nắm rõ căn cứ xử lý và sửa đổi.
              </div>

              {/* Quick reject pills */}
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1.5">Gợi ý lý do từ chối nhanh (Bấm để chọn):</span>
                <div className="space-y-1.5">
                  {quickRejectReasons.map((reason, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRejectReason(reason)}
                      className="w-full text-left p-2 text-[11px] bg-slate-50 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-slate-200 rounded-xl text-slate-700 transition-colors"
                    >
                      • {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nội dung lý do từ chối chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Gõ lý do từ chối hoặc bấm chọn từ danh sách gợi ý bên trên..."
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-rose-500 font-sans"
                />
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleConfirmReject}
                disabled={!rejectReason.trim()}
                className="px-5 py-2.5 bg-rose-600 hover:bg-rose-700 disabled:opacity-40 text-white text-xs font-bold rounded-xl shadow-xs transition-colors cursor-pointer flex items-center gap-2"
              >
                <XCircle className="w-4 h-4" />
                <span>Xác nhận Không duyệt</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Quản lý Ủy quyền Phê duyệt */}
      {showDelegationModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <ShieldCheck className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Quản lý Phân công Ủy quyền BGH</h3>
                  <p className="text-xs text-slate-500">Hiệu trưởng ủy quyền cho các Phó Hiệu trưởng ký duyệt theo nhóm văn bản</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowDelegationModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-slate-800">Danh sách các quyết định ủy quyền đang thiết lập</span>
                <button
                  type="button"
                  onClick={() => setShowAddDelegationModal(true)}
                  className="px-3 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl transition-all shadow-xs cursor-pointer"
                >
                  + Thiết lập Ủy quyền mới
                </button>
              </div>

              <div className="space-y-3">
                {delegations.map((del) => (
                  <div 
                    key={del.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      del.isActive 
                        ? 'bg-purple-50/40 border-purple-200' 
                        : 'bg-slate-50 border-slate-200 opacity-60'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <h4 className="font-bold text-sm text-slate-900">{del.delegateeName}</h4>
                          <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                            del.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'
                          }`}>
                            {del.isActive ? 'Đang hiệu lực' : 'Đã tạm dừng'}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed">{del.reason}</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleToggleDelegation(del.id)}
                        className={`px-3 py-1.5 text-xs font-bold rounded-xl transition-colors cursor-pointer shrink-0 ${
                          del.isActive 
                            ? 'bg-slate-200 hover:bg-slate-300 text-slate-700' 
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        {del.isActive ? 'Tạm dừng' : 'Kích hoạt'}
                      </button>
                    </div>

                    <div className="mt-3 pt-3 border-t border-purple-100/80 flex flex-wrap gap-1.5">
                      <span className="text-[11px] font-semibold text-slate-500 mr-1">Văn bản ủy quyền:</span>
                      {del.requestTypeNamesVi.map((name, i) => (
                        <span key={i} className="text-[10px] bg-white text-purple-800 font-semibold px-2 py-0.5 rounded-md border border-purple-200">
                          {name}
                        </span>
                      ))}
                    </div>

                    <div className="mt-2 text-[10px] text-slate-400 font-mono">
                      Thời hạn: {del.startDate} đến {del.endDate}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setShowDelegationModal(false)}
                className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold rounded-xl cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: Thêm Ủy quyền Mới */}
      {showAddDelegationModal && (
        <div className="fixed inset-0 z-60 flex items-center justify-center bg-slate-950/70 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Thiết lập Quyết định Ủy quyền BGH mới</h3>
              <button
                type="button"
                onClick={() => setShowAddDelegationModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddDelegationSubmit} className="p-6 space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Người được ủy quyền (Phó Hiệu trưởng) *</label>
                <select
                  value={newDelDelegatee}
                  onChange={e => {
                    const val = e.target.value;
                    setNewDelDelegatee(val);
                    if (val.includes('Chuyên môn')) setNewDelRole('Phó Hiệu trưởng Đào tạo');
                    else setNewDelRole('Phó Hiệu trưởng CSVC & Ngoại khóa');
                  }}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 font-medium focus:outline-none"
                >
                  <option value="Lê Phó Hiệu Trưởng (Chuyên môn & Đào tạo)">Lê Phó Hiệu Trưởng (Chuyên môn & Đào tạo)</option>
                  <option value="Nguyễn Phó Hiệu Trưởng (CSVC & Ngoại khóa)">Nguyễn Phó Hiệu Trưởng (CSVC & Ngoại khóa)</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nhóm văn bản ủy quyền ký duyệt *
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-40 overflow-y-auto p-2 bg-slate-50 rounded-xl border border-slate-200">
                  {REQUEST_TYPE_OPTIONS.filter(o => o.value).map(opt => {
                    const checked = newDelTypes.includes(opt.value);
                    return (
                      <label key={opt.value} className="flex items-center gap-2 cursor-pointer text-[11px] text-slate-700">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => {
                            if (checked) {
                              setNewDelTypes(newDelTypes.filter(t => t !== opt.value));
                            } else {
                              setNewDelTypes([...newDelTypes, opt.value]);
                            }
                          }}
                          className="rounded text-purple-600"
                        />
                        <span className="truncate">{opt.label}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Căn cứ & Lý do ủy quyền *</label>
                <textarea
                  rows={2}
                  required
                  placeholder="Ví dụ: Ủy quyền thường trực giải quyết nghỉ phép và điều chỉnh giờ dạy..."
                  value={newDelReason}
                  onChange={e => setNewDelReason(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="pt-2 flex justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddDelegationModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Lưu quyết định ủy quyền
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
