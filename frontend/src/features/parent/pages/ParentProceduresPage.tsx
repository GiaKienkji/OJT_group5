import React, { useState, useEffect, useMemo } from 'react';
import {
  ClipboardCheck,
  CheckCircle2,
  Clock,
  XCircle,
  UserCheck,
  Wallet,
  CalendarCheck,
  RefreshCw,
  ArrowRight,
  Plus,
  Search,
  Printer,
  FileText,
  Upload,
  X,
  ExternalLink,
  Send
} from 'lucide-react';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { parentApi } from '../services/parentApi';
import { LeaveAttachment } from '../../teaching/TeachingPortals';
import { ParentUnifiedProcedure } from '../types/parent.types';
import { markParentConfirmed } from '../../student/utils/procedureSync';

interface ParentProceduresPageProps {
  onNavigate?: (route: string) => void;
}

const CATEGORY_BADGE: Record<string, string> = {
  leave: 'bg-blue-50 text-blue-700 border-blue-200',
  early_leave: 'bg-sky-50 text-sky-700 border-sky-200',
  postponement: 'bg-purple-50 text-purple-700 border-purple-200',
  dispute: 'bg-amber-50 text-amber-700 border-amber-200',
  document: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  exemption: 'bg-emerald-50 text-emerald-700 border-emerald-200'
};

export const ParentProceduresPage: React.FC<ParentProceduresPageProps> = ({ onNavigate }) => {
  const { selectedChild } = useSelectedChild();
  const [procedures, setProcedures] = useState<ParentUnifiedProcedure[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [confirmingKey, setConfirmingKey] = useState<string | null>(null);

  // Filters & search
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Create procedure modal
  const [isCreateModalOpen, setIsCreateModalOpen] = useState<boolean>(false);
  const [newCategory, setNewCategory] = useState<'leave' | 'early_leave' | 'document'>('leave');
  const [startDate, setStartDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState<string>(new Date().toISOString().slice(0, 10));
  const [periodRange, setPeriodRange] = useState<string>('Sau tiết 3 (10:15)');
  const [documentType, setDocumentType] = useState<string>('Giấy xác nhận đang học tại trường');
  const [reason, setReason] = useState<string>('');
  const [attachment, setAttachment] = useState<{ attachmentUrl: string; attachmentFileName: string } | null>(null);
  const [isUploading, setIsUploading] = useState<boolean>(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const fetchProcedures = async () => {
    if (!selectedChild) return;
    setIsLoading(true);
    try {
      const data = await parentApi.getChildProcedures(selectedChild.studentId).catch(() => []);
      setProcedures(data);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchProcedures();
  }, [selectedChild?.studentId]);

  const handleConfirm = async (proc: ParentUnifiedProcedure) => {
    if (!selectedChild) return;
    setConfirmingKey(proc.procedureKey);
    try {
      const updated = await parentApi.confirmChildProcedure(selectedChild.studentId, proc.procedureKey);
      setProcedures((prev) => prev.map((p) => (p.procedureKey === proc.procedureKey ? updated : p)));
      markParentConfirmed(proc.procedureKey, 'Phụ huynh');
    } catch (err: any) {
      setSubmitError(err?.message || 'Không thể ký xác nhận thủ tục lúc này. Vui lòng thử lại.');
    } finally {
      setConfirmingKey(null);
    }
  };

  const handleUploadFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !selectedChild) return;
    setUploadError(null);
    if (file.size > 5 * 1024 * 1024) {
      setUploadError('Kích thước tệp vượt quá 5MB.');
      return;
    }
    setIsUploading(true);
    try {
      if (newCategory === 'leave') {
        const uploaded = await parentApi.uploadLeaveAttachment(file);
        setAttachment({ attachmentUrl: uploaded.url, attachmentFileName: uploaded.fileName });
      } else {
        setAttachment(await parentApi.uploadChildProcedureAttachment(selectedChild.studentId, file));
      }
    } catch (err: any) {
      setUploadError(err?.message || 'Không thể tải tệp minh chứng lên máy chủ.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const formatDateToVi = (iso: string) => {
    if (!iso || !iso.includes('-')) return iso;
    const [y, m, d] = iso.split('-');
    return `${d}/${m}/${y}`;
  };

  const handleCreateSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !reason.trim()) return;
    setIsSubmitting(true);
    setSubmitError(null);
    try {
      const created = await parentApi.createChildProcedure(selectedChild.studentId, {
        category: newCategory,
        title: newCategory === 'document' ? documentType : undefined,
        documentType: newCategory === 'document' ? documentType : undefined,
        startDate: formatDateToVi(startDate),
        endDate: formatDateToVi(endDate || startDate),
        periodRange: newCategory === 'early_leave' ? periodRange : undefined,
        reason: reason.trim(),
        attachmentUrl: attachment?.attachmentUrl
      });
      setProcedures((prev) => [created, ...prev]);
      setIsCreateModalOpen(false);
      setReason('');
      setAttachment(null);
    } catch (err: any) {
      setSubmitError(err?.message || 'Không thể tạo thủ tục mới.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const pendingConfirmCount = procedures.filter(
    (r) => r.requiresParentConfirm && !r.isConfirmedByParent && r.status === 'pending'
  ).length;
  const pendingSchoolCount = procedures.filter((r) => r.status === 'pending').length;
  const approvedCount = procedures.filter((r) => r.status === 'approved' || r.status === 'completed').length;

  const filteredProcedures = useMemo(() => {
    return procedures.filter((p) => {
      if (categoryFilter === 'leave_group' && p.category !== 'leave' && p.category !== 'early_leave') return false;
      if (categoryFilter !== 'all' && categoryFilter !== 'leave_group' && p.category !== categoryFilter) return false;

      if (statusFilter === 'need_confirm' && !(p.requiresParentConfirm && !p.isConfirmedByParent && p.status === 'pending')) {
        return false;
      }
      if (statusFilter === 'pending' && p.status !== 'pending') return false;
      if (statusFilter === 'approved' && p.status !== 'approved' && p.status !== 'completed') return false;
      if (statusFilter === 'rejected' && p.status !== 'rejected') return false;

      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        return (
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.categoryLabel.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [procedures, categoryFilter, statusFilter, searchQuery]);

  return (
    <div className="space-y-6 pb-8">
      {/* Header Banner */}
      <div className="bg-gradient-to-br from-[#0F3D5E] via-[#13547A] to-[#1D7099] rounded-2xl p-6 text-white shadow-lg">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-sky-100 text-xs font-semibold">
              <ClipboardCheck className="w-3.5 h-3.5" />
              <span>Liên thông Thủ tục Phụ huynh – Học sinh – Nhà trường</span>
            </div>
            <h1 className="text-2xl font-extrabold tracking-tight">
              Thủ tục &amp; Xác nhận của Phụ huynh
            </h1>
            <p className="text-xs sm:text-sm text-sky-100/90">
              {selectedChild
                ? `Học sinh đang chọn: ${selectedChild.fullName} (${selectedChild.className})`
                : 'Theo dõi, tạo mới và ký xác nhận trực tuyến toàn bộ thủ tục học vụ của con em.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2 text-center min-w-[92px]">
              <div className="text-lg font-extrabold text-amber-200">{pendingConfirmCount}</div>
              <div className="text-[10px] text-sky-100">Chờ phụ huynh ký</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2 text-center min-w-[92px]">
              <div className="text-lg font-extrabold text-sky-200">{pendingSchoolCount}</div>
              <div className="text-[10px] text-sky-100">Đang xử lý</div>
            </div>
            <div className="bg-white/10 border border-white/15 rounded-xl px-3.5 py-2 text-center min-w-[92px]">
              <div className="text-lg font-extrabold text-emerald-200">{approvedCount}</div>
              <div className="text-[10px] text-sky-100">Đã hoàn tất</div>
            </div>
            <button
              onClick={() => setIsCreateModalOpen(true)}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-white text-[#0F3D5E] hover:bg-sky-50 text-xs font-extrabold cursor-pointer shadow-xs"
            >
              <Plus className="w-4 h-4" />
              <span>Tạo thủ tục mới</span>
            </button>
            <button
              onClick={fetchProcedures}
              className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
              <span>Làm mới</span>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Cross-Portal Links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div
          onClick={() => onNavigate?.('/parent/attendance')}
          className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-blue-300 shadow-xs flex items-center justify-between gap-3 cursor-pointer transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <CalendarCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Theo dõi Chuyên cần &amp; Điểm danh</div>
              <div className="text-xs text-slate-500">Xem lịch sử nghỉ học và báo cáo đi học từng buổi</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </div>

        <div
          onClick={() => onNavigate?.('/parent/fees')}
          className="bg-white p-4 rounded-2xl border border-slate-200/80 hover:border-emerald-300 shadow-xs flex items-center justify-between gap-3 cursor-pointer transition-all"
        >
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Wallet className="w-5 h-5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-900">Khoản thu &amp; Miễn giảm học phí</div>
              <div className="text-xs text-slate-500">Thanh toán VietQR, theo dõi hồ sơ miễn giảm NĐ 81</div>
            </div>
          </div>
          <ArrowRight className="w-4 h-4 text-slate-400" />
        </div>
      </div>

      {/* Unified Procedures List */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-5 sm:p-6 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-slate-900">Hồ sơ thủ tục &amp; Đơn từ của con</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Tổng hợp đơn xin nghỉ học, về sớm, hoãn thi, phúc khảo điểm, giấy tờ hành chính và miễn giảm học phí.
            </p>
          </div>
          <div className="relative w-full md:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm tiêu đề, lý do..."
              className="w-full pl-8 pr-3 py-1.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>

        {/* Category & Status Filters */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100">
          <div className="flex flex-wrap items-center gap-1.5">
            {[
              { id: 'all', label: 'Tất cả loại' },
              { id: 'leave_group', label: 'Nghỉ học / Về sớm' },
              { id: 'postponement', label: 'Hoãn thi' },
              { id: 'dispute', label: 'Phúc khảo' },
              { id: 'document', label: 'Giấy tờ' },
              { id: 'exemption', label: 'Miễn giảm phí' }
            ].map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => setCategoryFilter(c.id)}
                className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                  categoryFilter === c.id
                    ? 'bg-slate-900 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {c.label}
              </button>
            ))}
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-2.5 py-1 rounded-lg border border-slate-200 text-[11px] font-bold text-slate-700 bg-white focus:outline-none focus:border-blue-500"
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="need_confirm">Chờ phụ huynh ký</option>
            <option value="pending">Đang chờ xử lý</option>
            <option value="approved">Đã duyệt / Hoàn tất</option>
            <option value="rejected">Từ chối</option>
          </select>
        </div>

        {isLoading ? (
          <div className="py-10 text-center text-xs text-slate-500">Đang tải danh sách thủ tục...</div>
        ) : filteredProcedures.length === 0 ? (
          <div className="py-10 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
            Không tìm thấy thủ tục hoặc đơn từ nào phù hợp.
          </div>
        ) : (
          <div className="space-y-3.5">
            {filteredProcedures.map((proc) => {
              const badgeCls = CATEGORY_BADGE[proc.category] || 'bg-slate-100 text-slate-700 border-slate-200';
              const isDone = proc.status === 'approved' || proc.status === 'completed';
              const isRejected = proc.status === 'rejected';

              return (
                <div
                  key={proc.procedureKey}
                  className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 space-y-3"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${badgeCls}`}>
                          {proc.categoryLabel}
                        </span>
                        <span className="text-xs font-extrabold text-slate-900">{proc.title}</span>
                        {proc.requiresParentConfirm && (
                          proc.isConfirmedByParent ? (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-emerald-50 text-emerald-700">
                              <UserCheck className="w-3 h-3" />
                              Đã ký xác nhận {proc.confirmedAt ? `(${proc.confirmedAt})` : ''}
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-semibold bg-amber-50 text-amber-700">
                              <Clock className="w-3 h-3" />
                              Chờ phụ huynh ký
                            </span>
                          )
                        )}
                      </div>
                      <p className="text-xs text-slate-700">{proc.description}</p>
                      <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                        <span>Ngày gửi: {proc.createdAtFormatted}</span>
                        {proc.attachmentUrl?.startsWith('/api/parent/leave-requests/') ?
                          <LeaveAttachment url={proc.attachmentUrl} /> : proc.attachmentUrl && (
                          <a
                            href={proc.attachmentUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-blue-600 hover:underline font-semibold"
                          >
                            <FileText className="w-3 h-3" />
                            <span>Xem minh chứng đính kèm</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                      {proc.responseNote && (
                        <p className="text-[11px] text-slate-600 bg-white px-2.5 py-1.5 rounded-lg border border-slate-200/80">
                          <strong className="text-slate-700">Phản hồi:</strong> {proc.responseNote}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <span
                        className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                          isDone
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : isRejected
                            ? 'bg-rose-50 text-rose-700 border border-rose-200'
                            : 'bg-amber-50 text-amber-700 border border-amber-200'
                        }`}
                      >
                        {isDone ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : isRejected ? (
                          <XCircle className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span>{proc.statusTextVi}</span>
                      </span>

                      {proc.requiresParentConfirm && !proc.isConfirmedByParent && proc.status === 'pending' && (
                        <button
                          onClick={() => handleConfirm(proc)}
                          disabled={confirmingKey === proc.procedureKey}
                          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer shadow-xs"
                        >
                          <UserCheck className="w-3.5 h-3.5" />
                          <span>{confirmingKey === proc.procedureKey ? 'Đang ký...' : 'Ký xác nhận'}</span>
                        </button>
                      )}

                      {proc.isConfirmedByParent && selectedChild && (
                        <button
                          type="button"
                          onClick={() => parentApi.openChildProcedurePrint(selectedChild.studentId, proc.procedureKey)}
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-[11px] font-bold cursor-pointer"
                          title="In phiếu xác nhận điện tử"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>In phiếu</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Timeline Progress */}
                  {proc.timelineSteps && proc.timelineSteps.length > 0 && (
                    <div className="pt-2.5 border-t border-slate-200/70 grid grid-cols-2 sm:grid-cols-4 gap-2">
                      {proc.timelineSteps.map((step, i) => {
                        const dotCls =
                          step.state === 'completed'
                            ? 'bg-emerald-500 text-white'
                            : step.state === 'rejected'
                            ? 'bg-rose-500 text-white'
                            : step.state === 'active'
                            ? 'bg-blue-600 text-white animate-pulse'
                            : 'bg-slate-200 text-slate-500';
                        return (
                          <div key={i} className="flex items-center gap-2 text-[11px]">
                            <span className={`w-4 h-4 rounded-full flex items-center justify-center text-[9px] font-bold shrink-0 ${dotCls}`}>
                              {i + 1}
                            </span>
                            <div className="min-w-0">
                              <div className={`font-semibold truncate ${step.state === 'pending' ? 'text-slate-400' : 'text-slate-800'}`}>
                                {step.label}
                              </div>
                              {step.timestamp && (
                                <div className="text-[10px] text-slate-400 truncate">{step.timestamp}</div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal: Tạo thủ tục mới trực tiếp */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Tạo thủ tục / Đơn từ mới</h3>
                <p className="text-xs text-slate-500">
                  Áp dụng cho học sinh {selectedChild?.fullName} ({selectedChild?.className})
                </p>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitError && (
              <div className="p-2.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold">
                {submitError}
              </div>
            )}

            <form onSubmit={handleCreateSubmit} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1.5">Loại thủ tục</label>
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'leave', label: 'Xin nghỉ học' },
                    { id: 'early_leave', label: 'Xin về sớm' },
                    { id: 'document', label: 'Cấp giấy tờ' }
                  ].map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isUploading}
                      onClick={() => {
                        setNewCategory(opt.id as 'leave' | 'early_leave' | 'document');
                        if (newCategory !== opt.id) setAttachment(null);
                      }}
                      className={`p-2.5 rounded-xl border font-bold text-center cursor-pointer ${
                        newCategory === opt.id
                          ? 'border-blue-600 bg-blue-50 text-blue-800'
                          : 'border-slate-200 text-slate-600 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {newCategory === 'document' ? (
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Loại giấy tờ cần cấp</label>
                  <select
                    value={documentType}
                    onChange={(e) => setDocumentType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Giấy xác nhận đang học tại trường">Giấy xác nhận đang học tại trường</option>
                    <option value="Bản sao bảng điểm học tập">Bản sao bảng điểm học tập</option>
                    <option value="Đề nghị cấp lại thẻ học sinh">Đề nghị cấp lại thẻ học sinh</option>
                    <option value="Giấy giới thiệu chuyển sinh hoạt Đoàn / Đội">Giấy giới thiệu chuyển sinh hoạt Đoàn / Đội</option>
                  </select>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Từ ngày</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  {newCategory === 'leave' ? (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Đến ngày</label>
                      <input
                        type="date"
                        value={endDate}
                        onChange={(e) => setEndDate(e.target.value)}
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  ) : (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Thời điểm về sớm</label>
                      <input
                        type="text"
                        value={periodRange}
                        onChange={(e) => setPeriodRange(e.target.value)}
                        placeholder="VD: Sau tiết 3 (10:15)"
                        className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                      />
                    </div>
                  )}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Lý do &amp; Ghi chú *</label>
                <textarea
                  rows={3}
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="Nhập lý do chi tiết để GVCN / Phòng Giáo vụ tiếp nhận..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Đính kèm minh chứng (PDF, JPG, PNG – tối đa 5MB)</label>
                {attachment ? (
                  <div className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50 border border-blue-200">
                    <div className="flex items-center gap-2 min-w-0">
                      <FileText className="w-4 h-4 text-blue-600 shrink-0" />
                      <span className="font-semibold text-blue-800 truncate">{attachment.attachmentFileName}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setAttachment(null)}
                      className="text-slate-500 hover:text-rose-600 p-1 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                ) : (
                  <label className="flex items-center justify-center gap-2 p-2.5 border border-dashed border-slate-300 rounded-xl hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer">
                    <Upload className="w-4 h-4 text-slate-500" />
                    <span className="font-semibold text-slate-600">
                      {isUploading ? 'Đang tải tệp lên...' : 'Chọn tệp minh chứng từ máy'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,.jpg,.jpeg,.png"
                      disabled={isUploading}
                      onChange={handleUploadFile}
                      className="hidden"
                    />
                  </label>
                )}
                {uploadError && <p className="text-[11px] text-rose-600 font-semibold mt-1">{uploadError}</p>}
              </div>

              <div className="pt-2 border-t border-slate-100 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold rounded-xl cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Đang gửi...' : 'Gửi thủ tục'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
