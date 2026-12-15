import React, { useState, useEffect } from 'react';
import { useStudentDashboard } from '../hooks/useStudentDashboard';
import { useStudentAnnouncements } from '../context/StudentAnnouncementsContext';
import { StudentProfileCard } from '../components/StudentProfileCard';
import { StudentOverviewCards } from '../components/StudentOverviewCard';
import { TimetablePreview } from '../components/TimetablePreview';
import { AcademicSummaryCard } from '../components/AcademicSummary';
import { AttendanceSummaryCard } from '../components/AttendanceSummary';
import { AnnouncementList } from '../components/AnnouncementList';
import { ExamPreview } from '../components/ExamPreview';
import { StudentFeeCard } from '../components/StudentFeeCard';
import {
  AlertCircle,
  RefreshCw,
  QrCode,
  CalendarCheck2,
  Calendar,
  BarChart3,
  Headphones,
  Bell,
  Clock,
  ChevronRight,
  Zap,
  SlidersHorizontal,
  TrendingUp,
  Check
} from 'lucide-react';

type WidgetKey = 'timetable' | 'grades' | 'attendance' | 'announcements' | 'exams' | 'fees';

const WIDGET_LABELS: Record<WidgetKey, string> = {
  timetable: 'Thời khóa biểu hôm nay',
  grades: 'Kết quả học tập',
  attendance: 'Chuyên cần',
  announcements: 'Thông báo mới',
  exams: 'Lịch thi sắp tới',
  fees: 'Khoản thu'
};

const WIDGET_STORAGE_KEY = 'soms_dashboard_widgets_v1';

interface StudentDashboardPageProps {
  onNavigate: (route: string) => void;
}

export const StudentDashboardPage: React.FC<StudentDashboardPageProps> = ({ onNavigate }) => {
  const { data, isLoading, error, refetch } = useStudentDashboard();
  const { unreadCount: contextUnreadCount } = useStudentAnnouncements();
  const [showCustomizeMenu, setShowCustomizeMenu] = useState(false);
  const [visibleWidgets, setVisibleWidgets] = useState<Record<WidgetKey, boolean>>(() => {
    try {
      const saved = localStorage.getItem(WIDGET_STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      timetable: true,
      grades: true,
      attendance: true,
      announcements: true,
      exams: true,
      fees: true
    };
  });

  useEffect(() => {
    try {
      localStorage.setItem(WIDGET_STORAGE_KEY, JSON.stringify(visibleWidgets));
    } catch {}
  }, [visibleWidgets]);

  const toggleWidget = (key: WidgetKey) => {
    setVisibleWidgets(prev => ({ ...prev, [key]: !prev[key] }));
  };

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="top-loading-bar" />
        {/* Skeleton Profile Banner */}
        <div className="h-36 rounded-3xl skeleton-shimmer border border-slate-100" />
        
        {/* Skeleton KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => (
            <div key={i} className="h-28 rounded-2xl skeleton-shimmer border border-slate-100" />
          ))}
        </div>

        {/* Skeleton Middle Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
          <div className="lg:col-span-4 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
          <div className="lg:col-span-3 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
        </div>

        {/* Skeleton Bottom Row */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          <div className="lg:col-span-5 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
          <div className="lg:col-span-4 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
          <div className="lg:col-span-3 h-80 rounded-2xl skeleton-shimmer border border-slate-100" />
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="bg-white p-8 rounded-3xl border border-slate-100 text-center max-w-lg mx-auto my-12 shadow-sm">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-3">
          <AlertCircle className="w-6 h-6" />
        </div>
        <h3 className="text-base font-extrabold text-slate-900 mb-1">Không thể tải dữ liệu Bảng điều khiển</h3>
        <p className="text-xs text-slate-500 mb-4">{error || 'Đã có lỗi xảy ra khi truy vấn dữ liệu từ máy chủ.'}</p>
        <button
          onClick={() => refetch()}
          className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold transition-colors cursor-pointer"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Thử lại</span>
        </button>
      </div>
    );
  }

  const quickActions = [
    { label: 'Đóng học phí VietQR', icon: QrCode, route: '/student/fees', color: 'text-blue-600 bg-blue-50 border-blue-100 hover:bg-blue-100/70' },
    { label: 'Chuyên cần & Đơn nghỉ', icon: CalendarCheck2, route: '/student/attendance', color: 'text-emerald-600 bg-emerald-50 border-emerald-100 hover:bg-emerald-100/70' },
    { label: 'Thời khóa biểu', icon: Calendar, route: '/student/timetable', color: 'text-indigo-600 bg-indigo-50 border-indigo-100 hover:bg-indigo-100/70' },
    { label: 'Bảng điểm What-If', icon: BarChart3, route: '/student/grades', color: 'text-amber-600 bg-amber-50 border-amber-100 hover:bg-amber-100/70' },
    { label: 'Hỗ trợ & Trợ lý AI', icon: Headphones, route: '/student/support', color: 'text-purple-600 bg-purple-50 border-purple-100 hover:bg-purple-100/70' }
  ];

  const priorityItems: Array<{ id: string; text: string; actionLabel: string; route: string; tone: 'amber' | 'blue' | 'rose' }> = [];
  if (data.latestFee && data.latestFee.status !== 'paid') {
    const feeAmt = (data.latestFee.finalAmount ?? data.latestFee.amount ?? 0).toLocaleString('vi-VN');
    priorityItems.push({
      id: 'fee',
      text: `Khoản thu "${data.latestFee.title}" (${feeAmt}đ) đang chờ thanh toán`,
      actionLabel: 'Thanh toán',
      route: '/student/fees',
      tone: 'amber'
    });
  }
  if (data.upcomingExams && data.upcomingExams.length > 0) {
    priorityItems.push({
      id: 'exam',
      text: `Sắp tới có ${data.upcomingExams.length} lịch thi (gần nhất: ${data.upcomingExams[0].subjectName})`,
      actionLabel: 'Xem lịch thi',
      route: '/student/exams',
      tone: 'rose'
    });
  }
  const effectiveUnreadCount = contextUnreadCount ?? data.unreadAnnouncementsCount ?? 0;
  if (effectiveUnreadCount > 0) {
    priorityItems.push({
      id: 'ann',
      text: `Bạn có ${effectiveUnreadCount} thông báo mới chưa đọc từ nhà trường`,
      actionLabel: 'Đọc ngay',
      route: '/student/announcements',
      tone: 'blue'
    });
  }

  return (
    <div className="space-y-6">
      {/* Row 0: Hero Welcome & Identity Banner */}
      <div className="animate-fade-up" style={{ animationDelay: '0ms' }}>
        <StudentProfileCard
          profile={data.profile}
          onViewProfile={() => onNavigate('/student/profile')}
        />
      </div>

      {/* Phase 2 + Phase 3: Quick Actions Bar + Week Badge + Customize Layout */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-3 sm:p-4 animate-fade-up relative z-20" style={{ animationDelay: '40ms' }}>
        <div className="flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1.5 text-xs font-extrabold text-slate-500 uppercase tracking-wider px-2">
              <Zap className="w-3.5 h-3.5 text-amber-500" />
              <span>Thao tác nhanh:</span>
            </div>
            {quickActions.map((act) => {
              const Icon = act.icon;
              return (
                <button
                  key={act.route}
                  type="button"
                  onClick={() => onNavigate(act.route)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${act.color}`}
                >
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                  <span>{act.label}</span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2 ml-auto">
            <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-[11px] font-bold">
              {data.currentSchoolWeek || 'Tuần 11 – Học kỳ I'}
            </span>
            <div className="relative">
              <button
                type="button"
                onClick={() => setShowCustomizeMenu(!showCustomizeMenu)}
                className="px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <SlidersHorizontal className="w-3.5 h-3.5 text-slate-500" />
                <span>Tùy chỉnh</span>
              </button>

              {showCustomizeMenu && (
                <div className="absolute right-0 mt-2 w-60 bg-white rounded-2xl shadow-xl border border-slate-100 p-2 z-50">
                  <div className="px-2.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                    Hiển thị thẻ trên Tổng quan
                  </div>
                  {(Object.keys(WIDGET_LABELS) as WidgetKey[]).map((key) => {
                    const active = visibleWidgets[key];
                    return (
                      <button
                        key={key}
                        type="button"
                        onClick={() => toggleWidget(key)}
                        className="w-full px-2.5 py-2 rounded-xl hover:bg-slate-50 flex items-center justify-between text-xs font-semibold text-slate-700 cursor-pointer"
                      >
                        <span>{WIDGET_LABELS[key]}</span>
                        <span className={`w-4 h-4 rounded flex items-center justify-center ${active ? 'bg-blue-600 text-white' : 'bg-slate-200 text-transparent'}`}>
                          <Check className="w-3 h-3" />
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: 4 KPI Overview Cards */}
      <div className="animate-fade-up" style={{ animationDelay: '80ms' }}>
        <StudentOverviewCards
          todayLessonsCount={data.todayLessonsCount ?? 0}
          attendanceRate={data.attendanceRate ?? 0}
          averageScore={data.academicSummary?.overallGpa ?? null}
          unreadAnnouncementsCount={effectiveUnreadCount}
          onNavigate={onNavigate}
        />
      </div>

      {/* Phase 2: Actionable Priority Strip */}
      {priorityItems.length > 0 && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-4 space-y-2.5 animate-fade-up" style={{ animationDelay: '120ms' }}>
          <div className="text-xs font-extrabold text-slate-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-blue-600" />
            <span>Việc cần làm ngay ({priorityItems.length})</span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
            {priorityItems.map((item) => {
              const badgeCls =
                item.tone === 'amber'
                  ? 'bg-amber-50/90 border-amber-200/80 text-amber-900'
                  : item.tone === 'rose'
                  ? 'bg-rose-50/90 border-rose-200/80 text-rose-900'
                  : 'bg-blue-50/90 border-blue-200/80 text-blue-900';
              const btnCls =
                item.tone === 'amber'
                  ? 'bg-amber-600 hover:bg-amber-700 text-white'
                  : item.tone === 'rose'
                  ? 'bg-rose-600 hover:bg-rose-700 text-white'
                  : 'bg-blue-600 hover:bg-blue-700 text-white';

              return (
                <div
                  key={item.id}
                  className={`p-3 rounded-xl border flex items-center justify-between gap-2.5 text-xs ${badgeCls}`}
                >
                  <div className="flex items-center gap-2 min-w-0">
                    <Bell className="w-3.5 h-3.5 shrink-0 opacity-80" />
                    <span className="font-semibold line-clamp-2">{item.text}</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(item.route)}
                    className={`px-2.5 py-1.5 rounded-lg font-bold text-[11px] flex items-center gap-1 shrink-0 cursor-pointer transition-colors ${btnCls}`}
                  >
                    <span>{item.actionLabel}</span>
                    <ChevronRight className="w-3 h-3" />
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Phase 3: Mini Progress Trend Strip */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-xs p-4 grid grid-cols-1 md:grid-cols-2 gap-4 animate-fade-up" style={{ animationDelay: '140ms' }}>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <TrendingUp className="w-3.5 h-3.5 text-blue-600" />
              <span>Mục tiêu Điểm trung bình HK I (Mục tiêu: 9,0)</span>
            </span>
            <span className="font-black text-blue-600">
              {data.academicSummary?.overallGpa != null
                ? `${data.academicSummary.overallGpa.toFixed(1).replace('.', ',')} / 10`
                : 'Chưa có dữ liệu'}
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, ((data.academicSummary?.overallGpa ?? 0) / 10) * 100)}%` }}
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <CalendarCheck2 className="w-3.5 h-3.5 text-emerald-600" />
              <span>Tỷ lệ chuyên cần &amp; Bài tập hôm nay</span>
            </span>
            <span className="font-black text-emerald-600">
              {(data.attendanceRate ?? 0).toFixed(1).replace('.', ',')}% &bull; {data.pendingHomeworkCount ?? 0} bài chưa nộp
            </span>
          </div>
          <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-emerald-500 to-teal-500 rounded-full transition-all duration-500"
              style={{ width: `${Math.min(100, data.attendanceRate ?? 0)}%` }}
            />
          </div>
        </div>
      </div>

      {/* Row 2: Equal Height 3-Card Grid (5 cols | 4 cols | 3 cols = 12 cols) */}
      {(visibleWidgets.timetable || visibleWidgets.grades || visibleWidgets.attendance) && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-fade-up" style={{ animationDelay: '160ms' }}>
        {/* Today's Timetable */}
        {visibleWidgets.timetable && (
        <div className="lg:col-span-5 h-full">
          <TimetablePreview
            timetable={data.todayTimetable}
            onViewAll={() => onNavigate('/student/timetable')}
          />
        </div>
        )}

        {/* Academic Results Summary */}
        {visibleWidgets.grades && (
        <div className="lg:col-span-4 h-full">
          <AcademicSummaryCard
            summary={data.academicSummary}
            onViewAll={() => onNavigate('/student/grades')}
          />
        </div>
        )}

        {/* Attendance Donut & Breakdown */}
        {visibleWidgets.attendance && (
        <div className="lg:col-span-3 h-full">
          <AttendanceSummaryCard
            attendance={data.attendanceSummary}
            onViewAll={() => onNavigate('/student/attendance')}
          />
        </div>
        )}
      </div>
      )}

      {/* Row 3: Equal Height 3-Card Grid (5 cols | 4 cols | 3 cols = 12 cols) */}
      {(visibleWidgets.announcements || visibleWidgets.exams || visibleWidgets.fees) && (
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch animate-fade-up" style={{ animationDelay: '240ms' }}>
        {/* Latest Announcements */}
        {visibleWidgets.announcements && (
        <div className="lg:col-span-5 h-full">
          <AnnouncementList
            announcements={data.recentAnnouncements}
            onViewAll={() => onNavigate('/student/announcements')}
            onSelect={() => onNavigate('/student/announcements')}
          />
        </div>
        )}

        {/* Upcoming Examination Schedule */}
        {visibleWidgets.exams && (
        <div className="lg:col-span-4 h-full">
          <ExamPreview
            exams={data.upcomingExams}
            onViewAll={() => onNavigate('/student/exams')}
          />
        </div>
        )}

        {/* School Fees */}
        {visibleWidgets.fees && (
        <div className="lg:col-span-3 h-full">
          <StudentFeeCard
            fee={data.latestFee}
            totalUnpaidBalance={data.totalUnpaidFeeBalance}
            unpaidCount={data.unpaidFeesCount}
            onViewAll={() => onNavigate('/student/fees')}
          />
        </div>
        )}
      </div>
      )}
    </div>
  );
};
