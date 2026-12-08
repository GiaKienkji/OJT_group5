import React from 'react';
import { X, CalendarX, CheckCircle2, Clock, AlertOctagon, Plus, MapPin, Calendar, Trash2 } from 'lucide-react';
import { StudentExamPostponement } from '../types/student.types';
import { studentApi } from '../services/studentApi';
import { studentConfirm, studentToast } from './StudentFeedbackHost';

interface ExamPostponementsListModalProps {
  isOpen: boolean;
  onClose: () => void;
  postponements: StudentExamPostponement[];
  onOpenNewModal: () => void;
  onPostponementCancelled: (id: string) => void;
}

export const ExamPostponementsListModal: React.FC<ExamPostponementsListModalProps> = ({
  isOpen,
  onClose,
  postponements,
  onOpenNewModal,
  onPostponementCancelled
}) => {
  if (!isOpen) return null;

  const handleCancel = async (id: string) => {
    const ok = await studentConfirm({
      title: 'Hủy đơn xin hoãn thi',
      message: 'Bạn có chắc chắn muốn hủy đơn xin hoãn thi này?',
      confirmText: 'Hủy đơn',
      tone: 'danger'
    });
    if (!ok) return;
    try {
      await studentApi.cancelExamPostponement(id);
      onPostponementCancelled(id);
      studentToast('Đã hủy đơn xin hoãn thi thành công.', 'success');
    } catch (err: any) {
      studentToast(err.message || 'Hủy đơn thất bại', 'error');
    }
  };

  const getStatusBadge = (status: string, statusText: string) => {
    switch (status) {
      case 'approved':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5" />
            {statusText || 'Đã duyệt thi bù đợt 2'}
          </span>
        );
      case 'rejected':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-rose-100 text-rose-800 dark:bg-rose-950/60 dark:text-rose-300 border border-rose-200">
            <AlertOctagon className="w-3.5 h-3.5" />
            {statusText || 'Từ chối'}
          </span>
        );
      case 'pending':
      default:
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-100 text-amber-800 dark:bg-amber-950/60 dark:text-amber-300 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            {statusText || 'Chờ Hội đồng thi duyệt'}
          </span>
        );
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm overflow-y-auto animate-fade-in">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 rounded-2xl shadow-2xl border border-slate-200 dark:border-slate-800 my-8 overflow-hidden flex flex-col max-h-[85vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400">
              <CalendarX className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                Danh Sách Đơn Xin Hoãn Thi &amp; Thi Bù Đợt 2
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300">
                  {postponements.length} đơn
                </span>
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Theo dõi tiến độ xét duyệt và thông tin lịch thi bù chính thức từ Hội đồng thi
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

        {/* Action Bar */}
        <div className="p-4 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900 flex items-center justify-between">
          <div className="text-xs text-slate-500">
            * Học sinh cần nộp đơn trước ngày thi ít nhất 24 giờ (trừ sự cố cấp cứu đột xuất).
          </div>
          <button
            type="button"
            onClick={() => {
              onClose();
              onOpenNewModal();
            }}
            className="px-3.5 py-2 text-xs font-bold text-white bg-rose-600 hover:bg-rose-700 rounded-xl shadow-xs flex items-center gap-1.5 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Tạo đơn xin hoãn thi mới</span>
          </button>
        </div>

        {/* List of Requests */}
        <div className="p-6 overflow-y-auto flex-1 space-y-4">
          {postponements.length === 0 ? (
            <div className="text-center py-12 text-slate-400 text-xs">
              Bạn chưa có đơn xin hoãn thi nào được ghi nhận.
            </div>
          ) : (
            postponements.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 shadow-xs hover:border-slate-300 transition-all space-y-3"
              >
                {/* Header row */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-2 border-b border-slate-100 dark:border-slate-800">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      {item.subjectName}
                    </span>
                    <span className="text-xs text-slate-500 font-medium">
                      ({item.examTitle})
                    </span>
                  </div>
                  <div>{getStatusBadge(item.status, item.statusTextVi)}</div>
                </div>

                {/* Details */}
                <div className="text-xs space-y-1.5 text-slate-600 dark:text-slate-300">
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lịch thi gốc bị hoãn:</span>
                    <span className="font-semibold text-slate-700 dark:text-slate-200">{item.originalExamDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-400">Lý do trình bày:</span>
                    <span className="font-medium text-slate-700 dark:text-slate-200 text-right max-w-sm">{item.reason}</span>
                  </div>
                  {item.attachmentFileName && (
                    <div className="flex justify-between">
                      <span className="text-slate-400">Minh chứng đính kèm:</span>
                      <span className="text-blue-600 font-medium underline underline-offset-2">{item.attachmentFileName}</span>
                    </div>
                  )}
                </div>

                {/* Approved Makeup Schedule Card */}
                {item.status === 'approved' && item.makeupExamDate && (
                  <div className="p-3 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/40 text-xs space-y-1.5">
                    <div className="font-bold text-emerald-900 dark:text-emerald-200 flex items-center gap-1.5">
                      <Calendar className="w-4 h-4 text-emerald-600" />
                      <span>Thông tin lịch thi bù chính thức (Đợt 2):</span>
                    </div>
                    <div className="grid grid-cols-2 gap-2 text-emerald-800 dark:text-emerald-300 pt-1">
                      <div>
                        Thời gian: <strong>{item.makeupExamDate}</strong>
                      </div>
                      <div className="flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        Phòng thi: <strong>{item.makeupRoomName || 'B102'}</strong>
                      </div>
                    </div>
                    {item.reviewerNote && (
                      <div className="text-[11px] text-emerald-700 dark:text-emerald-300/90 pt-1 border-t border-emerald-200/60">
                        <strong>Ý kiến Hội đồng:</strong> {item.reviewerNote}
                      </div>
                    )}
                  </div>
                )}

                {/* Footer / Cancel Button */}
                <div className="flex items-center justify-between text-[11px] text-slate-400 pt-1">
                  <span>Ngày gửi đơn: {new Date(item.createdAt).toLocaleDateString('vi-VN')}</span>
                  {item.status === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleCancel(item.id)}
                      className="text-rose-600 hover:text-rose-700 font-bold flex items-center gap-1"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Hủy đơn</span>
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-800 rounded-xl transition-colors"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
};
