import React, { useEffect, useState } from 'react';
import { 
  Check, 
  X, 
  RefreshCw, 
  Search, 
  CheckCircle2, 
  AlertCircle
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ApprovalRequestItem } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';

interface ApprovalCenterPageProps {
  initialRequestId?: string;
}

export const ApprovalCenterPage: React.FC<ApprovalCenterPageProps> = ({ initialRequestId }) => {
  const { showToast } = useToast();
  const [requests, setRequests] = useState<ApprovalRequestItem[]>([]);
  const [statusFilter, setStatusFilter] = useState<string>('pending');
  const [typeFilter, setTypeFilter] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedRequest, setSelectedRequest] = useState<ApprovalRequestItem | null>(null);
  const [decisionModal, setDecisionModal] = useState<{ open: boolean; type: 'approved' | 'rejected' }>({ open: false, type: 'approved' });
  const [decisionNote, setDecisionNote] = useState('');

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
    return r.title.toLowerCase().includes(term) || r.requesterName.toLowerCase().includes(term) || r.requestCode.toLowerCase().includes(term);
  });

  const handleDecisionSubmit = () => {
    if (!selectedRequest) return;
    try {
      schoolDataStore.processApprovalDecision(
        selectedRequest.id,
        decisionModal.type,
        decisionNote,
        'Thầy Trần Hiệu Trưởng'
      );
      showToast(
        decisionModal.type === 'approved' 
          ? `Đã phê duyệt thành công hồ sơ ${selectedRequest.requestCode}` 
          : `Đã từ chối hồ sơ ${selectedRequest.requestCode}`,
        decisionModal.type === 'approved' ? 'success' : 'warning'
      );
      setDecisionModal({ open: false, type: 'approved' });
      setDecisionNote('');
    } catch (err: any) {
      showToast(err.message || 'Lỗi xử lý hồ sơ', 'error');
    }
  };

  const pendingCount = schoolDataStore.getApprovals({ status: 'pending' }).length;

  return (
    <div className="p-8 space-y-6 bg-slate-50 min-h-screen">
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
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  statusFilter === tab.id ? 'bg-white text-indigo-700' : 'bg-rose-500 text-white'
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
              className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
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
        <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-200 shadow-xs divide-y divide-slate-100 overflow-hidden">
          {filteredRequests.length === 0 ? (
            <div className="p-12 text-center text-slate-400 text-xs">
              Không có hồ sơ nào phù hợp với bộ lọc hiện tại.
            </div>
          ) : (
            filteredRequests.map((r) => {
              const isSelected = selectedRequest?.id === r.id;
              return (
                <div
                  key={r.id}
                  onClick={() => setSelectedRequest(r)}
                  className={`p-4 cursor-pointer transition-all ${
                    isSelected 
                      ? 'bg-indigo-50/70 border-l-4 border-indigo-600' 
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="font-mono text-[11px] text-indigo-700 font-bold bg-indigo-50 px-2 py-0.5 rounded">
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

        {/* Right Column: Official Document View */}
        <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 shadow-xs p-6 space-y-6">
          {selectedRequest ? (
            <div>
              {/* Document Header & Actions */}
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="font-mono text-xs font-bold text-indigo-600">{selectedRequest.requestCode}</span>
                    <span className="text-[10px] px-2 py-0.5 rounded bg-slate-100 font-semibold text-slate-600">
                      {selectedRequest.requestTypeNameVi}
                    </span>
                  </div>
                  <h3 className="text-base font-bold text-slate-900">{selectedRequest.title}</h3>
                </div>

                {selectedRequest.status === 'pending' && (
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      onClick={() => setDecisionModal({ open: true, type: 'rejected' })}
                      className="px-3.5 py-2 bg-rose-50 text-rose-600 hover:bg-rose-100 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all border border-rose-200"
                    >
                      <X className="w-4 h-4" />
                      <span>Không duyệt</span>
                    </button>
                    <button
                      onClick={() => setDecisionModal({ open: true, type: 'approved' })}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-sm"
                    >
                      <Check className="w-4 h-4" />
                      <span>Phê duyệt</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Official Academic Paper Style Preview */}
              <div className="mt-4 p-6 bg-slate-50/80 rounded-2xl border border-slate-200 space-y-4 font-sans text-xs">
                {/* School Letterhead */}
                <div className="flex items-start justify-between border-b border-slate-200 pb-3 text-[11px]">
                  <div>
                    <div className="font-bold text-slate-800 uppercase tracking-wide">Trường THPT Chuyên Thực Nghiệm SOMS</div>
                    <div className="text-slate-500">Mã trường: THPT-SOMS-HN</div>
                  </div>
                  <div className="text-right">
                    <div className="font-bold text-slate-800 uppercase">Cộng hòa Xã hội Chủ nghĩa Việt Nam</div>
                    <div className="text-slate-500 italic">Độc lập - Tự do - Hạnh phúc</div>
                  </div>
                </div>

                {/* Document Title */}
                <div className="text-center py-2">
                  <div className="text-sm font-bold text-slate-900 uppercase">PHIẾU TRÌNH BAN GIÁM HIỆU XÉT DUYỆT</div>
                  <div className="text-[11px] text-slate-500 italic mt-0.5">Số: {selectedRequest.requestCode} • Ngày {new Date(selectedRequest.createdAt).toLocaleDateString('vi-VN')}</div>
                </div>

                {/* Metadata Table */}
                <div className="grid grid-cols-2 gap-3 bg-white p-3.5 rounded-xl border border-slate-200">
                  <div>
                    <span className="text-slate-400 block text-[11px]">Người đề xuất:</span>
                    <span className="font-bold text-slate-800">{selectedRequest.requesterName}</span>
                    <span className="text-slate-500 text-[11px] block">({selectedRequest.requesterRole})</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block text-[11px]">Tình trạng hiện tại:</span>
                    <span className={`inline-block mt-0.5 font-bold px-2 py-0.5 rounded text-[10px] ${
                      selectedRequest.status === 'pending'
                        ? 'bg-amber-100 text-amber-800'
                        : selectedRequest.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-800'
                          : 'bg-rose-100 text-rose-800'
                    }`}>
                      {selectedRequest.status === 'pending' ? 'Chờ Hiệu trưởng ký' : selectedRequest.status === 'approved' ? 'Hiệu trưởng đã phê duyệt' : 'Không phê duyệt'}
                    </span>
                  </div>
                </div>

                {/* Description Body */}
                <div className="bg-white p-4 rounded-xl border border-slate-200 space-y-2">
                  <div className="font-bold text-slate-800 uppercase text-[11px] tracking-wide">Nội dung tờ trình chi tiết:</div>
                  <div className="text-slate-700 leading-relaxed whitespace-pre-line text-xs">
                    {selectedRequest.description}
                  </div>
                </div>

                {/* Audit & Signatures Trail */}
                <div className="space-y-2 pt-2">
                  <div className="font-bold text-slate-800 uppercase text-[11px] tracking-wide">Tiến trình thẩm định & Phê duyệt:</div>
                  <div className="space-y-2">
                    {selectedRequest.histories.map((h) => (
                      <div key={h.id} className="p-3 bg-white rounded-xl border border-slate-200 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 font-bold flex items-center justify-center text-[10px]">
                            ✓
                          </div>
                          <div>
                            <span className="font-bold text-slate-800">{h.actorName}</span>: <span className="text-slate-600">{h.note || h.action}</span>
                          </div>
                        </div>
                        <span className="text-[10px] text-slate-400 font-mono">
                          {new Date(h.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {new Date(h.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-16 text-center text-slate-400 text-xs">
              Vui lòng chọn một hồ sơ từ danh sách bên trái để xem phiếu trình chi tiết.
            </div>
          )}
        </div>
      </div>

      {/* Decision Confirmation Modal */}
      {decisionModal.open && selectedRequest && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              {decisionModal.type === 'approved' ? (
                <>
                  <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                  <span>Xác nhận Phê duyệt Hồ sơ</span>
                </>
              ) : (
                <>
                  <AlertCircle className="w-5 h-5 text-rose-600" />
                  <span>Xác nhận Từ chối Hồ sơ</span>
                </>
              )}
            </h3>
            
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn đang thực hiện {decisionModal.type === 'approved' ? 'phê duyệt' : 'từ chối'} đối với phiếu trình: 
              <strong className="block text-slate-900 mt-1 font-semibold">{selectedRequest.title}</strong>
            </p>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Ý kiến chỉ đạo / Ghi chú của Ban Giám hiệu:
              </label>
              <textarea
                rows={3}
                value={decisionNote}
                onChange={(e) => setDecisionNote(e.target.value)}
                placeholder={decisionModal.type === 'approved' ? 'Ví dụ: Đồng ý, giao Tổ chuyên môn bố trí dạy bù...' : 'Nhập lý do từ chối...'}
                className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => setDecisionModal({ open: false, type: 'approved' })}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleDecisionSubmit}
                className={`px-4 py-2 text-white rounded-xl text-xs font-semibold shadow-xs ${
                  decisionModal.type === 'approved' 
                    ? 'bg-indigo-600 hover:bg-indigo-500' 
                    : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                Xác nhận {decisionModal.type === 'approved' ? 'Ký duyệt' : 'Từ chối'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
