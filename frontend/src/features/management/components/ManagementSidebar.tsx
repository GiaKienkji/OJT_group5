import React, { useEffect, useState } from 'react';
import { 
  LayoutDashboard, 
  CheckCircle2, 
  CheckSquare, 
  FileText, 
  LogOut, 
  GraduationCap,
  ChevronLeft
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

const SIDEBAR_BG_URL = '/assets/student-sidebar-bg.jpg';

interface ManagementSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const ManagementSidebar: React.FC<ManagementSidebarProps> = ({ currentTab, onSelectTab }) => {
  const { logout } = useAuth();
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
    { 
      id: 'tasks', 
      label: 'Giao việc & Tiến độ', 
      icon: CheckSquare, 
      badge: activeTasks > 0 ? String(activeTasks) : undefined 
    },
    { 
      id: 'reports', 
      label: 'Báo cáo toàn trường', 
      icon: FileText, 
      badge: undefined 
    },
  ];

  return (
    <aside 
      className={`h-screen flex flex-col text-white select-none relative overflow-hidden bg-[#071F4F] transition-all duration-300 shrink-0 sticky top-0 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
      style={{
        backgroundImage: `url(${SIDEBAR_BG_URL})`,
        backgroundSize: '100% 100%',
        backgroundPosition: 'center',
        backgroundRepeat: 'no-repeat'
      }}
    >
      {/* Brand & Logo Header */}
      <div className={`h-20 flex items-center justify-between px-4 shrink-0 transition-all duration-300 ${isCollapsed ? 'justify-center px-2' : ''}`}>
        <div 
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group min-w-0"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/25 border border-white/20 backdrop-blur-xs text-white flex items-center justify-center shadow-inner shrink-0 group-hover:bg-blue-500/35 transition-colors">
            <GraduationCap className="w-6 h-6 text-white" />
          </div>
          <div className={`min-w-0 transition-all duration-300 ease-in-out ${
            isCollapsed ? 'opacity-0 w-0 max-w-0 overflow-hidden pointer-events-none' : 'opacity-100 max-w-[150px]'
          }`}>
            <div className="font-black text-white tracking-wider text-xl leading-none">SOMS</div>
            <div className="text-[11px] text-blue-200/80 truncate mt-1">
              Trường THPT Chuyên SOMS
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

      {/* Nav Menu */}
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto scrollbar-none">
        {menuItems.map((item) => {
          const Icon = item.icon;
          const isActive = currentTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              title={isCollapsed ? item.label : undefined}
              className={`w-full flex items-center gap-3.5 px-3.5 py-2.5 rounded-xl font-medium text-sm transition-all duration-300 ease-in-out cursor-pointer text-left relative overflow-hidden group ${
                isActive
                  ? 'bg-[#1877F2] text-white font-semibold shadow-md shadow-blue-950/40'
                  : 'text-blue-100/85 hover:text-white hover:bg-white/10'
              } ${isCollapsed ? 'justify-center px-0' : ''}`}
            >
              <Icon className={`w-5 h-5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${isActive ? 'text-white' : 'text-blue-200 group-hover:text-white'}`} />
              
              <span className={`truncate transition-all duration-300 ease-in-out ${
                isCollapsed ? 'opacity-0 w-0 max-w-0 pointer-events-none' : 'flex-1 opacity-100 max-w-[160px]'
              }`}>
                {item.label}
              </span>

              {!isCollapsed && item.badge && (
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-rose-500 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-xs transition-opacity duration-300">
                  {item.badge}
                </span>
              )}

              {isCollapsed && item.badge && (
                <span className="absolute top-1.5 right-1.5 min-w-4 h-4 px-1 rounded-full bg-rose-500 text-white text-[10px] font-black flex items-center justify-center shadow-xs">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Spacer giving room to the books illustration at bottom of sidebar image */}
      {!isCollapsed && (
        <div className="h-16 sm:h-20 shrink-0 pointer-events-none transition-all duration-300" />
      )}

      {/* Logout button at bottom - Matching student portal frosted glass */}
      <div className="px-3 pb-4 pt-2 relative z-10 shrink-0">
        <button
          onClick={() => logout()}
          title="Đăng xuất khỏi hệ thống"
          className={`w-full flex items-center gap-2.5 rounded-2xl transition-all duration-300 ease-in-out cursor-pointer relative group overflow-hidden ${
            isCollapsed
              ? 'w-11 h-11 mx-auto justify-center px-0 bg-white/15 hover:bg-gradient-to-r hover:from-rose-500 hover:to-rose-600 text-white border border-white/20 shadow-md shadow-blue-950/40 hover:scale-105'
              : 'px-4 py-3 justify-center bg-white/15 hover:bg-gradient-to-r hover:from-rose-500 hover:to-rose-600 text-white border border-white/25 shadow-md shadow-blue-950/30 hover:shadow-lg backdrop-blur-md active:scale-98'
          }`}
        >
          <LogOut className="w-4 h-4" />
          {!isCollapsed && <span className="text-xs font-semibold">Đăng xuất</span>}
        </button>
      </div>
    </aside>
  );
};
