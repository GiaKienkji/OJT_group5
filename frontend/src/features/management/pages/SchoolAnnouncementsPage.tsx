import React, { useEffect, useState } from 'react';
import { 
  Megaphone, 
  Plus, 
  Send, 
  Users, 
  GraduationCap, 
  UserCheck, 
  HeartHandshake, 
  Trash2, 
  X,
  Eye
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { SchoolAnnouncement } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';
import { useAuth } from '../../../context/AuthContext';
import { EmptyState } from '../../../components/EmptyState';

export const SchoolAnnouncementsPage: React.FC = () => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [announcements, setAnnouncements] = useState<SchoolAnnouncement[]>(schoolDataStore.getAnnouncements());
  const [targetFilter, setTargetFilter] = useState<'all' | 'teachers' | 'students' | 'parents'>('all');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [viewingReadersAnn, setViewingReadersAnn] = useState<SchoolAnnouncement | null>(null);

  // New announcement form
  const [newTitle, setNewTitle] = useState('');
  const [newContent, setNewContent] = useState('');
  const [newPriority, setNewPriority] = useState<'normal' | 'important' | 'urgent'>('important');
  const [newTarget, setNewTarget] = useState<'all' | 'teachers' | 'students' | 'parents'>('all');

  const loadData = () => {
    setAnnouncements(schoolDataStore.getAnnouncements());
  };

  useEffect(() => {
    loadData();
    return schoolDataStore.subscribe(loadData);
  }, []);

  const handleCreateSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newContent.trim()) {
      showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo', 'error');
      return;
    }

    const created = schoolDataStore.createAnnouncement({
      title: newTitle.trim(),
      content: newContent.trim(),
      priority: newPriority,
      targetAudience: newTarget,
      senderName: user?.fullName || 'Ban Giám Hiệu',
      senderRole: 'Ban Giám Hiệu'
    });

    showToast(`Đã phát hành thông báo "${created.title}" thành công tới ${created.targetAudienceNameVi}!`, 'success');
    setShowCreateModal(false);
    setNewTitle('');
    setNewContent('');
  };

  const handleDelete = (id: string, title: string) => {
    schoolDataStore.deleteAnnouncement(id);
    showToast(`Đã xóa thông báo "${title}"`, 'info');
  };

  const filteredList = targetFilter === 'all'
    ? announcements
    : announcements.filter(a => a.targetAudience === targetFilter || a.targetAudience === 'all');

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Phát hành Thông báo & Truyền thông Nhà trường</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ban Giám Hiệu gửi thông báo chỉ đạo, lịch công tác và công văn hỏa tốc tới từng nhóm đối tượng.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
        >
          <Plus className="w-4 h-4" />
          <span>Tạo thông báo mới</span>
        </button>
      </div>

      {/* Target Audience Filters */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {[
            { id: 'all', label: 'Tất cả đối tượng', icon: Users },
            { id: 'teachers', label: 'Giáo viên & Cán bộ', icon: UserCheck },
            { id: 'students', label: 'Học sinh', icon: GraduationCap },
            { id: 'parents', label: 'Phụ huynh', icon: HeartHandshake }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setTargetFilter(tab.id as any)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                  targetFilter === tab.id
                    ? 'bg-blue-600 text-white shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500 font-medium">
          Hiển thị <strong>{filteredList.length}</strong> thông báo đã phát hành
        </div>
      </div>

      {/* Announcements List */}
      <div className="space-y-4">
        {filteredList.length === 0 ? (
          <EmptyState
            icon={Megaphone}
            title="Chưa có thông báo nào"
            description="Không có thông báo nào được phát hành cho nhóm đối tượng này."
            actionButton={{
              label: 'Soạn thông báo ngay',
              onClick: () => setShowCreateModal(true)
            }}
          />
        ) : (
          filteredList.map((ann) => {
            const readPercentage = ann.totalTargetCount > 0 
              ? Math.round((ann.readCount / ann.totalTargetCount) * 100) 
              : 0;

            return (
              <div
                key={ann.id}
                className="bg-white rounded-2xl border border-slate-200 shadow-xs p-6 hover:shadow-md transition-all space-y-4"
              >
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                      ann.priority === 'urgent'
                        ? 'bg-rose-50 text-rose-700 border border-rose-200'
                        : ann.priority === 'important'
                        ? 'bg-amber-50 text-amber-700 border border-amber-200'
                        : 'bg-blue-50 text-blue-700 border border-blue-200'
                    }`}>
                      {ann.priority === 'urgent' ? 'Khẩn cấp' : ann.priority === 'important' ? 'Quan trọng' : 'Thông thường'}
                    </span>

                    <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-slate-100 text-slate-700">
                      Gửi tới: {ann.targetAudienceNameVi}
                    </span>

                    <span className="text-xs text-slate-400 font-mono">
                      {new Date(ann.createdAt).toLocaleString('vi-VN')}
                    </span>
                  </div>

                  <div className="flex items-center gap-2">
                    <span className="text-[11px] text-slate-500">
                      Người ký phát: <strong className="text-slate-800">{ann.senderName}</strong>
                    </span>
                    <button
                      onClick={() => handleDelete(ann.id, ann.title)}
                      className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors ml-2"
                      title="Xóa thông báo"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                <div>
                  <h3 className="font-bold text-base text-slate-900 mb-2 leading-snug">{ann.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed whitespace-pre-line bg-slate-50/50 p-4 rounded-xl border border-slate-100">
                    {ann.content}
                  </p>
                </div>

                {/* READ PROGRESS METRIC */}
                <div className="pt-2 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Eye className="w-4 h-4 text-blue-600 shrink-0" />
                    <span className="font-semibold text-slate-700">
                      Tiến độ người nhận đã đọc:
                    </span>
                    <span className="font-bold font-mono text-blue-600">
                      {ann.readCount} / {ann.totalTargetCount} người ({readPercentage}%)
                    </span>
                    <button
                      type="button"
                      onClick={() => setViewingReadersAnn(ann)}
                      className="text-xs text-blue-600 hover:text-blue-800 font-bold hover:underline cursor-pointer ml-1"
                    >
                      (Xem chi tiết →)
                    </button>
                  </div>

                  <div className="w-full sm:w-56 bg-slate-100 h-2 rounded-full overflow-hidden shrink-0">
                    <div 
                      className="bg-emerald-500 h-full rounded-full transition-all duration-500"
                      style={{ width: `${readPercentage}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal Phát hành thông báo mới */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Megaphone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Phát hành Thông báo Nhà trường</h3>
                  <p className="text-xs text-slate-500">Gửi thông báo điện tử tới học sinh, giáo viên hoặc phụ huynh</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề thông báo *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Kế hoạch tổ chức Hội nghị chuyên đề GDPT 2018..."
                  value={newTitle}
                  onChange={e => setNewTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nhóm người nhận *</label>
                  <select
                    value={newTarget}
                    onChange={e => setNewTarget(e.target.value as any)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                  >
                    <option value="all">Toàn trường (Tất cả)</option>
                    <option value="teachers">Giáo viên & Cán bộ</option>
                    <option value="students">Học sinh toàn trường</option>
                    <option value="parents">Phụ huynh học sinh</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ ưu tiên</label>
                  <select
                    value={newPriority}
                    onChange={e => setNewPriority(e.target.value as any)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                  >
                    <option value="normal">Thông thường</option>
                    <option value="important">Quan trọng</option>
                    <option value="urgent">Hỏa tốc / Khẩn cấp</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung chi tiết thông báo *</label>
                <textarea
                  rows={5}
                  required
                  placeholder="Soạn thảo toàn văn nội dung thông báo..."
                  value={newContent}
                  onChange={e => setNewContent(e.target.value)}
                  className="w-full p-3 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 leading-relaxed"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs flex items-center gap-2"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>Phát hành ngay</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Chi tiết Người đã đọc thông báo */}
      {viewingReadersAnn && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Theo dõi Tiến độ Đọc Thông báo</h3>
                <p className="text-xs text-slate-500 truncate max-w-sm">{viewingReadersAnn.title}</p>
              </div>
              <button onClick={() => setViewingReadersAnn(null)} className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-center">
                <div>
                  <span className="text-[11px] text-slate-500 block">Đã đọc thông báo</span>
                  <strong className="text-lg font-black text-emerald-600">
                    {viewingReadersAnn.readCount} người
                  </strong>
                  <span className="text-[10px] text-emerald-700 block mt-0.5">
                    ({viewingReadersAnn.totalTargetCount > 0 ? Math.round((viewingReadersAnn.readCount / viewingReadersAnn.totalTargetCount) * 100) : 0}%)
                  </span>
                </div>
                <div>
                  <span className="text-[11px] text-slate-500 block">Chưa đọc</span>
                  <strong className="text-lg font-black text-rose-600">
                    {Math.max(0, viewingReadersAnn.totalTargetCount - viewingReadersAnn.readCount)} người
                  </strong>
                  <span className="text-[10px] text-rose-700 block mt-0.5">
                    ({viewingReadersAnn.totalTargetCount > 0 ? Math.round((Math.max(0, viewingReadersAnn.totalTargetCount - viewingReadersAnn.readCount) / viewingReadersAnn.totalTargetCount) * 100) : 0}%)
                  </span>
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-2">Nhật ký người nhận đã xem gần nhất:</span>
                <div className="space-y-2 max-h-48 overflow-y-auto pr-1">
                  {viewingReadersAnn.recentReaders && viewingReadersAnn.recentReaders.length > 0 ? (
                    viewingReadersAnn.recentReaders.map((reader, i) => (
                      <div key={i} className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-100">
                        <div>
                          <strong className="text-slate-900 block">{reader.fullName}</strong>
                          <span className="text-[10px] text-slate-500">Đã xác nhận qua hệ thống SOMS</span>
                        </div>
                        <span className="font-mono text-[10px] text-emerald-600 font-bold">
                          {new Date(reader.readAt).toLocaleString('vi-VN')}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="p-4 rounded-xl bg-slate-50 border border-slate-100 text-center text-slate-500">
                      Chưa có người nhận nào mở thông báo này trên hệ thống.
                    </div>
                  )}
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between border-t border-slate-100">
                <button
                  type="button"
                  onClick={async () => {
                    const count = await schoolDataStore.remindUnreadAnnouncement(viewingReadersAnn.id);
                    const fallback = Math.max(0, viewingReadersAnn.totalTargetCount - viewingReadersAnn.readCount);
                    showToast(`Đã gửi thông báo nhắc nhở tới ${count || fallback} người chưa đọc!`, 'success');
                  }}
                  className="px-4 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 rounded-xl font-bold transition-colors cursor-pointer"
                >
                  ⚡ Gửi nhắc nhở người chưa đọc
                </button>

                <button
                  type="button"
                  onClick={() => setViewingReadersAnn(null)}
                  className="px-4 py-2 bg-slate-900 text-white rounded-xl font-bold cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
