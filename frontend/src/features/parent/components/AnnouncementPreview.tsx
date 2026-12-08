import React from 'react';
import { ParentAnnouncement } from '../types/parent.types';
import { Bell, ChevronRight, Pin } from 'lucide-react';

interface AnnouncementPreviewProps {
  announcements: ParentAnnouncement[];
  onViewMore?: () => void;
  onSelectAnnouncement?: (announcement: ParentAnnouncement) => void;
}

export const AnnouncementPreview: React.FC<AnnouncementPreviewProps> = ({
  announcements,
  onViewMore,
  onSelectAnnouncement
}) => {
  return (
    <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-slate-900 text-sm">Thông báo từ Nhà trường</h3>
              <p className="text-[11px] text-slate-400">Các tin tức & sự kiện quan trọng</p>
            </div>
          </div>
        </div>

        <div className="space-y-2.5">
          {announcements.length === 0 ? (
            <div className="text-center py-6 text-xs text-slate-400 italic">
              Không có thông báo mới
            </div>
          ) : (
            announcements.slice(0, 3).map((item) => (
              <div
                key={item.id}
                onClick={() => onSelectAnnouncement ? onSelectAnnouncement(item) : (onViewMore && onViewMore())}
                className="p-3 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/30 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between gap-2 mb-1">
                  <div className="flex items-center gap-1.5 min-w-0">
                    {item.isImportant && (
                      <span className="px-1.5 py-0.5 bg-rose-50 text-rose-600 border border-rose-200 text-[10px] font-bold rounded flex items-center gap-1 shrink-0">
                        <Pin className="w-2.5 h-2.5" />
                        Quan trọng
                      </span>
                    )}
                    <span className="text-[11px] text-slate-400 truncate">
                      {item.sender}
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-400 shrink-0 font-medium">
                    {item.publishedAt}
                  </span>
                </div>
                <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 line-clamp-1 transition-colors">
                  {item.title}
                </h4>
                <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                  {item.summary}
                </p>
              </div>
            ))
          )}
        </div>
      </div>

      {onViewMore && (
        <button
          onClick={onViewMore}
          className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer w-full"
        >
          <span>Xem tất cả thông báo</span>
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
};
