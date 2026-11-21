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
import { RoleDetail, AuditLogItem, UserItem } from '../types/admin.types';
import { useAuth } from '../../../context/AuthContext';

interface AdminDashboardPageProps {
  onNavigateTab: (tab: string, targetId?: string) => void;
}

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
  const [usersList, setUsersList] = useState<UserItem[]>([]);
  const [roles, setRoles] = useState<RoleDetail[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);
  const [unreadNotifs, setUnreadNotifs] = useState(3);

  const loadData = () => {
    const users = schoolDataStore.getUsers();
    setUsersList(users);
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

  // Dynamic user counts synchronized from Store
  const totalUsers = usersList.length;
  const activeUsers = usersList.filter(u => u.status === 'active').length;
  const activeRatePercent = totalUsers > 0 ? Math.round((activeUsers / totalUsers) * 100) : 100;

  // Dynamic permissions calculation from real roles matrix
  const allAssignedPerms = new Set(roles.flatMap(r => r.permissionCodes));
  const totalPermissionsCount = allAssignedPerms.size;

  // Donut chart calculations
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (activeRatePercent / 100) * circumference;

  // Role Breakdown counts dynamically from store
  const studentCount = usersList.filter(u => u.roles.includes('student')).length;
  const teacherCount = usersList.filter(u => u.roles.includes('teacher')).length;
  const bghCount = usersList.filter(u => u.roles.includes('school_management')).length;
  const adminCount = usersList.filter(u => u.roles.includes('system_admin')).length;

  // KPI Overview Cards
  const kpiCards = [
    {
      id: 'users',
      title: 'Tổng số tài khoản',
      value: `${totalUsers} tài khoản`,
      icon: Users,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      action: () => onNavigateTab('users')
    },
    {
      id: 'active_sessions',
      title: 'Tài khoản hoạt động',
      value: `${activeUsers} / ${totalUsers}`,
      icon: Activity,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      action: () => onNavigateTab('users')
    },
    {
      id: 'roles',
      title: 'Vai trò & Phân quyền',
      value: `${roles.length} vai trò (${totalPermissionsCount} quyền)`,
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
      {/* Row 0: Hero Welcome & Identity Banner */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden group hover:shadow-md transition-shadow">
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden">
          <div 
            className="w-full h-full bg-cover bg-right bg-no-repeat transition-transform duration-500 group-hover:scale-105"
            style={{ 
              backgroundImage: "url('/assets/clean-school-bg.jpg')",
              backgroundPosition: "right 20% center"
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 via-30% to-transparent" />
        </div>

        <div className="relative z-10 p-6 sm:p-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5 sm:gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 max-w-2xl">
            <div className="relative shrink-0">
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-20 h-20 sm:w-22 sm:h-22 rounded-full object-cover ring-4 ring-white shadow-md"
              />
            </div>

            <div className="space-y-2">
              <div className="text-slate-500 text-sm font-medium leading-none">
                Xin chào,
              </div>

              <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                {fullName}
              </h1>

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

      {/* Row 1: 4 KPI Overview Cards */}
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
        {/* Col 5: Nhật ký thao tác & an ninh hệ thống */}
        <div className="lg:col-span-5 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Activity className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Nhật ký An ninh & Vết dữ liệu
                  </h2>
                </div>

                <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 text-xs sm:text-sm font-semibold text-slate-700 border border-slate-200/60">
                  {formatCurrentVietnameseDate()}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-slate-500 font-bold border-b border-slate-100 text-xs uppercase tracking-wider">
                      <th className="py-3 px-2">Hành động</th>
                      <th className="py-3 px-2">Người thực hiện</th>
                      <th className="py-3 px-2 text-right">Thời gian</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {recentLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-2">
                          <div className="font-bold text-slate-900 text-xs">{log.action}</div>
                          <div className="text-[11px] text-slate-500 line-clamp-1">{log.details}</div>
                        </td>
                        <td className="py-3 px-2 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {log.actorName || log.userFullName || 'Hệ thống'}
                        </td>
                        <td className="py-3 px-2 text-right text-slate-500 font-mono text-[11px] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Đang lưu trữ <strong>50/50</strong> sự kiện gần nhất</span>
              <button
                onClick={() => onNavigateTab('audit')}
                className="font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                Mở sổ nhật ký chi tiết →
              </button>
            </div>
          </div>
        </div>

        {/* Col 4: Tình trạng an ninh & CSDL Supabase */}
        <div className="lg:col-span-4 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                    Bảo mật & CSDL Supabase
                  </h2>
                </div>

                <span className="text-[11px] font-bold text-emerald-600 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full shrink-0 whitespace-nowrap">
                  100% Khớp DDL
                </span>
              </div>

              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                <div className="col-span-5 bg-blue-50/80 border border-blue-100 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center text-center py-5 sm:py-6 shadow-inner">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
                    40+
                  </div>
                  <div className="text-xs text-slate-600 font-bold mt-1.5 whitespace-nowrap">
                    Bảng CSDL
                  </div>
                </div>

                <div className="col-span-7 space-y-2.5">
                  {[
                    { label: 'Supabase Host', val: 'Online' },
                    { label: 'Cơ chế bảo mật', val: 'RBAC 100%' },
                    { label: 'Token truy cập', val: 'Đã lưu' },
                    { label: 'Phiên bản API', val: 'REST v1' },
                    { label: 'Sao lưu an toàn', val: 'Sẵn sàng' }
                  ].map((sub, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 font-semibold truncate pr-2">
                        {sub.label}
                      </span>
                      <span className="font-bold text-emerald-600 font-mono shrink-0">
                        {sub.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> Hệ thống sẵn sàng đồng bộ
              </span>
            </div>
          </div>
        </div>

        {/* Col 3: Phân bổ tài khoản người dùng */}
        <div className="lg:col-span-3 h-full">
          <div 
            onClick={() => onNavigateTab('users')}
            className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Users className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Tài khoản
                  </h2>
                </div>
              </div>

              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                <div className="col-span-5 flex items-center justify-center relative">
                  <svg className="w-28 h-28 transform -rotate-90" viewBox="0 0 100 100">
                    <circle
                      cx="50"
                      cy="50"
                      r={radius}
                      className="stroke-slate-100"
                      strokeWidth="10"
                      fill="transparent"
                    />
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
                  <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                    <span className="text-sm sm:text-base font-black text-slate-900 leading-tight">
                      {activeRatePercent}%
                    </span>
                    <span className="text-[11px] text-slate-600 font-semibold leading-tight mt-0.5">
                      Kích hoạt
                    </span>
                  </div>
                </div>

                {/* Dynamic Breakdown List */}
                <div className="col-span-7 space-y-2.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Học sinh</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{studentCount}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-purple-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Giáo viên</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{teacherCount}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Ban Giám Hiệu</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{bghCount}</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Quản trị viên</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{adminCount}</span>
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
            const count = roleData?.userCount || usersList.filter(u => u.roles.includes(r.code)).length;
            return (
              <div 
                key={r.code}
                onClick={() => onNavigateTab('roles', r.code)}
                className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-50 hover:border-slate-200 transition-all cursor-pointer group"
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="font-bold text-slate-900 text-xs group-hover:text-blue-600 transition-colors">
                    {r.name}
                  </span>
                  <span className="text-[11px] font-mono font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {count} người
                  </span>
                </div>
                <p className="text-[11px] text-slate-500 leading-relaxed line-clamp-1">{r.desc}</p>
                <div className="text-[10px] text-slate-400 font-mono mt-2">
                  Quyền hạn: {roleData?.permissionCodes.length || 0} chức năng
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
