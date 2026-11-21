import React, { useState, useRef, useEffect } from 'react';
import { 
  Bell, 
  Search, 
  School, 
  Shield, 
  ExternalLink,
  ChevronDown,
  LogOut,
  Check,
  UserCog
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { schoolDataStore, SystemNotification } from '../../../shared/store/schoolDataStore';

interface ManagementHeaderProps {
  title?: string;
  subtitle?: string;
  onNavigateTab?: (tab: string) => void;
}

export const ManagementHeader: React.FC<ManagementHeaderProps> = ({ onNavigateTab }) => {
  const { user, logout, setCurrentDashboard } = useAuth();
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  const fullName = user?.fullName || 'TS. Trần Hiệu Trưởng';
  const roleName = 'Ban Giám Hiệu – Hiệu trưởng';
  const schoolName = 'Trường THPT Chuyên Thực Nghiệm SOMS';
  const avatarUrl = user?.avatarPath || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face';

  useEffect(() => {
    const update = () => {
      setNotifications(schoolDataStore.getNotifications());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setShowNotifMenu(false);
      }
      if (userRef.current && !userRef.current.contains(e.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const unreadCount = notifications.filter(n => !n.read).length;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim() || !onNavigateTab) return;
    const q = searchQuery.toLowerCase();
    if (q.includes('duyệt') || q.includes('đơn') || q.includes('hồ sơ') || q.includes('nghỉ') || q.includes('phòng')) {
      onNavigateTab('approvals');
    } else if (q.includes('việc') || q.includes('nhiệm vụ') || q.includes('tiến độ')) {
      onNavigateTab('tasks');
    } else if (q.includes('thông báo') || q.includes('truyền thông') || q.includes('tin tức')) {
      onNavigateTab('announcements');
    } else if (q.includes('báo cáo') || q.includes('chuyên cần') || q.includes('học phí') || q.includes('điểm')) {
      onNavigateTab('reports');
    } else {
      onNavigateTab('dashboard');
    }
  };

  const handleNotificationClick = (n: SystemNotification) => {
    schoolDataStore.markNotificationAsRead(n.id);
    setShowNotifMenu(false);
    if (n.targetTab && onNavigateTab) {
      onNavigateTab(n.targetTab);
    }
  };

  return (
    <header className="sticky top-0 z-30 bg-white border-b border-slate-200">
      <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Left: School Name & Portal Tag matching screenshot */}
        <div className="flex items-center gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <School className="w-5 h-5" />
          </div>
          <div className="flex items-center gap-2 truncate">
            <span className="font-extrabold text-slate-900 text-sm sm:text-base tracking-tight truncate">
              {schoolName}
            </span>
            <span className="text-slate-300 font-light hidden sm:inline">|</span>
            <span className="text-xs sm:text-sm text-slate-500 font-medium hidden sm:inline whitespace-nowrap">
              Cổng điều hành Ban Giám Hiệu
            </span>
          </div>
        </div>

        {/* Right: Search pill + Notification bell + User identity badge */}
        <div className="flex items-center gap-3 sm:gap-4 shrink-0">
          {/* Rounded Pill Search Bar */}
          <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm (hồ sơ, nhiệm vụ, báo cáo...)"
              className="w-64 lg:w-80 pl-9 pr-4 py-2 bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-xs sm:text-sm text-slate-700 placeholder-slate-400 rounded-full border border-transparent focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
            />
          </form>

          {/* Notification Bell with red badge */}
          <div className="relative" ref={notifRef}>
            <button
              onClick={() => setShowNotifMenu(!showNotifMenu)}
              className="relative p-2 rounded-full text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
              title="Thông báo điều hành"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white shadow-xs">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            {showNotifMenu && (
              <div className="absolute right-0 mt-2 w-84 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50 text-xs">
                <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">Thông báo điều hành BGH</span>
                  {unreadCount > 0 && (
                    <button
                      onClick={() => schoolDataStore.markAllNotificationsAsRead()}
                      className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold flex items-center gap-1"
                    >
                      <Check className="w-3 h-3" /> Đã đọc hết
                    </button>
                  )}
                </div>

                <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                  {notifications.length === 0 ? (
                    <div className="p-6 text-center text-slate-400 text-xs">Không có thông báo mới</div>
                  ) : (
                    notifications.map((n) => (
                      <div
                        key={n.id}
                        onClick={() => handleNotificationClick(n)}
                        className={`p-3.5 hover:bg-slate-50 cursor-pointer transition-colors ${
                          !n.read ? 'bg-blue-50/40' : ''
                        }`}
                      >
                        <div className="flex items-center justify-between mb-1">
                          <span className={`font-semibold ${!n.read ? 'text-blue-900' : 'text-slate-800'}`}>
                            {n.title}
                          </span>
                          {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-blue-600" />}
                        </div>
                        <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-2">{n.message}</p>
                        <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                          {new Date(n.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {new Date(n.createdAt).toLocaleDateString('vi-VN')}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            )}
          </div>

          {/* User Profile Pill & Dropdown matching Student Portal */}
          <div className="relative" ref={userRef}>
            <button
              onClick={() => setShowUserMenu(!showUserMenu)}
              className="flex items-center gap-2.5 p-1 rounded-full hover:bg-slate-50 transition-colors cursor-pointer text-left"
            >
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-9 h-9 rounded-full object-cover ring-2 ring-blue-500/20 shrink-0"
              />
              <div className="hidden sm:block min-w-0 pr-1">
                <div className="text-xs font-bold text-slate-900 leading-tight truncate">
                  {fullName}
                </div>
                <div className="text-[11px] text-slate-500 font-medium leading-none mt-0.5">
                  {roleName}
                </div>
              </div>
              <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
            </button>

            {showUserMenu && (
              <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
                <div className="px-4 py-2.5 border-b border-slate-100">
                  <div className="font-bold text-slate-900">{fullName}</div>
                  <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
                  <div className="text-[10px] font-semibold text-blue-600 mt-0.5">{roleName}</div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setShowUserMenu(false);
                      onNavigateTab?.('profile');
                    }}
                    className="w-full text-left px-4 py-2 hover:bg-blue-50/70 flex items-center gap-2.5 text-blue-700 font-semibold transition-colors"
                  >
                    <UserCog className="w-4 h-4 text-blue-600" />
                    <span>Hồ sơ & Đổi mật khẩu BGH</span>
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); setCurrentDashboard('/admin/dashboard'); }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-slate-700"
                  >
                    <Shield className="w-4 h-4 text-blue-600" />
                    <span>Sang Cổng Quản trị hệ thống</span>
                  </button>
                  <button
                    onClick={() => { setShowUserMenu(false); setCurrentDashboard('/student/dashboard'); }}
                    className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2.5 text-slate-700"
                  >
                    <ExternalLink className="w-4 h-4 text-teal-600" />
                    <span>Xem Cổng Học sinh</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <button
                    onClick={() => logout()}
                    className="w-full text-left px-4 py-2 hover:bg-rose-50 flex items-center gap-2.5 text-rose-600 font-medium"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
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
