import React, { useState } from 'react';
import {
  Bell,
  Check,
  ChevronRight,
  Calendar,
  Megaphone,
  BookOpen,
  FileText,
  Users,
  Star,
  CheckCircle2,
  Clock,
  Sparkles
} from 'lucide-react';
import { AnnouncementItem } from '../types/student.types';

interface NotificationPopoverProps {
  isOpen: boolean;
  onClose: () => void;
  announcements: AnnouncementItem[];
  unreadCount: number;
  onMarkAsRead: (id: string) => void;
  onMarkAllAsRead: () => void;
  onSelectAnnouncement: (item: AnnouncementItem) => void;
  onViewAll: () => void;
}

const CATEGORY_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  exam: Calendar,
  activity: Megaphone,
  important: Star,
  study: BookOpen,
  union: Users,
  all: FileText
};

export const NotificationPopover: React.FC<NotificationPopoverProps> = ({
  isOpen,
  onClose,
  announcements,
  unreadCount,
  onMarkAsRead,
  onMarkAllAsRead,
  onSelectAnnouncement,
  onViewAll
}) => {
  const [filterMode, setFilterMode] = useState<'all' | 'unread'>('all');

  if (!isOpen) return null;

  const displayList = announcements
    .filter((a) => (filterMode === 'unread' ? !a.isRead : true))
    .slice(0, 6);

  return (
    <div
      className="absolute right-0 top-full mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-2xl border border-slate-200/90 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150 font-['Plus_Jakarta_Sans',sans-serif]"
      onClick={(e) => e.stopPropagation()}
    >
      {/* Header */}
      <div className="p-4 border-b border-slate-100 bg-gradient-to-r from-slate-50 to-white flex items-center justify-between">
        <div className="flex items-center gap-2">
          <div className="w-7 h-7 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
            <Bell className="w-4 h-4" />
          </div>
          <h3 className="font-extrabold text-sm text-slate-900">Thông báo</h3>
          {unreadCount > 0 && (
            <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white shadow-2xs">
              {unreadCount} mới
            </span>
          )}
        </div>

        {unreadCount > 0 && (
          <button
            type="button"
            onClick={onMarkAllAsRead}
            className="text-[11px] font-bold text-blue-600 hover:text-blue-800 transition-colors flex items-center gap-1 cursor-pointer"
          >
            <Check className="w-3.5 h-3.5" />
            <span>Đã đọc tất cả</span>
          </button>
        )}
      </div>

      {/* Popover Filter Sub-tabs */}
      <div className="px-4 py-2 bg-slate-50/70 border-b border-slate-100 flex items-center gap-2 text-xs font-bold">
        <button
          type="button"
          onClick={() => setFilterMode('all')}
          className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
            filterMode === 'all'
              ? 'bg-white text-blue-600 shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Tất cả ({announcements.length})
        </button>
        <button
          type="button"
          onClick={() => setFilterMode('unread')}
          className={`px-3 py-1 rounded-lg transition-all cursor-pointer ${
            filterMode === 'unread'
              ? 'bg-white text-rose-600 shadow-2xs border border-slate-200/60'
              : 'text-slate-500 hover:text-slate-800'
          }`}
        >
          Chưa đọc ({unreadCount})
        </button>
      </div>

      {/* Notifications List */}
      <div className="max-h-88 overflow-y-auto divide-y divide-slate-100">
        {displayList.length === 0 ? (
          <div className="p-8 text-center text-slate-400">
            <CheckCircle2 className="w-8 h-8 text-emerald-400 mx-auto mb-2 opacity-80" />
            <p className="text-xs font-bold text-slate-700">Tuyệt vời! Không có thông báo nào chưa đọc</p>
            <p className="text-[11px] text-slate-400 mt-0.5">Bạn đã nắm bắt mọi tin tức mới nhất từ nhà trường.</p>
          </div>
        ) : (
          displayList.map((ann) => {
            const isUnread = !ann.isRead;
            const CatIcon = CATEGORY_ICONS[ann.category] || FileText;

            return (
              <div
                key={ann.id}
                onClick={() => {
                  if (isUnread) onMarkAsRead(ann.id);
                  onSelectAnnouncement(ann);
                  onClose();
                }}
                className={`p-3.5 flex items-start gap-3 transition-colors cursor-pointer group ${
                  isUnread
                    ? 'bg-rose-50/40 hover:bg-rose-50/70'
                    : 'hover:bg-slate-50/80 bg-white'
                }`}
              >
                {/* Category Icon */}
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border relative ${
                    isUnread
                      ? 'bg-rose-50 border-rose-200 text-rose-600 ring-2 ring-rose-100'
                      : 'bg-slate-50 border-slate-200/80 text-slate-500'
                  }`}
                >
                  <CatIcon className="w-4 h-4" />
                  {isUnread && (
                    <span className="absolute -top-1 -right-1 flex h-2 w-2">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-rose-400 opacity-75"></span>
                      <span className="relative inline-flex rounded-full h-2 w-2 bg-rose-600"></span>
                    </span>
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between gap-1 mb-0.5">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                      {ann.authorName}
                    </span>
                    <span className="text-[10px] text-slate-400 flex items-center gap-0.5">
                      <Clock className="w-3 h-3 text-slate-300" />
                      <span>{ann.publishedDateFormatted || '08/11'}</span>
                    </span>
                  </div>

                  <h4
                    className={`text-xs line-clamp-2 transition-colors ${
                      isUnread
                        ? 'font-black text-slate-900 group-hover:text-rose-600'
                        : 'font-semibold text-slate-700 group-hover:text-blue-600'
                    }`}
                  >
                    {ann.title}
                  </h4>

                  <div className="flex items-center gap-2 mt-1.5">
                    {ann.isImportant && (
                      <span className="text-[9px] font-black px-1.5 py-0.2 rounded bg-amber-100 text-amber-800 flex items-center gap-0.5">
                        <Sparkles className="w-2.5 h-2.5" />
                        Quan trọng
                      </span>
                    )}
                    <span className="text-[10px] text-slate-400 truncate">
                      {ann.categoryNameVi || 'Thông báo chung'}
                    </span>
                  </div>
                </div>

                <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0 self-center" />
              </div>
            );
          })
        )}
      </div>

      {/* Popover Footer */}
      <div className="p-3 bg-slate-50 border-t border-slate-100 text-center">
        <button
          type="button"
          onClick={() => {
            onViewAll();
            onClose();
          }}
          className="text-xs font-bold text-blue-600 hover:text-blue-800 transition-colors inline-flex items-center gap-1 cursor-pointer"
        >
          <span>Xem tất cả thông báo nhà trường</span>
          <ChevronRight className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
};
