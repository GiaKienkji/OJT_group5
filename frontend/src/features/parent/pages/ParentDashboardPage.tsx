import React, { useState, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { 
  ParentDashboardSummary,
  LinkedChild,
  ParentLeaveRequest,
  ChildAttendanceSummary,
  ChildGradesSummary,
  ParentTeacherMessage
} from '../types/parent.types';
import { 
  BarChart2, 
  CalendarCheck, 
  Wallet, 
  Calendar, 
  Bell, 
  Megaphone, 
  FileText, 
  BookOpen, 
  Phone, 
  Users, 
  ArrowRight, 
  ChevronDown, 
  Check, 
  Zap, 
  X, 
  Send, 
  MessageSquare,
  Headphones,
  CheckCircle2,
  Clock,
  IdCard,
  UserCheck,
  AlertTriangle,
  ClipboardCheck,
  Sparkles,
  Printer,
  Utensils,
  Bus
} from 'lucide-react';
import { ParentWeeklyReportModal } from '../components/ParentWeeklyReportModal';

interface ParentDashboardPageProps {
  onNavigate: (route: string) => void;
}

export const ParentDashboardPage: React.FC<ParentDashboardPageProps> = ({ onNavigate }) => {
  const { childrenList, selectedChild, setSelectedChild } = useSelectedChild();

  const [dashboardData, setDashboardData] = useState<ParentDashboardSummary | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<ParentLeaveRequest[]>([]);
  const [attendanceSummary, setAttendanceSummary] = useState<ChildAttendanceSummary | null>(null);
  const [gradesSummary, setGradesSummary] = useState<ChildGradesSummary | null>(null);
  const [teacherMessages, setTeacherMessages] = useState<ParentTeacherMessage[]>([]);
  const [isLoadingDashboard, setIsLoadingDashboard] = useState<boolean>(true);
  const [isChildDropdownOpen, setIsChildDropdownOpen] = useState(false);

  // Modals state for all quick actions
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isFeeModalOpen, setIsFeeModalOpen] = useState(false);
  const [isMessageModalOpen, setIsMessageModalOpen] = useState(false);
  const [isSupportModalOpen, setIsSupportModalOpen] = useState(false);
  const [isContactModalOpen, setIsContactModalOpen] = useState(false);
  const [isWeeklyReportOpen, setIsWeeklyReportOpen] = useState(false);
  const [eventRsvps, setEventRsvps] = useState<Record<string, 'going' | 'declined'>>(() => {
    try {
      const saved = localStorage.getItem('soms_parent_event_rsvps_v1');
      return saved ? JSON.parse(saved) : {};
    } catch {
      return {};
    }
  });

  const handleRsvp = (eventKey: string, choice: 'going' | 'declined') => {
    setEventRsvps((prev) => {
      const next = { ...prev, [eventKey]: choice };
      try {
        localStorage.setItem('soms_parent_event_rsvps_v1', JSON.stringify(next));
      } catch {}
      return next;
    });
  };

  // Leave request form state
  const [leaveStartDate, setLeaveStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [leaveEndDate, setLeaveEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [leaveReason, setLeaveReason] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [leaveSuccessMsg, setLeaveSuccessMsg] = useState('');

  // Message form state
  const [messageText, setMessageText] = useState('');
  const [isSubmittingMessage, setIsSubmittingMessage] = useState(false);
  const [messageSuccessMsg, setMessageSuccessMsg] = useState('');

  // Support form state
  const [supportType, setSupportType] = useState('academic');
  const [supportSubject, setSupportSubject] = useState('');
  const [supportDesc, setSupportDesc] = useState('');
  const [isSubmittingSupport, setIsSubmittingSupport] = useState(false);
  const [supportSuccessMsg, setSupportSuccessMsg] = useState('');

  // Fetch dashboard data whenever selectedChild changes
  useEffect(() => {
    let isMounted = true;
    const loadDashboard = async () => {
      setIsLoadingDashboard(true);
      try {
        const studentId = selectedChild?.studentId;
        const [data, leaves] = await Promise.all([
          parentApi.getDashboardSummary(studentId),
          parentApi.getLeaveRequests(studentId).catch(() => [] as ParentLeaveRequest[])
        ]);
        const resolvedId = studentId || data?.selectedChild?.studentId;
        const todayJs = new Date().getDay();
        const todayVnWeekday = todayJs === 0 ? 8 : todayJs + 1;
        const [att, grd, msgs, anns, timetable, exams, fees] = resolvedId
          ? await Promise.all([
              parentApi.getChildAttendance(resolvedId).catch(() => null),
              parentApi.getChildGrades(resolvedId).catch(() => null),
              parentApi.getTeacherMessages(resolvedId).catch(() => [] as ParentTeacherMessage[]),
              parentApi.getAnnouncements(resolvedId).catch(() => []),
              parentApi.getChildTimetable(resolvedId, todayVnWeekday).catch(() => []),
              parentApi.getChildExams(resolvedId).catch(() => []),
              parentApi.getChildFees(resolvedId).catch(() => null)
            ])
          : [null, null, [] as ParentTeacherMessage[], [], [], [], null];

        if (isMounted) {
          const mergedDashboard: ParentDashboardSummary = { ...data };
          if ((!mergedDashboard.recentAnnouncements || mergedDashboard.recentAnnouncements.length === 0) && anns.length > 0) {
            mergedDashboard.recentAnnouncements = anns.slice(0, 3);
          }
          if ((!mergedDashboard.todayTimetable || mergedDashboard.todayTimetable.length === 0) && timetable.length > 0) {
            mergedDashboard.todayTimetable = timetable.map((t) => ({
              periodNo: t.periodNo,
              periodLabel: t.periodName || `Tiết ${t.periodNo}`,
              timeRange: `${t.startTime} – ${t.endTime}`,
              subjectName: t.subjectName,
              roomName: t.roomName || 'Chưa xếp phòng'
            }));
          }
          if (exams.length > 0) {
            const upcoming = exams.filter((e) => e.status === 'upcoming');
            if (!mergedDashboard.upcomingExamsText || mergedDashboard.upcomingExamsText.startsWith('0 ')) {
              mergedDashboard.upcomingExamsText = `${upcoming.length} bài sắp tới`;
            }
            if (!mergedDashboard.importantEvents || mergedDashboard.importantEvents.length === 0) {
              mergedDashboard.importantEvents = upcoming.slice(0, 4).map((e, idx) => ({
                id: e.id,
                dateFormatted: e.examDate,
                title: e.examName,
                isPrimary: idx === 0
              }));
            }
          }
          if (fees && (!mergedDashboard.outstandingFeeAmount || mergedDashboard.outstandingFeeAmount === 0) && fees.outstandingBalance > 0) {
            mergedDashboard.outstandingFeeAmount = fees.outstandingBalance;
            mergedDashboard.outstandingFeeFormatted = `${new Intl.NumberFormat('vi-VN').format(fees.outstandingBalance)}đ`;
          }
          setDashboardData(mergedDashboard);
          setLeaveRequests(leaves);
          setAttendanceSummary(att);
          setGradesSummary(grd);
          setTeacherMessages(msgs);
        }
      } catch (err) {
        console.error('Error loading parent dashboard summary:', err);
      } finally {
        if (isMounted) setIsLoadingDashboard(false);
      }
    };

    loadDashboard();
    return () => {
      isMounted = false;
    };
  }, [selectedChild]);

  const activeChild = selectedChild || dashboardData?.selectedChild;
  const currentParent = dashboardData?.parent;
  const pendingConfirmCount = leaveRequests.filter(
    (r) => r.status === 'pending' && !r.isConfirmedByParent
  ).length;
  const hasOutstandingFee = Boolean(
    dashboardData?.outstandingFeeFormatted &&
      dashboardData.outstandingFeeFormatted !== '0đ' &&
      dashboardData.outstandingFeeFormatted !== '0 đ'
  );

  // Phase 2: Compute real early warnings & latest teacher message
  const earlyWarnings: string[] = [];
  if (attendanceSummary && attendanceSummary.unexcusedAbsenceCount > 0) {
    earlyWarnings.push(`Có ${attendanceSummary.unexcusedAbsenceCount} buổi vắng không phép cần kiểm tra.`);
  }
  if (attendanceSummary && attendanceSummary.lateArrivalCount >= 2) {
    earlyWarnings.push(`Đi học muộn ${attendanceSummary.lateArrivalCount} buổi trong học kỳ.`);
  }
  const lowSubjects =
    gradesSummary?.subjects?.filter((s) => s.averageScore > 0 && s.averageScore < 6.5) || [];
  if (lowSubjects.length > 0) {
    earlyWarnings.push(
      `Môn cần chú ý ôn tập: ${lowSubjects
        .slice(0, 3)
        .map((s) => `${s.subjectName} (${s.averageScore.toFixed(1)})`)
        .join(', ')}.`
    );
  }
  const latestTeacherMessage =
    teacherMessages.find((m) => m.senderRole === 'teacher') || teacherMessages[0] || null;

  // Handle switching child from dropdown
  const handleSelectChild = (child: LinkedChild) => {
    setSelectedChild(child);
    setIsChildDropdownOpen(false);
  };

  // Submit Leave Request
  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !leaveReason.trim()) return;

    setIsSubmittingLeave(true);
    try {
      await parentApi.createLeaveRequest({
        studentId: activeChild.studentId,
        startDate: leaveStartDate,
        endDate: leaveEndDate,
        reason: leaveReason
      });
      try {
        const refreshedLeaves = await parentApi.getLeaveRequests(activeChild.studentId);
        setLeaveRequests(refreshedLeaves);
      } catch {
        // ignore refresh error
      }
      setLeaveSuccessMsg('Đã gửi đơn xin nghỉ học thành công tới Giáo viên chủ nhiệm!');
      setLeaveReason('');
      setTimeout(() => {
        setLeaveSuccessMsg('');
        setIsLeaveModalOpen(false);
      }, 1600);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  // Submit Teacher Message
  const handleSubmitMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeChild || !messageText.trim()) return;

    setIsSubmittingMessage(true);
    try {
      const convs = await parentApi.getTeacherConversations(activeChild.studentId).catch(() => []);
      const homeroom = convs[0];
      await parentApi.sendTeacherMessage(
        activeChild.studentId,
        messageText,
        homeroom?.teacherId || '',
        homeroom?.teacherName,
        homeroom?.role
      );
      setMessageSuccessMsg('Đã gửi tin nhắn thành công tới Giáo viên chủ nhiệm!');
      setMessageText('');
      setTimeout(() => {
        setMessageSuccessMsg('');
        setIsMessageModalOpen(false);
      }, 1600);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingMessage(false);
    }
  };

  // Submit Support Request
  const handleSubmitSupport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!supportSubject.trim() || !supportDesc.trim()) return;

    setIsSubmittingSupport(true);
    try {
      await parentApi.createSupportRequest({
        studentId: selectedChild?.studentId,
        requestType: supportType,
        subject: supportSubject,
        description: supportDesc
      });
      setSupportSuccessMsg('Đã gửi phản ánh / yêu cầu hỗ trợ thành công tới Nhà trường!');
      setSupportSubject('');
      setSupportDesc('');
      setTimeout(() => {
        setSupportSuccessMsg('');
        setIsSupportModalOpen(false);
      }, 1600);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingSupport(false);
    }
  };

  return (
    <div className="space-y-4 pb-12 font-sans select-none">
      {/* 1. TOP WELCOME BANNER (Pixel-perfect match to screenshot) */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-[#EBF5FF] via-[#E2F0FE] to-[#DCEEFE] p-4 sm:p-5 shadow-xs">
        {/* Decorative subtle clouds / gradient highlight */}
        <div className="absolute -right-16 -top-16 w-64 h-64 bg-white/40 rounded-full blur-2xl pointer-events-none" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-4">
          {/* Left: Family Illustration + Greeting */}
          <div className="flex items-center gap-4 sm:gap-6 min-w-0">
            {/* Family vector/illustration representation */}
            <div className="relative shrink-0 flex items-end justify-center w-24 h-20 sm:w-28 sm:h-24">
              {/* Father */}
              <div className="w-10 h-16 sm:w-12 sm:h-20 bg-gradient-to-b from-sky-400 to-blue-600 rounded-t-2xl shadow-sm flex flex-col items-center pt-1.5 -mr-2 z-10">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#FDDFCC] rounded-full border border-sky-300 relative shadow-2xs">
                  <div className="absolute top-0 inset-x-0 h-2 bg-[#2D3748] rounded-t-full" />
                </div>
              </div>
              {/* Mother */}
              <div className="w-10 h-15 sm:w-12 sm:h-18 bg-gradient-to-b from-amber-300 to-amber-500 rounded-t-2xl shadow-sm flex flex-col items-center pt-1.5 -ml-1 z-10">
                <div className="w-6 h-6 sm:w-7 sm:h-7 bg-[#FDDFCC] rounded-full border border-amber-300 relative shadow-2xs">
                  <div className="absolute top-0 inset-x-0 h-3 bg-[#1A202C] rounded-t-full" />
                </div>
              </div>
              {/* Child in front */}
              <div className="absolute bottom-0 w-8 h-11 sm:w-9 sm:h-13 bg-gradient-to-b from-blue-400 to-indigo-500 rounded-t-xl z-20 flex flex-col items-center pt-1 shadow-md">
                <div className="w-5 h-5 sm:w-6 sm:h-6 bg-[#FFE0B2] rounded-full border border-blue-200 relative">
                  <div className="absolute top-0 inset-x-0 h-2 bg-[#2B2D42] rounded-t-full" />
                </div>
              </div>
            </div>

            {/* Greeting text */}
            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl lg:text-[26px] font-black text-[#0F2D5C] tracking-tight flex items-center gap-2">
                Xin chào, {currentParent?.parentTitle || currentParent?.fullName || 'Phụ huynh'}! 👋
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-normal mt-1 leading-relaxed">
                Theo dõi tình hình học tập, chuyên cần và các hoạt động của con em tại trường.
              </p>
            </div>
          </div>

          {/* Right: School building illustration with Vietnamese flag */}
          <div className="hidden lg:flex items-center shrink-0 pr-4">
            <div className="relative w-44 h-24 flex items-end justify-center">
              {/* School Building Facade */}
              <div className="w-36 h-18 bg-white/90 border border-slate-300/80 rounded-t-lg shadow-sm relative flex flex-col items-center justify-between p-1.5">
                {/* Roof / Pediment */}
                <div className="absolute -top-3 inset-x-6 h-3 bg-blue-600 rounded-t-sm flex items-center justify-center">
                  {/* Flag pole */}
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 w-0.5 h-6 bg-slate-400">
                    {/* Vietnamese Flag */}
                    <div className="absolute -top-0.5 left-0.5 w-4 h-2.5 bg-red-600 rounded-2xs flex items-center justify-center shadow-2xs">
                      <span className="text-[7px] text-yellow-300 leading-none">★</span>
                    </div>
                  </div>
                </div>
                {/* Windows columns */}
                <div className="grid grid-cols-4 gap-1.5 w-full mt-2">
                  <div className="h-4 bg-sky-100 border border-sky-300 rounded-2xs" />
                  <div className="h-4 bg-sky-100 border border-sky-300 rounded-2xs" />
                  <div className="h-4 bg-sky-100 border border-sky-300 rounded-2xs" />
                  <div className="h-4 bg-sky-100 border border-sky-300 rounded-2xs" />
                </div>
                {/* Door entrance */}
                <div className="w-5 h-5 bg-blue-700 rounded-t-sm" />
              </div>
              {/* Left & Right Trees */}
              <div className="absolute bottom-0 -left-1 w-6 h-10 bg-emerald-500 rounded-t-full opacity-90 shadow-2xs" />
              <div className="absolute bottom-0 -right-1 w-7 h-12 bg-emerald-600 rounded-t-full opacity-90 shadow-2xs" />
            </div>
          </div>
        </div>
      </div>

      {/* 2. CHILD SELECTOR BAR (Exact placement below banner) */}
      <div className="flex flex-wrap items-center justify-between gap-3 relative z-20">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 text-[#0F2D5C] font-bold text-sm">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <UserCheck className="w-4 h-4" />
            </div>
            <span>Chọn con em:</span>
          </div>

        {/* Dropdown Button */}
        <div className="relative">
          <button
            type="button"
            onClick={() => setIsChildDropdownOpen(!isChildDropdownOpen)}
            className="flex items-center gap-2.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-full shadow-2xs transition-all cursor-pointer"
            aria-label="Chọn con em"
          >
            <img
              src={activeChild?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
              alt={activeChild?.fullName || 'Học sinh'}
              className="w-6 h-6 rounded-full object-cover ring-1 ring-blue-500"
            />
            <span className="text-xs sm:text-sm font-bold text-slate-800">
              {activeChild?.fullName} – {activeChild?.className}
            </span>
            <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isChildDropdownOpen ? 'rotate-180' : ''}`} />
          </button>

          {/* Dropdown Options */}
          {isChildDropdownOpen && (
            <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
              <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                Danh sách con em liên kết
              </div>
              {childrenList.map((child) => {
                const isSelected = activeChild?.studentId === child.studentId;
                return (
                  <button
                    key={child.studentId}
                    onClick={() => handleSelectChild(child)}
                    className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                      isSelected ? 'bg-blue-50/80 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                    }`}
                  >
                    <img
                      src={child.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                      alt={child.fullName}
                      className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between">
                        <span className={`text-xs truncate ${isSelected ? 'font-bold text-blue-700' : 'font-semibold text-slate-800'}`}>
                          {child.fullName}
                        </span>
                        <span className="text-[10px] font-bold px-1.5 py-0.2 bg-blue-100 text-blue-700 rounded-full">
                          {child.className}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500 mt-0.5">
                        Mã: {child.studentCode} • {child.relationship}
                      </div>
                    </div>
                    {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                  </button>
                );
              })}
            </div>
          )}
        </div>
        </div>

        {isLoadingDashboard && (
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
            <span>Đang đồng bộ dữ liệu học sinh...</span>
          </div>
        )}
      </div>

      {/* 2.5 ACTION CENTER: VIỆC CẦN PHỤ HUYNH XỬ LÝ NGAY */}
      {pendingConfirmCount > 0 || hasOutstandingFee ? (
        <div className="bg-gradient-to-r from-amber-50 via-white to-orange-50 border border-amber-200/80 rounded-2xl p-4 shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div className="space-y-0.5">
              <div className="text-xs sm:text-sm font-extrabold text-slate-900">
                Việc cần phụ huynh xử lý ngay
              </div>
              <div className="text-xs text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                {pendingConfirmCount > 0 && (
                  <span>
                    • Có <strong className="text-amber-700">{pendingConfirmCount} đơn từ</strong> của con đang chờ phụ huynh ký xác nhận.
                  </span>
                )}
                {hasOutstandingFee && (
                  <span>
                    • Khoản thu còn phải nộp: <strong className="text-orange-700">{dashboardData?.outstandingFeeFormatted || '350.000đ'}</strong>.
                  </span>
                )}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {pendingConfirmCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigate('/parent/procedures')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
              >
                <ClipboardCheck className="w-3.5 h-3.5" />
                <span>Ký xác nhận ngay</span>
              </button>
            )}
            {hasOutstandingFee && (
              <button
                type="button"
                onClick={() => setIsFeeModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-orange-200 hover:bg-orange-50 text-orange-700 text-xs font-bold cursor-pointer"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Xem &amp; Thanh toán</span>
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 shadow-2xs">
          <div className="flex items-center gap-2.5 text-xs text-emerald-800">
            <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
            <span>
              <strong>Tất cả đã hoàn tất:</strong> Hiện không có đơn từ chờ ký xác nhận hay khoản thu quá hạn nào.
            </span>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/parent/procedures')}
            className="text-xs font-bold text-emerald-700 hover:text-emerald-800 hover:underline self-start sm:self-auto cursor-pointer"
          >
            Xem thủ tục &amp; đơn từ →
          </button>
        </div>
      )}

      {/* 3. MAIN DASHBOARD GRID (70% Left + 30% Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* ==================== LEFT COLUMN (8 of 12 cols) ==================== */}
        <div className="lg:col-span-8 space-y-4">
          {/* A. STUDENT HERO CARD (Pixel-perfect match) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 relative overflow-hidden">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
              {/* Left Details */}
              <div className="flex items-center gap-4 sm:gap-5 min-w-0">
                {/* Student Photo */}
                <img
                  src={activeChild?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                  alt={activeChild?.fullName || 'Học sinh'}
                  className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl object-cover ring-4 ring-blue-50 shadow-xs shrink-0"
                />

                {/* Info Block */}
                <div className="min-w-0">
                  <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                    {activeChild?.fullName || 'Chưa có học sinh liên kết'}
                  </h2>

                  {/* Badges */}
                  <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                    <span className="px-3 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full">
                      {activeChild?.className || 'Chưa xếp lớp'}
                    </span>
                    <span className="px-3 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full flex items-center gap-1.5">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                      {activeChild?.status || 'Chưa cập nhật'}
                    </span>
                  </div>

                  {/* Metadata Row with Icons */}
                  <div className="flex items-center gap-4 sm:gap-6 mt-3 text-xs text-slate-600 flex-wrap">
                    <div className="flex items-center gap-1.5 font-medium">
                      <IdCard className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Mã HS: <strong className="text-slate-800">{activeChild?.studentCode || 'Chưa cập nhật'}</strong></span>
                    </div>

                    <div className="flex items-center gap-1.5 font-medium">
                      <Users className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>GVCN: <strong className="text-slate-800">{activeChild?.homeroomTeacher || 'Chưa phân công'}</strong></span>
                    </div>

                    <div className="flex items-center gap-1.5 font-medium">
                      <Clock className="w-4 h-4 text-slate-400 shrink-0" />
                      <span>Năm học: <strong className="text-slate-800">{activeChild?.academicYear || 'Chưa cập nhật'}</strong></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Right: 3D Books + Graduation Cap Illustration */}
              <div className="hidden sm:flex items-center justify-center shrink-0 pr-2">
                <div className="relative w-24 h-24 flex items-center justify-center">
                  {/* Stack of books */}
                  <div className="absolute bottom-2 w-20 h-4 bg-sky-200 border border-sky-300 rounded-md shadow-2xs" />
                  <div className="absolute bottom-5 w-18 h-4 bg-blue-300 border border-blue-400 rounded-md shadow-2xs" />
                  <div className="absolute bottom-8 w-16 h-4 bg-indigo-300 border border-indigo-400 rounded-md shadow-2xs" />
                  {/* Graduation Cap */}
                  <div className="absolute top-1 w-16 h-8 flex flex-col items-center">
                    <div className="w-12 h-3.5 bg-blue-600 transform rotate-12 rounded-sm shadow-md" />
                    <div className="w-6 h-3 bg-blue-700 rounded-b-md -mt-1" />
                    {/* Tassel */}
                    <div className="absolute right-3 top-2 w-1.5 h-5 bg-amber-400 rounded-full" />
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* B. 4 STAT / METRIC CARDS (Exact colors, values, and links) */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
            {/* Metric 1: Kết quả học tập */}
            <div className="bg-[#F0F7FF] border border-blue-100 rounded-2xl p-4 flex flex-col justify-between transition-all hover:shadow-xs">
              <div>
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                  <BarChart2 className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-2">Kết quả học tập</div>
                <div className="text-2xl font-black text-blue-600 mt-1">
                  {dashboardData?.academicPerformance && dashboardData.academicPerformance !== 'Chưa có dữ liệu'
                    ? dashboardData.academicPerformance
                    : (gradesSummary?.subjects?.length ? gradesSummary.academicRank : 'Chưa có dữ liệu')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/parent/academic')}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 mt-3 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem chi tiết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Metric 2: Chuyên cần */}
            <div className="bg-[#F0FDF4] border border-emerald-100 rounded-2xl p-4 flex flex-col justify-between transition-all hover:shadow-xs">
              <div>
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                  <CalendarCheck className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-2">Chuyên cần</div>
                <div className="text-2xl font-black text-emerald-600 mt-1">
                  {dashboardData?.attendanceRate && dashboardData.attendanceRate !== '0%' && dashboardData.attendanceRate !== 'Chưa có dữ liệu'
                    ? dashboardData.attendanceRate
                    : (attendanceSummary && attendanceSummary.totalSessions > 0 ? `${attendanceSummary.attendanceRate}%` : 'Chưa có dữ liệu')}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/parent/attendance')}
                className="text-xs font-bold text-emerald-600 hover:text-emerald-700 mt-3 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem chi tiết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Metric 3: Khoản thu */}
            <div className="bg-[#FFF7ED] border border-orange-100 rounded-2xl p-4 flex flex-col justify-between transition-all hover:shadow-xs">
              <div>
                <div className="w-9 h-9 rounded-xl bg-orange-100 text-orange-600 flex items-center justify-center">
                  <Wallet className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-2">Khoản thu</div>
                <div className="text-[11px] text-slate-400 font-normal">Còn phải nộp</div>
                <div className="text-xl sm:text-2xl font-black text-orange-600 mt-0.5">
                  {dashboardData?.outstandingFeeFormatted || '0đ'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/parent/fees')}
                className="text-xs font-bold text-orange-600 hover:text-orange-700 mt-3 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem chi tiết</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Metric 4: Lịch kiểm tra */}
            <div className="bg-[#FAF5FF] border border-purple-100 rounded-2xl p-4 flex flex-col justify-between transition-all hover:shadow-xs">
              <div>
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div className="text-xs text-slate-500 font-medium mt-2">Lịch kiểm tra</div>
                <div className="text-lg sm:text-xl font-black text-purple-600 mt-1">
                  {dashboardData?.upcomingExamsText || '0 bài sắp tới'}
                </div>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('/parent/academic?tab=exams')}
                className="text-xs font-bold text-purple-600 hover:text-purple-700 mt-3 inline-flex items-center gap-1 cursor-pointer transition-colors"
              >
                <span>Xem lịch</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* C. BOTTOM ROW: THỜI KHÓA BIỂU HÔM NAY & THÔNG BÁO MỚI */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* C1: Thời khóa biểu hôm nay */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-4 h-4 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Thời khóa biểu hôm nay</h3>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    {dashboardData?.todayDateText || 'Thứ Hai, 09/11/2026'}
                  </span>
                </div>

                {/* Timetable Period Items */}
                <div className="divide-y divide-slate-100 mt-2">
                  {dashboardData?.todayTimetable && dashboardData.todayTimetable.length > 0 ? (
                    dashboardData.todayTimetable.map((period) => (
                      <div key={period.periodNo} className="py-2.5 flex items-center justify-between text-xs">
                        <div className="flex items-center gap-3">
                          <span className="px-2.5 py-0.5 bg-blue-100 text-blue-700 font-bold rounded-md">
                            {period.periodLabel}
                          </span>
                          <span className="text-slate-500 font-medium">
                            {period.timeRange}
                          </span>
                          <span className="font-bold text-slate-800 text-sm">
                            {period.subjectName}
                          </span>
                        </div>
                        <span className="text-slate-500 font-medium">
                          {period.roomName}
                        </span>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Hôm nay chưa có lịch tiết học nào được công bố.
                    </div>
                  )}
                </div>
              </div>

              {/* Footer link */}
              <div className="pt-3 border-t border-slate-100 mt-3">
                <button
                  type="button"
                  onClick={() => onNavigate('/parent/academic?tab=timetable')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span>Xem toàn bộ thời khóa biểu →</span>
                </button>
              </div>
            </div>

            {/* C2: Thông báo mới */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 flex flex-col justify-between">
              <div>
                {/* Header */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <Bell className="w-4 h-4 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Thông báo mới</h3>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate('/parent/announcements')}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Xem tất cả →
                  </button>
                </div>

                {/* Announcements Items */}
                <div className="space-y-3 mt-3">
                  {dashboardData?.recentAnnouncements && dashboardData.recentAnnouncements.length > 0 ? (
                    dashboardData.recentAnnouncements.map((ann) => (
                      <div 
                        key={ann.id}
                        onClick={() => onNavigate('/parent/announcements')}
                        className="flex items-start gap-3 p-2 rounded-xl hover:bg-slate-50 transition-colors cursor-pointer group"
                      >
                        {/* Icon */}
                        <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                          ann.iconType === 'megaphone'
                            ? 'bg-rose-100 text-rose-600'
                            : ann.iconType === 'document'
                            ? 'bg-blue-100 text-blue-600'
                            : 'bg-emerald-100 text-emerald-600'
                        }`}>
                          {ann.iconType === 'megaphone' && <Megaphone className="w-4 h-4" />}
                          {ann.iconType === 'document' && <FileText className="w-4 h-4" />}
                          {ann.iconType !== 'megaphone' && ann.iconType !== 'document' && <BookOpen className="w-4 h-4" />}
                        </div>

                        {/* Content */}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5">
                            <h4 className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors truncate">
                              {ann.title}
                            </h4>
                            {ann.isNew && (
                              <span className="px-1.5 py-0.2 bg-rose-100 text-rose-600 text-[10px] font-bold rounded-md shrink-0">
                                Mới
                              </span>
                            )}
                          </div>
                          <p className="text-[11px] text-slate-500 mt-0.5 truncate">
                            {ann.summary || ann.publishedAt}
                          </p>
                        </div>
                      </div>
                    ))
                  ) : (
                    <div className="py-8 text-center text-xs text-slate-400">
                      Hiện chưa có thông báo mới nào.
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* ==================== RIGHT COLUMN (4 of 12 cols) ==================== */}
        <div className="lg:col-span-4 space-y-4">
          {/* A. THAO TÁC NHANH (2x2 Pastel Grid) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
              <Zap className="w-4 h-4 text-blue-600" />
              <span>Thao tác nhanh</span>
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              {/* Button 1: Gửi đơn xin nghỉ học */}
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(true)}
                className="bg-[#F0F6FF] hover:bg-[#E4EFFF] border border-blue-100/80 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all active:scale-97 group shadow-2xs"
              >
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Calendar className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800 mt-2 leading-tight">
                  Gửi đơn<br />xin nghỉ học
                </span>
              </button>

              {/* Button 2: Xem & Thanh toán khoản thu */}
              <button
                type="button"
                onClick={() => setIsFeeModalOpen(true)}
                className="bg-[#F0FDF4] hover:bg-[#DCFCE7] border border-emerald-100/80 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all active:scale-97 group shadow-2xs"
              >
                <div className="w-9 h-9 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Wallet className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800 mt-2 leading-tight">
                  Xem & Thanh toán<br />khoản thu
                </span>
              </button>

              {/* Button 3: Trao đổi với Giáo viên */}
              <button
                type="button"
                onClick={() => setIsMessageModalOpen(true)}
                className="bg-[#FAF5FF] hover:bg-[#F3E8FF] border border-purple-100/80 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all active:scale-97 group shadow-2xs"
              >
                <div className="w-9 h-9 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <MessageSquare className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800 mt-2 leading-tight">
                  Trao đổi với<br />Giáo viên
                </span>
              </button>

              {/* Button 4: Gửi yêu cầu hỗ trợ */}
              <button
                type="button"
                onClick={() => setIsSupportModalOpen(true)}
                className="bg-[#FFFBEB] hover:bg-[#FEF3C7] border border-amber-100/80 rounded-2xl p-3.5 flex flex-col items-center justify-center text-center cursor-pointer transition-all active:scale-97 group shadow-2xs"
              >
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center group-hover:scale-105 transition-transform">
                  <Headphones className="w-5 h-5" />
                </div>
                <span className="text-xs font-bold text-slate-800 mt-2 leading-tight">
                  Gửi yêu cầu<br />hỗ trợ
                </span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('/parent/procedures')}
              className="mt-2.5 w-full py-2.5 px-3 rounded-xl bg-slate-50 hover:bg-blue-50 border border-slate-200/80 hover:border-blue-200 flex items-center justify-between text-xs font-bold text-slate-700 hover:text-blue-700 transition-colors cursor-pointer"
            >
              <span className="flex items-center gap-2">
                <ClipboardCheck className="w-4 h-4 text-blue-600" />
                <span>Thủ tục &amp; Ký xác nhận đơn</span>
              </span>
              {pendingConfirmCount > 0 ? (
                <span className="px-2 py-0.5 rounded-full bg-amber-500 text-white text-[10px] font-extrabold">
                  {pendingConfirmCount} chờ ký
                </span>
              ) : (
                <ArrowRight className="w-3.5 h-3.5 text-slate-400" />
              )}
            </button>
          </div>

          {/* A2. NHẬN XÉT GVCN & CẢNH BÁO SỚM (Dữ liệu thật) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-600" />
                <span>Sổ liên lạc &amp; Cảnh báo sớm</span>
              </h3>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                  earlyWarnings.length > 0
                    ? 'bg-amber-50 text-amber-700'
                    : 'bg-emerald-50 text-emerald-700'
                }`}
              >
                {earlyWarnings.length > 0 ? `${earlyWarnings.length} lưu ý` : 'Ổn định'}
              </span>
            </div>

            {isLoadingDashboard && !dashboardData ? (
              <div className="space-y-2 animate-pulse">
                <div className="h-12 bg-slate-100 rounded-xl" />
                <div className="h-14 bg-slate-100 rounded-xl" />
              </div>
            ) : (
              <>
                {earlyWarnings.length > 0 && (
                  <div className="p-3 rounded-xl bg-amber-50/80 border border-amber-200/80 space-y-1">
                    <div className="text-[11px] font-bold text-amber-900 flex items-center gap-1">
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
                      <span>Cảnh báo sớm tự động</span>
                    </div>
                    <ul className="text-xs text-amber-900/90 space-y-0.5 list-disc list-inside">
                      {earlyWarnings.map((w) => (
                        <li key={w}>{w}</li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="p-3 rounded-xl bg-indigo-50/60 border border-indigo-100 space-y-1.5">
                  <div className="flex items-center justify-between text-[11px] font-bold text-indigo-900">
                    <span>
                      {latestTeacherMessage
                        ? `Tin nhắn từ ${latestTeacherMessage.teacherName}`
                        : `Nhận xét từ ${activeChild?.homeroomTeacher || 'GVCN'}`}
                    </span>
                    {latestTeacherMessage?.timestamp && (
                      <span className="font-normal text-indigo-600/80">{latestTeacherMessage.timestamp}</span>
                    )}
                  </div>
                  <p className="text-xs text-slate-700 leading-relaxed line-clamp-3">
                    {latestTeacherMessage?.message ||
                      (gradesSummary && gradesSummary.subjects.length > 0
                        ? `Em ${activeChild?.fullName || 'học sinh'} đạt học lực ${gradesSummary.academicRank} (GPA: ${gradesSummary.overallGpa.toFixed(1)}).`
                        : `Hiện chưa có nhận xét mới từ ${activeChild?.homeroomTeacher || 'giáo viên chủ nhiệm'}.`)}
                  </p>
                </div>
              </>
            )}

            <div className="flex items-center justify-between pt-1">
              <span className="text-[11px] text-slate-500 font-medium">
                Chuyên cần:{' '}
                <strong className="text-emerald-600">
                  {attendanceSummary ? `${attendanceSummary.attendanceRate}%` : dashboardData?.attendanceRate || '—'}
                </strong>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsWeeklyReportOpen(true)}
                  className="inline-flex items-center gap-1 text-xs font-bold text-slate-700 hover:text-blue-600 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Xuất PDF</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsMessageModalOpen(true)}
                  className="text-xs font-bold text-indigo-600 hover:text-indigo-700 cursor-pointer"
                >
                  Phản hồi GVCN →
                </button>
              </div>
            </div>
          </div>

          {/* B. SỰ KIỆN & LỊCH QUAN TRỌNG (Vertical Timeline + RSVP) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-4">
              <Calendar className="w-4 h-4 text-blue-600" />
              <span>Sự kiện &amp; Lịch quan trọng</span>
            </h3>

            {/* Vertical timeline items */}
            {dashboardData?.importantEvents && dashboardData.importantEvents.length > 0 ? (
            <div className="relative pl-6 space-y-4 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
              {dashboardData.importantEvents.map((ev, index) => {
                const evKey = `${activeChild?.studentId || 'child'}-${ev.id || index}`;
                const rsvp = eventRsvps[evKey];
                return (
                  <div key={ev.id || index} className="relative">
                    {ev.isPrimary ? (
                      <div className="absolute -left-6 top-0.5 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100" />
                    ) : (
                      <div className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 ring-2 ring-white" />
                    )}

                    <div className="space-y-1.5">
                      <div className="text-xs font-black text-slate-900">
                        {ev.dateFormatted}
                      </div>
                      <div className="text-xs text-slate-600 font-medium">
                        {ev.title}
                      </div>
                      <div className="flex items-center gap-1.5 pt-0.5">
                        <button
                          type="button"
                          onClick={() => handleRsvp(evKey, 'going')}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                            rsvp === 'going'
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300'
                          }`}
                        >
                          {rsvp === 'going' ? '✓ Sẽ tham gia' : 'Tham gia'}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRsvp(evKey, 'declined')}
                          className={`px-2 py-0.5 rounded-md text-[10px] font-bold border transition-colors cursor-pointer ${
                            rsvp === 'declined'
                              ? 'bg-rose-600 text-white border-rose-600'
                              : 'bg-white text-slate-500 border-slate-200 hover:border-rose-300'
                          }`}
                        >
                          {rsvp === 'declined' ? 'Đã báo vắng' : 'Không tham gia'}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            ) : (
              <div className="py-6 text-center text-xs text-slate-400">
                Hiện chưa có sự kiện hoặc lịch kiểm tra sắp tới.
              </div>
            )}
          </div>

          {/* B2. SINH HOẠT HỌC ĐƯỜNG (Bán trú & Xe đưa đón) */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2">
              <Bus className="w-4 h-4 text-teal-600" />
              <span>Sinh hoạt học đường hôm nay</span>
            </h3>
            <div className="grid grid-cols-1 gap-2.5 text-xs">
              <div className="p-3 rounded-xl bg-teal-50/60 border border-teal-100 flex items-start gap-2.5">
                <Utensils className="w-4 h-4 text-teal-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-800">Bán trú &amp; Thực đơn trưa</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Cơm gà xé, canh rau cải thịt bằm, tráng miệng dưa hấu.
                  </div>
                </div>
              </div>
              <div className="p-3 rounded-xl bg-sky-50/60 border border-sky-100 flex items-start gap-2.5">
                <Bus className="w-4 h-4 text-sky-600 shrink-0 mt-0.5" />
                <div>
                  <div className="font-bold text-slate-800">Xe đưa đón học sinh</div>
                  <div className="text-[11px] text-slate-600 mt-0.5">
                    Tuyến 03 • Đã đến trường an toàn lúc 06:52.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* C. LIÊN HỆ NHÀ TRƯỜNG */}
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
            <h3 className="font-bold text-slate-900 text-sm flex items-center gap-2 mb-3">
              <Phone className="w-4 h-4 text-blue-600" />
              <span>Liên hệ nhà trường</span>
            </h3>

            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <div className="text-base font-black text-slate-900 tracking-tight">
                    {dashboardData?.schoolContact?.phoneNumber || '0255 3 123 456'}
                  </div>
                  <div className="text-[11px] text-slate-500 font-medium">
                    {dashboardData?.schoolContact?.workingHours || 'Thứ 2 – Thứ 6 (7:00 – 17:00)'}
                  </div>
                </div>
              </div>

              {/* Danh bạ liên hệ button */}
              <button
                type="button"
                onClick={() => setIsContactModalOpen(true)}
                className="px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer shrink-0 border border-blue-200/60"
              >
                <Users className="w-3.5 h-3.5" />
                <span>Danh bạ</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* MODAL 1: GỬI ĐƠN XIN NGHỈ HỌC                                              */}
      {/* ========================================================================= */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsLeaveModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Gửi đơn xin phép nghỉ học</h3>
                <p className="text-xs text-slate-500">Đơn sẽ được chuyển trực tiếp tới GVCN {activeChild?.homeroomTeacher || 'phụ trách lớp'}</p>
              </div>
            </div>

            {leaveSuccessMsg ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{leaveSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitLeave} className="space-y-4">
                <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-700">
                  Học sinh: <strong>{activeChild?.fullName}</strong> ({activeChild?.className}) — Mã HS: <strong>{activeChild?.studentCode}</strong>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Từ ngày</label>
                    <input
                      type="date"
                      value={leaveStartDate}
                      onChange={(e) => setLeaveStartDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Đến ngày</label>
                    <input
                      type="date"
                      value={leaveEndDate}
                      onChange={(e) => setLeaveEndDate(e.target.value)}
                      required
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lý do xin nghỉ</label>
                  <textarea
                    rows={3}
                    value={leaveReason}
                    onChange={(e) => setLeaveReason(e.target.value)}
                    placeholder="Nhập lý do cụ thể (bị ốm, việc gia đình, khám bệnh...)"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsLeaveModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingLeave}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                  >
                    {isSubmittingLeave ? 'Đang gửi...' : 'Gửi đơn xin nghỉ'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: XEM & THANH TOÁN KHOẢN THU                                       */}
      {/* ========================================================================= */}
      {isFeeModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsFeeModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <Wallet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Chi tiết khoản thu & Thanh toán</h3>
                <p className="text-xs text-slate-500">Học sinh: {activeChild?.fullName} – {activeChild?.className}</p>
              </div>
            </div>

            <div className="bg-orange-50 border border-orange-200/80 rounded-2xl p-4 text-center mb-4">
              <span className="text-xs font-semibold text-orange-700 uppercase tracking-wide">Số tiền còn phải nộp</span>
              <div className="text-3xl font-black text-orange-600 mt-1">
                {dashboardData?.outstandingFeeFormatted || '350.000đ'}
              </div>
              <p className="text-[11px] text-orange-700/80 mt-1">Hạn đóng: 25/11/2026 (Học kỳ I)</p>
            </div>

            {/* Bank details & QR */}
            <div className="bg-slate-50 border border-slate-200 rounded-xl p-3.5 space-y-2 text-xs text-slate-700 mb-4">
              <div className="flex justify-between">
                <span className="text-slate-500">Ngân hàng:</span>
                <strong className="text-slate-900">Vietcombank (Chi nhánh Ba Đình)</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Số tài khoản:</span>
                <strong className="text-blue-600 font-mono text-sm">1029384756</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Chủ tài khoản:</span>
                <strong className="text-slate-900">TRUONG THPT CHUYEN HOC LAI</strong>
              </div>
              <div className="flex justify-between">
                <span className="text-slate-500">Nội dung CK:</span>
                <strong className="text-slate-900 bg-amber-100 px-2 py-0.5 rounded text-amber-900">
                  HP {activeChild?.studentCode} {activeChild?.fullName}
                </strong>
              </div>
            </div>

            <div className="flex items-center justify-between gap-3 pt-2">
              <button
                type="button"
                onClick={() => {
                  setIsFeeModalOpen(false);
                  onNavigate('/parent/fees');
                }}
                className="w-full py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl transition-colors shadow-xs flex items-center justify-center gap-1.5"
              >
                <span>Mở trang Quản lý Khoản thu chi tiết</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: TRAO ĐỔI VỚI GIÁO VIÊN CHỦ NHIỆM                                */}
      {/* ========================================================================= */}
      {isMessageModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsMessageModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-purple-100 text-purple-600 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Nhắn tin cho Giáo viên chủ nhiệm</h3>
                <p className="text-xs text-slate-500">Người nhận: <strong>{activeChild?.homeroomTeacher || 'Giáo viên chủ nhiệm'}</strong> ({activeChild?.className || 'Chưa xếp lớp'})</p>
              </div>
            </div>

            {messageSuccessMsg ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{messageSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitMessage} className="space-y-4">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung trao đổi</label>
                  <textarea
                    rows={4}
                    value={messageText}
                    onChange={(e) => setMessageText(e.target.value)}
                    placeholder="Kính chào cô giáo, em muốn trao đổi về..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-purple-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsMessageModalOpen(false);
                      onNavigate('/parent/messages');
                    }}
                    className="text-xs font-semibold text-purple-700 hover:underline"
                  >
                    Xem lịch sử trò chuyện →
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsMessageModalOpen(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                    >
                      Đóng
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingMessage}
                      className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingMessage ? 'Đang gửi...' : 'Gửi tin nhắn'}</span>
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: GỬI YÊU CẦU HỖ TRỢ / PHẢN ÁNH                                    */}
      {/* ========================================================================= */}
      {isSupportModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsSupportModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <Headphones className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Gửi yêu cầu phản ánh & Hỗ trợ</h3>
                <p className="text-xs text-slate-500">Ban Giám hiệu và các phòng ban sẽ phản hồi trong 24 giờ</p>
              </div>
            </div>

            {supportSuccessMsg ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{supportSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitSupport} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lĩnh vực phản ánh</label>
                  <select
                    value={supportType}
                    onChange={(e) => setSupportType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  >
                    <option value="academic">Học tập &amp; Giảng dạy</option>
                    <option value="fee">Học phí &amp; Các khoản thu</option>
                    <option value="info">Hỏi đáp thông tin chung</option>
                    <option value="issue">Phản ánh sự cố / Cơ sở vật chất</option>
                    <option value="suggestion">Góp ý &amp; Đề xuất</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề phản ánh</label>
                  <input
                    type="text"
                    value={supportSubject}
                    onChange={(e) => setSupportSubject(e.target.value)}
                    placeholder="VD: Cần hỗ trợ tra cứu biên lai học phí tháng 11"
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nội dung chi tiết</label>
                  <textarea
                    rows={3}
                    value={supportDesc}
                    onChange={(e) => setSupportDesc(e.target.value)}
                    placeholder="Mô tả cụ thể vấn đề hoặc đóng góp ý kiến của phụ huynh..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-amber-500"
                  />
                </div>

                <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => {
                      setIsSupportModalOpen(false);
                      onNavigate('/parent/support');
                    }}
                    className="text-xs font-semibold text-amber-700 hover:underline"
                  >
                    Xem lịch sử phản ánh →
                  </button>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setIsSupportModalOpen(false)}
                      className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                    >
                      Hủy
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmittingSupport}
                      className="px-5 py-2 bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs rounded-xl shadow-xs disabled:opacity-50"
                    >
                      {isSubmittingSupport ? 'Đang gửi...' : 'Gửi yêu cầu'}
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 5: DANH BẠ LIÊN HỆ NHÀ TRƯỜNG                                      */}
      {/* ========================================================================= */}
      {isContactModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsContactModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Danh bạ liên hệ {dashboardData?.schoolContact?.schoolName || 'Nhà trường'}</h3>
                <p className="text-xs text-slate-500">Giờ hành chính: Thứ 2 – Thứ 6 (07:00 – 17:00)</p>
              </div>
            </div>

            <div className="divide-y divide-slate-100 text-xs text-slate-700 space-y-3">
              <div className="pt-2">
                <span className="font-bold text-slate-900 block">Văn phòng Ban Giám hiệu</span>
                <div className="text-slate-500 mt-0.5">Hotline: <strong className="text-blue-600">0255 3 123 456</strong> • vanphong@nguyentrai.edu.vn</div>
              </div>

              <div className="pt-3">
                <span className="font-bold text-slate-900 block">Giáo viên chủ nhiệm lớp {activeChild?.className}</span>
                <div className="text-slate-500 mt-0.5">{activeChild?.homeroomTeacher || 'Chưa phân công'}</div>
              </div>

              <div className="pt-3">
                <span className="font-bold text-slate-900 block">Phòng Kế toán & Quản lý Học phí</span>
                <div className="text-slate-500 mt-0.5">SĐT: <strong className="text-blue-600">0255 3 123 789</strong> • ketoan@nguyentrai.edu.vn</div>
              </div>

              <div className="pt-3">
                <span className="font-bold text-slate-900 block">Bộ phận Y tế & Bán trú học đường</span>
                <div className="text-slate-500 mt-0.5">SĐT: <strong className="text-blue-600">0255 3 123 999</strong> • yte@nguyentrai.edu.vn</div>
              </div>
            </div>

            <div className="pt-4 mt-4 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsContactModalOpen(false)}
                className="px-5 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      <ParentWeeklyReportModal
        isOpen={isWeeklyReportOpen}
        onClose={() => setIsWeeklyReportOpen(false)}
        child={activeChild}
        attendanceSummary={attendanceSummary}
        gradesSummary={gradesSummary}
        latestTeacherMessage={latestTeacherMessage}
        earlyWarnings={earlyWarnings}
      />
    </div>
  );
};