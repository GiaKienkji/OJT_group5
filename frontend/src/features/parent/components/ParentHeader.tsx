import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Bell, 
  Search, 
  School,
  Users,
  User,
  LogOut,
  Check,
  Pin
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ParentAnnouncement, ParentProfile } from '../types/parent.types';
import { ChildSelector } from './ChildSelector';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';

interface ParentHeaderProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenMobile: () => void;
  profile?: ParentProfile | null;
  unreadCount?: number;
}

export const ParentHeader: React.FC<ParentHeaderProps> = ({
  onNavigate,
  onOpenMobile,
  profile,
  unreadCount = 0
}) => {
  const { user, logout, setCurrentDashboard } = useAuth();
  const { selectedChild } = useSelectedChild();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const [recentNotifs, setRecentNotifs] = useState<ParentAnnouncement[]>([]);
  const [searchQuery, setSearchQuery] = useState('');
  const dropdownRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  const fullName = profile?.fullName || user?.fullName || 'Trần Thị Lan';
  const email = profile?.email || user?.email || 'phuhuynh@soms.edu.vn';
  const schoolName = user?.schoolName || profile?.schoolName || 'Trường THPT Chuyên SOMS';
  const avatarUrl = profile?.avatarUrl || user?.avatarPath || 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face';

  const loadHeaderNotifs = async () => {
    try {
      const list = await parentApi.getAnnouncements(selectedChild?.studentId);
      setRecentNotifs(list);
    } catch {
      // Ignore transient header load errors
    }
  };

  useEffect(() => {
    void loadHeaderNotifs();
    const handler = () => {
      void loadHeaderNotifs();
    };
    window.addEventListener('soms-parent-announcements-updated', handler);
    return () => window.removeEventListener('soms-parent-announcements-updated', handler);
  }, [selectedChild?.studentId]);

  const liveUnreadCount = recentNotifs.length > 0
    ? recentNotifs.filter(n => !n.isRead).length
    : unreadCount;

  // Close dropdown on outside click
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(event.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    const q = searchQuery.toLowerCase();
    if (q.includes('điểm') || q.includes('học tập') || q.includes('kết quả') || q.includes('thi')) {
      onNavigate('/parent/academic');
    } else if (q.includes('chuyên cần') || q.includes('nghỉ') || q.includes('vắng') || q.includes('đơn')) {
      onNavigate('/parent/attendance');
    } else if (q.includes('học phí') || q.includes('tiền') || q.includes('thu') || q.includes('phí')) {
      onNavigate('/parent/fees');
    } else if (q.includes('giáo viên') || q.includes('nhắn') || q.includes('tin')) {
      onNavigate('/parent/messages');
    } else if (q.includes('hồ sơ') || q.includes('con') || q.includes('học sinh')) {
      onNavigate('/parent/children');
    } else if (q.includes('hỗ trợ') || q.includes('phản ánh')) {
      onNavigate('/parent/support');
    } else {
      onNavigate('/parent/announcements');
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200">
      <div className="px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile hamburger + School Branding */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile hamburger */}
          <button
            onClick={onOpenMobile}
            className="md:hidden p-1.5 sm:p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Mở menu di động"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* School Name & Portal Tag */}
          <div className="flex items-center gap-2 sm:gap-2.5 min-w-0">
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <School className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-2 truncate">
              <span className="font-extrabold text-slate-900 text-xs sm:text-base tracking-tight truncate max-w-[130px] sm:max-w-none">
                {schoolName}
              </span>
              <span className="text-slate-300 font-light hidden sm:inline">|</span>
              <span className="text-xs sm:text-sm text-slate-500 font-medium hidden sm:inline whitespace-nowrap">
                Cổng thông tin phụ huynh
              </span>
            </div>
          </div>
        </div>

        {/* Center: Search Bar */}
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block flex-1 max-w-md mx-4">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Tìm kiếm thông tin, biểu mẫu..."
            className="w-full pl-9 pr-4 py-2 bg-slate-100 hover:bg-slate-200/70 focus:bg-white text-xs text-slate-700 placeholder-slate-400 rounded-full border border-transparent focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
          />
        </form>

        {/* Right: Child Selector (Desktop) + Notifications + User Avatar */}
        <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
          <div className="hidden sm:block">
            <ChildSelector />
          </div>

          {/* Notification Bell + Quick Popover */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setIsNotifOpen(!isNotifOpen)}
              className="relative p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title={liveUnreadCount > 0 ? `Bạn có ${liveUnreadCount} thông báo chưa đọc` : 'Thông báo'}
              aria-label="Thông báo"
            >
              <Bell className="w-5 h-5" />
              {liveUnreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-rose-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center border-2 border-white">
                  {liveUnreadCount > 9 ? '9+' : liveUnreadCount}
                </span>
              )}
            </button>

            {isNotifOpen && (
              <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 overflow-hidden animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
                  <div>
                    <div className="text-xs font-bold text-slate-900">Thông báo mới ({liveUnreadCount})</div>
                    <div className="text-[11px] text-slate-400">Cập nhật từ Nhà trường &amp; Hệ thống</div>
                  </div>
                  {liveUnreadCount > 0 && (
                    <button
                      onClick={async () => {
                        if (!await parentApi.markAllAnnouncementsRead()) return window.alert('Không thể lưu trạng thái đã đọc.');
                        setRecentNotifs(prev => prev.map(n => ({ ...n, isRead: true })));
                        window.dispatchEvent(new Event('soms-parent-announcements-updated'));
                      }}
                      className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                    >
                      <Check className="w-3 h-3" />
                      <span>Đọc tất cả</span>
                    </button>
                  )}
                </div>

                <div className="max-h-80 overflow-y-auto divide-y divide-slate-100">
                  {recentNotifs.slice(0, 5).map((item) => (
                    <button
                      key={item.id}
                      onClick={async () => {
                        if (!item.isRead) {
                          if (!await parentApi.toggleAnnouncementRead(item.id, true)) return window.alert('Không thể lưu trạng thái đã đọc.');
                          setRecentNotifs(prev => prev.map(n => n.id === item.id ? { ...n, isRead: true } : n));
                          window.dispatchEvent(new Event('soms-parent-announcements-updated'));
                        }
                        setIsNotifOpen(false);
                        if (item.category === 'thu_tuc') {
                          onNavigate('/parent/procedures');
                        } else if (item.categoryGroup === 'fee') {
                          onNavigate('/parent/fees');
                        } else {
                          onNavigate('/parent/announcements');
                        }
                      }}
                      className={`w-full text-left px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer flex items-start gap-2.5 ${
                        !item.isRead ? 'bg-blue-50/40' : ''
                      }`}
                    >
                      <span className={`mt-1.5 w-2 h-2 rounded-full shrink-0 ${!item.isRead ? 'bg-blue-600' : 'bg-transparent'}`} />
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-[10px] font-bold text-slate-400 truncate flex items-center gap-1">
                            {item.isImportant && <Pin className="w-2.5 h-2.5 text-rose-500" />}
                            {item.sender}
                          </span>
                          <span className="text-[10px] text-slate-400 shrink-0">{item.publishedAt}</span>
                        </div>
                        <div className={`text-xs line-clamp-1 ${!item.isRead ? 'font-bold text-slate-900' : 'font-semibold text-slate-700'}`}>
                          {item.title}
                        </div>
                        <div className="text-[11px] text-slate-500 line-clamp-1">{item.summary}</div>
                      </div>
                    </button>
                  ))}
                  {recentNotifs.length === 0 && (
                    <div className="py-8 text-center text-xs text-slate-400">Chưa có thông báo mới</div>
                  )}
                </div>

                <div className="px-4 py-2.5 border-t border-slate-100 bg-slate-50/70">
                  <button
                    onClick={() => {
                      setIsNotifOpen(false);
                      onNavigate('/parent/announcements');
                    }}
                    className="w-full text-center text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Xem tất cả thông báo
                  </button>
                </div>
              </div>
            )}
          </div>

          {/* User Profile Pill & Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-full hover:bg-slate-100 transition-colors cursor-pointer border border-transparent hover:border-slate-200"
              aria-label="Tài khoản phụ huynh"
            >
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-8 h-8 rounded-full object-cover ring-2 ring-blue-500/30"
              />
              <div className="text-left hidden md:block">
                <div className="text-xs font-bold text-slate-900 leading-tight">
                  {fullName}
                </div>
                <div className="text-[10px] text-slate-500 font-medium leading-tight">
                  Phụ huynh
                </div>
              </div>
            </button>

            {/* Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white rounded-2xl shadow-xl border border-slate-200 z-50 py-2 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-4 py-3 border-b border-slate-100">
                  <p className="text-xs font-bold text-slate-900">{fullName}</p>
                  <p className="text-[11px] text-slate-500 truncate">{email}</p>
                  <span className="inline-block mt-1.5 px-2 py-0.5 bg-blue-50 text-blue-700 text-[10px] font-bold rounded-full">
                    Vai trò: Phụ huynh
                  </span>
                </div>

                {/* Mobile Child Selector Fallback if sm screen */}
                <div className="sm:hidden px-3 py-2 border-b border-slate-100">
                  <p className="text-[10px] font-bold text-slate-400 uppercase mb-1.5">Con em đang chọn</p>
                  <ChildSelector className="w-full" />
                </div>

                {/* Multi-role Dashboard Switcher if available */}
                {user?.availableDashboards && user.availableDashboards.length > 1 && (
                  <div className="px-3 py-2 border-b border-slate-100">
                    <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-1">
                      Chuyển bảng điều khiển
                    </p>
                    <div className="space-y-1">
                      {user.availableDashboards.map((dash) => (
                        <button
                          key={dash.route}
                          onClick={() => {
                            setIsDropdownOpen(false);
                            setCurrentDashboard(dash.route);
                          }}
                          className={`w-full text-left px-2.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                            dash.route === '/parent/dashboard'
                              ? 'bg-blue-50 text-blue-700 font-bold'
                              : 'hover:bg-slate-100 text-slate-600'
                          }`}
                        >
                          {dash.roleName}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="py-1">
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('/parent/children');
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <Users className="w-4 h-4 text-slate-400" />
                    <span>Hồ sơ con em</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('/parent/settings');
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Tài khoản &amp; Bảo mật</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('/parent/support');
                    }}
                    className="w-full px-4 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2.5 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Hỗ trợ &amp; Trợ giúp</span>
                  </button>

                  <button
                    onClick={() => logout()}
                    className="w-full px-4 py-2 text-left text-xs text-rose-600 hover:bg-rose-50 flex items-center gap-2.5 font-semibold cursor-pointer border-t border-slate-100 mt-1"
                  >
                    <LogOut className="w-4 h-4 text-rose-600" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
