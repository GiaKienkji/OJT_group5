import React, { useEffect, useState } from 'react';
import { 
  LayoutDashboard, 
  CheckCircle2,
  CalendarCheck,
  CalendarClock,
  CheckSquare, 
  FileText, 
  LogOut, 
  ChevronLeft,
  Building,
  Megaphone,
  BookOpen,
  UserCog
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

interface ManagementSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const ManagementSidebar: React.FC<ManagementSidebarProps> = ({ currentTab, onSelectTab }) => {
  const { logout, hasPermission } = useAuth();
  const [pendingApprovals, setPendingApprovals] = useState(0);
  const [activeTasks, setActiveTasks] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const update = () => {
      const approvals = schoolDataStore.getApprovals();
      const tasks = schoolDataStore.getTasks();
      setPendingApprovals(approvals.filter(a => a.status === 'pending').length);
      setActiveTasks(tasks.filter(t => t.status === 'in_progress').length);
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  const menuItems = [
    { 
      id: 'dashboard', 
      label: 'Tổng quan', 
      icon: LayoutDashboard, 
      badge: undefined 
    },
    { 
      id: 'approvals', 
      label: 'Xét duyệt hồ sơ', 
      icon: CheckCircle2, 
      badge: pendingApprovals > 0 ? String(pendingApprovals) : undefined, 
      alert: pendingApprovals > 0 
    },
    { id: 'timetables', label: 'Duyệt thời khóa biểu', icon: CalendarCheck, permission: 'timetables.approve', badge: undefined },
    { id: 'adjustments', label: 'Duyệt điều chỉnh lịch', icon: CalendarClock, permission: 'scheduling.approve', badge: undefined },
    { 
      id: 'tasks', 
      label: 'Giao việc & Tiến độ', 
      icon: CheckSquare, 
      badge: activeTasks > 0 ? String(activeTasks) : undefined 
    },
    { 
      id: 'academic-plans', 
      label: 'Kế hoạch & Phân công', 
      icon: BookOpen, 
      badge: undefined 
    },
    { 
      id: 'announcements', 
      label: 'Thông báo toàn trường', 
      icon: Megaphone, 
      badge: undefined 
    },
    { 
      id: 'reports', 
      label: 'Báo cáo toàn trường', 
      icon: FileText, 
      badge: undefined 
    },
    { 
      id: 'profile', 
      label: 'Hồ sơ cá nhân', 
      icon: UserCog, 
      badge: undefined 
    },
  ];

  return (
    <aside 
      className={`h-screen flex flex-col text-white select-none relative overflow-hidden bg-gradient-to-b from-[#0B1528] via-[#0E1E38] to-[#071120] border-r border-slate-800/60 transition-all duration-300 shrink-0 sticky top-0 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* Executive Ambient Glows */}
      <div className="absolute -top-20 -left-20 w-48 h-48 bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Brand & Logo Header */}
      <div className={`h-20 flex items-center justify-between px-4 shrink-0 transition-all duration-300 relative z-10 ${isCollapsed ? 'justify-center px-2' : ''}`}>
        <div 
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group min-w-0"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-600/30 border border-white/20 backdrop-blur-xs text-white flex items-center justify-center shadow-inner shrink-0 group-hover:bg-blue-600/40 transition-colors">
            <Building className="w-6 h-6 text-white" />
          </div>
          <div className={`min-w-0 transition-all duration-300 ease-in-out ${
            isCollapsed ? 'opacity-0 w-0 max-w-0 overflow-hidden pointer-events-none' : 'opacity-100 max-w-[150px]'
          }`}>
            <div className="font-black text-white tracking-wider text-xl leading-none">SOMS</div>
            <div className="text-[11px] text-blue-200/80 truncate mt-1">
              Ban Giám Hiệu
            </div>
          </div>
        </div>

        {/* Desktop Collapse Toggle */}
        <button
          onClick={() => setIsCollapsed(!isCollapsed)}
          className="p-1.5 rounded-xl text-white/70 hover:text-white hover:bg-white/15 active:scale-95 transition-all duration-300 cursor-pointer shadow-2xs"
          title={isCollapsed ? 'Mở rộng thanh bên' : 'Thu gọn thanh bên'}
        >
          <div className={`transition-transform duration-300 ease-in-out ${isCollapsed ? 'rotate-180' : 'rotate-0'}`}>
            <ChevronLeft className="w-4 h-4" />
          </div>
        </button>
      </div>

      {/* Navigation List */}
      <div className="flex-1 px-3 py-4 space-y-1.5 overflow-y-auto relative z-10 scrollbar-none">
        {menuItems.filter(item => !item.permission || hasPermission(item.permission)).map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`w-full flex items-center gap-3.5 px-3.5 py-3 rounded-2xl text-xs sm:text-sm font-semibold transition-all duration-200 cursor-pointer group relative ${
                isActive
                  ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30 before:absolute before:left-0 before:top-2.5 before:bottom-2.5 before:w-1 before:bg-white before:rounded-r-full'
                  : 'text-slate-300 hover:text-white hover:bg-white/10'
              } ${isCollapsed ? 'justify-center px-0' : ''}`}
              title={isCollapsed ? item.label : undefined}
            >
              <Icon className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                isActive ? 'text-white' : 'text-slate-400 group-hover:text-white'
              }`} />

              {!isCollapsed && (
                <span className="truncate flex-1 text-left tracking-wide">
                  {item.label}
                </span>
              )}

              {/* Dynamic Badge */}
              {item.badge && !isCollapsed && (
                <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 tracking-tight ${
                  item.alert
                    ? 'bg-rose-500 text-white animate-pulse'
                    : isActive
                      ? 'bg-white/20 text-white'
                      : 'bg-white/15 text-slate-200'
                }`}>
                  {item.badge}
                </span>
              )}

              {item.badge && isCollapsed && (
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-[#0B1528]" />
              )}
            </button>
          );
        })}
      </div>

      {/* Footer Profile & Logout */}
      <div className="p-3 border-t border-slate-800/80 shrink-0 relative z-10 space-y-2">
        {!isCollapsed && (
          <div 
            onClick={() => onSelectTab('profile')}
            className={`px-3 py-2 rounded-xl border text-[11px] flex items-center justify-between cursor-pointer transition-colors ${
              currentTab === 'profile'
                ? 'bg-blue-600/30 border-blue-400 text-blue-200'
                : 'bg-white/5 border-white/5 text-slate-400 hover:bg-white/10 hover:text-white'
            }`}
            title="Xem hồ sơ & đổi mật khẩu Ban Giám Hiệu"
          >
            <span className="truncate font-medium">Ban Giám Hiệu SOMS</span>
            <span className="w-2 h-2 rounded-full bg-emerald-400 shrink-0" title="Trực tuyến" />
          </div>
        )}

        <button
          onClick={() => logout()}
          className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold text-rose-300 hover:text-rose-200 hover:bg-rose-500/20 active:scale-98 transition-all cursor-pointer ${
            isCollapsed ? 'justify-center px-0' : ''
          }`}
          title={isCollapsed ? 'Đăng xuất' : undefined}
        >
          <LogOut className="w-4 h-4 shrink-0" />
          {!isCollapsed && <span className="tracking-wide">Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );
};
