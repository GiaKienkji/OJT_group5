import React from 'react';
import { X, Clock, CheckCircle2, XCircle, AlertCircle, Trash2, Plus, MessageSquare } from 'lucide-react';
import { StudentGradeDispute } from '../types/student.types';
import { studentApi } from '../services/studentApi';
import { studentConfirm, studentToast } from './StudentFeedbackHost';

interface GradeDisputesListModalProps {
  isOpen: boolean;
  onClose: () => void;
  disputes: StudentGradeDispute[];
  onOpenNewModal: () => void;
  onDisputeCancelled: (id: string) => void;
}

export const GradeDisputesListModal: React.FC<GradeDisputesListModalProps> = ({
  isOpen,
  onClose,
  disputes,
  onOpenNewModal,
  onDisputeCancelled
}) => {
  const [cancellingId, setCancellingId] = React.useState<string | null>(null);

  if (!isOpen) return null;

  const handleCancel = async (id: string) => {
    const ok = await studentConfirm({
      title: 'Hủy đơn phúc khảo',
      message: 'Bạn có chắc chắn muốn hủy đơn phúc khảo này không?',
      confirmText: 'Hủy đơn',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      setCancellingId(id);
      await studentApi.cancelGradeDispute(id);
      onDisputeCancelled(id);
      studentToast('Đã hủy đơn phúc khảo thành công.', 'success');
    } catch (err: any) {
      studentToast(err.message || 'Không thể hủy đơn phúc khảo.', 'error');
    } finally {
      setCancellingId(null);
    }
  };

  const getStatusBadge = (status: string, textVi: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <CheckCircle2 className="w-3 h-3" />
            {textVi || 'Đã chấp thuận'}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
            <XCircle className="w-3 h-3" />
            {textVi || 'Giữ nguyên điểm'}
          </span>
        );
      case 'in_review':
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
            <Clock className="w-3 h-3" />
            {textVi || 'Đang chấm lại'}
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1 text-[11px] font-bold px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200">
            <AlertCircle className="w-3 h-3" />
            {textVi || 'Chờ GVBM xem xét'}
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-3xl border border-slate-200/90 shadow-2xl max-w-2xl w-full overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="px-6 py-4.5 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="font-black text-lg text-slate-900 tracking-tight">Lịch Sử Đơn Phúc Khảo Điểm</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Theo dõi tiến độ xử lý và phản hồi từ các Giáo viên bộ môn
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => {
                onClose();
                onOpenNewModal();
              }}
              className="px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              Nộp đơn mới
            </button>
            <button
              onClick={onClose}
              className="w-8 h-8 rounded-full bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-600 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* List Body */}
        <div className="p-6 overflow-y-auto space-y-3.5 flex-1">
          {disputes.length === 0 ? (
            <div className="text-center py-12 space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-100 text-slate-400 mx-auto flex items-center justify-center">
                <MessageSquare className="w-6 h-6" />
              </div>
              <p className="text-sm font-bold text-slate-700">Chưa có đơn phúc khảo nào</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                Nếu bạn thấy bài thi hoặc cột điểm nào chưa chuẩn xác, hãy nhấn nút "Nộp đơn mới" để gửi yêu cầu tới giáo viên.
              </p>
            </div>
          ) : (
            disputes.map((d) => (
              <div
                key={d.id}
                className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-slate-300 transition-all space-y-2.5"
              >
                {/* Top Row */}
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="font-black text-sm text-slate-900">{d.subjectName}</span>
                    <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-blue-100/70 text-blue-800">
                      {d.gradeComponent}
                    </span>
                    <span className="text-xs text-slate-400 font-medium">• {d.semester} ({d.academicYear})</span>
                  </div>
                  <div>{getStatusBadge(d.status, d.statusTextVi)}</div>
                </div>

                {/* Score stats */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-2.5 rounded-xl bg-white border border-slate-100 text-xs">
                  <div>
                    <span className="text-slate-400 font-medium">Điểm ban đầu:</span>
                    <span className="ml-1.5 font-black text-slate-800 font-mono">{d.currentScore}</span>
                  </div>
                  {d.expectedScore && (
                    <div>
                      <span className="text-slate-400 font-medium">Kỳ vọng:</span>
                      <span className="ml-1.5 font-black text-blue-600 font-mono">{d.expectedScore}</span>
                    </div>
                  )}
                  {d.newScore && (
                    <div>
                      <span className="text-slate-400 font-medium">Điểm sau phúc khảo:</span>
                      <span className="ml-1.5 font-black text-emerald-600 font-mono">{d.newScore}</span>
                    </div>
                  )}
                </div>

                {/* Reason */}
                <div className="text-xs text-slate-700 leading-relaxed bg-white/70 p-2.5 rounded-xl border border-slate-100/80">
                  <span className="font-bold text-slate-800">Lý do: </span>
                  {d.reason}
                </div>

                {/* Resolution Note if any */}
                {d.resolutionNote && (
                  <div className="text-xs text-emerald-800 bg-emerald-50/80 p-2.5 rounded-xl border border-emerald-100">
                    <span className="font-bold">Kết quả từ GVBM: </span>
                    {d.resolutionNote}
                  </div>
                )}

                {/* Bottom Row */}
                <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400">
                  <span>Gửi lúc: {d.createdAt}</span>
                  {d.status === 'pending' && (
                    <button
                      onClick={() => handleCancel(d.id)}
                      disabled={cancellingId === d.id}
                      className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1 cursor-pointer transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      {cancellingId === d.id ? 'Đang hủy...' : 'Hủy đơn'}
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-100 bg-slate-50 flex items-center justify-between text-xs text-slate-500">
          <span>Quy chế: Thời hạn nộp phúc khảo trong vòng 10 ngày kể từ khi công bố điểm.</span>
          <button
            onClick={onClose}
            className="px-4 py-1.5 rounded-xl bg-white border border-slate-200 text-slate-700 font-bold hover:bg-slate-100 cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
