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
  UserCog,
  Sun,
  Moon,
  Command
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useTheme } from '../../../context/ThemeContext';
import { schoolDataStore, SystemNotification } from '../../../shared/store/schoolDataStore';
import { GlobalSearchModal } from '../../../shared/components/ui/GlobalSearchModal';

interface ManagementHeaderProps {
  title?: string;
  subtitle?: string;
  onNavigateTab?: (tab: string) => void;
}

export const ManagementHeader: React.FC<ManagementHeaderProps> = ({ onNavigateTab }) => {
  const { user, logout, setCurrentDashboard } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const [notifTab, setNotifTab] = useState<'all' | 'unread'>('all');
  const [showGlobalSearch, setShowGlobalSearch] = useState(false);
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

  // Global hotkey Ctrl+K / Cmd+K listener
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setShowGlobalSearch(prev => !prev);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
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

  const filteredNotifications = notifications.filter(n => {
    if (notifTab === 'unread') return !n.read;
    return true;
  });

  // Group notifications into Today vs Earlier
  const todayStr = new Date().toDateString();
  const todayNotifs = filteredNotifications.filter(n => new Date(n.createdAt).toDateString() === todayStr);
  const earlierNotifs = filteredNotifications.filter(n => new Date(n.createdAt).toDateString() !== todayStr);

  const handleNotificationClick = (n: SystemNotification) => {
    schoolDataStore.markNotificationAsRead(n.id);
    setShowNotifMenu(false);
    if (n.targetTab && onNavigateTab) {
      onNavigateTab(n.targetTab);
    }
  };

  const handleGlobalNavigate = (route: string, _targetId?: string) => {
    if (route.startsWith('/management/')) {
      const tab = route.replace('/management/', '');
      onNavigateTab?.(tab);
    } else {
      setCurrentDashboard(route);
    }
  };

  return (
    <>
      <header className="sticky top-0 z-30 bg-white/85 dark:bg-slate-900/85 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800 transition-colors shadow-soft-xs">
        <div className="px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          {/* Left: School Name & Portal Tag */}
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-8 h-8 rounded-xl bg-blue-50 dark:bg-blue-950/60 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0 shadow-2xs">
              <School className="w-5 h-5" />
            </div>
            <div className="flex items-center gap-2 truncate">
              <span className="font-extrabold text-slate-900 dark:text-white text-sm sm:text-base tracking-tight truncate">
                {schoolName}
              </span>
              <span className="text-slate-300 dark:text-slate-700 font-light hidden sm:inline">|</span>
              <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-medium hidden sm:inline whitespace-nowrap">
                Cổng điều hành Ban Giám Hiệu
              </span>
            </div>
          </div>

          {/* Right: Global Search pill + Dark Mode Toggle + Notification bell + User profile */}
          <div className="flex items-center gap-2.5 sm:gap-3.5 shrink-0">
            {/* Rounded Pill Global Search Bar with Ctrl+K badge */}
            <button
              type="button"
              onClick={() => setShowGlobalSearch(true)}
              className="hidden md:flex items-center justify-between w-64 lg:w-72 px-3.5 py-1.5 bg-slate-100/90 dark:bg-slate-800 hover:bg-slate-200/70 dark:hover:bg-slate-700/80 text-xs text-slate-500 dark:text-slate-400 rounded-full border border-slate-200/60 dark:border-slate-700 transition-all cursor-pointer shadow-2xs group"
            >
              <div className="flex items-center gap-2 truncate">
                <Search className="w-3.5 h-3.5 text-slate-400 group-hover:text-blue-500 transition-colors shrink-0" />
                <span className="truncate">Tìm kiếm toàn cục...</span>
              </div>
              <kbd className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[10px] font-mono text-slate-400 dark:text-slate-500 shrink-0 shadow-2xs">
                <Command className="w-2.5 h-2.5" /> K
              </kbd>
            </button>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="p-2 rounded-xl text-slate-500 dark:text-slate-400 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
              title={isDark ? 'Chuyển sang giao diện Sáng' : 'Chuyển sang giao diện Tối'}
            >
              {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-600" />}
            </button>

            {/* Notification Bell with tabs and animated red badge */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setShowNotifMenu(!showNotifMenu)}
                className="relative p-2 rounded-xl text-slate-600 dark:text-slate-300 hover:text-blue-600 dark:hover:text-blue-400 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
                title="Thông báo điều hành BGH"
              >
                <Bell className="w-5 h-5" />
                {unreadCount > 0 && (
                  <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white dark:ring-slate-900 shadow-xs animate-bounce">
                    {unreadCount > 99 ? '99+' : unreadCount}
                  </span>
                )}
              </button>

              {showNotifMenu && (
                <div className="absolute right-0 mt-2 w-88 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 py-3 z-50 text-xs animate-in zoom-in-95 duration-150">
                  <div className="px-4 pb-2.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
                    <div>
                      <span className="font-bold text-slate-900 dark:text-white text-sm">Thông báo điều hành</span>
                      <span className="text-[11px] text-slate-400 ml-1.5">({unreadCount} chưa đọc)</span>
                    </div>
                    {unreadCount > 0 && (
                      <button
                        onClick={() => schoolDataStore.markAllNotificationsAsRead()}
                        className="text-[11px] text-blue-600 dark:text-blue-400 hover:underline font-semibold flex items-center gap-1 cursor-pointer"
                      >
                        <Check className="w-3 h-3" /> Đã đọc hết
                      </button>
                    )}
                  </div>

                  {/* Filter Tabs: Tất cả / Chưa đọc */}
                  <div className="px-3 pt-2 pb-1 flex gap-1">
                    <button
                      type="button"
                      onClick={() => setNotifTab('all')}
                      className={`flex-1 py-1 rounded-lg text-center font-bold text-[11px] transition-colors ${
                        notifTab === 'all'
                          ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Tất cả ({notifications.length})
                    </button>
                    <button
                      type="button"
                      onClick={() => setNotifTab('unread')}
                      className={`flex-1 py-1 rounded-lg text-center font-bold text-[11px] transition-colors ${
                        notifTab === 'unread'
                          ? 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300'
                          : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                      }`}
                    >
                      Chưa đọc ({unreadCount})
                    </button>
                  </div>

                  <div className="max-h-80 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60">
                    {filteredNotifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-xs">
                        Không có thông báo nào trong mục này
                      </div>
                    ) : (
                      <>
                        {todayNotifs.length > 0 && (
                          <div>
                            <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              Hôm nay
                            </div>
                            {todayNotifs.map((n) => (
                              <div
                                key={n.id}
                                onClick={() => handleNotificationClick(n)}
                                className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                                  !n.read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span className={`font-semibold ${!n.read ? 'text-blue-900 dark:text-blue-300' : 'text-slate-800 dark:text-slate-200'}`}>
                                    {n.title}
                                  </span>
                                  {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600 animate-pulse" />}
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">{n.message}</p>
                                <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                                  {new Date(n.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}

                        {earlierNotifs.length > 0 && (
                          <div>
                            <div className="px-4 py-1.5 bg-slate-50 dark:bg-slate-800/50 text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                              Trước đó
                            </div>
                            {earlierNotifs.map((n) => (
                              <div
                                key={n.id}
                                onClick={() => handleNotificationClick(n)}
                                className={`p-3.5 hover:bg-slate-50 dark:hover:bg-slate-800/40 cursor-pointer transition-colors ${
                                  !n.read ? 'bg-blue-50/40 dark:bg-blue-950/20' : ''
                                }`}
                              >
                                <div className="flex items-center justify-between mb-1">
                                  <span className={`font-semibold ${!n.read ? 'text-blue-900 dark:text-blue-300' : 'text-slate-800 dark:text-slate-200'}`}>
                                    {n.title}
                                  </span>
                                  {!n.read && <span className="w-2 h-2 rounded-full bg-blue-600" />}
                                </div>
                                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed line-clamp-2">{n.message}</p>
                                <span className="text-[10px] text-slate-400 font-mono mt-1 block">
                                  {new Date(n.createdAt).toLocaleDateString('vi-VN')}
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Pill & Dropdown */}
            <div className="relative" ref={userRef}>
              <button
                type="button"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2.5 p-1 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer text-left"
              >
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-9 h-9 rounded-full object-cover ring-2 ring-blue-500/20 shrink-0"
                />
                <div className="hidden sm:block min-w-0 pr-1">
                  <div className="text-xs font-bold text-slate-900 dark:text-white leading-tight truncate">
                    {fullName}
                  </div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 font-medium leading-none mt-0.5">
                    {roleName}
                  </div>
                </div>
                <ChevronDown className="w-3.5 h-3.5 text-slate-400 hidden sm:block" />
              </button>

              {showUserMenu && (
                <div className="absolute right-0 mt-2 w-64 bg-white dark:bg-slate-900 rounded-3xl shadow-2xl border border-slate-200/80 dark:border-slate-800 py-2 z-50 text-xs animate-in zoom-in-95 duration-150">
                  <div className="px-4 py-3 border-b border-slate-100 dark:border-slate-800">
                    <div className="font-bold text-slate-900 dark:text-white">{fullName}</div>
                    <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{user?.email}</div>
                    <div className="text-[10px] font-semibold text-blue-600 dark:text-blue-400 mt-0.5">{roleName}</div>
                  </div>

                  <div className="py-1">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUserMenu(false);
                        onNavigateTab?.('profile');
                      }}
                      className="w-full text-left px-4 py-2 hover:bg-blue-50/70 dark:hover:bg-blue-950/40 flex items-center gap-2.5 text-blue-700 dark:text-blue-300 font-semibold transition-colors cursor-pointer"
                    >
                      <UserCog className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                      <span>Hồ sơ & Đổi mật khẩu BGH</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowUserMenu(false); setCurrentDashboard('/admin/dashboard'); }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <Shield className="w-4 h-4 text-blue-600" />
                      <span>Sang Cổng Quản trị hệ thống</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowUserMenu(false); setCurrentDashboard('/student/dashboard'); }}
                      className="w-full text-left px-4 py-2 hover:bg-slate-50 dark:hover:bg-slate-800 flex items-center gap-2.5 text-slate-700 dark:text-slate-300 cursor-pointer"
                    >
                      <ExternalLink className="w-4 h-4 text-teal-600" />
                      <span>Xem Cổng Học sinh</span>
                    </button>
                  </div>

                  <div className="pt-1 border-t border-slate-100 dark:border-slate-800">
                    <button
                      type="button"
                      onClick={() => logout()}
                      className="w-full text-left px-4 py-2 hover:bg-rose-50 dark:hover:bg-rose-950/40 flex items-center gap-2.5 text-rose-600 dark:text-rose-400 font-medium cursor-pointer"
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

      {/* Global Search Modal */}
      <GlobalSearchModal
        isOpen={showGlobalSearch}
        onClose={() => setShowGlobalSearch(false)}
        onNavigate={handleGlobalNavigate}
      />
    </>
  );
};
