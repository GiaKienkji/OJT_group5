import React, { useState, useEffect, useMemo } from 'react';
import { ParentHomeroomNotices } from '../../teaching/TeachingPortals';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { ParentAnnouncement, ParentNotificationPreferences } from '../types/parent.types';
import { SchoolAnnouncementsManagerModal } from '../components/SchoolAnnouncementsManagerModal';
import {
  Megaphone,
  Calendar,
  Coins,
  BookOpen,
  FileText,
  Leaf,
  Check,
  Star,
  Download,
  Share2,
  ChevronRight,
  ChevronLeft,
  ChevronDown,
  Clock,
  MapPin,
  Copy,
  X,
  Search,
  Printer,
  CheckCircle2,
  Settings,
  ArrowLeft
} from 'lucide-react';

const CATEGORY_STYLES: Record<
  string,
  { icon: React.ComponentType<{ className?: string }>; bgClass: string; borderClass: string }
> = {
  general: { icon: Megaphone, bgClass: 'bg-blue-50 text-blue-600', borderClass: 'border-blue-100' },
  schedule: { icon: Calendar, bgClass: 'bg-indigo-50 text-indigo-600', borderClass: 'border-indigo-100' },
  academic: { icon: BookOpen, bgClass: 'bg-sky-50 text-sky-600', borderClass: 'border-sky-100' },
  fee: { icon: Coins, bgClass: 'bg-amber-50 text-amber-600', borderClass: 'border-amber-100' },
  activity: { icon: Leaf, bgClass: 'bg-emerald-50 text-emerald-600', borderClass: 'border-emerald-100' }
};

export const ParentAnnouncementsPage: React.FC = () => {
  const { selectedChild } = useSelectedChild();
  const [announcements, setAnnouncements] = useState<ParentAnnouncement[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Clean horizontal filters (matching Student portal layout)
  const [selectedYear, setSelectedYear] = useState('2025 – 2026');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | 'unread' | 'read' | 'starred'>('all');
  const [filterTime, setFilterTime] = useState<'all' | 'today' | 'this_week' | 'this_month'>('all');
  const [searchKeyword, setSearchKeyword] = useState<string>('');

  // Full-width when null, split-screen (5 cols list + 7 cols detail) when selected
  const [selectedItem, setSelectedItem] = useState<ParentAnnouncement | null>(null);

  // Pagination
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 6;

  // Modals & toast
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [isManagerOpen, setIsManagerOpen] = useState(false);
  const [isPrefsOpen, setIsPrefsOpen] = useState(false);
  const [prefs, setPrefs] = useState<ParentNotificationPreferences>({
    receiveFeeAlerts: true,
    receiveProcedureAlerts: true,
    receiveAcademicAlerts: true,
    receiveActivityAlerts: true,
    enableWebRealtime: true,
    enableEmailDigest: true,
    enableZaloSmsUrgent: false
  });
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const loadAnnouncements = async () => {
    setIsLoading(true);
    try {
      const data = await parentApi.getAnnouncements(selectedChild?.studentId, selectedYear);
      setAnnouncements(data);
      const urlId = new URLSearchParams(window.location.search).get('id');
      if (urlId && !selectedItem) {
        const linked = data.find((a) => a.id === urlId) || null;
        if (linked) {
          setSelectedItem(linked);
          return;
        }
      }
      if (selectedItem) {
        const refreshed = data.find((a) => a.id === selectedItem.id) || null;
        setSelectedItem(refreshed);
      }
    } catch (err) {
      console.error('Error loading announcements:', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAnnouncements();
  }, [selectedChild?.studentId, selectedYear]);

  useEffect(() => {
    setCurrentPage(1);
  }, [activeCategory, filterStatus, filterTime, searchKeyword]);

  const handleSelectItem = async (item: ParentAnnouncement) => {
    const nextItem = item.isRead ? item : { ...item, isRead: true };
    setSelectedItem(nextItem);
    if (!item.isRead) {
      setAnnouncements((prev) => prev.map((a) => (a.id === item.id ? { ...a, isRead: true } : a)));
      await parentApi.toggleAnnouncementRead(item.id, true);
      window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    }
  };

  const handleMarkAllAsRead = async () => {
    setAnnouncements((prev) => prev.map((a) => ({ ...a, isRead: true })));
    if (selectedItem) setSelectedItem({ ...selectedItem, isRead: true });
    await parentApi.markAllAnnouncementsRead();
    window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    showToast('Đã đánh dấu tất cả thông báo là đã đọc!');
  };

  const handleToggleRead = async (id: string) => {
    const current = announcements.find((a) => a.id === id);
    const nextState = current ? !current.isRead : true;
    setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: nextState } : a)));
    if (selectedItem?.id === id) setSelectedItem({ ...selectedItem, isRead: nextState });
    await parentApi.toggleAnnouncementRead(id, nextState);
    window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    showToast(nextState ? 'Đã đánh dấu đã đọc' : 'Đã chuyển thành chưa đọc');
  };

  const handleToggleStar = async (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const current = announcements.find((a) => a.id === id);
    const nextState = current ? !current.isStarred : true;
    setAnnouncements((prev) => prev.map((a) => (a.id === id ? { ...a, isStarred: nextState } : a)));
    if (selectedItem?.id === id) setSelectedItem({ ...selectedItem, isStarred: nextState });
    await parentApi.toggleAnnouncementStar(id, nextState);
    showToast(nextState ? 'Đã lưu thông báo quan trọng ⭐' : 'Đã bỏ lưu thông báo');
  };

  const handleAcknowledge = async (item: ParentAnnouncement) => {
    const nowStr = new Date().toLocaleString('vi-VN', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
    const optimistic = { ...item, isRead: true, isAcknowledged: true, acknowledgedAt: nowStr };
    setAnnouncements((prev) => prev.map((a) => (a.id === item.id ? optimistic : a)));
    setSelectedItem(optimistic);
    const updated = await parentApi.acknowledgeAnnouncement(item.id);
    if (updated) {
      setAnnouncements((prev) => prev.map((a) => (a.id === item.id ? updated : a)));
      setSelectedItem(updated);
    }
    window.dispatchEvent(new Event('soms-parent-announcements-updated'));
    showToast('Đã xác nhận đã nắm thông tin!');
  };

  const handlePrintAnnouncement = (item: ParentAnnouncement) => {
    const esc = (s: string) =>
      s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
    const scheduleHtml =
      item.scheduleItems && item.scheduleItems.length > 0
        ? `<h3>Lịch trình chi tiết</h3><table border="1" cellspacing="0" cellpadding="8" style="width:100%;border-collapse:collapse;margin-top:8px;">
            <tr><th>Nội dung</th><th>Thời gian</th><th>Địa điểm</th></tr>
            ${item.scheduleItems.map((s) => `<tr><td>${esc(s.subject)}</td><td>${esc(s.time)}</td><td>${esc(s.room)}</td></tr>`).join('')}
           </table>`
        : '';
    const html = `<!DOCTYPE html><html lang="vi"><head><meta charset="UTF-8"><title>${esc(item.title)}</title>
      <style>
        body{font-family:'Segoe UI',Arial,sans-serif;padding:32px;color:#0f172a;max-width:780px;margin:0 auto;line-height:1.6;}
        .hdr{border-bottom:2px solid #2563eb;padding-bottom:12px;margin-bottom:20px;display:flex;justify-content:space-between;align-items:center;}
        h1{font-size:20px;color:#1e3a8a;margin:8px 0;}
        .meta{font-size:13px;color:#475569;margin-bottom:16px;}
        .content{white-space:pre-line;font-size:14px;background:#f8fafc;padding:16px;border-radius:8px;border:1px solid #e2e8f0;}
        .ack{margin-top:16px;padding:10px 14px;background:#ecfdf5;border:1px solid #a7f3d0;color:#065f46;border-radius:8px;font-size:13px;font-weight:600;}
        @media print{.no-print{display:none;}}
      </style></head><body>
      <div class="hdr">
        <div><strong>HỆ THỐNG QUẢN LÝ TRƯỜNG HỌC SOMS</strong><br><small>Cổng thông tin Phụ huynh</small></div>
        <button class="no-print" onclick="window.print()" style="padding:8px 14px;background:#2563eb;color:#fff;border:none;border-radius:6px;font-weight:600;cursor:pointer;">🖨️ In / Lưu PDF</button>
      </div>
      <h1>${esc(item.title)}</h1>
      <div class="meta">Đơn vị gửi: <strong>${esc(item.sender)}</strong> &bull; Thời gian: <strong>${esc(item.publishedAt)}</strong></div>
      <div class="content">${esc(item.content)}</div>
      ${scheduleHtml}
      ${item.isAcknowledged ? `<div class="ack">✔ Phụ huynh đã xác nhận đã nắm thông tin${item.acknowledgedAt ? ` (${esc(item.acknowledgedAt)})` : ''}</div>` : ''}
      </body></html>`;
    const blob = new Blob([html], { type: 'text/html; charset=utf-8' });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'width=860,height=900,scrollbars=yes');
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };

  const categoryCounts = useMemo(() => ({
    all: announcements.length,
    important: announcements.filter((a) => a.isImportant).length,
    general: announcements.filter((a) => a.categoryGroup === 'general').length,
    academic: announcements.filter((a) => a.categoryGroup === 'academic').length,
    schedule: announcements.filter((a) => a.categoryGroup === 'schedule').length,
    fee: announcements.filter((a) => a.categoryGroup === 'fee').length,
    activity: announcements.filter((a) => a.categoryGroup === 'activity').length
  }), [announcements]);

  const filteredList = useMemo(() => {
    return announcements.filter((a) => {
      if (activeCategory === 'important' && !a.isImportant) return false;
      if (activeCategory !== 'all' && activeCategory !== 'important' && a.categoryGroup !== activeCategory) {
        return false;
      }

      if (filterStatus === 'unread' && a.isRead) return false;
      if (filterStatus === 'read' && !a.isRead) return false;
      if (filterStatus === 'starred' && !a.isStarred) return false;

      const pubLower = a.publishedAt.toLowerCase();
      const now = new Date();
      const curMonthStr = `/${String(now.getMonth() + 1).padStart(2, '0')}/${now.getFullYear()}`;
      const curMonthNoPad = `/${now.getMonth() + 1}/${now.getFullYear()}`;
      if (filterTime === 'today') {
        const todayVi = now.toLocaleDateString('vi-VN');
        if (!pubLower.includes('hôm nay') && !pubLower.includes(todayVi)) return false;
      } else if (filterTime === 'this_week') {
        if (!pubLower.includes('hôm nay') && !pubLower.includes('hôm qua')) {
          const match = a.publishedAt.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
          if (!match) return false;
          const d = new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
          const diffDays = (now.getTime() - d.getTime()) / (1000 * 60 * 60 * 24);
          if (diffDays < -1 || diffDays > 7) return false;
        }
      } else if (filterTime === 'this_month') {
        if (!pubLower.includes('hôm nay') && !pubLower.includes('hôm qua') && !pubLower.includes(curMonthStr) && !pubLower.includes(curMonthNoPad)) {
          return false;
        }
      }

      if (searchKeyword.trim()) {
        const q = searchKeyword.trim().toLowerCase();
        const hit =
          a.title.toLowerCase().includes(q) ||
          a.summary.toLowerCase().includes(q) ||
          a.content.toLowerCase().includes(q) ||
          a.sender.toLowerCase().includes(q);
        if (!hit) return false;
      }
      return true;
    });
  }, [announcements, activeCategory, filterStatus, filterTime, searchKeyword]);

  const totalPages = Math.max(1, Math.ceil(filteredList.length / pageSize));
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredList.slice(start, start + pageSize);
  }, [filteredList, currentPage]);

  const unreadTotal = announcements.filter((a) => !a.isRead).length;

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Clean Header Banner (Matching StudentAnnouncementsPage) */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-xs p-5 sm:p-6 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-start sm:items-center gap-4">
          <div className="w-12 h-12 sm:w-13 sm:h-13 rounded-2xl bg-blue-600 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <Megaphone className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">
              Thông báo nhà trường
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              {selectedChild
                ? `Học sinh: ${selectedChild.fullName} (${selectedChild.className}) • ${unreadTotal} tin chưa đọc`
                : `Cập nhật thông tin học tập, học phí và thủ tục • ${unreadTotal} tin chưa đọc`}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {unreadTotal > 0 && (
            <button
              onClick={handleMarkAllAsRead}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-blue-200 hover:bg-blue-50 text-blue-600 text-xs font-bold cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>Đọc tất cả</span>
            </button>
          )}
          <button
            onClick={async () => {
              setIsPrefsOpen(true);
              const loaded = await parentApi.getNotificationPreferences();
              setPrefs(loaded);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Cấu hình</span>
          </button>
        </div>
      </div>

      <ParentHomeroomNotices />
      {/* 2. Horizontal Category Pill Tabs Row */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none text-xs font-bold">
        {[
          { id: 'all', label: 'Tất cả', count: categoryCounts.all, icon: FileText, color: 'text-slate-600' },
          { id: 'important', label: 'Quan trọng', count: categoryCounts.important, icon: Star, color: 'text-rose-500' },
          { id: 'general', label: 'Thông báo chung', count: categoryCounts.general, icon: Megaphone, color: 'text-blue-500' },
          { id: 'academic', label: 'Học tập – Thi', count: categoryCounts.academic, icon: BookOpen, color: 'text-sky-500' },
          { id: 'schedule', label: 'Lịch trình', count: categoryCounts.schedule, icon: Calendar, color: 'text-indigo-500' },
          { id: 'fee', label: 'Khoản thu', count: categoryCounts.fee, icon: Coins, color: 'text-amber-500' },
          { id: 'activity', label: 'Hoạt động', count: categoryCounts.activity, icon: Leaf, color: 'text-emerald-500' }
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeCategory === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveCategory(tab.id)}
              className={`flex items-center gap-1.5 px-4 py-2 rounded-xl transition-all whitespace-nowrap cursor-pointer ${
                active
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
              }`}
            >
              <Icon className={`w-3.5 h-3.5 ${active ? 'text-white' : tab.color}`} />
              <span>
                {tab.label} ({tab.count})
              </span>
            </button>
          );
        })}
      </div>

      {/* 3. Main Content: Full-Width List <-> Split-Screen Detail */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* List Column */}
        <div className={`${selectedItem ? 'hidden lg:block lg:col-span-5' : 'col-span-1 lg:col-span-12'} space-y-4`}>
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-xs p-4 sm:p-5">
            {/* Search & Compact Filters Toolbar */}
            <div className="flex flex-wrap items-center gap-2.5 mb-4">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchKeyword}
                  onChange={(e) => setSearchKeyword(e.target.value)}
                  placeholder="Tìm kiếm thông báo..."
                  className="w-full pl-10 pr-4 py-2 bg-white border border-slate-200 rounded-xl text-xs font-medium placeholder-slate-400 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/15"
                />
              </div>

              <div className="relative">
                <select
                  value={filterStatus}
                  onChange={(e) => setFilterStatus(e.target.value as any)}
                  className="appearance-none bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs font-bold text-slate-700 cursor-pointer focus:border-blue-500"
                >
                  <option value="all">Trạng thái: Tất cả</option>
                  <option value="unread">Chưa đọc</option>
                  <option value="read">Đã đọc</option>
                  <option value="starred">Đã lưu ⭐</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={filterTime}
                  onChange={(e) => setFilterTime(e.target.value as any)}
                  className="appearance-none bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs font-bold text-slate-700 cursor-pointer focus:border-blue-500"
                >
                  <option value="all">Thời gian: Tất cả</option>
                  <option value="today">Hôm nay</option>
                  <option value="this_week">Tuần này</option>
                  <option value="this_month">Tháng này</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>

              <div className="relative">
                <select
                  value={selectedYear}
                  onChange={(e) => setSelectedYear(e.target.value)}
                  className="appearance-none bg-white border border-slate-200 rounded-xl pl-3 pr-8 py-2 text-xs font-bold text-slate-700 cursor-pointer focus:border-blue-500"
                >
                  <option value="2025 – 2026">2025 – 2026</option>
                  <option value="2024 – 2025">2024 – 2025</option>
                </select>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>

            {/* Announcement List */}
            {isLoading ? (
              <div className="py-12 text-center text-xs text-slate-500">Đang tải thông báo...</div>
            ) : paginatedList.length === 0 ? (
              <div className="p-8 text-center rounded-xl bg-slate-50 border border-slate-100">
                <Megaphone className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-600">Không tìm thấy thông báo phù hợp</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {paginatedList.map((ann) => {
                  const isSelected = selectedItem?.id === ann.id;
                  const isUnread = !ann.isRead;
                  const cfg = CATEGORY_STYLES[ann.categoryGroup || 'general'] || CATEGORY_STYLES.general;
                  const CatIcon = cfg.icon;

                  return (
                    <div
                      key={ann.id}
                      onClick={() => handleSelectItem(ann)}
                      className={`p-3.5 sm:p-4 rounded-xl border transition-all cursor-pointer group flex items-start gap-3.5 ${
                        isSelected
                          ? 'border-blue-500 bg-blue-50/75 shadow-sm ring-2 ring-blue-500/20'
                          : isUnread
                          ? 'border-l-4 border-l-rose-500 border-rose-200/80 bg-rose-50/30 hover:bg-rose-50/50'
                          : 'border-slate-200/70 bg-white hover:bg-slate-50'
                      }`}
                    >
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 border ${
                          isUnread
                            ? 'bg-rose-50 border-rose-200 text-rose-600'
                            : `${cfg.bgClass} ${cfg.borderClass}`
                        }`}
                      >
                        <CatIcon className="w-5 h-5" />
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <h3
                              className={`text-xs sm:text-sm line-clamp-1 ${
                                isUnread ? 'font-black text-slate-950' : 'font-semibold text-slate-800'
                              }`}
                            >
                              {ann.title}
                            </h3>
                            {isUnread && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-600 text-white shrink-0">
                                Mới
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-[11px] text-slate-400 whitespace-nowrap">
                              {ann.publishedAt}
                            </span>
                            <button
                              type="button"
                              onClick={(e) => handleToggleStar(ann.id, e)}
                              className="p-0.5 hover:scale-110 transition-transform cursor-pointer"
                              title={ann.isStarred ? 'Bỏ lưu' : 'Lưu'}
                            >
                              <Star
                                className={`w-3.5 h-3.5 ${
                                  ann.isStarred ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                                }`}
                              />
                            </button>
                          </div>
                        </div>

                        <div className="flex items-center gap-2 mt-1 text-[11px] text-slate-500 flex-wrap">
                          <span className="font-semibold text-slate-700">{ann.sender}</span>
                          {ann.categoryBadge && (
                            <span className="px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-100 text-slate-600">
                              {ann.categoryBadge}
                            </span>
                          )}
                          {ann.isAcknowledged && (
                            <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md">
                              <CheckCircle2 className="w-3 h-3" /> Đã xác nhận
                            </span>
                          )}
                        </div>

                        {!selectedItem && (
                          <p className="text-xs text-slate-500 line-clamp-1 mt-1">{ann.summary}</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Trang <strong>{currentPage}</strong> / {totalPages} ({filteredList.length} thông báo)
                </span>
                <div className="flex items-center gap-1.5">
                  <button
                    disabled={currentPage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <button
                    disabled={currentPage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="p-1.5 rounded-lg border border-slate-200 disabled:opacity-40 hover:bg-slate-50 cursor-pointer"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Detail Reader Column (Only visible when an item is selected) */}
        {selectedItem && (
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 shadow-xs p-5 sm:p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <button
                onClick={() => setSelectedItem(null)}
                className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-600 hover:text-blue-600 cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Thu gọn / Quay lại danh sách</span>
              </button>
              <button
                onClick={() => setSelectedItem(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
                title="Đóng chi tiết"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                {selectedItem.isImportant && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                    Quan trọng
                  </span>
                )}
                {selectedItem.categoryBadge && (
                  <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                    {selectedItem.categoryBadge}
                  </span>
                )}
              </div>
              <h2 className="text-lg sm:text-xl font-black text-slate-900">{selectedItem.title}</h2>
              <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500">
                <span>Đơn vị gửi: <strong className="text-slate-800">{selectedItem.sender}</strong></span>
                <span className="inline-flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5" /> {selectedItem.publishedAt}
                </span>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/70 text-xs sm:text-sm text-slate-800 whitespace-pre-line leading-relaxed">
              {selectedItem.content}
            </div>

            {selectedItem.scheduleItems && selectedItem.scheduleItems.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-900">Lịch trình chi tiết</div>
                <div className="overflow-x-auto rounded-xl border border-slate-200">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-slate-50 text-slate-600 font-bold">
                      <tr>
                        <th className="py-2 px-3">Nội dung / Môn</th>
                        <th className="py-2 px-3">Thời gian</th>
                        <th className="py-2 px-3">Địa điểm</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {selectedItem.scheduleItems.map((sc, i) => (
                        <tr key={i}>
                          <td className="py-2 px-3 font-bold text-slate-900">{sc.subject}</td>
                          <td className="py-2 px-3 text-slate-600">{sc.time}</td>
                          <td className="py-2 px-3 text-slate-600 inline-flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-blue-500" /> {sc.room}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {selectedItem.attachments && selectedItem.attachments.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-900">Tài liệu đính kèm</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {selectedItem.attachments.map((att, idx) => {
                    const isSheet = att.type === 'xlsx' || att.name.endsWith('.xlsx') || att.name.endsWith('.csv');
                    const downloadHref = `/api/parent/announcements/attachments/${encodeURIComponent(att.name)}`;
                    return (
                      <div key={idx} className="p-2.5 rounded-xl border border-slate-200 bg-slate-50/60 flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-7 h-7 rounded-lg text-white flex items-center justify-center font-black text-[9px] shrink-0 ${
                            isSheet ? 'bg-emerald-600' : 'bg-rose-500'
                          }`}>
                            {isSheet ? 'XLSX' : 'PDF'}
                          </div>
                          <div className="min-w-0">
                            <div className="font-bold text-slate-900 truncate text-[11px]">{att.name}</div>
                            <div className="text-[10px] text-slate-400">{att.size}</div>
                          </div>
                        </div>
                        <a
                          href={downloadHref}
                          download={att.name}
                          onClick={() => showToast(`Đang tải tệp ${att.name}...`)}
                          className="p-1.5 hover:bg-slate-200 rounded-lg text-slate-500 hover:text-blue-600 cursor-pointer"
                          title="Tải tệp đính kèm"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Clean Action Bar */}
            <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2">
              <div>
                {selectedItem.isAcknowledged ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    Đã xác nhận {selectedItem.acknowledgedAt ? `(${selectedItem.acknowledgedAt})` : ''}
                  </span>
                ) : (
                  <button
                    onClick={() => handleAcknowledge(selectedItem)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Xác nhận đã nắm thông tin</span>
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() => handleToggleRead(selectedItem.id)}
                  className="px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  {selectedItem.isRead ? 'Chuyển chưa đọc' : 'Đánh dấu đã đọc'}
                </button>
                <button
                  onClick={() => handleToggleStar(selectedItem.id)}
                  className={`inline-flex items-center gap-1 px-3 py-2 rounded-xl border text-xs font-bold cursor-pointer ${
                    selectedItem.isStarred
                      ? 'bg-amber-50 border-amber-200 text-amber-700'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <Star className={`w-3.5 h-3.5 ${selectedItem.isStarred ? 'fill-amber-400 text-amber-500' : ''}`} />
                  <span>{selectedItem.isStarred ? 'Đã lưu' : 'Lưu'}</span>
                </button>
                <button
                  onClick={() => handlePrintAnnouncement(selectedItem)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In</span>
                </button>
                <button
                  onClick={() => setIsShareModalOpen(true)}
                  className="inline-flex items-center gap-1 px-3 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-bold cursor-pointer"
                >
                  <Share2 className="w-3.5 h-3.5 text-blue-600" />
                  <span>Chia sẻ</span>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Share Modal */}
      {isShareModalOpen && selectedItem && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-bold text-slate-900 text-sm">Chia sẻ thông báo</h3>
              <button onClick={() => setIsShareModalOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs font-bold text-slate-800">{selectedItem.title}</p>
            <div className="flex items-center gap-2">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}/parent/announcements?id=${selectedItem.id}`}
                className="flex-1 px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600"
              />
              <button
                onClick={() => {
                  navigator.clipboard.writeText(`${window.location.origin}/parent/announcements?id=${selectedItem.id}`);
                  setCopiedShareLink(true);
                  setTimeout(() => setCopiedShareLink(false), 2000);
                }}
                className="px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center gap-1 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>{copiedShareLink ? 'Đã chép' : 'Sao chép'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* School / GVCN Manager Modal */}
      <SchoolAnnouncementsManagerModal
        isOpen={isManagerOpen}
        onClose={() => setIsManagerOpen(false)}
        selectedChild={selectedChild}
        selectedYear={selectedYear}
        onChanged={loadAnnouncements}
      />

      {/* Notification Preferences Modal */}
      {isPrefsOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Settings className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Cấu hình nhận thông báo</h3>
                  <p className="text-[11px] text-slate-500">Tùy chỉnh nhóm tin &amp; kênh nhận thông báo</p>
                </div>
              </div>
              <button onClick={() => setIsPrefsOpen(false)} className="p-1 text-slate-400 hover:text-slate-600 cursor-pointer">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="font-bold text-slate-800">1. Nhóm thông báo quan tâm</div>
              {[
                { key: 'receiveFeeAlerts', label: 'Khoản thu & Nhắc hạn học phí' },
                { key: 'receiveProcedureAlerts', label: 'Thủ tục & Đơn từ cần phụ huynh ký' },
                { key: 'receiveAcademicAlerts', label: 'Học tập, Lịch kiểm tra & Điểm số' },
                { key: 'receiveActivityAlerts', label: 'Hoạt động ngoại khóa & Sự kiện' }
              ].map((item) => (
                <label key={item.key} className="flex items-center justify-between p-2.5 rounded-xl bg-slate-50 border border-slate-100 cursor-pointer">
                  <span className="font-semibold text-slate-700">{item.label}</span>
                  <input
                    type="checkbox"
                    checked={(prefs as any)[item.key]}
                    onChange={(e) => setPrefs((p) => ({ ...p, [item.key]: e.target.checked }))}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
              ))}

              <div className="font-bold text-slate-800 pt-2">2. Kênh tiếp nhận thông báo</div>
              {[
                { key: 'enableWebRealtime', label: 'Thông báo tức thời trên Web (Real-time SSE)' },
                { key: 'enableEmailDigest', label: 'Gửi bản tin tổng hợp qua Email cuối ngày' },
                { key: 'enableZaloSmsUrgent', label: 'Nhắn tin Zalo OA / SMS khi có tin khẩn cấp' }
              ].map((ch) => (
                <label key={ch.key} className="flex items-center justify-between p-2.5 rounded-xl bg-blue-50/50 border border-blue-100 cursor-pointer">
                  <span className="font-semibold text-slate-700">{ch.label}</span>
                  <input
                    type="checkbox"
                    checked={(prefs as any)[ch.key]}
                    onChange={(e) => setPrefs((p) => ({ ...p, [ch.key]: e.target.checked }))}
                    className="w-4 h-4 rounded text-blue-600"
                  />
                </label>
              ))}
            </div>

            <div className="pt-3 border-t border-slate-100 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsPrefsOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="button"
                disabled={isSavingPrefs}
                onClick={async () => {
                  setIsSavingPrefs(true);
                  try {
                    const saved = await parentApi.updateNotificationPreferences(prefs);
                    setPrefs(saved);
                    setIsPrefsOpen(false);
                    showToast('Đã lưu cấu hình nhận thông báo!');
                  } finally {
                    setIsSavingPrefs(false);
                  }
                }}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs cursor-pointer"
              >
                {isSavingPrefs ? 'Đang lưu...' : 'Lưu cấu hình'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
