import React, { useState, useEffect, useRef } from 'react';
import { Bell, Calendar, ChevronDown, Check, ArrowRight, Shield, ExternalLink } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { schoolDataStore, SystemNotification } from '../../../shared/store/schoolDataStore';

interface ManagementHeaderProps {
  title: string;
  subtitle: string;
  onNavigateTab?: (tab: string) => void;
}

export const ManagementHeader: React.FC<ManagementHeaderProps> = ({ title, subtitle, onNavigateTab }) => {
  const { user, setCurrentDashboard } = useAuth();
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [showNotifMenu, setShowNotifMenu] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notifRef = useRef<HTMLDivElement>(null);
  const userRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const update = () => {
      setNotifications(schoolDataStore.getNotifications());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  // Close menus when clicking outside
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

  const handleNotificationClick = (n: SystemNotification) => {
    schoolDataStore.markNotificationAsRead(n.id);
    setShowNotifMenu(false);
    if (n.targetTab && onNavigateTab) {
      onNavigateTab(n.targetTab);
    }
  };

  return (
    <header className="h-20 bg-white border-b border-slate-200/90 px-8 flex items-center justify-between sticky top-0 z-30 shadow-xs">
      <div>
        <h1 className="text-xl font-bold text-slate-900 tracking-tight flex items-center gap-2">
          {title}
        </h1>
        <p className="text-xs text-slate-500 mt-0.5 font-normal">{subtitle}</p>
      </div>

      <div className="flex items-center gap-3">
        {/* Semester & School Year Info Badge */}
        <div className="hidden lg:flex items-center gap-2 px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-600 font-medium">
          <Calendar className="w-3.5 h-3.5 text-indigo-600" />
          <span>Năm học 2025 - 2026 • HK I (Tuần 12)</span>
        </div>

        {/* Quick Portal Switcher to Admin */}
        <button
          onClick={() => setCurrentDashboard('/admin/dashboard')}
          className="hidden md:flex items-center gap-1.5 px-3 py-1.5 bg-slate-100 hover:bg-slate-200/80 text-slate-700 rounded-xl text-xs font-semibold transition-all border border-slate-200"
          title="Chuyển sang Cổng Quản trị Hệ thống"
        >
          <Shield className="w-3.5 h-3.5 text-blue-600" />
          <span>Cổng Quản trị viên</span>
          <ArrowRight className="w-3 h-3 text-slate-400" />
        </button>

        {/* Notifications Popover */}
        <div className="relative" ref={notifRef}>
          <button 
            onClick={() => setShowNotifMenu(!showNotifMenu)}
            className="relative p-2.5 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-all border border-slate-200/60"
            title="Thông báo vận hành"
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-rose-500 rounded-full ring-2 ring-white animate-pulse" />
            )}
          </button>

          {showNotifMenu && (
            <div className="absolute right-0 mt-2 w-84 bg-white rounded-2xl shadow-xl border border-slate-200 py-3 z-50 text-xs">
              <div className="px-4 pb-2 border-b border-slate-100 flex items-center justify-between">
                <span className="font-bold text-slate-900 text-sm">Thông báo điều hành</span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => schoolDataStore.markAllNotificationsAsRead()}
                    className="text-[11px] text-indigo-600 hover:text-indigo-700 font-semibold flex items-center gap-1"
                  >
                    <Check className="w-3 h-3" /> Đã đọc tất cả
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
                        !n.read ? 'bg-indigo-50/40' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1">
                        <span className={`font-semibold ${!n.read ? 'text-indigo-900' : 'text-slate-800'}`}>
                          {n.title}
                        </span>
                        {!n.read && <span className="w-1.5 h-1.5 rounded-full bg-indigo-600" />}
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

        {/* User Info & Dropdown */}
        <div className="relative pl-2 border-l border-slate-200" ref={userRef}>
          <button 
            onClick={() => setShowUserMenu(!showUserMenu)}
            className="flex items-center gap-3 p-1.5 rounded-xl hover:bg-slate-100 transition-all text-left"
          >
            <div className="w-9 h-9 rounded-xl bg-indigo-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
              {user?.fullName?.charAt(0) || 'H'}
            </div>
            <div className="hidden sm:block">
              <div className="text-sm font-semibold text-slate-800 leading-tight flex items-center gap-1">
                {user?.fullName || 'Trần Hiệu Trưởng'}
                <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
              </div>
              <div className="text-[11px] text-indigo-600 font-medium">Hội đồng Ban Giám Hiệu</div>
            </div>
          </button>

          {showUserMenu && (
            <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-200 py-2 z-50 text-xs">
              <div className="px-4 py-2 border-b border-slate-100">
                <div className="font-semibold text-slate-800">{user?.fullName}</div>
                <div className="text-[11px] text-slate-500 truncate">{user?.email}</div>
              </div>
              <div className="py-1">
                <button
                  onClick={() => { setShowUserMenu(false); setCurrentDashboard('/admin/dashboard'); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700"
                >
                  <Shield className="w-4 h-4 text-blue-600" />
                  <span>Sang Cổng Quản trị hệ thống</span>
                </button>
                <button
                  onClick={() => { setShowUserMenu(false); setCurrentDashboard('/student/dashboard'); }}
                  className="w-full text-left px-4 py-2 hover:bg-slate-50 flex items-center gap-2 text-slate-700"
                >
                  <ExternalLink className="w-4 h-4 text-teal-600" />
                  <span>Xem Cổng Học sinh</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
};
