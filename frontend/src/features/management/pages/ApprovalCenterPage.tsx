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
  Inbox
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ApprovalRequestItem } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';
import { EmptyState } from '../../../components/EmptyState';

interface ApprovalCenterPageProps {
  initialRequestId?: string;
}

const quickRejectReasons = [
  'Trùng lịch giảng dạy / phòng học với lớp khác',
  'Hồ sơ chưa đính kèm đủ minh chứng y tế hợp lệ',
  'Chưa có ý kiến xác nhận của Tổ trưởng chuyên môn',
  'Đề xuất kinh phí vượt định mức cho phép học kỳ I',
  'Không phù hợp với kế hoạch phân công năm học'
];

export const ApprovalCenterPage: React.FC<ApprovalCenterPageProps> = ({ initialRequestId }) => {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequestItem | null>(null);

  // Decision Modals
  const [showApproveModal, setShowApproveModal] = useState(false);
  const [showRejectModal, setShowRejectModal] = useState(false);
  const [approveNote, setApproveNote] = useState('Đồng ý phê duyệt tờ trình.');
  const [rejectReason, setRejectReason] = useState('');

  const loadRequests = () => {
    const list = schoolDataStore.getApprovals({
      status: statusFilter || undefined,
      requestType: typeFilter || undefined
    });
    setRequests(list);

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
    if (!searchTerm.trim()) return true;
    const term = searchTerm.toLowerCase();
    return (
      r.title.toLowerCase().includes(term) || 
      r.requesterName.toLowerCase().includes(term) || 
      r.requestCode.toLowerCase().includes(term)
    );
  });

  // Handle Approve
  const handleConfirmApprove = () => {
    if (!selectedRequest) return;
    schoolDataStore.processApprovalDecision(
      selectedRequest.id,
      'approved',
      approveNote,
      'Thầy Trần Hiệu Trưởng'
    );
    showToast(`Đã ký duyệt phê duyệt điện tử hồ sơ [${selectedRequest.requestCode}] thành công!`, 'success');
    setShowApproveModal(false);
  };

  // Handle Reject
  const handleConfirmReject = () => {
    if (!selectedRequest) return;
    if (!rejectReason.trim()) {
      showToast('Bắt buộc phải nhập lý do từ chối hồ sơ', 'error');
      return;
    }

    schoolDataStore.processApprovalDecision(
      selectedRequest.id,
      'rejected',
      rejectReason.trim(),
      'Thầy Trần Hiệu Trưởng'
    );
    showToast(`Đã từ chối hồ sơ [${selectedRequest.requestCode}] với lý do: "${rejectReason.trim()}"`, 'warning');
    setShowRejectModal(false);
    setRejectReason('');
  };

  const pendingCount = schoolDataStore.getApprovals({ status: 'pending' }).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Trung tâm Xét duyệt Hồ sơ & Đơn từ</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xem xét và ký duyệt điện tử các tờ trình xin nghỉ phép, đổi tiết dạy thay, mượn phòng học và đề xuất mua sắm CSVC.
          </p>
        </div>

        <button
          onClick={loadRequests}
          className="p-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-xl transition-all shadow-xs"
          title="Tải lại danh sách"
        >
          <RefreshCw className="w-4 h-4" />
        </button>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {[
            { id: 'pending', label: 'Chờ BGH duyệt', count: pendingCount },
            { id: 'approved', label: 'Đã phê duyệt' },
            { id: 'rejected', label: 'Đã từ chối' },
            { id: '', label: 'Tất cả hồ sơ' }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  statusFilter === tab.id ? 'bg-white text-blue-700' : 'bg-rose-500 text-white'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3 w-full sm:w-auto">
          <div className="relative flex-1 sm:w-64">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Tìm theo tiêu đề, người gửi..."
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
            />
          </div>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
          >
            <option value="">-- Tất cả nhóm văn bản --</option>
            <option value="teacher_leave">Đơn xin nghỉ phép & Dạy thay</option>
            <option value="room_change">Điều chỉnh phòng học & TKB</option>
            <option value="facility_purchase">Bảo trì & Mua sắm CSVC</option>
            <option value="student_leave">Đơn xin nghỉ học của học sinh</option>
            <option value="academic_plan">Kế hoạch tổ chuyên môn</option>
          </select>
        </div>
      </div>

      {/* Content Split: List on Left, Official Document on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Request List */}
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden max-h-[800px] overflow-y-auto">
          {filteredRequests.length === 0 ? (
            <EmptyState
              icon={Inbox}
              title="Không có hồ sơ nào"
              description="Hiện không có tờ trình nào phù hợp với bộ lọc tìm kiếm được chọn."
            />
          ) : (
            filteredRequests.map((r) => {
              const isSelected = selectedRequest?.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRequest(r)}
                  className={`p-4 cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-blue-50/70 border-l-4 border-blue-600' 
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-blue-700 font-bold bg-blue-50 px-2 py-0.5 rounded">
                      {r.requestCode}
                    </span>
                    <span className={`text-[10px] font-semibold px-2.5 py-0.5 rounded-full ${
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
                  <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2.5">
                    <span className="font-medium text-slate-700">{r.requesterName} ({r.requesterRole})</span>
                    <span>{new Date(r.createdAt).toLocaleDateString('vi-VN')}</span>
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
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-blue-600">{selectedRequest.requestCode}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-600">
                      {selectedRequest.requestTypeNameVi}
                    </span>
                    <span className={`text-[10px] px-2 py-0.5 rounded font-bold ${
                      selectedRequest.priority === 'urgent'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : selectedRequest.priority === 'high'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-slate-100 text-slate-600'
                    }`}>
                      Ưu tiên: {selectedRequest.priority === 'urgent' ? 'Khẩn cấp' : selectedRequest.priority === 'high' ? 'Cao' : 'Bình thường'}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-base leading-snug">{selectedRequest.title}</h3>
                </div>

                {/* Approve/Reject Action Buttons */}
                {selectedRequest.status === 'pending' ? (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setShowRejectModal(true)}
                      className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-colors border border-rose-200"
                    >
                      <X className="w-4 h-4" />
                      <span>Không duyệt</span>
                    </button>

                    <button
                      onClick={() => setShowApproveModal(true)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors"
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

              {/* Requester Identity Info */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 my-4 p-3 bg-slate-50/80 rounded-xl border border-slate-100 text-xs">
                <div>
                  <span className="text-[11px] text-slate-400 block">Người làm đơn</span>
                  <span className="font-bold text-slate-800">{selectedRequest.requesterName}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Vị trí / Chức vụ</span>
                  <span className="font-medium text-slate-700">{selectedRequest.requesterRole || 'Giáo viên'}</span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-400 block">Ngày nộp văn bản</span>
                  <span className="font-medium text-slate-700">{new Date(selectedRequest.createdAt).toLocaleString('vi-VN')}</span>
                </div>
              </div>

              {/* Official Document Body */}
              <div className="space-y-3 pb-6 border-b border-slate-100">
                <span className="text-xs font-bold text-slate-700 uppercase tracking-wider block">Nội dung tờ trình chi tiết</span>
                <div className="p-4 bg-slate-50/50 rounded-xl border border-slate-200 text-xs text-slate-700 leading-relaxed whitespace-pre-line font-sans">
                  {selectedRequest.description}
                </div>
              </div>

              {/* TIMELINE LỊCH SỬ XỬ LÝ (MGT-35) */}
              <div className="pt-4 space-y-4">
                <div className="flex items-center gap-2">
                  <History className="w-4 h-4 text-blue-600" />
                  <h4 className="text-xs font-bold text-slate-800 uppercase tracking-wider">
                    Timeline Lịch sử Xử lý & Phê duyệt (MGT-35)
                  </h4>
                </div>

                <div className="relative pl-6 space-y-5 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                  {selectedRequest.histories.map((hist, idx) => {
                    const isInitiate = hist.action === 'KHỞI_TẠO';
                    const isApprove = hist.action.includes('PHÊ_DUYỆT') || hist.action.includes('DUYỆT');
                    const isReject = hist.action.includes('TỪ_CHỐI');

                    return (
                      <div key={hist.id || idx} className="relative group">
                        {/* Dot indicator */}
                        <div className={`absolute -left-[19px] top-1 w-3.5 h-3.5 rounded-full border-2 border-white ring-2 ring-slate-100 flex items-center justify-center ${
                          isReject
                            ? 'bg-rose-600 ring-rose-200'
                            : isApprove
                            ? 'bg-emerald-600 ring-emerald-200'
                            : 'bg-blue-600 ring-blue-200'
                        }`} />

                        <div className="bg-slate-50/70 p-3 rounded-xl border border-slate-200/80 text-xs space-y-1">
                          <div className="flex items-center justify-between">
                            <span className="font-bold text-slate-900">
                              {isInitiate 
                                ? '1. Nộp hồ sơ khởi tạo' 
                                : isReject 
                                ? 'Ban Giám Hiệu từ chối đơn' 
                                : isApprove && idx === selectedRequest.histories.length - 1 && selectedRequest.status === 'approved'
                                ? 'Ban Giám Hiệu Phê duyệt chính thức'
                                : 'Xác nhận của Tổ chuyên môn / Giáo vụ'}
                            </span>
                            <span className="text-[10px] text-slate-400 font-mono">
                              {new Date(hist.createdAt).toLocaleString('vi-VN')}
                            </span>
                          </div>

                          <div className="text-[11px] text-slate-600 flex items-center gap-1.5">
                            <User className="w-3 h-3 text-slate-400" />
                            <span>Người thực hiện: <strong className="text-slate-700">{hist.actorName}</strong></span>
                          </div>

                          {hist.note && (
                            <div className="text-[11px] text-slate-500 bg-white p-2 rounded-lg border border-slate-100 mt-1 italic">
                              "{hist.note}"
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
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Xác nhận Phê duyệt Điện tử</h3>
                  <p className="text-xs text-slate-500">Mã: {selectedRequest.requestCode}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowApproveModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600 leading-relaxed">
                Bạn đang thực hiện quyền Ban Giám Hiệu để phê duyệt hồ sơ: <strong>{selectedRequest.title}</strong> của <strong>{selectedRequest.requesterName}</strong>.
              </p>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Ghi chú phê duyệt (Tùy chọn)</label>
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
                Hủy
              </button>
              <button
                type="button"
                onClick={handleConfirmApprove}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                Ký duyệt ngay
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: BẮT BUỘC NHẬP LÝ DO TỪ CHỐI */}
      {showRejectModal && selectedRequest && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center">
                  <AlertCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Từ chối Hồ sơ & Nêu rõ lý do</h3>
                  <p className="text-xs text-slate-500">Mã: {selectedRequest.requestCode}</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowRejectModal(false); setRejectReason(''); }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <p className="text-xs text-slate-600">
                Để đảm bảo tính minh bạch, Ban Giám Hiệu <strong>bắt buộc phải ghi rõ lý do từ chối</strong> để người gửi ({selectedRequest.requesterName}) nắm rõ căn cứ xử lý.
              </p>

              {/* Quick reject pills */}
              <div>
                <span className="text-[11px] font-bold text-slate-600 block mb-1.5">Gợi ý lý do từ chối nhanh:</span>
                <div className="flex flex-wrap gap-1.5">
                  {quickRejectReasons.map((reason, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => setRejectReason(reason)}
                      className="px-2.5 py-1 text-[11px] bg-slate-100 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-200 border border-slate-200 rounded-lg text-slate-700 transition-colors text-left"
                    >
                      {reason}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Nội dung lý do từ chối *
                </label>
                <textarea
                  rows={3}
                  required
                  placeholder="Nhập chi tiết căn cứ không phê duyệt hồ sơ này..."
                  value={rejectReason}
                  onChange={e => setRejectReason(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-rose-500"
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
                className="px-5 py-2 bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-colors"
              >
                Xác nhận Không duyệt
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
