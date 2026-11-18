import React, { useEffect, useState } from 'react';
import { 
  Users, 
  ShieldCheck, 
  Building2, 
  History, 
  LayoutDashboard, 
  LogOut,
  ChevronLeft,
  Server
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

interface AdminSidebarProps {
  currentTab: string;
  onSelectTab: (tab: string) => void;
}

export const AdminSidebar: React.FC<AdminSidebarProps> = ({ currentTab, onSelectTab }) => {
  const { logout } = useAuth();
  const [totalUsers, setTotalUsers] = useState(0);
  const [isCollapsed, setIsCollapsed] = useState(false);

  useEffect(() => {
    const update = () => {
      setTotalUsers(schoolDataStore.getUsers().length);
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  const menuItems = [
    { id: 'dashboard', label: 'Tổng quan', icon: LayoutDashboard, badge: undefined },
    { id: 'users', label: 'Quản lý tài khoản', icon: Users, badge: totalUsers > 0 ? String(totalUsers) : undefined },
    { id: 'roles', label: 'Phân quyền vai trò', icon: ShieldCheck, badge: undefined },
    { id: 'config', label: 'Cấu hình trường', icon: Building2, badge: undefined },
    { id: 'audit', label: 'Nhật ký an ninh', icon: History, badge: undefined },
  ];

  return (
    <aside 
      className={`h-screen flex flex-col text-white select-none relative overflow-hidden bg-gradient-to-b from-[#091526] via-[#071120] to-[#040912] border-r border-slate-800/60 transition-all duration-300 shrink-0 sticky top-0 ${
        isCollapsed ? 'w-20' : 'w-64'
      }`}
    >
      {/* High-Tech Security Ambient Glows */}
      <div className="absolute -top-20 -left-20 w-48 h-48 bg-cyan-500/12 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none" />

      {/* Brand & Logo Header */}
      <div className={`h-20 flex items-center justify-between px-4 shrink-0 transition-all duration-300 relative z-10 ${isCollapsed ? 'justify-center px-2' : ''}`}>
        <div 
          onClick={() => onSelectTab('dashboard')}
          className="flex items-center gap-3 cursor-pointer group min-w-0"
        >
          <div className="w-10 h-10 rounded-xl bg-blue-500/25 border border-white/20 backdrop-blur-xs text-white flex items-center justify-center shadow-inner shrink-0 group-hover:bg-blue-500/35 transition-colors">
            <Server className="w-6 h-6 text-white" />
          </div>
          <div className={`min-w-0 transition-all duration-300 ease-in-out ${
            isCollapsed ? 'opacity-0 w-0 max-w-0 overflow-hidden pointer-events-none' : 'opacity-100 max-w-[150px]'
          }`}>
            <div className="font-black text-white tracking-wider text-xl leading-none">SOMS</div>
            <div className="text-[11px] text-blue-200/80 truncate mt-1">
              Quản trị Hệ thống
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
      <nav className="flex-1 px-3 py-3 space-y-1 overflow-y-auto scrollbar-none relative z-10">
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
                <span className="min-w-5 h-5 px-1.5 rounded-full bg-blue-500 text-white text-[11px] font-black flex items-center justify-center shrink-0 shadow-xs">
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Security Status Badge (Distinct from student books) */}
      {!isCollapsed ? (
        <div className="mx-3 my-2 p-3 rounded-2xl bg-white/[0.05] border border-white/10 backdrop-blur-md relative z-10 transition-all">
          <div className="flex items-center justify-between mb-1">
            <div className="flex items-center gap-1.5 text-white font-bold text-xs">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Hệ thống bảo mật</span>
            </div>
            <span className="text-[10px] font-mono text-emerald-400 font-bold px-1.5 py-0.2 rounded bg-emerald-500/15 border border-emerald-500/30">
              RBAC
            </span>
          </div>
          <p className="text-[10px] text-blue-200/70 leading-relaxed">
            Giám sát an ninh & Phân quyền CSDL
          </p>
        </div>
      ) : (
        <div className="w-10 h-10 mx-auto my-2 rounded-xl bg-white/[0.05] border border-white/10 flex items-center justify-center text-emerald-400 relative z-10" title="Hệ thống an toàn">
          <ShieldCheck className="w-4 h-4" />
        </div>
      )}

      {/* Logout button at bottom */}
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
