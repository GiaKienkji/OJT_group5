import React, { useEffect, useState } from 'react';
import { 
  Users, 
  ShieldCheck, 
  Activity, 
  UserPlus, 
  KeyRound, 
  Bell,
  CheckCircle2, 
  Calendar,
  ChevronRight,
  IdCard,
  Briefcase,
  ArrowUpRight
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { RoleDetail, AuditLogItem } from '../types/admin.types';
import { useAuth } from '../../../context/AuthContext';

interface AdminDashboardPageProps {
  onNavigateTab: (tab: string, targetId?: string) => void;
}

// Current date formatted in Vietnamese
const formatCurrentVietnameseDate = (): string => {
  const now = new Date();
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayName = dayNames[now.getDay()];
  const dd = String(now.getDate()).padStart(2, '0');
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const yyyy = now.getFullYear();
  return `${dayName}, ${dd}/${mm}/${yyyy}`;
};

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const [usersCount, setUsersCount] = useState(0);
  const [roles, setRoles] = useState<RoleDetail[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(3);

  const loadData = () => {
    setUsersCount(schoolDataStore.getUsers().length);
    setRoles(schoolDataStore.getRoles());
    setRecentLogs(schoolDataStore.getAuditLogs().slice(0, 5));
    const notifs = schoolDataStore.getNotifications();
    const count = notifs.filter(n => !n.read).length;
    setUnreadNotifs(count > 0 ? count : 3);
  };

  useEffect(() => {
    loadData();
    return schoolDataStore.subscribe(loadData);
  }, []);

  const fullName = user?.fullName || 'Nguyễn Quản Trị';
  const roleName = 'Quản trị viên hệ thống';
  const staffCode = 'QT9901';
  const academicYear = '2025 – 2026';
  const avatarUrl = user?.avatarPath || 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face';

  // Donut chart calculations (100% active)
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const activeRate = 100;
  const strokeDashoffset = circumference - (activeRate / 100) * circumference;

  // KPI Overview Cards matching Student Portal
  const kpiCards = [
    {
      id: 'users',
      title: 'Tổng số tài khoản',
      value: `${usersCount} tài khoản`,
      icon: Users,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      action: () => onNavigateTab('users')
    },
    {
      id: 'active_sessions',
      title: 'Phiên active (60p)',
      value: '42 phiên',
      icon: Activity,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      action: () => onNavigateTab('audit')
    },
    {
      id: 'roles',
      title: 'Vai trò phân quyền',
      value: `${roles.length} vai trò`,
      icon: KeyRound,
      iconBg: 'bg-amber-50',
      iconColor: 'text-amber-600',
      action: () => onNavigateTab('roles')
    },
    {
      id: 'notifications',
      title: 'Thông báo hệ thống',
      value: `${unreadNotifs} thông báo`,
      icon: Bell,
      iconBg: 'bg-purple-50',
      iconColor: 'text-purple-600',
      action: () => onNavigateTab('audit')
    }
  ];

  return (
    <div className="space-y-6">
      {/* Row 0: Hero Welcome & Identity Banner (matching StudentProfileCard) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
        {/* Background with school building & Vietnamese flag on right */}
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden">
          <div 
            className="w-full h-full bg-cover bg-right bg-no-repeat transition-transform duration-500 group-hover:scale-105"
            style={{ 
              backgroundImage: "url('/assets/clean-school-bg.jpg')",
              backgroundPosition: "right 20% center"
            }}
          />
          {/* Smooth gradient blend to white */}
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 via-30% to-transparent" />
        </div>

        {/* Content Area */}
        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 max-w-2xl">
            {/* User Avatar */}
            <div className="relative shrink-0">
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-20 h-20 sm:w-22 sm:h-22 rounded-full object-cover ring-4 ring-white shadow-md"
              />
            </div>

            {/* Text Details & Pills */}
            <div className="space-y-2">
              <div className="text-slate-500 text-sm font-medium leading-none">
                Xin chào,
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {fullName}
              </h1>

              {/* 3 Inline Badges matching Student Portal */}
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/50">
                  <IdCard className="w-3.5 h-3.5 text-slate-500" />
                  <span>Mã QT: {staffCode}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/50">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                  <span>Vai trò: {roleName}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/50">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Năm học: {academicYear}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Quick Action Pill on Banner */}
          <div className="hidden lg:flex items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigateTab('users')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <UserPlus className="w-4 h-4" />
              <span>Thêm người dùng mới</span>
            </button>
            <button
              onClick={() => onNavigateTab('roles')}
              className="px-4 py-2.5 bg-white/90 hover:bg-white text-slate-700 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <KeyRound className="w-4 h-4 text-purple-600" />
              <span>Phân quyền vai trò</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: 4 KPI Overview Cards (matching StudentOverviewCards) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={card.action}
              className="bg-white rounded-2xl p-5 border border-slate-100 shadow-sm hover:shadow-md transition-all duration-150 cursor-pointer flex items-center justify-between group"
            >
              <div className="flex items-center gap-4 min-w-0">
                <div className={`w-13 h-13 rounded-2xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0 group-hover:scale-105 transition-transform`}>
                  <Icon className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm text-slate-500 font-semibold truncate">
                    {card.title}
                  </div>
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight mt-0.5">
                    {card.value}
                  </div>
                </div>
              </div>

              <ChevronRight className="w-5 h-5 text-slate-300 group-hover:text-blue-600 group-hover:translate-x-1 transition-all shrink-0" />
            </div>
          );
        })}
      </div>

      {/* Row 2: Equal Height 3-Card Grid (5 cols | 4 cols | 3 cols = 12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Col 5: Nhật ký thao tác & an ninh hệ thống (matching TimetablePreview) */}
        <div className="lg:col-span-5 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Nhật ký thao tác hệ thống
                  </h2>
                </div>

                <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-200/60">
                  {formatCurrentVietnameseDate()}
                </div>
              </div>

              {/* Audit Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-slate-500 font-bold border-b border-slate-100 text-xs uppercase tracking-wider">
                      <th className="py-3 px-2 w-20">Thời gian</th>
                      <th className="py-3 px-2">Hành động / Nội dung</th>
                      <th className="py-3 px-2">Người thực hiện</th>
                      <th className="py-3 px-2 text-right">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {recentLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-2 text-slate-500 font-mono text-xs whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </td>
                        <td className="py-3 px-2">
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">{log.details || log.action}</div>
                          <div className="text-[10px] text-slate-400 font-mono mt-0.5">{log.ipAddress}</div>
                        </td>
                        <td className="py-3 px-2 text-xs text-slate-700 font-semibold whitespace-nowrap">
                          {log.actorName}
                        </td>
                        <td className="py-3 px-2 text-right">
                          <span className="inline-block px-2 py-0.5 rounded text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            Thành công
                          </span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Ghi nhận giám sát an ninh liên tục</span>
              <button
                onClick={() => onNavigateTab('audit')}
                className="font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                Xem toàn bộ nhật ký →
              </button>
            </div>
          </div>
        </div>

        {/* Col 4: An toàn thông tin & Chuẩn hóa CSDL Ngành */}
        <div className="lg:col-span-4 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                    An toàn thông tin & CSDL
                  </h2>
                </div>

                <button
                  onClick={() => onNavigateTab('audit')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Nhật ký an ninh
                </button>
              </div>

              {/* Big Score Box on Left, Educational Security Metrics on Right */}
              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                {/* Big Score Box (Col 5) */}
                <div className="col-span-5 bg-blue-50/80 border border-blue-100 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center text-center py-5 sm:py-6 shadow-inner">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
                    100%
                  </div>
                  <div className="text-xs text-slate-600 font-bold mt-1.5 whitespace-nowrap">
                    Chuẩn an toàn
                  </div>
                </div>

                {/* Educational Security Breakdown (Col 7) */}
                <div className="col-span-7 space-y-2.5">
                  {[
                    { label: 'CSDL Bộ GD&ĐT', val: 'Đã kết nối' },
                    { label: 'Sao lưu tự động', val: '02:00 Sáng nay' },
                    { label: 'Sổ điểm điện tử', val: 'Khóa an toàn' },
                    { label: 'Xác thực 2 lớp', val: '98,5% Cán bộ' },
                    { label: 'Cảnh báo rủi ro', val: '0 vi phạm' }
                  ].map((sub, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-semibold truncate pr-2">
                        {sub.label}
                      </span>
                      <span className="font-bold text-slate-900 font-mono shrink-0">
                        {sub.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1.5 text-emerald-600 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Đạt chuẩn an toàn thông tin CSDL ngành
              </span>
            </div>
          </div>
        </div>

        {/* Col 3: Cơ cấu tài khoản toàn trường (matching AttendanceSummaryCard) */}
        <div className="lg:col-span-3 h-full">
          <div 
            onClick={() => onNavigateTab('users')}
            className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div>
              {/* Header */}
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Tài khoản Active
                  </h2>
                </div>
              </div>

              {/* Donut Chart & Breakdown */}
              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                {/* Donut Chart (Col 5) */}
                <div className="col-span-5 flex items-center justify-center relative">
                  <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                    {/* Background Track */}
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      className="stroke-slate-100"
                      strokeWidth="10"
                      fill="transparent"
                    />
                    {/* Active Emerald Progress Ring */}
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      className="stroke-emerald-500 transition-all duration-1000 ease-out"
                      strokeWidth="10"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                      fill="transparent"
                    />
                  </svg>
                  {/* Center Text inside Donut */}
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                      100%
                    </span>
                    <span className="text-[11px] text-slate-600 font-semibold leading-tight mt-0.5">
                      Kích hoạt
                    </span>
                  </div>
                </div>

                {/* Breakdown List with Colored Dots (Col 7) */}
                <div className="col-span-7 space-y-2.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Học sinh</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">850</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Giáo viên</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">48</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Ban Giám Hiệu</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">8</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Quản trị viên</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">3</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 text-right">
              <span className="text-xs text-blue-600 font-bold group-hover:underline">
                Quản lý người dùng →
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: Roles & Permissions Matrix Preview */}
      <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Cơ cấu Phân quyền & Nhân sự theo Vai trò</h3>
            <p className="text-xs text-slate-500 mt-0.5">Thống kê số lượng cán bộ, giáo viên, nhân viên và người dùng trong trường</p>
          </div>
          <button 
            onClick={() => onNavigateTab('roles')}
            className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
          >
            <span>Xem ma trận phân quyền chi tiết</span> <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { code: 'school_management', name: 'Ban Giám Hiệu', desc: 'Chỉ đạo điều hành toàn trường & ký duyệt' },
            { code: 'system_admin', name: 'Quản trị hệ thống', desc: 'Cấu hình kỹ thuật, phân quyền & an toàn hệ thống' },
            { code: 'academic_affairs', name: 'Tổ Giáo vụ', desc: 'Hồ sơ học sinh, xếp lớp & lập thời khóa biểu' },
            { code: 'head_of_department', name: 'Tổ trưởng Chuyên môn', desc: 'Kế hoạch tổ, duyệt giáo án & thẩm định đề thi' },
            { code: 'teacher', name: 'Giáo viên bộ môn & GVCN', desc: 'Giảng dạy, điểm danh, nhập sổ điểm điện tử' },
            { code: 'accountant', name: 'Kế toán - Tài vụ', desc: 'Thu học phí, công nợ & đối soát tài chính' },
          ].map((r) => {
            const roleData = roles.find(x => x.code === r.code);
            return (
              <div 
                key={r.code} 
                onClick={() => onNavigateTab('roles', r.code)}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/50 hover:bg-blue-50/40 hover:border-blue-200 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="font-bold text-sm text-slate-800 group-hover:text-blue-700">{r.name}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded bg-slate-200 text-slate-700 font-mono">
                    {roleData ? `${roleData.userCount} người` : '...'}
                  </span>
                </div>
                <div className="text-[11px] text-slate-500 leading-relaxed">{r.desc}</div>
                <div className="mt-2 text-[10px] text-blue-600 font-medium">
                  {roleData ? `${roleData.permissionCodes.length} quyền hạn được gán` : '---'}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
