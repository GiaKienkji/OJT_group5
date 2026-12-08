import React, { useState, useEffect } from 'react';
import {
  X,
  Send,
  Upload,
  FileText,
  BarChart3,
  Trash2,
  CheckCircle2,
  Eye,
  Megaphone
} from 'lucide-react';
import { parentApi } from '../services/parentApi';
import {
  AnnouncementAttachment,
  AnnouncementReadStats,
  LinkedChild
} from '../types/parent.types';

interface SchoolAnnouncementsManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  selectedChild: LinkedChild | null;
  selectedYear: string;
  onChanged: () => void;
}

export const SchoolAnnouncementsManagerModal: React.FC<SchoolAnnouncementsManagerModalProps> = ({
  isOpen,
  onClose,
  selectedChild,
  selectedYear,
  onChanged
}) => {
  const [tab, setTab] = useState<'compose' | 'stats'>('compose');

  // Compose form state
  const [title, setTitle] = useState('');
  const [sender, setSender] = useState('Ban Giám hiệu Nhà trường');
  const [categoryGroup, setCategoryGroup] = useState('general');
  const [targetScope, setTargetScope] = useState<'all' | 'child'>('all');
  const [isImportant, setIsImportant] = useState(false);
  const [content, setContent] = useState('');
  const [attachments, setAttachments] = useState<AnnouncementAttachment[]>([]);
  const [isUploading, setIsUploading] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Stats state
  const [stats, setStats] = useState<AnnouncementReadStats[]>([]);
  const [isLoadingStats, setIsLoadingStats] = useState(false);

  const loadStats = async () => {
    setIsLoadingStats(true);
    try {
      const data = await parentApi.getAnnouncementStats();
      setStats(data);
    } finally {
      setIsLoadingStats(false);
    }
  };

  useEffect(() => {
    if (isOpen && tab === 'stats') {
      void loadStats();
    }
  }, [isOpen, tab]);

  if (!isOpen) return null;

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setErrorMsg(null);
    setIsUploading(true);
    try {
      const uploaded = await parentApi.uploadAnnouncementAttachment(file);
      setAttachments((prev) => [...prev, uploaded]);
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể tải tệp đính kèm.');
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handlePublish = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !content.trim()) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    try {
      await parentApi.createAnnouncement({
        title: title.trim(),
        sender: sender.trim(),
        content: content.trim(),
        categoryGroup,
        isImportant,
        studentId: targetScope === 'child' ? selectedChild?.studentId : undefined,
        academicYear: selectedYear,
        attachments
      });
      setTitle('');
      setContent('');
      setAttachments([]);
      setIsImportant(false);
      setSuccessMsg('Đã đăng thông báo thành công tới Phụ huynh!');
      onChanged();
      window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    } catch (err: any) {
      setErrorMsg(err?.message || 'Không thể đăng thông báo.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (id: string) => {
    const ok = await parentApi.deleteAnnouncement(id);
    if (ok) {
      setStats((prev) => prev.filter((s) => s.announcementId !== id));
      onChanged();
      window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl max-w-3xl w-full max-h-[90vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden">
        {/* Header */}
        <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Megaphone className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-base">
                Cổng Nhà trường / GVCN – Quản trị Thông báo
              </h3>
              <p className="text-xs text-slate-500">
                Soạn thông báo mới gửi phụ huynh và theo dõi tỷ lệ đọc / xác nhận
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-slate-100 flex items-center gap-2 bg-slate-50/50">
          <button
            type="button"
            onClick={() => setTab('compose')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              tab === 'compose'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <Send className="w-3.5 h-3.5" />
            <span>Soạn &amp; Đăng thông báo</span>
          </button>
          <button
            type="button"
            onClick={() => setTab('stats')}
            className={`px-4 py-2 text-xs font-bold rounded-t-xl border-b-2 transition-colors cursor-pointer flex items-center gap-1.5 ${
              tab === 'stats'
                ? 'border-blue-600 text-blue-700 bg-white'
                : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
          >
            <BarChart3 className="w-3.5 h-3.5" />
            <span>Thống kê Đọc &amp; Xác nhận</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto flex-1 text-xs">
          {tab === 'compose' ? (
            <form onSubmit={handlePublish} className="space-y-4">
              {successMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 font-bold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{successMsg}</span>
                </div>
              )}
              {errorMsg && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-bold">
                  {errorMsg}
                </div>
              )}

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tiêu đề thông báo *</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="VD: Thông báo họp phụ huynh cuối học kỳ I..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Đơn vị / Người gửi</label>
                  <select
                    value={sender}
                    onChange={(e) => setSender(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="Ban Giám hiệu Nhà trường">Ban Giám hiệu Nhà trường</option>
                    <option value="Phòng Giáo vụ">Phòng Giáo vụ</option>
                    <option value="Phòng Kế toán">Phòng Kế toán</option>
                    <option value="GVCN Lớp 11A1">GVCN Lớp 11A1</option>
                    <option value="GVCN Lớp 8A2">GVCN Lớp 8A2</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Chuyên mục</label>
                  <select
                    value={categoryGroup}
                    onChange={(e) => setCategoryGroup(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="general">Thông báo chung</option>
                    <option value="academic">Học tập – Kiểm tra</option>
                    <option value="schedule">Lịch trình – Thời khóa biểu</option>
                    <option value="fee">Khoản thu – Học phí</option>
                    <option value="activity">Hoạt động – Sự kiện</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Phạm vi nhận</label>
                  <select
                    value={targetScope}
                    onChange={(e) => setTargetScope(e.target.value as 'all' | 'child')}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl bg-white focus:outline-none focus:border-blue-500"
                  >
                    <option value="all">Toàn trường (Tất cả phụ huynh)</option>
                    {selectedChild && (
                      <option value="child">Riêng học sinh: {selectedChild.fullName}</option>
                    )}
                  </select>
                </div>
              </div>

              <label className="flex items-center gap-2 p-3 rounded-xl bg-amber-50/70 border border-amber-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={isImportant}
                  onChange={(e) => setIsImportant(e.target.checked)}
                  className="w-4 h-4 rounded text-blue-600"
                />
                <span className="font-bold text-amber-900">
                  Gắn cờ Quan trọng &amp; Yêu cầu phụ huynh bấm xác nhận đã nắm thông tin
                </span>
              </label>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Nội dung chi tiết *</label>
                <textarea
                  rows={5}
                  required
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Nhập nội dung thông báo gửi tới Quý phụ huynh..."
                  className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Tệp đính kèm (tùy chọn)</label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl border border-dashed border-slate-300 hover:border-blue-500 hover:bg-blue-50/40 cursor-pointer font-semibold text-slate-600">
                    <Upload className="w-3.5 h-3.5" />
                    <span>{isUploading ? 'Đang tải...' : 'Thêm tệp đính kèm'}</span>
                    <input
                      type="file"
                      accept=".pdf,.xlsx,.xls,.csv,.docx,.doc,.jpg,.jpeg,.png"
                      disabled={isUploading}
                      onChange={handleUpload}
                      className="hidden"
                    />
                  </label>
                  {attachments.map((att, i) => (
                    <span
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-semibold"
                    >
                      <FileText className="w-3 h-3" />
                      <span className="max-w-[180px] truncate">{att.name}</span>
                      <button
                        type="button"
                        onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                        className="text-slate-400 hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting || isUploading}
                  className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold cursor-pointer shadow-xs"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmitting ? 'Đang đăng...' : 'Đăng thông báo'}</span>
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-3">
              {isLoadingStats ? (
                <div className="py-10 text-center text-slate-500">Đang tải thống kê...</div>
              ) : stats.length === 0 ? (
                <div className="py-10 text-center text-slate-400">Chưa có dữ liệu thống kê.</div>
              ) : (
                stats.map((st) => (
                  <div
                    key={st.announcementId}
                    className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/60 space-y-2"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="font-bold text-slate-900 flex items-center gap-2 flex-wrap">
                          <span>{st.title}</span>
                          {st.isImportant && (
                            <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold">
                              Quan trọng
                            </span>
                          )}
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          {st.sender} • {st.publishedAt}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => handleDelete(st.announcementId)}
                        className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 cursor-pointer shrink-0"
                        title="Xóa thông báo"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                      <div className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <Eye className="w-3.5 h-3.5 text-blue-600" />
                          Đã đọc:
                        </span>
                        <span className="font-bold text-blue-700">
                          {st.readCount}/{st.totalTargets} ({st.readRatePercent}%)
                        </span>
                      </div>
                      <div className="p-2 rounded-lg bg-white border border-slate-200 flex items-center justify-between">
                        <span className="inline-flex items-center gap-1 text-slate-600">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                          Đã xác nhận:
                        </span>
                        <span className="font-bold text-emerald-700">
                          {st.acknowledgedCount}/{st.totalTargets} ({st.ackRatePercent}%)
                        </span>
                      </div>
                    </div>

                    {st.parentStates.length > 0 && (
                      <div className="text-[11px] text-slate-600 space-y-1 pt-1">
                        {st.parentStates.map((ps, idx) => (
                          <div key={idx} className="flex items-center justify-between bg-white px-2.5 py-1 rounded border border-slate-100">
                            <span className="font-semibold text-slate-800">{ps.parentName}</span>
                            <span className="text-slate-500">
                              {ps.isAcknowledged
                                ? `✔ Đã xác nhận (${ps.acknowledgedAt || ''})`
                                : ps.isRead
                                ? `Đã xem (${ps.readAt || ''})`
                                : 'Chưa xem'}
                            </span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                ))
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
