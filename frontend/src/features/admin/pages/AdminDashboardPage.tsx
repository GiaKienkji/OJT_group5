import React, { useEffect, useState } from 'react';
import { 
  Users, 
  ShieldCheck, 
  Activity, 
  UserPlus, 
  KeyRound, 
  Database,
  CheckCircle2, 
  Clock, 
  ArrowUpRight,
  Server
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { RoleDetail, AuditLogItem } from '../types/admin.types';

interface AdminDashboardPageProps {
  onNavigateTab: (tab: string, targetId?: string) => void;
}

export const AdminDashboardPage: React.FC<AdminDashboardPageProps> = ({ onNavigateTab }) => {
  const [usersCount, setUsersCount] = useState(0);
  const [roles, setRoles] = useState<RoleDetail[]>([]);
  const [recentLogs, setRecentLogs] = useState<AuditLogItem[]>([]);

  const loadData = () => {
    setUsersCount(schoolDataStore.getUsers().length);
    setRoles(schoolDataStore.getRoles());
    setRecentLogs(schoolDataStore.getAuditLogs().slice(0, 5));
  };

  useEffect(() => {
    loadData();
    return schoolDataStore.subscribe(loadData);
  }, []);

  return (
    <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Welcome Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mb-2 border border-blue-100">
            <Server className="w-3.5 h-3.5 text-blue-600" />
            <span>Hệ thống Quản lý Vận hành Trường học SOMS • Phiên bản 2.0</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Trung tâm Quản trị & Vận hành Hệ thống</h2>
          <p className="text-slate-500 text-sm mt-1 max-w-2xl">
            Quản trị tập trung danh sách người dùng, ma trận phân quyền theo vị trí việc làm, cấu hình năm học và giám sát an toàn thông tin trường học.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => onNavigateTab('users')}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <UserPlus className="w-4 h-4" />
            <span>Tạo tài khoản mới</span>
          </button>
          <button 
            onClick={() => onNavigateTab('roles')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all border border-slate-200"
          >
            <KeyRound className="w-4 h-4" />
            <span>Phân quyền vai trò</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          onClick={() => onNavigateTab('users')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-blue-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Tổng số tài khoản</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{usersCount}</div>
          <div className="flex items-center justify-between mt-2 text-xs text-slate-500 font-medium">
            <span className="flex items-center gap-1 text-emerald-600 font-medium">
              <CheckCircle2 className="w-3.5 h-3.5" /> 100% Đang hoạt động
            </span>
            <span className="text-blue-600 font-semibold group-hover:underline">Quản lý →</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigateTab('audit')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Phiên đăng nhập Active</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Activity className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">42</div>
          <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5" /> Trong vòng 60 phút qua
            </span>
            <span className="text-emerald-600 font-semibold group-hover:underline">Giám sát →</span>
          </div>
        </div>

        <div 
          onClick={() => onNavigateTab('roles')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-purple-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Vai trò hệ thống</span>
            <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <ShieldCheck className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{roles.length}</div>
          <div className="flex items-center justify-between mt-2 text-xs text-purple-600 font-medium">
            <span>Phân quyền theo vị trí</span>
            <span className="font-semibold group-hover:underline">Ma trận →</span>
          </div>
        </div>

        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Cơ sở dữ liệu</span>
            <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Database className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">PostgreSQL 15</div>
          <div className="flex items-center gap-1.5 mt-2 text-xs text-emerald-600 font-medium">
            <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
            <span>Kết nối ổn định • Supabase</span>
          </div>
        </div>
      </div>

      {/* Roles & Personnel Structure Overview */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Cơ cấu Phân quyền & Nhân sự theo Vai trò</h3>
            <p className="text-xs text-slate-500 mt-0.5">Thống kê số lượng cán bộ, giáo viên, nhân viên và người dùng trong trường</p>
          </div>
          <button 
            onClick={() => onNavigateTab('roles')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            <span>Xem ma trận quyền chi tiết</span> <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 lg:grid-cols-3 gap-4">
          {[
            { code: 'school_management', name: 'Ban Giám Hiệu', desc: 'Chỉ đạo điều hành toàn trường & ký duyệt' },
            { code: 'system_admin', name: 'Quản trị hệ thống', desc: 'Cấu hình kỹ thuật, phân quyền & an toàn hệ thống' },
            { code: 'academic_affairs', name: 'Tổ Giáo vụ', desc: 'Hồ sơ học sinh, xếp lớp & lập thời khóa biểu' },
            { code: 'head_of_department', name: 'Tổ trưởng Chuyên môn', desc: 'Kế hoạch tổ, duyệt giáo án & thẩm định đề thi' },
            { code: 'teacher', name: 'Giáo viên bộ môn & GVCN', desc: 'Giảng dạy, điểm danh, nhập sổ điểm điện tử' },
            { code: 'accountant', name: 'Kế toán - Tài vụ', desc: 'Thu học phí, công nợ & đối soát tài chính' },
            { code: 'facility_staff', name: 'Quản trị Cơ sở vật chất', desc: 'Thiết bị phòng học, phòng Lab & kiểm định an toàn' },
            { code: 'student', name: 'Học sinh', desc: 'Tra cứu bảng điểm, thời khóa biểu & lịch thi' },
            { code: 'parent', name: 'Phụ huynh học sinh', desc: 'Theo dõi rèn luyện, xin nghỉ phép & nộp học phí' },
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

      {/* Recent Audit Logs */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <h3 className="font-bold text-slate-900 text-base">Nhật ký Thao tác & An ninh Gần đây</h3>
            <p className="text-xs text-slate-500">Giám sát các hành động đăng nhập, phê duyệt và cập nhật dữ liệu quan trọng</p>
          </div>
          <button 
            onClick={() => onNavigateTab('audit')}
            className="text-xs font-semibold text-blue-600 hover:text-blue-700 flex items-center gap-1"
          >
            <span>Xem toàn bộ nhật ký</span> <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        {recentLogs.length === 0 ? (
          <div className="py-8 text-center text-slate-400 text-xs">Chưa có bản ghi nhật ký mới.</div>
        ) : (
          <div className="divide-y divide-slate-100">
            {recentLogs.map((log) => (
              <div key={log.id} className="py-3 flex items-center justify-between hover:bg-slate-50/60 p-2 rounded-xl transition-all">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center font-bold text-xs">
                    {log.action.charAt(0)}
                  </div>
                  <div>
                    <div className="font-bold text-xs text-slate-800">{log.details || log.action}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Thực hiện bởi: <strong>{log.actorName}</strong> • {log.ipAddress}
                    </div>
                  </div>
                </div>
                <span className="text-[11px] text-slate-400 font-mono">
                  {new Date(log.createdAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • {new Date(log.createdAt).toLocaleDateString('vi-VN')}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
