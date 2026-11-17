import React, { useEffect, useState } from 'react';
import { 
  Users, 
  GraduationCap, 
  Clock, 
  DollarSign, 
  AlertCircle, 
  ArrowUpRight,
  FileCheck,
  Building
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ExecutiveDashboardSummary } from '../types/management.types';

interface ExecutiveDashboardPageProps {
  onNavigateTab: (tab: string, targetId?: string) => void;
}

export const ExecutiveDashboardPage: React.FC<ExecutiveDashboardPageProps> = ({ onNavigateTab }) => {
  const [data, setData] = useState<ExecutiveDashboardSummary>(schoolDataStore.getExecutiveSummary());

  useEffect(() => {
    const update = () => {
      setData(schoolDataStore.getExecutiveSummary());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  return (
    <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Executive Welcome & School Status Banner */}
      <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-semibold mb-2 border border-indigo-100">
            <Building className="w-3.5 h-3.5 text-indigo-600" />
            <span>Trường THPT Chuyên Thực Nghiệm SOMS • Mã trường: THPT-SOMS-HN</span>
          </div>
          <h2 className="text-2xl font-bold text-slate-900 tracking-tight">Trung tâm Điều hành Ban Giám Hiệu</h2>
          <p className="text-slate-500 text-sm mt-1 max-w-2xl">
            Tổng hợp dữ liệu điều hành thời gian thực về chuyên cần, tiến độ giảng dạy, thu học phí và các đề xuất cần BGH xem xét ký duyệt.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button 
            onClick={() => onNavigateTab('approvals')}
            className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-sm font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <FileCheck className="w-4 h-4" />
            <span>Hồ sơ chờ ký duyệt ({data.kpis.pendingApprovalsCount})</span>
          </button>
          <button 
            onClick={() => onNavigateTab('tasks')}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-xl text-sm font-semibold flex items-center gap-2 transition-all border border-slate-200"
          >
            <span>Giao việc mới</span>
          </button>
        </div>
      </div>

      {/* 4 Core Operational KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* Total Students */}
        <div 
          onClick={() => onNavigateTab('reports')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Quy mô Học sinh</span>
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <GraduationCap className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">{data.kpis.totalStudents}</div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between font-medium">
            <span>24 Lớp (Khối 10, 11, 12)</span>
            <span className="text-blue-600 font-semibold group-hover:underline flex items-center">Xem báo cáo →</span>
          </div>
        </div>

        {/* Attendance Rate */}
        <div 
          onClick={() => onNavigateTab('reports')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-emerald-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Chuyên cần hôm nay</span>
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Users className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-emerald-600">
            {data.attendanceToday.presentRatePercent}%
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between font-medium">
            <span>Vắng: {data.attendanceToday.totalAbsentToday} (Có phép: {data.attendanceToday.excusedAbsent})</span>
            <span className="text-emerald-600 font-semibold group-hover:underline flex items-center">Chi tiết →</span>
          </div>
        </div>

        {/* Pending Approvals */}
        <div 
          onClick={() => onNavigateTab('approvals')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-rose-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Hồ sơ chờ phê duyệt</span>
            <div className="w-10 h-10 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-rose-600">
            {data.kpis.pendingApprovalsCount}
          </div>
          <div className="mt-2 text-xs text-rose-600 flex items-center justify-between font-medium">
            <span>Đang đợi BGH xem xét ký</span>
            <span className="font-semibold group-hover:underline flex items-center">Mở duyệt →</span>
          </div>
        </div>

        {/* Tuition / Finance */}
        <div 
          onClick={() => onNavigateTab('reports')}
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all cursor-pointer group"
        >
          <div className="flex items-center justify-between mb-3">
            <span className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Thu học phí học kỳ I</span>
            <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center group-hover:scale-105 transition-transform">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="text-3xl font-extrabold text-slate-900">
            {data.finance.collectionRatePercent}%
          </div>
          <div className="mt-2 text-xs text-slate-500 flex items-center justify-between font-medium">
            <span>Đã thu 2.85 tỷ / 3.20 tỷ VNĐ</span>
            <span className="text-indigo-600 font-semibold group-hover:underline flex items-center">Đối soát →</span>
          </div>
        </div>
      </div>

      {/* Operational Reminders & Alerts */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse" />
            <h3 className="font-bold text-slate-900 text-sm">Thông báo Điều hành & Nhắc việc Nhà trường</h3>
          </div>
          <span className="text-xs text-slate-400">Cập nhật lúc 08:00 sáng nay</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {data.urgentAlerts.map((alert) => (
            <div 
              key={alert.id}
              className={`p-4 rounded-xl border text-xs flex flex-col justify-between transition-all ${
                alert.type === 'danger'
                  ? 'bg-rose-50/40 border-rose-200 text-rose-900'
                  : alert.type === 'warning'
                    ? 'bg-amber-50/40 border-amber-200 text-amber-900'
                    : 'bg-blue-50/40 border-blue-200 text-blue-900'
              }`}
            >
              <div>
                <div className="font-bold flex items-center gap-2 mb-1.5 text-xs">
                  <AlertCircle className={`w-4 h-4 ${
                    alert.type === 'danger' ? 'text-rose-600' : alert.type === 'warning' ? 'text-amber-600' : 'text-blue-600'
                  }`} />
                  <span>{alert.title}</span>
                </div>
                <p className="text-[11px] leading-relaxed text-slate-600">{alert.message}</p>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-200/50 flex items-center justify-between text-[11px]">
                <span className="text-slate-400 font-mono">{alert.timestamp}</span>
                <button 
                  onClick={() => {
                    if (alert.actionUrl?.includes('approvals')) {
                      onNavigateTab('approvals', 'app-01');
                    } else if (alert.actionUrl?.includes('tasks')) {
                      onNavigateTab('tasks', 'tsk-02');
                    }
                  }}
                  className="font-bold text-indigo-600 hover:text-indigo-800 flex items-center gap-0.5"
                >
                  Xử lý ngay →
                </button>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Grid: Pending Approvals & School Tasks */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Pending Approvals Preview */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Hồ sơ cần BGH phê duyệt gấp</h3>
              <p className="text-xs text-slate-500">Đơn xin nghỉ phép, đổi tiết dạy thay, mượn phòng thí nghiệm</p>
            </div>
            <button 
              onClick={() => onNavigateTab('approvals')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              Xem toàn bộ ({data.kpis.pendingApprovalsCount}) <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="divide-y divide-slate-100">
            {data.pendingApprovals.length > 0 ? (
              data.pendingApprovals.slice(0, 3).map((req) => (
                <div key={req.id} className="py-3.5 flex items-center justify-between hover:bg-slate-50/60 p-2 rounded-xl transition-all">
                  <div className="pr-4">
                    <div className="flex items-center gap-2 mb-1">
                      <span className="font-mono text-[10px] font-bold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">
                        {req.requestCode}
                      </span>
                      <span className="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-indigo-50 text-indigo-700 border border-indigo-100">
                        {req.requestTypeNameVi}
                      </span>
                    </div>
                    <h4 className="font-bold text-xs text-slate-900 line-clamp-1">{req.title}</h4>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      Đề xuất: <strong>{req.requesterName}</strong> • {new Date(req.createdAt).toLocaleDateString('vi-VN')}
                    </div>
                  </div>
                  <button 
                    onClick={() => onNavigateTab('approvals', req.id)}
                    className="shrink-0 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs transition-all"
                  >
                    Xem & Ký
                  </button>
                </div>
              ))
            ) : (
              <div className="py-8 text-center text-slate-400 text-xs">
                Hiện không có hồ sơ nào đang chờ duyệt.
              </div>
            )}
          </div>
        </div>

        {/* School Tasks Preview */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Nhiệm vụ trọng tâm trong tuần</h3>
              <p className="text-xs text-slate-500">Tiến độ thực hiện của các tổ bộ môn và bộ phận vận hành</p>
            </div>
            <button 
              onClick={() => onNavigateTab('tasks')}
              className="text-xs font-semibold text-indigo-600 hover:text-indigo-700 flex items-center gap-1"
            >
              Quản lý việc ({data.kpis.activeTasksCount}) <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="space-y-3.5">
            {data.activeTasks.slice(0, 3).map((task) => {
              const progress = task.assignments[0]?.progressPercent || 0;
              return (
                <div key={task.id} className="p-3.5 rounded-xl border border-slate-100 bg-slate-50/50 space-y-2 hover:bg-slate-50 transition-all">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-xs text-slate-900">{task.title}</span>
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700">
                      {task.categoryNameVi}
                    </span>
                  </div>
                  <div className="flex items-center justify-between text-[11px] text-slate-500">
                    <span>Phụ trách: {task.assignments[0]?.assigneeName || 'Tổ bộ môn'}</span>
                    <span>Hạn: {task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Trong tuần'}</span>
                  </div>
                  <div>
                    <div className="flex justify-between text-[10px] font-semibold text-slate-500 mb-1">
                      <span>Tiến độ thực tế</span>
                      <span className="text-indigo-600">{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-200/80 h-1.5 rounded-full overflow-hidden">
                      <div 
                        className="bg-indigo-600 h-full rounded-full transition-all duration-500"
                        style={{ width: `${progress}%` }}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
