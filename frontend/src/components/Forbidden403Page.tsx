import React from 'react';
import { ShieldAlert, LogOut, Lock, Home } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

interface Forbidden403PageProps {
  targetPortal?: string;
  requiredRoleName?: string;
}

export const Forbidden403Page: React.FC<Forbidden403PageProps> = ({
  targetPortal = 'Khu vực quản trị giới hạn',
  requiredRoleName = 'Vai trò đặc quyền'
}) => {
  const { user, logout, setCurrentDashboard } = useAuth();

  const handleGoHome = () => {
    const target = user?.defaultDashboard || '/login';
    setCurrentDashboard(target);
    if (window.location.pathname !== target) {
      window.history.pushState(null, '', target);
    }
  };

  const roleNameMap: Record<string, string> = {
    'system_admin': 'Quản trị hệ thống',
    'school_management': 'Ban Giám Hiệu',
    'academic_affairs': 'Giáo vụ',
    'head_of_department': 'Tổ trưởng chuyên môn',
    'teacher': 'Giáo viên (gồm GVCN)',
    'accountant': 'Kế toán',
    'facility_staff': 'Nhân viên CSVC',
    'student': 'Học sinh',
    'parent': 'Phụ huynh'
  };

  const userRolesDisplay = user?.roles.map(r => roleNameMap[r] || r).join(', ') || 'Chưa xác định';

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden">
      {/* Background ambient lighting */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-96 h-96 bg-rose-600/10 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

      <div className="relative z-10 max-w-xl w-full bg-slate-800/90 border border-slate-700/80 rounded-3xl p-6 sm:p-10 shadow-2xl backdrop-blur-md text-center">
        {/* Warning Icon Badge */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mb-6 shadow-inner animate-pulse">
          <ShieldAlert className="w-10 h-10" />
        </div>

        {/* Status & Code */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-500/20 border border-rose-500/30 text-rose-300 text-xs font-bold tracking-wider uppercase mb-3">
          <Lock className="w-3.5 h-3.5" />
          <span>HTTP 403 – Lỗi Từ Chối Truy Cập</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-tight mb-2">
          Bạn không có thẩm quyền truy cập
        </h1>
        <p className="text-sm text-slate-400 max-w-md mx-auto mb-6 leading-relaxed">
          Đường dẫn này thuộc phân hệ <strong className="text-slate-200">{targetPortal}</strong>, yêu cầu phân quyền bảo mật cấp độ <strong className="text-amber-300">{requiredRoleName}</strong>.
        </p>

        {/* User Identity Context Card */}
        <div className="bg-slate-900/70 border border-slate-700/60 rounded-2xl p-4 mb-8 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-slate-400 font-medium">Tài khoản hiện tại:</span>
            <span className="font-bold text-white">{user?.fullName || 'Khách truy cập'}</span>
          </div>
          <div className="flex items-center justify-between pb-2 border-b border-slate-800">
            <span className="text-slate-400 font-medium">Email đăng nhập:</span>
            <span className="font-mono text-slate-300">{user?.email || 'N/A'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-400 font-medium">Vai trò tài khoản đang có:</span>
            <span className="font-semibold px-2.5 py-0.5 rounded-full bg-slate-700 text-amber-300 border border-slate-600">
              {userRolesDisplay}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            onClick={handleGoHome}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-500 text-white font-semibold text-sm transition-all duration-200 shadow-md hover:shadow-blue-600/30 flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" />
            <span>Quay về Không gian của bạn</span>
          </button>

          <button
            onClick={() => logout()}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-slate-700/80 hover:bg-slate-700 text-slate-300 hover:text-white font-medium text-sm transition-all duration-200 border border-slate-600/80 flex items-center justify-center gap-2"
          >
            <LogOut className="w-4 h-4" />
            <span>Đổi tài khoản khác</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-6 text-center text-xs text-slate-500">
        Hệ thống Quản lý Vận hành Trường THPT (SOMS) • Bảo mật phân quyền RBAC
      </div>
    </div>
  );
};
