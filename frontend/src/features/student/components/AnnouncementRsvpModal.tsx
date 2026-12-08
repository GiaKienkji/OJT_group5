import React, { useState } from 'react';
import { X, Calendar, User, Phone, MessageSquare, CheckCircle, Send, Sparkles } from 'lucide-react';
import { AnnouncementItem, AnnouncementRsvpInput } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface AnnouncementRsvpModalProps {
  isOpen: boolean;
  onClose: () => void;
  announcement: AnnouncementItem | null;
  onSuccess: (data: {
    activityName: string;
    participationType: 'individual' | 'class_representative';
    contactPhone?: string;
    notes?: string;
    submittedAt: string;
  }) => void;
}

export const AnnouncementRsvpModal: React.FC<AnnouncementRsvpModalProps> = ({
  isOpen,
  onClose,
  announcement,
  onSuccess
}) => {
  if (!isOpen || !announcement) return null;

  // Derive suggested options from announcement tableRows if available
  const suggestedActivities = announcement.tableRows && announcement.tableRows.length > 0
    ? announcement.tableRows.map((r) => r.col1)
    : ['Hoạt động chung', 'Tiết mục văn nghệ', 'Giải thể thao giao lưu', 'Đăng ký thành viên CLB'];

  const [selectedActivity, setSelectedActivity] = useState<string>(suggestedActivities[0] || 'Hoạt động chung');
  const [participationType, setParticipationType] = useState<'individual' | 'class_representative'>('individual');
  const [contactPhone, setContactPhone] = useState<string>('0912 345 678');
  const [notes, setNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);

    const payload: AnnouncementRsvpInput = {
      activityName: selectedActivity,
      participationType,
      contactPhone,
      notes
    };

    try {
      await studentApi.rsvpAnnouncement(announcement.id, payload);
      const submittedAt = new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }) + ' ' + new Date().toLocaleDateString('vi-VN');
      onSuccess({
        activityName: selectedActivity,
        participationType,
        contactPhone,
        notes,
        submittedAt
      });
      onClose();
    } catch (err) {
      console.error('RSVP submission error', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-lg overflow-hidden animate-zoom-in">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-gradient-to-r from-indigo-600 to-blue-600 text-white flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-white/20 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-amber-200" />
            </div>
            <div>
              <h3 className="font-extrabold text-sm sm:text-base">
                Đăng Ký Tham Gia Hoạt Động (RSVP)
              </h3>
              <p className="text-xs text-blue-100 truncate max-w-xs">
                {announcement.title}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 space-y-4 text-xs">
          {/* Thông tin học sinh */}
          <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
            <div className="flex justify-between text-slate-500">
              <span>Học sinh:</span>
              <strong className="text-slate-800">Nguyễn Minh Anh (HS230145)</strong>
            </div>
            <div className="flex justify-between text-slate-500">
              <span>Chi đoàn / Lớp:</span>
              <strong className="text-blue-600">Lớp 11A1</strong>
            </div>
          </div>

          {/* Chọn hoạt động tham gia */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              <span>Hạng mục / Hoạt động đăng ký <span className="text-rose-500">*</span></span>
            </label>
            <select
              value={selectedActivity}
              onChange={(e) => setSelectedActivity(e.target.value)}
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all cursor-pointer"
            >
              {suggestedActivities.map((act, idx) => (
                <option key={idx} value={act}>
                  {act}
                </option>
              ))}
            </select>
          </div>

          {/* Hình thức tham gia */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <User className="w-3.5 h-3.5 text-blue-600" />
              <span>Tư cách tham gia <span className="text-rose-500">*</span></span>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setParticipationType('individual')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  participationType === 'individual'
                    ? 'border-blue-500 bg-blue-50/80 text-blue-900 font-bold ring-2 ring-blue-500/20'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Cá nhân</span>
                  {participationType === 'individual' && <CheckCircle className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <span className="text-[10px] text-slate-400 font-normal mt-1">Đăng ký độc lập</span>
              </button>

              <button
                type="button"
                onClick={() => setParticipationType('class_representative')}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex flex-col justify-between ${
                  participationType === 'class_representative'
                    ? 'border-blue-500 bg-blue-50/80 text-blue-900 font-bold ring-2 ring-blue-500/20'
                    : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50 font-medium'
                }`}
              >
                <div className="flex items-center justify-between">
                  <span>Đại diện Chi đoàn</span>
                  {participationType === 'class_representative' && <CheckCircle className="w-3.5 h-3.5 text-blue-600" />}
                </div>
                <span className="text-[10px] text-slate-400 font-normal mt-1">Thay mặt tập thể 11A1</span>
              </button>
            </div>
          </div>

          {/* Số điện thoại */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <Phone className="w-3.5 h-3.5 text-blue-600" />
              <span>Số điện thoại liên hệ</span>
            </label>
            <input
              type="text"
              value={contactPhone}
              onChange={(e) => setContactPhone(e.target.value)}
              placeholder="09xx xxx xxx"
              className="w-full bg-white border border-slate-200 rounded-xl px-3.5 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all"
            />
          </div>

          {/* Ghi chú / Đề xuất */}
          <div className="space-y-1.5">
            <label className="font-bold text-slate-700 flex items-center gap-1.5">
              <MessageSquare className="w-3.5 h-3.5 text-blue-600" />
              <span>Ghi chú / Danh sách thành viên cùng tham gia</span>
            </label>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="VD: Tiết mục song ca cùng bạn Tuấn Kiệt, cần chuẩn bị 2 micro không dây..."
              className="w-full bg-white border border-slate-200 rounded-xl p-3 text-xs font-medium text-slate-800 placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15 transition-all resize-none"
            />
          </div>

          {/* Actions */}
          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold transition-all shadow-sm flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{isSubmitting ? 'Đang gửi...' : 'Gửi phiếu đăng ký'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
