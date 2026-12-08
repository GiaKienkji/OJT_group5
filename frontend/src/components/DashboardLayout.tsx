import React from 'react';
import { 
  LogOut, 
  User, 
  School, 
  Shield, 
  LayoutDashboard, 
  ChevronRight,
  BookOpen,
  Calendar,
  DollarSign,
  Wrench,
  GraduationCap,
  Users
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface DashboardLayoutProps {
  roleCode: string;
  roleName: string;
  title: string;
  description: string;
  children?: React.ReactNode;
}

export const DashboardLayout: React.FC<DashboardLayoutProps> = ({
  roleCode,
  roleName,
  title,
  description,
  children
}) => {
  const { user, logout, setCurrentDashboard } = useAuth();

  const getRoleIcon = (code: string) => {
    switch (code.toLowerCase()) {
      case 'system_admin': return <Shield className="w-5 h-5 text-indigo-500" />;
      case 'school_management': return <School className="w-5 h-5 text-blue-500" />;
      case 'academic_affairs': return <BookOpen className="w-5 h-5 text-emerald-500" />;
      case 'head_of_department': return <Users className="w-5 h-5 text-amber-500" />;
      case 'teacher': return <Calendar className="w-5 h-5 text-teal-500" />;
      case 'accountant': return <DollarSign className="w-5 h-5 text-rose-500" />;
      case 'facility_staff': return <Wrench className="w-5 h-5 text-orange-500" />;
      case 'student': return <GraduationCap className="w-5 h-5 text-cyan-500" />;
      case 'parent': return <User className="w-5 h-5 text-purple-500" />;
      default: return <LayoutDashboard className="w-5 h-5 text-slate-500" />;
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F7FB] flex flex-col font-['Be_Vietnam_Pro','Plus_Jakarta_Sans',sans-serif] text-slate-900 antialiased">
      {/* Top Navbar */}
      <header className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-30 shadow-2xs">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          
          {/* Logo & School Name */}
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-blue-600 text-white flex items-center justify-center font-extrabold text-lg shadow-xs" aria-hidden="true">
              S
            </div>
            <div>
              <div className="font-extrabold text-slate-900 leading-tight tracking-tight">SOMS</div>
              <div className="text-[11px] text-slate-500 font-medium">
                {user?.schoolName || 'Trường THPT Chuyên Thực Nghiệm SOMS'}
              </div>
            </div>
          </div>

          {/* User Info & Dashboards Selector */}
          <div className="flex items-center gap-4">
            {/* Multiple Dashboards Selector if user has multiple roles */}
            {user && user.availableDashboards.length > 1 && (
              <div className="hidden sm:flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl text-xs">
                <span className="text-slate-500 pl-2 font-medium">Chuyển vai trò:</span>
                {user.availableDashboards.map(d => (
                  <button
                    key={d.roleCode}
                    type="button"
                    onClick={() => setCurrentDashboard(d.route)}
                    className={`px-2.5 py-1 rounded-lg font-semibold transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                      d.roleCode.toLowerCase() === roleCode.toLowerCase()
                        ? 'bg-white text-blue-700 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {d.roleName}
                  </button>
                ))}
              </div>
            )}

            {/* User Profile Badge */}
            <div className="flex items-center gap-3 pl-3 border-l border-slate-200">
              <div className="w-9 h-9 rounded-full bg-blue-50 border border-blue-100 text-blue-700 font-bold flex items-center justify-center text-sm" aria-hidden="true">
                {user?.fullName.charAt(0) || 'U'}
              </div>
              <div className="hidden md:block text-left">
                <div className="text-sm font-bold text-slate-900 leading-tight">{user?.fullName}</div>
                <div className="text-xs text-slate-500 flex items-center gap-1.5 font-medium">
                  <span className="inline-block w-2 h-2 rounded-full bg-emerald-500" aria-hidden="true" />
                  <span>{roleName}</span>
                </div>
              </div>
            </div>

            {/* Logout Button */}
            <button
              type="button"
              onClick={() => logout()}
              title="Đăng xuất"
              aria-label="Đăng xuất khỏi hệ thống"
              className="p-2 rounded-xl text-slate-500 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-1 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-rose-500/40"
            >
              <LogOut className="w-5 h-5" aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 flex-1 w-full">
        {/* Role Banner */}
        <div className="bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-xs mb-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="w-14 h-14 rounded-2xl bg-slate-50 border border-slate-100 flex items-center justify-center shrink-0 shadow-2xs" aria-hidden="true">
              {getRoleIcon(roleCode)}
            </div>
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100 mb-1.5">
                <span>Vai trò: {roleName}</span>
                <ChevronRight className="w-3 h-3" aria-hidden="true" />
                <span className="font-mono text-[11px]">{roleCode}</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{title}</h1>
              <p className="text-sm text-slate-600 mt-1 max-w-2xl leading-relaxed">{description}</p>
            </div>
          </div>
        </div>

        {/* Content */}
        {children}
      </div>
    </div>
  );
};
