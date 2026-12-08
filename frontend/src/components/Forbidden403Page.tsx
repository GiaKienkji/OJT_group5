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
    <div className="min-h-screen bg-[#F5F7FB] text-slate-900 flex flex-col items-center justify-center p-4 sm:p-6 relative overflow-hidden font-['Be_Vietnam_Pro','Plus_Jakarta_Sans',sans-serif]">
      {/* Subtle Light Mode ambient accents */}
      <div className="absolute top-1/4 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[28rem] h-[28rem] bg-rose-500/8 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />
      <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/8 rounded-full blur-3xl pointer-events-none" aria-hidden="true" />

      <div className="relative z-10 max-w-xl w-full bg-white border border-slate-200/80 rounded-3xl p-6 sm:p-10 shadow-xl shadow-slate-900/5 text-center">
        {/* Warning Icon Badge */}
        <div className="mx-auto w-20 h-20 rounded-2xl bg-rose-50 border border-rose-100 text-rose-600 flex items-center justify-center mb-6 shadow-xs" aria-hidden="true">
          <ShieldAlert className="w-10 h-10" />
        </div>

        {/* Status & Code */}
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-rose-50 border border-rose-200 text-rose-700 text-xs font-bold tracking-wider uppercase mb-3">
          <Lock className="w-3.5 h-3.5" aria-hidden="true" />
          <span>HTTP 403 – Lỗi Từ Chối Truy Cập</span>
        </div>

        <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mb-2">
          Bạn không có thẩm quyền truy cập
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto mb-6 leading-relaxed">
          Đường dẫn này thuộc phân hệ <strong className="text-slate-900">{targetPortal}</strong>, yêu cầu phân quyền bảo mật cấp độ <strong className="text-blue-700">{requiredRoleName}</strong>.
        </p>

        {/* User Identity Context Card */}
        <div className="bg-slate-50 border border-slate-200/80 rounded-2xl p-4 mb-8 text-left space-y-2.5 text-xs">
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
            <span className="text-slate-500 font-medium">Tài khoản hiện tại:</span>
            <span className="font-bold text-slate-900">{user?.fullName || 'Khách truy cập'}</span>
          </div>
          <div className="flex items-center justify-between pb-2 border-b border-slate-200/70">
            <span className="text-slate-500 font-medium">Email đăng nhập:</span>
            <span className="font-mono text-slate-700">{user?.email || 'N/A'}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-slate-500 font-medium">Vai trò tài khoản đang có:</span>
            <span className="font-semibold px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
              {userRolesDisplay}
            </span>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3">
          <button
            type="button"
            onClick={handleGoHome}
            className="w-full sm:w-auto px-6 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm transition-all duration-200 shadow-sm hover:shadow-blue-600/25 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Home className="w-4 h-4" aria-hidden="true" />
            <span>Quay về Không gian của bạn</span>
          </button>

          <button
            type="button"
            onClick={() => logout()}
            className="w-full sm:w-auto px-5 py-3 rounded-xl bg-white hover:bg-slate-50 text-slate-700 hover:text-slate-900 font-semibold text-sm transition-all duration-200 border border-slate-200 flex items-center justify-center gap-2 cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <LogOut className="w-4 h-4" aria-hidden="true" />
            <span>Đổi tài khoản khác</span>
          </button>
        </div>
      </div>

      <div className="relative z-10 mt-6 text-center text-xs text-slate-500 font-medium">
        Hệ thống Quản lý Vận hành Trường THPT (SOMS) • Bảo mật phân quyền RBAC
      </div>
    </div>
  );
};
