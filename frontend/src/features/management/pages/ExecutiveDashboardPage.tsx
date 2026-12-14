import React, { useEffect, useState, useMemo } from 'react';
import { 
  ShieldCheck, 
  BarChart2, 
  Calendar, 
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
  Users, 
  TrendingUp, 
  TrendingDown, 
  PieChart as PieChartIcon, 
  RotateCcw 
} from 'lucide-react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
  Cell,
  PieChart,
  Pie
} from 'recharts';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { ExecutiveDashboardSummary, AiOperationalAlert } from '../types/management.types';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { getTimeGreeting } from '../../../shared/theme/designTokens';

interface ExecutiveDashboardPageProps {
  onNavigateTab: (tab: string, targetId?: string) => void;
}

type PeriodType = 'week' | 'month' | 'semester';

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
  const [selectedPeriod, setSelectedPeriod] = useState<PeriodType>('week');

  // AI confirmation & dismiss states
  const [selectedAiForApply, setSelectedAiForApply] = useState<AiOperationalAlert | null>(null);
  const [dismissedAlerts, setDismissedAlerts] = useState<Record<string, number>>({}); // alertId -> countdown seconds

  useEffect(() => {
    const update = () => {
      setData(schoolDataStore.getExecutiveSummary());
      setAiAlerts(schoolDataStore.getAiOperationalAlerts());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  // Countdown timer for dismissed alerts (undo within 5 seconds)
  useEffect(() => {
    const interval = setInterval(() => {
      setDismissedAlerts(prev => {
        const next: Record<string, number> = {};
        let changed = false;
        Object.entries(prev).forEach(([id, sec]) => {
          if (sec > 1) {
            next[id] = sec - 1;
            changed = true;
          } else {
            changed = true;
            // Countdown ended: permanently log dismissal
            schoolDataStore.addAuditLog(
              'AI_SUGGESTION_DISMISSED',
              `Ban Giám Hiệu đã bỏ qua đề xuất AI (${id}) sau thời gian chờ hoàn tác`
            );
          }
        });
        return changed ? next : prev;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const fullName = user?.fullName || 'TS. Trần Hiệu Trưởng';
  const roleName = 'Hiệu trưởng – Bí thư Chi bộ';
  const staffCode = 'CB1001';
  const academicYear = '2025 – 2026';
  const avatarUrl = user?.avatarPath || 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face';
  const greeting = getTimeGreeting(fullName);

  // Apply AI Suggestion handler with Confirmation
  const handleConfirmApplyAi = () => {
    if (!selectedAiForApply) return;
    const alertId = selectedAiForApply.id;
    const msg = schoolDataStore.applyAiSuggestion(alertId);
    schoolDataStore.addAuditLog(
      'AI_SUGGESTION_APPLIED',
      `Ban Giám Hiệu đã phê chuẩn đề xuất AI: ${selectedAiForApply.title}`
    );
    showToast(msg || 'Đã áp dụng đề xuất điều phối của AI thành công!', 'success');
    setSelectedAiForApply(null);
  };

  const handleDismissAi = (alert: AiOperationalAlert) => {
    setDismissedAlerts(prev => ({ ...prev, [alert.id]: 5 }));
  };

  const handleUndoDismissAi = (alertId: string) => {
    setDismissedAlerts(prev => {
      const next = { ...prev };
      delete next[alertId];
      return next;
    });
    showToast('Đã hoàn tác bỏ qua đề xuất AI', 'info');
  };

  // 1. Dataset: Chuyên cần toàn trường (AreaChart with 95% target)
  const attendanceChartData = useMemo(() => {
    if (selectedPeriod === 'week') {
      return [
        { date: 'Thứ 2', rate: 98.2, present: 835, total: 850, target: 95 },
        { date: 'Thứ 3', rate: 98.7, present: 839, total: 850, target: 95 },
        { date: 'Thứ 4', rate: 97.9, present: 832, total: 850, target: 95 },
        { date: 'Thứ 5', rate: 98.9, present: 841, total: 850, target: 95 },
        { date: 'Thứ 6', rate: 98.4, present: 836, total: 850, target: 95 },
        { date: 'Thứ 7', rate: 97.6, present: 830, total: 850, target: 95 }
      ];
    } else if (selectedPeriod === 'month') {
      return [
        { date: 'Tuần 1', rate: 98.1, present: 834, total: 850, target: 95 },
        { date: 'Tuần 2', rate: 98.5, present: 837, total: 850, target: 95 },
        { date: 'Tuần 3', rate: 97.8, present: 831, total: 850, target: 95 },
        { date: 'Tuần 4', rate: 98.6, present: 838, total: 850, target: 95 }
      ];
    } else {
      return [
        { date: 'Tháng 9', rate: 99.1, present: 842, total: 850, target: 95 },
        { date: 'Tháng 10', rate: 98.4, present: 836, total: 850, target: 95 },
        { date: 'Tháng 11', rate: 98.3, present: 835, total: 850, target: 95 },
        { date: 'Tháng 12 (Dự kiến)', rate: 98.0, present: 833, total: 850, target: 95 }
      ];
    }
  }, [selectedPeriod]);

  // 2. Dataset: Tiến độ nhập điểm theo Tổ chuyên môn (BarChart with dynamic color)
  const gradeProgressData = useMemo(() => {
    return [
      { dept: 'Toán', progress: 96, completed: 14, total: 15, teachers: 15 },
      { dept: 'Ngữ văn', progress: 92, completed: 12, total: 13, teachers: 13 },
      { dept: 'Ngoại ngữ', progress: 88, completed: 15, total: 17, teachers: 17 },
      { dept: 'Vật lý', progress: 85, completed: 9, total: 11, teachers: 11 },
      { dept: 'Hóa - Sinh', progress: 72, completed: 8, total: 11, teachers: 11 },
      { dept: 'KHXH', progress: 94, completed: 16, total: 17, teachers: 17 },
      { dept: 'Tin - GDTC', progress: 98, completed: 10, total: 10, teachers: 10 }
    ];
  }, []);

  // 3. Dataset: Tình hình Thu học phí & Công nợ theo Khối (Stacked BarChart)
  const tuitionData = useMemo(() => {
    return [
      { grade: 'Khối 10 (8 lớp)', paid: 1420, debt: 80, exemption: 45, total: 1545 },
      { grade: 'Khối 11 (8 lớp)', paid: 1380, debt: 115, exemption: 50, total: 1545 },
      { grade: 'Khối 12 (8 lớp)', paid: 1490, debt: 65, exemption: 35, total: 1590 }
    ];
  }, []);

  // 4. Dataset: Phân bổ Hồ sơ Đơn từ & Trạng thái Xét duyệt (Donut Chart)
  const approvalsDonutData = useMemo(() => {
    const pending = data.kpis.pendingApprovalsCount || 3;
    return [
      { name: 'Chờ BGH duyệt', value: pending, color: '#F59E0B', key: 'pending' },
      { name: 'Đã phê duyệt', value: 28, color: '#10B981', key: 'approved' },
      { name: 'Đã từ chối', value: 4, color: '#EF4444', key: 'rejected' },
      { name: 'Đang dự thảo', value: 2, color: '#94A3B8', key: 'draft' }
    ];
  }, [data.kpis.pendingApprovalsCount]);

  const totalApprovalsCount = useMemo(() => {
    return approvalsDonutData.reduce((acc, curr) => acc + curr.value, 0);
  }, [approvalsDonutData]);

  // KPI Overview Cards with trend indicators and background sparkline
  const presentRate = data.attendanceToday.presentRatePercent || 98.4;
  const kpiCards = [
    {
      id: 'schedule',
      title: 'Tiết dạy & Lịch họp hôm nay',
      value: '18 tiết',
      subtext: 'Đang diễn ra đúng kế hoạch',
      trend: '+2 tiết',
      isUp: true,
      icon: Calendar,
      iconBg: 'bg-blue-50 dark:bg-blue-950/50',
      iconColor: 'text-blue-600 dark:text-blue-400',
      sparkline: 'M0,25 Q20,10 40,20 T80,15 T120,5',
      sparkColor: '#2563EB',
      action: () => onNavigateTab('tasks')
    },
    {
      id: 'attendance',
      title: 'Tỷ lệ chuyên cần',
      value: `${presentRate.toFixed(1).replace('.', ',')}%`,
      subtext: '836/850 học sinh có mặt',
      trend: '+0,5%',
      isUp: true,
      icon: ShieldCheck,
      iconBg: 'bg-emerald-50 dark:bg-emerald-950/50',
      iconColor: 'text-emerald-600 dark:text-emerald-400',
      sparkline: 'M0,20 Q20,25 40,15 T80,8 T120,5',
      sparkColor: '#10B981',
      action: () => onNavigateTab('reports')
    },
    {
      id: 'approvals',
      title: 'Hồ sơ chờ phê duyệt',
      value: `${data.kpis.pendingApprovalsCount} hồ sơ`,
      subtext: `${data.kpis.pendingApprovalsCount} hồ sơ cần xử lý`,
      trend: 'Cần duyệt ngay',
      isUp: false,
      isWarning: true,
      icon: Clock,
      iconBg: 'bg-rose-50 dark:bg-rose-950/50',
      iconColor: 'text-rose-600 dark:text-rose-400',
      sparkline: 'M0,10 Q20,15 40,5 T80,22 T120,18',
      sparkColor: '#EF4444',
      action: () => onNavigateTab('approvals')
    },
    {
      id: 'tuition',
      title: 'Thu học phí kỳ I',
      value: `${data.finance.collectionRatePercent.toFixed(1).replace('.', ',')}%`,
      subtext: 'Tổng 2.851 / 3.200 tr VNĐ',
      trend: '+3,8%',
      isUp: true,
      icon: DollarSign,
      iconBg: 'bg-purple-50 dark:bg-purple-950/50',
      iconColor: 'text-purple-600 dark:text-purple-400',
      sparkline: 'M0,28 Q20,20 40,18 T80,10 T120,4',
      sparkColor: '#7C3AED',
      action: () => onNavigateTab('reports')
    }
  ];

  // Schedule items for Day Agenda widget
  const scheduleItems = [
    {
      code: 'DX01',
      time: '07:30 – 08:30',
      title: 'Đơn đổi tiết dạy môn Ngữ văn',
      department: 'Tổ Ngữ văn',
      requester: 'Cô Lê Thị Mai',
      tagColor: 'bg-purple-50 dark:bg-purple-950/50 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800',
      tab: 'approvals',
      targetId: 'app-01'
    },
    {
      code: 'DX02',
      time: '08:45 – 09:30',
      title: 'Đăng ký phòng Lab thực hành Vật lý',
      department: 'Tổ Vật lý',
      requester: 'Thầy Nguyễn Văn An',
      tagColor: 'bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-800',
      tab: 'approvals',
      targetId: 'app-02'
    },
    {
      code: 'GB01',
      time: '10:00 – 11:30',
      title: 'Giao ban công tác thi học kỳ I với các Tổ trưởng',
      department: 'Ban Giám Hiệu',
      requester: 'Toàn trường',
      tagColor: 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800',
      tab: 'tasks',
      targetId: 'tsk-01'
    },
    {
      code: 'DX03',
      time: '14:00 – 15:30',
      title: 'Đơn xin nghỉ phép đi tập huấn chuyên môn Sở',
      department: 'Tổ Toán',
      requester: 'Thầy Trần Quốc Huy',
      tagColor: 'bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-300 border border-red-200 dark:border-red-800',
      tab: 'approvals',
      targetId: 'app-03'
    },
  ];

  return (
    <div className="space-y-6 sm:space-y-7">
      {/* Row 0: Hero Welcome & Identity Banner */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-soft-xs relative overflow-hidden group hover:shadow-soft-md transition-all duration-300">
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden">
          <div 
            className="w-full h-full bg-cover bg-right bg-no-repeat transition-transform duration-700 group-hover:scale-105 opacity-80 dark:opacity-20"
            style={{ 
              backgroundImage: "url('/assets/clean-school-bg.jpg')",
              backgroundPosition: "right 20% center"
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 via-35% to-transparent dark:from-slate-900 dark:via-slate-900/90 dark:to-transparent" />
        </div>

        <div className="relative z-10 p-6 sm:p-7 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6 max-w-2xl">
            <div className="relative shrink-0">
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-20 h-20 sm:w-22 sm:h-22 rounded-full object-cover ring-4 ring-white dark:ring-slate-800 shadow-md"
              />
              <span className="absolute bottom-0 right-0 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white dark:border-slate-900 shadow-xs" title="Đang trực tuyến (Đà Nẵng)" />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="text-lg">{greeting.icon}</span>
                <span className="text-slate-500 dark:text-slate-400 text-xs sm:text-sm font-semibold">
                  {greeting.greeting}
                </span>
              </div>

              <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight leading-tight">
                {fullName}
              </h1>

              <div className="flex flex-wrap items-center gap-2 pt-1">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                  <IdCard className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Mã CB: {staffCode}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100 dark:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                  <Briefcase className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>{roleName}</span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 text-xs font-semibold text-blue-700 dark:text-blue-300 border border-blue-200 dark:border-blue-900">
                  <Calendar className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400" />
                  <span>Niên khóa: {academicYear}</span>
                </span>
              </div>
            </div>
          </div>

          {/* Action buttons (Clear and not blocking content) */}
          <div className="flex items-center flex-wrap gap-3 shrink-0">
            <button
              onClick={() => onNavigateTab('approvals')}
              className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 shadow-soft-sm hover:shadow-soft-md transition-all cursor-pointer active:scale-95"
            >
              <FileCheck className="w-4 h-4" />
              <span>Ký duyệt hồ sơ ({data.kpis.pendingApprovalsCount})</span>
            </button>
            <button
              onClick={() => onNavigateTab('tasks')}
              className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-2xl text-xs sm:text-sm font-bold flex items-center gap-2 border border-slate-200 dark:border-slate-700 transition-all cursor-pointer active:scale-95"
            >
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
              <span>Phân công nhiệm vụ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Row 1: 4 Standard KPI Overview Cards with Trends and Sparklines */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={card.action}
              className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200/80 dark:border-slate-800 shadow-soft-xs hover:shadow-soft-md hover:-translate-y-0.5 transition-all duration-200 cursor-pointer flex flex-col justify-between group relative overflow-hidden"
            >
              {/* Background Sparkline Wave */}
              <div className="absolute bottom-0 right-0 w-32 h-14 pointer-events-none opacity-20 group-hover:opacity-35 transition-opacity">
                <svg viewBox="0 0 120 30" className="w-full h-full">
                  <path
                    d={card.sparkline}
                    fill="none"
                    stroke={card.sparkColor}
                    strokeWidth="3"
                    strokeLinecap="round"
                  />
                </svg>
              </div>

              <div>
                <div className="flex items-center justify-between mb-3">
                  <span className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold truncate">
                    {card.title}
                  </span>
                  <div className={`w-10 h-10 rounded-xl ${card.iconBg} ${card.iconColor} flex items-center justify-center shrink-0 group-hover:scale-110 transition-transform`}>
                    <Icon className="w-5 h-5" />
                  </div>
                </div>

                <div className="text-2xl sm:text-3xl font-extrabold text-slate-900 dark:text-white tracking-tight font-mono tabular-nums">
                  {card.value}
                </div>
              </div>

              <div className="mt-3 pt-2.5 border-t border-slate-100 dark:border-slate-800/80 flex items-center justify-between text-[11px]">
                <span className="text-slate-400 dark:text-slate-500 truncate">
                  {card.subtext}
                </span>
                <span className={`inline-flex items-center gap-0.5 font-bold font-mono shrink-0 ${
                  card.isWarning 
                    ? 'text-rose-600 dark:text-rose-400' 
                    : card.isUp 
                    ? 'text-emerald-600 dark:text-emerald-400' 
                    : 'text-slate-500'
                }`}>
                  {card.isUp && <TrendingUp className="w-3 h-3" />}
                  {!card.isUp && card.isWarning && <Clock className="w-3 h-3" />}
                  {!card.isUp && !card.isWarning && <TrendingDown className="w-3 h-3" />}
                  <span>{card.trend}</span>
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {/* Row 2: RECHARTS INTERACTIVE VISUAL ANALYTICS SUITE */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-soft-xs space-y-6">
        {/* Section Header & Period Selector */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div>
            <div className="flex items-center gap-2">
              <BarChart2 className="w-5 h-5 text-blue-600 dark:text-blue-400" />
              <h3 className="text-base sm:text-lg font-extrabold text-slate-900 dark:text-white tracking-tight">
                Phân tích Trực quan Chỉ số Vận hành Trường học
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Dữ liệu chuyên cần, tiến độ vào điểm các tổ chuyên môn, thu học phí và phân bổ tờ trình
            </p>
          </div>

          {/* Period Selector Tabs: Tuần / Tháng / Học kỳ */}
          <div className="flex items-center bg-slate-100 dark:bg-slate-800 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => setSelectedPeriod('week')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'week'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tuần này
            </button>
            <button
              type="button"
              onClick={() => setSelectedPeriod('month')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'month'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Tháng này
            </button>
            <button
              type="button"
              onClick={() => setSelectedPeriod('semester')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                selectedPeriod === 'semester'
                  ? 'bg-white dark:bg-slate-900 text-blue-600 dark:text-blue-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Học kỳ 1
            </button>
          </div>
        </div>

        {/* 4 Interactive Visual Charts Grid (2x2) */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Chart 1: AreaChart - Chuyên cần với đường mục tiêu 95% */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <span>Tỷ lệ Chuyên cần Học sinh</span>
                  <span className="px-2 py-0.5 rounded-md bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 text-[10px] font-bold">
                    Mục tiêu &ge; 95%
                  </span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Diễn biến tỷ lệ đến lớp theo thời gian thực (đạt chuẩn Sở GD&ĐT)
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-blue-600 dark:text-blue-400">
                TB: 98,3%
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={attendanceChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <defs>
                    <linearGradient id="attendanceGradient" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#2563EB" stopOpacity={0.4} />
                      <stop offset="95%" stopColor="#2563EB" stopOpacity={0.0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" opacity={0.4} />
                  <XAxis dataKey="date" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" />
                  <YAxis domain={[90, 100]} tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" unit="%" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                            <div className="font-bold text-slate-200">{d.date}</div>
                            <div className="text-emerald-400 font-mono font-bold">Tỷ lệ: {d.rate}%</div>
                            <div className="text-slate-300 text-[11px]">Có mặt: {d.present} / {d.total} học sinh</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <ReferenceLine y={95} stroke="#10B981" strokeDasharray="4 4" label={{ value: 'Chuẩn 95%', fill: '#10B981', fontSize: 10, position: 'right' }} />
                  <Area
                    type="monotone"
                    dataKey="rate"
                    stroke="#2563EB"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#attendanceGradient)"
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 2: BarChart - Tiến độ nhập điểm theo Tổ chuyên môn */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Tiến độ Nhập điểm theo Tổ Bộ môn
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Tổ hoàn thành &ge; 90% (Xanh), 75-89% (Xanh ngọc), &lt; 75% (Đỏ - Nhắc nhở)
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Chi tiết →
              </button>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={gradeProgressData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" opacity={0.4} />
                  <XAxis dataKey="dept" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" />
                  <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" unit="%" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700">
                            <div className="font-bold text-slate-200">{d.dept}</div>
                            <div className="font-mono font-bold text-amber-300">Tiến độ: {d.progress}%</div>
                            <div className="text-slate-300 text-[11px]">Đã nạp: {d.completed}/{d.total} giáo viên</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="progress" radius={[6, 6, 0, 0]}>
                    {gradeProgressData.map((entry, index) => {
                      const color = entry.progress >= 90 ? '#10B981' : entry.progress >= 75 ? '#0EA5A4' : '#EF4444';
                      return <Cell key={`cell-${index}`} fill={color} />;
                    })}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 3: Stacked BarChart - Thu học phí theo khối */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                  Thu Học phí & Công nợ theo Khối (Tr. VNĐ)
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Phân bổ: Đã thu (Xanh lá) • Còn nợ (Đỏ) • Miễn giảm (Xanh lam)
                </p>
              </div>
              <span className="text-xs font-mono font-bold text-emerald-600 dark:text-emerald-400">
                Thu đạt: 94,2%
              </span>
            </div>

            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={tuitionData} margin={{ top: 10, right: 10, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#CBD5E1" opacity={0.4} />
                  <XAxis dataKey="grade" tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" />
                  <YAxis tick={{ fontSize: 11, fill: '#64748B' }} stroke="#94A3B8" unit=" tr" />
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-3 rounded-xl shadow-xl text-xs space-y-1 border border-slate-700 font-mono">
                            <div className="font-bold text-slate-200 font-sans">{d.grade}</div>
                            <div className="text-emerald-400">Đã thu: {d.paid} tr VNĐ</div>
                            <div className="text-rose-400">Còn nợ: {d.debt} tr VNĐ</div>
                            <div className="text-blue-400">Miễn giảm: {d.exemption} tr VNĐ</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Bar dataKey="paid" stackId="a" fill="#10B981" name="Đã thu" />
                  <Bar dataKey="debt" stackId="a" fill="#EF4444" name="Còn nợ" />
                  <Bar dataKey="exemption" stackId="a" fill="#3B82F6" name="Miễn giảm" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Chart 4: Interactive Donut Chart - Trạng thái Hồ sơ Đơn từ */}
          <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/70 dark:bg-slate-800/40 border border-slate-200/60 dark:border-slate-800 flex flex-col justify-between">
            <div className="flex items-center justify-between mb-2">
              <div>
                <h4 className="text-sm font-bold text-slate-900 dark:text-white flex items-center gap-2">
                  <PieChartIcon className="w-4 h-4 text-purple-600" />
                  <span>Phân bổ Hồ sơ & Xét duyệt Đơn từ</span>
                </h4>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Bấm vào lát cắt để lọc trực tiếp sang Trung tâm xét duyệt
                </p>
              </div>
              <button
                type="button"
                onClick={() => onNavigateTab('approvals')}
                className="text-xs font-bold text-blue-600 hover:underline"
              >
                Mở trung tâm →
              </button>
            </div>

            <div className="h-64 w-full flex items-center justify-center relative">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Tooltip
                    content={({ active, payload }) => {
                      if (active && payload && payload.length) {
                        const d = payload[0].payload;
                        return (
                          <div className="bg-slate-900 text-white p-2.5 rounded-xl shadow-xl text-xs space-y-0.5 border border-slate-700">
                            <div className="font-bold">{d.name}</div>
                            <div className="font-mono text-amber-300 font-bold">{d.value} hồ sơ ({((d.value / totalApprovalsCount) * 100).toFixed(1)}%)</div>
                            <div className="text-[10px] text-slate-400">Bấm để xem danh sách</div>
                          </div>
                        );
                      }
                      return null;
                    }}
                  />
                  <Pie
                    data={approvalsDonutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={65}
                    outerRadius={90}
                    paddingAngle={3}
                    dataKey="value"
                    onClick={(entry) => {
                      onNavigateTab('approvals');
                      showToast(`Đang mở danh sách: ${entry.name}`, 'info');
                    }}
                    cursor="pointer"
                  >
                    {approvalsDonutData.map((entry, index) => (
                      <Cell key={`donut-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </PieChart>
              </ResponsiveContainer>

              {/* Total count in center */}
              <div 
                onClick={() => onNavigateTab('approvals')}
                className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none text-center select-none"
              >
                <span className="text-2xl font-black text-slate-900 dark:text-white font-mono leading-none">
                  {totalApprovalsCount}
                </span>
                <span className="text-[11px] text-slate-500 font-bold mt-1">
                  Tổng đơn từ
                </span>
              </div>
            </div>

            {/* Custom Legend */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 pt-2 border-t border-slate-200/50 dark:border-slate-800 text-[11px]">
              {approvalsDonutData.map((item, idx) => (
                <div
                  key={idx}
                  onClick={() => onNavigateTab('approvals')}
                  className="flex items-center gap-1.5 cursor-pointer hover:opacity-80 transition-opacity"
                >
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ backgroundColor: item.color }} />
                  <span className="text-slate-600 dark:text-slate-400 truncate">{item.name}:</span>
                  <span className="font-bold text-slate-900 dark:text-white font-mono">{item.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Row 3: KHỐI CẢNH BÁO VẬN HÀNH & GỢI Ý ĐIỀU PHỐI TỪ AI */}
      <div className="bg-gradient-to-r from-slate-950 via-[#130E30] to-[#200B44] rounded-3xl p-6 sm:p-7 text-white shadow-xl border border-purple-900/60 relative overflow-hidden">
        {/* Glow Effects */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-0 w-80 h-80 bg-blue-600/10 rounded-full blur-3xl pointer-events-none" />

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 pb-5 border-b border-white/10 relative z-10">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-purple-600 to-indigo-600 flex items-center justify-center shadow-lg shadow-purple-500/30">
              <Sparkles className="w-6 h-6 text-white" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base sm:text-lg font-bold text-white tracking-tight">
                  Cảnh báo Vận hành & Gợi ý Điều phối từ AI
                </h3>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-purple-500/25 text-purple-300 border border-purple-400/40 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-purple-400 animate-pulse" />
                  Live AI Engine
                </span>
                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold bg-white/10 text-slate-300 border border-white/15">
                  AI đề xuất, con người quyết định
                </span>
              </div>
              <p className="text-xs text-slate-300 mt-1">
                Thuật toán phân tích dự đoán phát hiện xung đột thời khóa biểu, hồ sơ quá hạn và đề xuất giáo viên dạy thay tối ưu.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-purple-200 font-mono bg-purple-950/60 px-3 py-1.5 rounded-xl border border-purple-800/60">
              {aiAlerts.filter(a => !dismissedAlerts[a.id]).length} gợi ý sẵn sàng
            </span>
          </div>
        </div>

        {/* Content: AI Suggestions Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-5 relative z-10">
          {aiAlerts.length === 0 && (
            <div className="lg:col-span-2 rounded-2xl p-5 bg-white/5 border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-300">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                <span>Hệ thống đang vận hành ổn định — Tất cả đề xuất và cảnh báo từ AI đã được Ban Giám Hiệu xử lý.</span>
              </div>
              <span className="text-[11px] font-mono text-purple-300">AI Engine đang giám sát liên tục</span>
            </div>
          )}
          {aiAlerts.map(alert => {
            const isDismissed = dismissedAlerts[alert.id] !== undefined;
            const countdown = dismissedAlerts[alert.id];

            if (isDismissed) {
              return (
                <div 
                  key={alert.id}
                  className="rounded-2xl p-4 bg-slate-900/80 border border-purple-500/30 flex items-center justify-between text-xs text-slate-300 animate-in fade-in"
                >
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-amber-400" />
                    <span>Đã bỏ qua đề xuất: <strong className="text-white">{alert.title}</strong></span>
                  </div>
                  <button
                    type="button"
                    onClick={() => handleUndoDismissAi(alert.id)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-purple-600/30 hover:bg-purple-600/50 text-purple-200 text-xs font-bold border border-purple-400/40 transition-colors"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Hoàn tác ({countdown}s)</span>
                  </button>
                </div>
              );
            }

            const isSubstitute = alert.type === 'substitute_suggestion';
            const isConflict = alert.type === 'schedule_conflict';
            const isOverdue = alert.type === 'overdue_workflow';
            const confidenceScore = isSubstitute ? 98 : isConflict ? 95 : 91;

            return (
              <div
                key={alert.id}
                className={`rounded-2xl p-4 sm:p-5 border transition-all flex flex-col justify-between ${
                  isSubstitute
                    ? 'bg-purple-950/40 border-purple-500/40 hover:border-purple-400/70 hover:bg-purple-950/60'
                    : isConflict
                    ? 'bg-rose-950/30 border-rose-500/40 hover:border-rose-400/70 hover:bg-rose-950/50'
                    : isOverdue
                    ? 'bg-amber-950/30 border-amber-500/40 hover:border-amber-400/70 hover:bg-amber-950/50'
                    : 'bg-slate-800/40 border-slate-700/60 hover:border-slate-600'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <div className="flex items-center gap-2">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        isSubstitute
                          ? 'bg-purple-500/25 text-purple-200 border border-purple-400/30'
                          : isConflict
                          ? 'bg-rose-500/20 text-rose-300 border border-rose-400/30'
                          : isOverdue
                          ? 'bg-amber-500/20 text-amber-300 border border-amber-400/30'
                          : 'bg-slate-700/60 text-slate-300'
                      }`}>
                        {isSubstitute && <UserPlus className="w-3.5 h-3.5 text-purple-400" />}
                        {isConflict && <AlertCircle className="w-3.5 h-3.5 text-rose-400" />}
                        {isOverdue && <Clock className="w-3.5 h-3.5 text-amber-400" />}
                        {!isSubstitute && !isConflict && !isOverdue && <Users className="w-3.5 h-3.5 text-slate-300" />}
                        <span>
                          {isSubstitute ? 'Gợi ý Dạy thay AI' : isConflict ? 'Xung đột Thiết bị / Lịch' : isOverdue ? 'Quá hạn Xử lý' : 'Chuyên cần'}
                        </span>
                      </span>

                      {/* Confidence Score */}
                      <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-white/10 text-emerald-300 font-bold border border-emerald-400/30">
                        {confidenceScore}% Độ tin cậy
                      </span>
                    </div>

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
                    <div className="bg-purple-900/40 border border-purple-500/30 rounded-xl p-3 mb-4 flex items-center justify-between text-xs">
                      <div>
                        <div className="text-[10px] text-purple-300 font-bold uppercase">Giáo viên được AI đề xuất</div>
                        <div className="font-bold text-white text-sm mt-0.5">Thầy {alert.suggestedAction.teacherName}</div>
                        <div className="text-[11px] text-purple-200 mt-0.5">
                          {alert.suggestedAction.subject} • Lớp {alert.suggestedAction.classRoom} • {alert.suggestedAction.period}
                        </div>
                      </div>
                      <span className="px-2 py-1 rounded-md bg-emerald-500/20 text-emerald-300 font-bold text-[10px] border border-emerald-500/30">
                        100% Trống lịch
                      </span>
                    </div>
                  )}
                </div>

                {/* Action Buttons: Áp dụng / Bỏ qua */}
                <div className="flex items-center justify-between gap-2.5 pt-3 border-t border-white/10">
                  <button
                    type="button"
                    onClick={() => handleDismissAi(alert)}
                    className="text-xs font-semibold text-slate-400 hover:text-rose-300 px-2 py-1 rounded-lg hover:bg-white/5 transition-colors cursor-pointer"
                  >
                    Bỏ qua
                  </button>

                  <div className="flex items-center gap-2">
                    {isSubstitute ? (
                      <>
                        <button
                          type="button"
                          onClick={() => onNavigateTab('approvals', 'app-01')}
                          className="px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white hover:bg-white/10 transition-colors"
                        >
                          Chi tiết đơn
                        </button>
                        <button
                          type="button"
                          onClick={() => setSelectedAiForApply(alert)}
                          className="px-4 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/30 flex items-center gap-1.5 transition-all cursor-pointer"
                        >
                          <Zap className="w-3.5 h-3.5" />
                          <span>Áp dụng gợi ý</span>
                        </button>
                      </>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setSelectedAiForApply(alert)}
                        className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-white/15 hover:bg-white/25 text-white border border-white/20 transition-all flex items-center gap-1.5 cursor-pointer"
                      >
                        <span>{alert.suggestedAction?.label || 'Xử lý ngay'}</span>
                        <ArrowRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Row 4: Equal Height 3-Card Grid (5 cols | 4 cols | 3 cols = 12 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
        {/* Col 5: Lịch công tác & Hồ sơ chờ duyệt hôm nay */}
        <div className="lg:col-span-5 h-full">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-soft-xs flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-3">
                <div className="flex items-center gap-3">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <Calendar className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
                    Lịch công tác & Duyệt hồ sơ
                  </h2>
                </div>

                <div className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs sm:text-sm font-semibold text-slate-700 dark:text-slate-300 border border-slate-200/60 dark:border-slate-700">
                  {formatCurrentVietnameseDate()}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-slate-400 dark:text-slate-500 font-bold border-b border-slate-100 dark:border-slate-800 text-xs uppercase tracking-wider">
                      <th className="py-3 px-2 w-14 text-center">Mã</th>
                      <th className="py-3 px-2 w-28">Thời gian</th>
                      <th className="py-3 px-2">Nội dung</th>
                      <th className="py-3 px-2 text-right">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 font-medium">
                    {scheduleItems.map((item, idx) => (
                      <tr key={idx} className="hover:bg-slate-50/70 dark:hover:bg-slate-800/40 transition-colors">
                        <td className="py-3 px-2 text-center font-mono font-bold text-slate-800 dark:text-slate-200 text-xs">
                          {item.code}
                        </td>
                        <td className="py-3 px-2 text-slate-600 dark:text-slate-400 font-mono text-xs font-semibold whitespace-nowrap">
                          {item.time}
                        </td>
                        <td className="py-3 px-2">
                          <div className="text-xs font-bold text-slate-900 dark:text-slate-100 line-clamp-1">{item.title}</div>
                          <div className="flex items-center gap-1.5 mt-0.5">
                            <span className={`inline-block px-2 py-0.5 rounded text-[10px] font-bold ${item.tagColor}`}>
                              {item.department}
                            </span>
                            <span className="text-[11px] text-slate-500 dark:text-slate-400">{item.requester}</span>
                          </div>
                        </td>
                        <td className="py-3 px-2 text-right">
                          <button
                            type="button"
                            onClick={() => onNavigateTab(item.tab, item.targetId)}
                            className="px-2.5 py-1 bg-blue-50 hover:bg-blue-600 hover:text-white dark:bg-blue-950/50 dark:hover:bg-blue-600 text-blue-600 dark:text-blue-300 font-bold text-xs rounded-lg transition-colors cursor-pointer whitespace-nowrap"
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

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span>Đang có <strong>{data.kpis.pendingApprovalsCount}</strong> hồ sơ cần BGH ký duyệt</span>
              <button
                type="button"
                onClick={() => onNavigateTab('approvals')}
                className="font-bold text-blue-600 dark:text-blue-400 hover:underline flex items-center gap-1"
              >
                Mở trung tâm duyệt →
              </button>
            </div>
          </div>
        </div>

        {/* Col 4: Chỉ số vận hành (Kỳ I) */}
        <div className="lg:col-span-4 h-full">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-soft-xs flex flex-col justify-between h-full">
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4 gap-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center shrink-0">
                    <BarChart2 className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white text-sm sm:text-base truncate">
                    Chỉ số vận hành (Kỳ I)
                  </h2>
                </div>

                <button
                  type="button"
                  onClick={() => onNavigateTab('reports')}
                  className="text-xs sm:text-sm font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer shrink-0 whitespace-nowrap"
                >
                  Xem chi tiết
                </button>
              </div>

              <div className="grid grid-cols-12 gap-3 sm:gap-4 items-center my-auto py-2">
                <div className="col-span-5 bg-blue-50/80 dark:bg-blue-950/40 border border-blue-100 dark:border-blue-900/60 rounded-2xl p-3 sm:p-4 flex flex-col items-center justify-center text-center py-5 sm:py-6 shadow-inner">
                  <div className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight leading-none">
                    94,5%
                  </div>
                  <div className="text-xs text-slate-600 dark:text-slate-300 font-bold mt-1.5 whitespace-nowrap">
                    Tiến độ chung
                  </div>
                </div>

                <div className="col-span-7 space-y-2.5">
                  {[
                    { label: 'Giảng dạy GDPT 2018', val: '98,5%' },
                    { label: 'Sổ điểm điện tử', val: '94,0%' },
                    { label: 'Thu học phí kỳ I', val: `${data.finance.collectionRatePercent.toFixed(1).replace('.', ',')}%` },
                    { label: 'Cơ sở vật chất', val: '92,0%' },
                    { label: 'Hoạt động Đoàn', val: '96,5%' }
                  ].map((sub, idx) => (
                    <div key={idx} className="flex items-center justify-between text-xs">
                      <span className="text-slate-600 dark:text-slate-300 font-medium truncate pr-2">
                        {sub.label}
                      </span>
                      <span className="font-bold text-slate-900 dark:text-white font-mono shrink-0">
                        {sub.val}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
              <span className="flex items-center gap-1 text-emerald-600 dark:text-emerald-400 font-bold">
                <CheckCircle2 className="w-3.5 h-3.5" /> 24/24 lớp đạt chuẩn học kỳ
              </span>
            </div>
          </div>
        </div>

        {/* Col 3: Attendance Breakdown Summary */}
        <div className="lg:col-span-3 h-full">
          <div 
            onClick={() => onNavigateTab('reports')}
            className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-5 sm:p-6 shadow-soft-xs flex flex-col justify-between h-full cursor-pointer group hover:shadow-soft-md transition-shadow"
          >
            <div>
              <div className="flex items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 mb-4">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 flex items-center justify-center shrink-0">
                    <UserCheck className="w-5 h-5" />
                  </div>
                  <h2 className="font-bold text-slate-900 dark:text-white text-base sm:text-lg">
                    Chuyên cần Hôm nay
                  </h2>
                </div>
              </div>

              <div className="space-y-3 py-1">
                <div className="flex items-center justify-between text-xs sm:text-sm p-2 rounded-xl bg-emerald-50/60 dark:bg-emerald-950/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">Có mặt</span>
                  </div>
                  <span className="font-bold text-emerald-700 dark:text-emerald-300 font-mono">836 em</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm p-2 rounded-xl bg-amber-50/60 dark:bg-amber-950/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">Đi muộn</span>
                  </div>
                  <span className="font-bold text-amber-700 dark:text-amber-300 font-mono">4 em</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm p-2 rounded-xl bg-blue-50/60 dark:bg-blue-950/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">Nghỉ có phép</span>
                  </div>
                  <span className="font-bold text-blue-700 dark:text-blue-300 font-mono">{data.attendanceToday.excusedAbsent} em</span>
                </div>

                <div className="flex items-center justify-between text-xs sm:text-sm p-2 rounded-xl bg-rose-50/60 dark:bg-rose-950/30">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                    <span className="text-slate-700 dark:text-slate-200 font-semibold truncate">Nghỉ k.phép</span>
                  </div>
                  <span className="font-bold text-rose-700 dark:text-rose-300 font-mono">{data.attendanceToday.unexcusedAbsent} em</span>
                </div>
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 mt-2 text-right">
              <span className="text-xs text-blue-600 dark:text-blue-400 font-bold group-hover:underline">
                Xem chi tiết 24 lớp học →
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal when Applying AI Suggestion */}
      {selectedAiForApply && (
        <ConfirmationModal
          isOpen={true}
          title="Xác nhận Áp dụng Đề xuất từ Trợ lý AI"
          message={`Bạn có chắc chắn muốn áp dụng giải pháp điều phối này?\n\n• Đề xuất: ${selectedAiForApply.title}\n• Tác động: ${selectedAiForApply.description}\n\nHệ thống sẽ tự động cập nhật lịch giảng dạy, tạo thông báo điều động và lưu vết vào Nhật ký kiểm toán.`}
          confirmText="Phê chuẩn & Áp dụng"
          cancelText="Hủy bỏ"
          confirmVariant="primary"
          onConfirm={handleConfirmApplyAi}
          onCancel={() => setSelectedAiForApply(null)}
        />
      )}
    </div>
  );
};
