import React, { useEffect, useState } from 'react';
import { 
  ShieldCheck, 
  BarChart2, 
  Calendar, 
  ChevronRight, 
  UserCheck, 
  Clock, 
  CheckCircle2, 
  AlertCircle, 
  DollarSign, 
  IdCard, 
  Briefcase, 
  FileCheck, 
  Sparkles, 
  Zap, 
  ArrowRight, 
  UserPlus, 
  Users
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ExecutiveDashboardSummary, AiOperationalAlert } from '../types/management.types';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';

interface ExecutiveDashboardPageProps {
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

export const ExecutiveDashboardPage: React.FC<ExecutiveDashboardPageProps> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const { showToast } = useToast();
  const [data, setData] = useState<ExecutiveDashboardSummary>(schoolDataStore.getExecutiveSummary());
  const [aiAlerts, setAiAlerts] = useState<AiOperationalAlert[]>(schoolDataStore.getAiOperationalAlerts());

  useEffect(() => {
    const update = () => {
      setData(schoolDataStore.getExecutiveSummary());
      setAiAlerts(schoolDataStore.getAiOperationalAlerts());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  const handleApplyAi = (alertId: string) => {
    const msg = schoolDataStore.applyAiSuggestion(alertId);
    showToast(msg, 'success');
  };

  const fullName = user?.fullName || 'TS. Trần Hiệu Trưởng';
  const roleName = 'Hiệu trưởng';
  const staffCode = 'CB1001';
  const academicYear = '2025 – 2026';
  const avatarUrl = user?.avatarPath || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face';

  // Attendance donut calculations
  const presentRate = data.attendanceToday.presentRatePercent || 98.4;
  const formattedPresentRate = `${presentRate.toFixed(1).replace('.', ',')}%`;
  const radius = 40;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (presentRate / 100) * circumference;

  // KPI Overview Cards matching Student Portal
  const kpiCards = [
    {
      id: 'schedule',
      title: 'Tiết dạy & Lịch họp hôm nay',
      value: '18 tiết',
      icon: Calendar,
      iconBg: 'bg-blue-50',
      iconColor: 'text-blue-600',
      action: () => onNavigateTab('tasks')
    },
    {
      id: 'attendance',
      title: 'Tỷ lệ chuyên cần',
      value: formattedPresentRate,
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50',
      iconColor: 'text-emerald-600',
      action: () => onNavigateTab('reports')
    },
    {
      id: 'approvals',
      title: 'Hồ sơ chờ phê duyệt',
      value: `${data.kpis.pendingApprovalsCount} hồ sơ`,
      icon: Clock,
      iconBg: 'bg-rose-50',
      iconColor: 'text-rose-600',
      action: () => onNavigateTab('approvals')
    },
    {
      id: 'tuition',
      title: 'Thu học phí kỳ I',
      value: `${data.finance.collectionRatePercent.toFixed(1).replace('.', ',')}%`,
      icon: DollarSign,
      iconBg: 'bg-purple-50',
      iconColor: 'text-purple-600',
      action: () => onNavigateTab('reports')
    }
  ];

  // Schedule items for Col 5 widget
  const scheduleItems = [
    {
      code: 'DX01',
      time: '07:30 – 08:30',
      title: 'Đơn đổi tiết dạy môn Ngữ văn',
      department: 'Tổ Ngữ văn',
      requester: 'Cô Lê Thị Mai',
      tagColor: 'bg-purple-50 text-purple-700 border border-purple-200',
      tab: 'approvals',
      targetId: 'app-01'
    },
    {
      code: 'DX02',
      time: '08:45 – 09:30',
      title: 'Đăng ký phòng Lab thực hành Vật lý',
      department: 'Tổ Vật lý',
      requester: 'Thầy Nguyễn Văn An',
      tagColor: 'bg-blue-50 text-blue-700 border border-blue-200',
      tab: 'approvals',
      targetId: 'app-02'
    },
    {
      code: 'GB01',
      time: '10:00 – 11:30',
      title: 'Giao ban công tác thi học kỳ I với các Tổ trưởng',
      department: 'Ban Giám Hiệu',
      requester: 'Toàn trường',
      tagColor: 'bg-emerald-50 text-emerald-700 border border-emerald-200',
      tab: 'tasks',
      targetId: 'tsk-01'
    },
    {
      code: 'DX03',
      time: '14:00 – 15:30',
      title: 'Đơn xin nghỉ phép đi tập huấn chuyên môn Sở',
      department: 'Tổ Toán',
      requester: 'Thầy Trần Quốc Huy',
      tagColor: 'bg-red-50 text-red-600 border border-red-200',
      tab: 'approvals',
      targetId: 'app-03'
    },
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
                  <span>Mã CB: {staffCode}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/50">
                  <Briefcase className="w-3.5 h-3.5 text-slate-500" />
                  <span>Chức vụ: {roleName}</span>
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
              onClick={() => onNavigateTab('approvals')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <FileCheck className="w-4 h-4" />
              <span>Ký duyệt hồ sơ ({data.kpis.pendingApprovalsCount})</span>
            </button>
            <button
              onClick={() => onNavigateTab('tasks')}
              className="px-4 py-2.5 bg-white/90 hover:bg-white text-slate-700 border border-slate-200 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <span>Phân công nhiệm vụ</span>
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

      {/* NEW: KHỐI CẢNH BÁO VẬN HÀNH & GỢI Ý ĐIỀU PHỐI TỪ AI (MGT-29 -> MGT-32) */}
      <div className="bg-gradient-to-r from-slate-900 via-[#0B1A35] to-[#0A172E] rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-blue-950/80 relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-purple-500/10 rounded-full blur-3xl pointer-events-none" />

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-5 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-blue-600 to-indigo-500 flex items-center justify-center shadow-lg shadow-blue-500/25">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Cảnh báo Vận hành & Gợi ý Điều phối từ AI
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-blue-500/20 text-blue-300 border border-blue-400/30 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-pulse" />
                  Live AI Engine
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-0.5">
                Trí tuệ nhân tạo phát hiện sớm xung đột thời khóa biểu, hồ sơ quá hạn và đề xuất giáo viên dạy thay tối ưu (MGT-29 → MGT-32).
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300 font-mono">
              {aiAlerts.length} gợi ý khả dụng
            </span>
          </div>
        </div>

        {/* Content: AI Suggestions & Operational Alerts Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-5 relative z-10">
          {aiAlerts.map(alert => {
            const isSubstitute = alert.type === 'substitute_suggestion';
            const isConflict = alert.type === 'schedule_conflict';
            const isOverdue = alert.type === 'overdue_workflow';

            return (
              <div
                key={alert.id}
                className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between ${
                  isSubstitute
                    ? 'bg-blue-950/40 border-blue-500/40 hover:border-blue-400/70 hover:bg-blue-950/60'
                    : isConflict
                    ? 'bg-rose-950/30 border-rose-500/40 hover:border-rose-400/70 hover:bg-rose-950/50'
                    : isOverdue
                    ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400/70 hover:bg-amber-950/50'
                    : 'bg-slate-800/40 border-slate-700/60 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      isSubstitute
                        ? 'bg-blue-500/20 text-blue-300 border border-blue-400/30'
                        : isConflict
                        ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                        : isOverdue
                        ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                        : 'bg-slate-700/60 text-slate-300'
                    }`}>
                      {isSubstitute && <UserPlus className="w-3.5 h-3.5 text-blue-400" />}
                      {isConflict && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
                      {isOverdue && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                      {!isSubstitute && !isConflict && !isOverdue && <Users className="w-3.5 h-3.5 text-slate-300" />}
                      <span>
                        {isSubstitute ? 'Gợi ý Dạy thay AI' : isConflict ? 'Xung đột Thiết bị / Lịch' : isOverdue ? 'Quá hạn Xử lý' : 'Chuyên cần'}
                      </span>
                    </span>

                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(alert.detectedAt).toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <h4 className="text-sm font-bold text-white mb-1.5 leading-snug">
                    {alert.title}
                  </h4>

                  <p className="text-xs text-slate-300 leading-relaxed mb-4">
                    {alert.description}
                  </p>

                  {/* Highlight box for Teacher Substitution */}
                  {isSubstitute && alert.suggestedAction && (
                    <div className="bg-blue-900/40 border border-blue-500/30 rounded-xl p-3 mb-4 flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] text-blue-300 font-bold uppercase">Giáo viên được AI đề xuất</div>
                        <div className="font-bold text-white text-sm mt-0.5">Thầy {alert.suggestedAction.teacherName}</div>
                        <div className="text-[11px] text-blue-200 mt-0.5">
                          {alert.suggestedAction.subject} • Lớp {alert.suggestedAction.classRoom} • {alert.suggestedAction.period}
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-md bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/30">
                        100% Trống lịch
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-white/10">
                  {isSubstitute ? (
                    <>
                      <button
                        onClick={() => onNavigateTab('approvals', 'app-01')}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                      >
                        Xem chi tiết đơn
                      </button>
                      <button
                        onClick={() => handleApplyAi(alert.id)}
                        className="px-4 py-1.5 rounded-xl text-xs font-bold bg-blue-500 hover:bg-blue-400 text-white shadow-lg shadow-blue-500/30 flex items-center gap-1.5 transition-all"
                      >
                        <Zap className="w-3.5 h-3.5" />
                        <span>Áp dụng gợi ý ngay</span>
                      </button>
                    </>
                  ) : alert.suggestedAction ? (
                    <button
                      onClick={() => handleApplyAi(alert.id)}
                      className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-all flex items-center gap-1.5"
                    >
                      <span>{alert.suggestedAction.label}</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  ) : (
                    <button
                      onClick={() => onNavigateTab('reports')}
                      className="px-3 py-1.5 rounded-xl text-xs font-bold text-blue-400 hover:text-blue-300 hover:underline"
                    >
                      Xem chi tiết báo cáo →
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 2: Equal Height 3-Card Grid (5 cols | 4 cols | 3 cols = 12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Col 5: Lịch công tác & Hồ sơ chờ duyệt hôm nay */}
        <div className="lg:col-span-5 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Lịch công tác & Duyệt hồ sơ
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
                      <th className="py-3 px-2 w-14 text-center">Mã</th>
                      <th className="py-3 px-2 w-28">Thời gian</th>
                      <th className="py-3 px-2">Nội dung</th>
                      <th className="py-3 px-2 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-medium">
                    {scheduleItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                        <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 text-xs">
                          {item.code}
                        </td>
                        <td className="py-3 px-2 text-slate-600 font-mono text-xs font-semibold whitespace-nowrap">
                          {item.time}
                        </td>
                        <td className="py-3 px-2">
                          <div className="text-xs font-bold text-slate-900 line-clamp-1">{item.title}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${item.tagColor}`}>
                              {item.department}
                            </span>
                            <span className="text-[11px] text-slate-500">{item.requester}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <button
                            onClick={() => onNavigateTab(item.tab, item.targetId)}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-600 hover:text-white text-blue-600 font-bold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                          >
                            Xử lý →
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 flex items-center justify-between text-xs text-slate-500">
              <span>Đang có <strong>{data.kpis.pendingApprovalsCount}</strong> hồ sơ cần BGH ký duyệt</span>
              <button
                onClick={() => onNavigateTab('approvals')}
                className="font-bold text-blue-600 hover:underline flex items-center gap-1"
              >
                Mở trung tâm duyệt →
              </button>
            </div>
          </div>
        </div>

        {/* Col 4: Chỉ số vận hành (Kỳ I) */}
        <div className="lg:col-span-4 h-full">
          <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <BarChart2 className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                    Chỉ số vận hành (Kỳ I)
                  </h2>
                </div>

                <button
                  onClick={() => onNavigateTab('reports')}
                  className="text-xs sm:text-sm font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Xem chi tiết
                </button>
              </div>

              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                <div className="col-span-5 bg-blue-50/80 border border-blue-100 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center text-center py-5 sm:py-6 shadow-inner">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-none">
                    94,5%
                  </div>
                  <div className="text-xs text-slate-600 font-bold mt-1.5 whitespace-nowrap">
                    Tiến độ chung
                  </div>
                </div>

                <div className="col-span-7 space-y-2.5">
                  {[
                    { label: 'Giảng dạy', val: '98,5%' },
                    { label: 'Sổ điểm điện tử', val: '94,0%' },
                    { label: 'Thu học phí kỳ I', val: `${data.finance.collectionRatePercent.toFixed(1).replace('.', ',')}%` },
                    { label: 'Cơ sở vật chất', val: '92,0%' },
                    { label: 'Hoạt động Đoàn', val: '96,5%' }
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
              <span className="flex items-center gap-1 text-emerald-600 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> 24/24 lớp đạt chuẩn học kỳ
              </span>
            </div>
          </div>
        </div>

        {/* Col 3: Attendance Donut & Breakdown */}
        <div className="lg:col-span-3 h-full">
          <div 
            onClick={() => onNavigateTab('reports')}
            className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between h-full cursor-pointer group hover:shadow-md transition-shadow"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 text-base sm:text-lg">
                    Chuyên cần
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
                      {formattedPresentRate}
                    </span>
                    <span className="text-[11px] text-slate-600 font-semibold leading-tight mt-0.5">
                      Có mặt
                    </span>
                  </div>
                </div>

                <div className="col-span-7 space-y-2.5">
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Có mặt</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">836 em</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Đi muộn</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">4 em</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-400 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">Có phép</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{data.attendanceToday.excusedAbsent} em</span>
                  </div>

                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-600 shrink-0" />
                      <span className="text-slate-700 font-semibold truncate">K.phép</span>
                    </div>
                    <span className="font-bold text-slate-900 font-mono ml-2 shrink-0">{data.attendanceToday.unexcusedAbsent} em</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 mt-2 text-right">
              <span className="text-xs text-blue-600 font-bold group-hover:underline">
                Xem điểm danh các lớp →
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
