import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarCheck,
  Calendar,
  CheckCircle2,
  XCircle,
  Clock,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  RotateCw,
  Info,
  Trophy,
  Megaphone,
  Lightbulb,
  ArrowRight,
  BarChart2,
  BookOpen,
  Printer,
  Flag,
  Send,
  FileText,
  ShieldCheck,
  ShieldAlert,
  X,
  Plus,
  Phone,
  CalendarX,
  History,
  Bell,
  Download
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import {
  AttendanceSummary,
  AttendanceDailyDetail,
  AttendanceMonthlyTrend,
  AttendanceWeeklyBreakdown,
  StudentLeaveRequest,
  CreateStudentLeaveRequestInput,
  StudentAttendanceDispute,
  CreateAttendanceDisputeInput
} from '../types/student.types';

export const StudentAttendancePage: React.FC = () => {
  // Task View Mode: 'task1' (Ảnh 1 - Nhật ký chi tiết & Donut) | 'task2' (Ảnh 2 - Thống kê xu hướng & Tuần)
  const [activeTask, setActiveTask] = useState<'task1' | 'task2'>('task1');

  // Filter states
  const [filterType, setFilterType] = useState<'month' | 'semester' | 'year'>('month');
  const [selectedMonth, setSelectedMonth] = useState('1/2026');
  const [selectedSemester, setSelectedSemester] = useState('hk1');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState('2025 – 2026');
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 5;

  // Quick status filter for daily details table
  const [dailyStatusFilter, setDailyStatusFilter] = useState<'all' | 'present' | 'late' | 'excused' | 'unexcused'>('all');

  // Data states
  const [attendance, setAttendance] = useState<AttendanceSummary | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Leave Requests state
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isLeaveListModalOpen, setIsLeaveListModalOpen] = useState(false);
  const [leaveRequests, setLeaveRequests] = useState<StudentLeaveRequest[]>([]);
  const [isFetchingLeaves, setIsFetchingLeaves] = useState(false);
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [leaveSuccessMsg, setLeaveSuccessMsg] = useState<string | null>(null);

  // Leave Form state
  const [leaveDate, setLeaveDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [leaveSessionType, setLeaveSessionType] = useState<'full_day' | 'morning' | 'afternoon' | 'custom'>('full_day');
  const [leavePeriodRange, setLeavePeriodRange] = useState('Tiết 1 – Tiết 5');
  const [leaveCategory, setLeaveCategory] = useState<'medical' | 'family' | 'official' | 'other'>('medical');
  const [leaveReason, setLeaveReason] = useState('');
  const [leaveParentPhone, setLeaveParentPhone] = useState('0912 345 678');
  const [leaveNote, setLeaveNote] = useState('');

  // Attendance Dispute / Khiếu nại state
  const [isDisputeModalOpen, setIsDisputeModalOpen] = useState(false);
  const [isDisputeListModalOpen, setIsDisputeListModalOpen] = useState(false);
  const [attendanceDisputes, setAttendanceDisputes] = useState<StudentAttendanceDispute[]>([]);
  const [isFetchingDisputes, setIsFetchingDisputes] = useState(false);
  const [selectedDisputeRow, setSelectedDisputeRow] = useState<AttendanceDailyDetail | null>(null);
  const [disputeType, setDisputeType] = useState<'marked_wrong' | 'submitted_medical_note' | 'late_not_absent' | 'other'>('marked_wrong');
  const [disputeReason, setDisputeReason] = useState('');
  const [disputeContactPhone, setDisputeContactPhone] = useState('0912 345 678');
  const [isSubmittingDispute, setIsSubmittingDispute] = useState(false);
  const [disputeSuccessMsg, setDisputeSuccessMsg] = useState<string | null>(null);
  const [disputedRecordKeys, setDisputedRecordKeys] = useState<string[]>([]);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [processingLeaveId, setProcessingLeaveId] = useState<string | null>(null);
  const [processingDisputeId, setProcessingDisputeId] = useState<string | null>(null);
  const [isNotificationModalOpen, setIsNotificationModalOpen] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const fetchAttendance = async () => {
    setIsLoading(true);
    try {
      let data: AttendanceSummary;
      if (filterType === 'month') {
        data = await studentApi.getAttendance(undefined, selectedMonth, undefined);
      } else if (filterType === 'semester') {
        data = await studentApi.getAttendance(selectedSemester, undefined, undefined);
      } else {
        data = await studentApi.getAttendance(undefined, undefined, selectedAcademicYear);
      }
      setAttendance(data);
    } catch (err) {
      console.error('Failed fetching attendance data', err);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchLeaveRequests = async () => {
    setIsFetchingLeaves(true);
    try {
      const data = await studentApi.getLeaveRequests();
      setLeaveRequests(data || []);
    } catch (err) {
      console.error('Failed fetching leave requests', err);
    } finally {
      setIsFetchingLeaves(false);
    }
  };

  const fetchDisputes = async () => {
    setIsFetchingDisputes(true);
    try {
      const data = await studentApi.getAttendanceDisputes();
      const list = data || [];
      setAttendanceDisputes(list);
      setDisputedRecordKeys(list.map(d => `${d.attendanceDate}-${d.periodRange}`));
    } catch (err) {
      console.error('Failed fetching attendance disputes', err);
    } finally {
      setIsFetchingDisputes(false);
    }
  };

  useEffect(() => {
    fetchAttendance();
  }, [filterType, selectedMonth, selectedSemester, selectedAcademicYear]);

  useEffect(() => {
    fetchLeaveRequests();
    fetchDisputes();
  }, []);

  const overviewTitle = useMemo(() => {
    if (filterType === 'month') {
      return `Tổng quan tháng ${selectedMonth}`;
    }
    if (filterType === 'semester') {
      return selectedSemester === 'hk2' ? 'Tổng quan Học kỳ II (2025 – 2026)' : 'Tổng quan Học kỳ I (2025 – 2026)';
    }
    return `Tổng quan ${selectedAcademicYear}`;
  }, [filterType, selectedMonth, selectedSemester, selectedAcademicYear]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await Promise.all([fetchAttendance(), fetchLeaveRequests(), fetchDisputes()]);
    setTimeout(() => setIsRefreshing(false), 500);
  };

  const handlePrintReport = () => {
    window.print();
  };

  const handleExportCsv = () => {
    const list = attendance?.dailyDetails || [];
    if (list.length === 0) {
      showToast('Không có dữ liệu điểm danh để xuất báo cáo.');
      return;
    }

    const headers = ['STT', 'Thứ', 'Ngày', 'Tiết học', 'Môn học', 'Trạng thái', 'Ghi chú'];
    const rows = list.map((item, idx) => [
      idx + 1,
      `"${item.dayOfWeek}"`,
      `"${item.dateFormatted}"`,
      `"${item.periodRange}"`,
      `"${item.subjectList}"`,
      `"${item.statusTextVi}"`,
      `"${(item.note || '-').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Bao_cao_chuyen_can_HS230145_${selectedMonth.replace('/', '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    showToast('Đã xuất báo cáo chuyên cần thành công dạng file CSV (Excel-ready)!');
  };

  // Submit Leave Request
  const handleSubmitLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) {
      alert('Vui lòng nhập lý do xin nghỉ');
      return;
    }
    setIsSubmittingLeave(true);
    try {
      let periodRangeText = 'Cả ngày';
      if (leaveSessionType === 'morning') periodRangeText = 'Buổi sáng (Tiết 1 – 5)';
      else if (leaveSessionType === 'afternoon') periodRangeText = 'Buổi chiều (Tiết 6 – 10)';
      else if (leaveSessionType === 'custom') periodRangeText = leavePeriodRange.trim() || 'Theo tiết cụ thể';

      const input: CreateStudentLeaveRequestInput = {
        reason: leaveReason.trim(),
        reasonCategory: leaveCategory,
        date: leaveDate,
        periodRange: periodRangeText,
        subjectName: 'Nghỉ học',
        teacherName: 'GVCN Lớp 11A1',
        parentPhone: leaveParentPhone.trim(),
        note: leaveNote.trim() || undefined
      };

      const newReq = await studentApi.createLeaveRequest(input);
      setLeaveRequests(prev => [newReq, ...prev]);
      setLeaveSuccessMsg('Đơn xin nghỉ phép đã được gửi thành công đến Giáo viên chủ nhiệm!');
      setTimeout(() => {
        setIsLeaveModalOpen(false);
        setLeaveSuccessMsg(null);
        setLeaveReason('');
        setLeaveNote('');
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Có lỗi xảy ra khi gửi đơn xin nghỉ phép.');
    } finally {
      setIsSubmittingLeave(false);
    }
  };

  // Open dispute modal for row
  const handleOpenDispute = (row: AttendanceDailyDetail) => {
    setSelectedDisputeRow(row);
    setDisputeReason('');
    setDisputeSuccessMsg(null);
    setIsDisputeModalOpen(true);
  };

  // Submit dispute
  const handleSubmitDispute = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDisputeRow) return;
    if (!disputeReason.trim()) {
      alert('Vui lòng nhập nội dung giải trình khiếu nại');
      return;
    }

    setIsSubmittingDispute(true);
    try {
      const input: CreateAttendanceDisputeInput = {
        attendanceDate: selectedDisputeRow.dateFormatted,
        periodRange: selectedDisputeRow.periodRange,
        subjectList: selectedDisputeRow.subjectList,
        recordedStatus: selectedDisputeRow.status,
        disputeType,
        reason: disputeReason.trim(),
        contactPhone: disputeContactPhone.trim()
      };

      const created = await studentApi.createAttendanceDispute(input);
      setAttendanceDisputes(prev => [created, ...prev]);
      const key = `${selectedDisputeRow.dateFormatted}-${selectedDisputeRow.periodRange}`;
      setDisputedRecordKeys(prev => (prev.includes(key) ? prev : [...prev, key]));
      setDisputeSuccessMsg('Khiếu nại điểm danh đã được gửi tới Ban Giám Thị & GVCN. Kết quả sẽ được phản hồi trong vòng 24h!');
      setTimeout(() => {
        setIsDisputeModalOpen(false);
        setDisputeSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      alert(err.message || 'Có lỗi xảy ra khi gửi khiếu nại điểm danh.');
    } finally {
      setIsSubmittingDispute(false);
    }
  };

  // Thao tác duyệt/từ chối đơn xin nghỉ phép (Workflow tự động hóa)
  const handleUpdateLeaveStatus = async (id: string, approve: boolean) => {
    try {
      setProcessingLeaveId(id);
      const note = approve ? 'Đã duyệt phép bởi GVCN' : 'Không chấp thuận đơn nghỉ phép';
      const updated = await studentApi.updateLeaveRequestStatus(id, approve, note);
      setLeaveRequests(prev => prev.map(r => r.id === id ? updated : r));
      showToast(approve ? 'Đã duyệt đơn nghỉ phép! Nhật ký điểm danh đã được cập nhật thành Có phép.' : 'Đã từ chối đơn nghỉ phép.');
      await fetchAttendance();
    } catch (error) {
      console.error('Failed to update leave request status', error);
      showToast('Có lỗi xảy ra khi cập nhật trạng thái đơn.');
    } finally {
      setProcessingLeaveId(null);
    }
  };

  // Thao tác xử lý chấp thuận/bác bỏ khiếu nại báo sai điểm danh (Workflow tự động hóa)
  const handleResolveDispute = async (id: string, approve: boolean) => {
    try {
      setProcessingDisputeId(id);
      const note = approve ? 'Đã xác minh học sinh có mặt đúng giờ, đã điều chỉnh điểm danh.' : 'Qua kiểm tra camera giám sát lớp học, học sinh vắng mặt không lý do.';
      const resolved = await studentApi.resolveAttendanceDispute(id, approve, note);
      setAttendanceDisputes(prev => prev.map(d => d.id === id ? resolved : d));
      showToast(approve ? 'Đã chấp thuận khiếu nại! Nhật ký điểm danh đã đổi thành Có mặt.' : 'Đã bác bỏ khiếu nại.');
      await fetchAttendance();
    } catch (error) {
      console.error('Failed to resolve attendance dispute', error);
      showToast('Có lỗi xảy ra khi xử lý khiếu nại.');
    } finally {
      setProcessingDisputeId(null);
    }
  };

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-white rounded-3xl border border-slate-100" />
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[1, 2, 3, 4, 5].map(i => (
            <div key={i} className="h-24 bg-white rounded-2xl border border-slate-100" />
          ))}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-5 h-96 bg-white rounded-2xl border border-slate-100" />
          <div className="lg:col-span-7 h-96 bg-white rounded-2xl border border-slate-100" />
        </div>
      </div>
    );
  }

  const dailyDetails: AttendanceDailyDetail[] = attendance?.dailyDetails || [];
  const monthlyTrends: AttendanceMonthlyTrend[] = attendance?.monthlyTrends || [];
  const weeklyBreakdowns: AttendanceWeeklyBreakdown[] = attendance?.weeklyBreakdowns || [];

  // Filtered daily details by status
  const filteredDailyDetails = dailyDetails.filter(d => {
    if (dailyStatusFilter === 'all') return true;
    return d.status === dailyStatusFilter;
  });

  const statusCounts = {
    all: dailyDetails.length,
    present: dailyDetails.filter(d => d.status === 'present').length,
    late: dailyDetails.filter(d => d.status === 'late').length,
    excused: dailyDetails.filter(d => d.status === 'excused').length,
    unexcused: dailyDetails.filter(d => d.status === 'unexcused').length,
  };

  // Pagination for daily details table
  const totalPages = Math.ceil(filteredDailyDetails.length / itemsPerPage) || 1;
  const paginatedDaily = filteredDailyDetails.slice((currentPage - 1) * itemsPerPage, currentPage * itemsPerPage);

  // Safety Gauge Metrics (Quy chế THPT Bộ GD&ĐT: Tối đa 45 buổi vắng/năm)
  const totalExcused = attendance?.excusedAbsenceCount ?? 1;
  const totalUnexcused = attendance?.unexcusedAbsenceCount ?? 0;
  const totalAbsences = totalExcused + totalUnexcused;
  const maxAllowedAbsences = 45;
  const remainingAbsences = Math.max(0, maxAllowedAbsences - totalAbsences);
  const absencePercent = Math.min(100, Math.round((totalAbsences / maxAllowedAbsences) * 100));

  let safetyStatus = {
    level: 'safe' as 'safe' | 'warning' | 'danger',
    label: 'An toàn (Chuyên cần Tốt)',
    textClass: 'text-emerald-700',
    bgClass: 'bg-emerald-50 border-emerald-200',
    badgeClass: 'bg-emerald-100 text-emerald-800 border-emerald-300',
    barClass: 'bg-emerald-500',
    desc: 'Bạn đang duy trì tỷ lệ chuyên cần rất xuất sắc. Hãy tiếp tục phát huy để đạt danh hiệu Học sinh Tiêu biểu!'
  };

  if (totalAbsences > 30) {
    safetyStatus = {
      level: 'danger',
      label: 'Báo động Nguy cơ (Nguy hiểm)',
      textClass: 'text-rose-700',
      bgClass: 'bg-rose-50 border-rose-200',
      badgeClass: 'bg-rose-100 text-rose-800 border-rose-300',
      barClass: 'bg-rose-500',
      desc: 'CẢNH BÁO NGUY HIỂM: Số buổi vắng đã vượt quá 30 buổi. Nếu nghỉ quá 45 buổi, học sinh sẽ không được xét lên lớp theo quy chế THPT!'
    };
  } else if (totalAbsences >= 15) {
    safetyStatus = {
      level: 'warning',
      label: 'Cảnh báo (Cần lưu ý)',
      textClass: 'text-amber-700',
      bgClass: 'bg-amber-50 border-amber-200',
      badgeClass: 'bg-amber-100 text-amber-800 border-amber-300',
      barClass: 'bg-amber-500',
      desc: 'Số buổi nghỉ đang ở mức cần lưu ý. Bạn chỉ nên nghỉ khi thực sự cần thiết và phải có đơn xin phép phụ huynh xác nhận.'
    };
  }

  return (
    <>
      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed top-5 right-5 z-50 flex items-center gap-2.5 bg-slate-900 text-white px-4 py-3 rounded-xl shadow-xl text-xs font-semibold animate-in fade-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}
      <div className="space-y-6 print:hidden">
        {/* ================= TASK / VIEW MODE SELECTOR ================= */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-100 shadow-2xs">
        <div className="flex items-center gap-1.5 p-1 rounded-xl bg-slate-100 border border-slate-200/60 w-full sm:w-auto">
          <button
            onClick={() => setActiveTask('task1')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTask === 'task1'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CalendarCheck className="w-4 h-4" />
            <span>Chi tiết &amp; Tỷ lệ chuyên cần</span>
          </button>

          <button
            onClick={() => setActiveTask('task2')}
            className={`flex-1 sm:flex-initial px-4 py-2 rounded-lg text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all cursor-pointer ${
              activeTask === 'task2'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <BarChart2 className="w-4 h-4" />
            <span>Thống kê xu hướng &amp; Theo tuần</span>
          </button>
        </div>

        <div className="text-right text-xs text-slate-500 font-medium hidden sm:block">
          Dữ liệu trực tiếp từ CSDL Cổng học sinh
        </div>
      </div>

      {/* ========================================================================= */}
      {/* ============================== TASK 1 VIEW ============================== */}
      {/* ========================================================================= */}
      {activeTask === 'task1' && (
        <div className="space-y-6">
          {/* 1. Header Banner matching Image 1 */}
          <div className="bg-gradient-to-r from-blue-50 via-sky-50 to-blue-100/70 rounded-3xl border border-blue-100 shadow-2xs relative overflow-hidden p-6 sm:p-7">
            {/* Right Illustration: Checklist + Graduation cap + plant */}
            <div className="absolute right-4 bottom-0 h-full w-72 pointer-events-none select-none hidden md:flex items-end justify-end opacity-90">
              <svg viewBox="0 0 240 180" className="w-full h-44 drop-shadow-sm" fill="none" xmlns="http://www.w3.org/2000/svg">
                {/* Potted plant */}
                <path d="M210 145 H235 L230 175 H215 Z" fill="#E2E8F0" />
                <path d="M205 145 H240 V150 H205 Z" fill="#CBD5E1" />
                <path d="M222 145 Q210 120 205 105 Q220 115 222 145 Z" fill="#34D399" />
                <path d="M224 145 Q235 125 240 110 Q230 120 224 145 Z" fill="#10B981" />
                <path d="M222 145 Q220 100 223 85 Q226 100 224 145 Z" fill="#059669" />

                {/* Clipboard */}
                <rect x="70" y="30" width="95" height="135" rx="8" fill="#F8FAFC" stroke="#3B82F6" strokeWidth="2.5" />
                <rect x="95" y="20" width="45" height="18" rx="4" fill="#2563EB" />
                <circle cx="117.5" cy="29" r="3" fill="#FFFFFF" />
                {/* Check items */}
                <rect x="85" y="55" width="12" height="12" rx="3" fill="#D1FAE5" />
                <path d="M87 61 L90 64 L95 58" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="105" y="58" width="45" height="5" rx="2.5" fill="#94A3B8" />

                <rect x="85" y="77" width="12" height="12" rx="3" fill="#D1FAE5" />
                <path d="M87 83 L90 86 L95 80" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="105" y="80" width="40" height="5" rx="2.5" fill="#94A3B8" />

                <rect x="85" y="99" width="12" height="12" rx="3" fill="#D1FAE5" />
                <path d="M87 105 L90 108 L95 102" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="105" y="102" width="48" height="5" rx="2.5" fill="#94A3B8" />

                <rect x="85" y="121" width="12" height="12" rx="3" fill="#D1FAE5" />
                <path d="M87 127 L90 130 L95 124" stroke="#059669" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <rect x="105" y="124" width="35" height="5" rx="2.5" fill="#94A3B8" />

                {/* Graduation Mortarboard */}
                <polygon points="175,70 125,95 175,120 225,95" fill="#1E3A8A" />
                <polygon points="175,70 125,95 175,120 225,95" stroke="#1E293B" strokeWidth="1.5" />
                <path d="M145 105 V130 Q175 145 205 130 V105" fill="#0F172A" />
                <path d="M175 95 L225 105" stroke="#F59E0B" strokeWidth="2.5" strokeLinecap="round" />
                <circle cx="225" cy="110" r="3" fill="#F59E0B" />
              </svg>
            </div>

            {/* Banner Content & Actions */}
            <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-13 h-13 rounded-2xl bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
                  <CalendarCheck className="w-7 h-7" />
                </div>
                <div>
                  <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                    Chuyên cần
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                    Theo dõi tình hình chuyên cần và quản lý đơn xin nghỉ học
                  </p>
                </div>
              </div>

              {/* Action Buttons */}
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer transition-colors"
                >
                  <Plus className="w-4 h-4" />
                  <span>Tạo đơn xin nghỉ</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLeaveListModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Lịch sử đơn nghỉ</span>
                  {leaveRequests.length > 0 && (
                    <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-1.5 py-0.5 rounded-full ml-0.5">
                      {leaveRequests.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={() => setIsDisputeListModalOpen(true)}
                  className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                >
                  <History className="w-4 h-4 text-amber-600" />
                  <span>Lịch sử khiếu nại</span>
                  {attendanceDisputes.length > 0 && (
                    <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-1.5 py-0.5 rounded-full ml-0.5">
                      {attendanceDisputes.length}
                    </span>
                  )}
                </button>

                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                  title="Xuất dữ liệu Excel / CSV"
                >
                  <Download className="w-4 h-4 text-emerald-600" />
                  <span className="hidden sm:inline">Xuất CSV</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrintReport}
                  className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                  title="In phiếu báo cáo chuyên cần"
                >
                  <Printer className="w-4 h-4 text-slate-600" />
                  <span className="hidden sm:inline">In phiếu</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsNotificationModalOpen(true)}
                  className="relative px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                  title="Thông báo & Cảnh báo chuyên cần"
                >
                  <Bell className="w-4 h-4 text-blue-600" />
                  <span className="hidden sm:inline">Thông báo</span>
                  <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                </button>
              </div>
            </div>
          </div>

          {/* 2. Top 5 KPI Cards matching Image 1 */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {/* KPI 1: Tỷ lệ chuyên cần */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Tỷ lệ chuyên cần
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {attendance?.attendanceRate ?? 98.2}%
                  </span>
                  <span className="inline-flex items-center text-[10px] sm:text-xs font-black text-emerald-700 bg-emerald-50 px-1.5 py-0.5 rounded-md border border-emerald-200/60">
                    ▲ +1.2%
                  </span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Calendar className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 2: Có mặt */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Có mặt
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {attendance?.presentCount ?? 45} <span className="text-sm font-medium text-slate-500">buổi</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-blue-500/20">
                <CheckCircle2 className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 3: Vắng có phép */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Vắng có phép
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {attendance?.excusedAbsenceCount ?? 1} <span className="text-sm font-medium text-slate-500">buổi</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-full bg-amber-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-amber-500/20">
                <Clock className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 4: Vắng không phép */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Vắng không phép
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {attendance?.unexcusedAbsenceCount ?? 0} <span className="text-sm font-medium text-slate-500">buổi</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-full bg-rose-500 text-white flex items-center justify-center shrink-0 shadow-sm shadow-rose-500/20">
                <XCircle className="w-5 h-5" />
              </div>
            </div>

            {/* KPI 5: Đi muộn */}
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-2xs flex items-center justify-between col-span-2 sm:col-span-1">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Đi muộn
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {attendance?.lateCount ?? 2} <span className="text-sm font-medium text-slate-500">buổi</span>
                </div>
              </div>
              <div className="w-11 h-11 rounded-full bg-purple-600 text-white flex items-center justify-center shrink-0 shadow-sm shadow-purple-500/20">
                <Clock className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* 2.5 Thanh đo Nguy cơ Chuyên cần (Quy chế THPT: Tối đa 45 buổi vắng/năm) */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-2xs p-4 sm:p-5 space-y-3.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-100">
              <div className="flex items-center gap-2.5">
                <div className={`p-2 rounded-xl border ${safetyStatus.bgClass}`}>
                  {safetyStatus.level === 'danger' ? (
                    <ShieldAlert className="w-5 h-5 text-rose-600" />
                  ) : (
                    <ShieldCheck className={`w-5 h-5 ${safetyStatus.level === 'warning' ? 'text-amber-600' : 'text-emerald-600'}`} />
                  )}
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      Thanh đo Nguy cơ Chuyên cần
                    </h3>
                    <span className={`px-2.5 py-0.5 rounded-full text-xs font-black border ${safetyStatus.badgeClass}`}>
                      {safetyStatus.label}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500">
                    Theo quy chế THPT Bộ GD&amp;ĐT (Thông tư 22): Học sinh nghỉ học quá <strong>45 buổi/năm</strong> không được lên lớp.
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 text-xs sm:self-auto self-start">
                <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100 text-slate-600 font-medium">
                  Đã nghỉ: <strong className="text-slate-900 font-black">{totalAbsences}</strong> / 45 buổi ({absencePercent}%)
                </div>
                <div className="bg-slate-50 px-3 py-1.5 rounded-xl border border-slate-100 text-slate-600 font-medium">
                  Còn lại: <strong className={`${safetyStatus.textClass} font-black`}>{remainingAbsences}</strong> buổi an toàn
                </div>
              </div>
            </div>

            {/* Gauge progress bar with zones */}
            <div className="space-y-1.5">
              <div className="relative w-full h-3.5 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  className={`h-full transition-all duration-700 ease-out rounded-full ${safetyStatus.barClass}`}
                  style={{ width: `${Math.max(3, (totalAbsences / maxAllowedAbsences) * 100)}%` }}
                />
              </div>

              {/* Range labels */}
              <div className="flex flex-wrap justify-between items-center text-[11px] text-slate-500 font-medium pt-1 px-1 gap-2">
                <span className="flex items-center gap-1.5 text-emerald-700 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0" />
                  <span>0 – 15 buổi (Vùng An toàn)</span>
                </span>
                <span className="flex items-center gap-1.5 text-amber-700 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-amber-500 shrink-0" />
                  <span>15 – 30 buổi (Vùng Cảnh báo)</span>
                </span>
                <span className="flex items-center gap-1.5 text-rose-700 font-semibold">
                  <span className="w-2 h-2 rounded-full bg-rose-500 shrink-0" />
                  <span>&gt; 30 buổi (Nguy hiểm / Báo động)</span>
                </span>
                <span className="font-bold text-slate-700">Mốc 45: Ngưỡng lưu ban</span>
              </div>
            </div>

            {/* Advice banner */}
            <div className={`p-3 rounded-xl border flex items-start gap-2.5 text-xs ${safetyStatus.bgClass}`}>
              <Info className={`w-4 h-4 shrink-0 mt-0.5 ${safetyStatus.textClass}`} />
              <span className={`font-medium ${safetyStatus.textClass}`}>
                {safetyStatus.desc}
              </span>
            </div>
          </div>

          {/* 3. Filter Navigation Bar matching Image 1 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            {/* Left 3 tabs */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 sm:pb-0">
              <button
                onClick={() => {
                  setFilterType('month');
                  setCurrentPage(1);
                }}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  filterType === 'month'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Calendar className="w-4 h-4" />
                <span>Theo tháng</span>
              </button>

              <button
                onClick={() => {
                  setFilterType('semester');
                  setCurrentPage(1);
                }}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  filterType === 'semester'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BarChart2 className="w-4 h-4" />
                <span>Theo học kỳ</span>
              </button>

              <button
                onClick={() => {
                  setFilterType('year');
                  setCurrentPage(1);
                }}
                className={`px-4 py-2.5 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer ${
                  filterType === 'year'
                    ? 'bg-blue-600 text-white shadow-sm'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <BookOpen className="w-4 h-4" />
                <span>Theo năm học</span>
              </button>
            </div>

            {/* Right Dynamic Dropdown according to active filter tab */}
            <div className="flex items-center gap-2">
              <div className="relative inline-block">
                {filterType === 'month' && (
                  <select
                    value={selectedMonth}
                    onChange={(e) => {
                      setSelectedMonth(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold py-2.5 pl-9 pr-9 rounded-xl hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer"
                  >
                    <option value="1/2026">Tháng 1/2026</option>
                    <option value="12/2025">Tháng 12/2025</option>
                    <option value="11/2025">Tháng 11/2025</option>
                    <option value="10/2025">Tháng 10/2025</option>
                    <option value="9/2025">Tháng 9/2025</option>
                  </select>
                )}

                {filterType === 'semester' && (
                  <select
                    value={selectedSemester}
                    onChange={(e) => {
                      setSelectedSemester(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold py-2.5 pl-9 pr-9 rounded-xl hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer"
                  >
                    <option value="hk1">Học kỳ I (2025 – 2026)</option>
                    <option value="hk2">Học kỳ II (2025 – 2026)</option>
                  </select>
                )}

                {filterType === 'year' && (
                  <select
                    value={selectedAcademicYear}
                    onChange={(e) => {
                      setSelectedAcademicYear(e.target.value);
                      setCurrentPage(1);
                    }}
                    className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold py-2.5 pl-9 pr-9 rounded-xl hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer"
                  >
                    <option value="2025 – 2026">Năm học 2025 – 2026 (Lớp 11)</option>
                    <option value="2024 – 2025">Năm học 2024 – 2025 (Lớp 10)</option>
                    <option value="2023 – 2024">Năm học 2023 – 2024 (Lớp 9)</option>
                  </select>
                )}
                <Calendar className="w-4 h-4 text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-4 h-4 text-slate-500 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 4. Main 2-Column Content Layout matching Image 1 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* LEFT COLUMN: Tổng quan (5 Cols) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
                  <BarChart2 className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-base">
                    {overviewTitle}
                  </h3>
                </div>

                {/* Donut Chart & Breakdown */}
                <div className="flex flex-col sm:flex-row items-center justify-around gap-6 pt-6">
                  {/* Circular Donut Ring */}
                  <div className="relative w-36 h-36 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      {/* Background circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="#F1F5F9"
                        strokeWidth="10"
                      />
                      {/* Có mặt segment */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="none"
                        stroke="#10B981"
                        strokeWidth="10"
                        strokeDasharray="251.2"
                        strokeDashoffset={251.2 - (251.2 * (attendance?.attendanceRate ?? 98.2)) / 100}
                        strokeLinecap="round"
                        className="transition-all duration-700 ease-out"
                      />
                    </svg>

                    {/* Inside donut text */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-2xl font-black text-slate-900 tracking-tight">
                        {attendance?.attendanceRate ?? 98.2}%
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500">
                        Có mặt
                      </span>
                    </div>
                  </div>

                  {/* Legend list */}
                  <div className="space-y-3 w-full sm:w-auto text-xs sm:text-sm">
                    <div className="flex items-center justify-between sm:justify-start gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                        <span className="text-slate-700 font-medium">Có mặt</span>
                      </div>
                      <span className="font-bold text-slate-900">{attendance?.presentCount ?? 45} buổi</span>
                    </div>

                    <div className="flex items-center justify-between sm:justify-start gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
                        <span className="text-slate-700 font-medium">Đi muộn</span>
                      </div>
                      <span className="font-bold text-slate-900">{attendance?.lateCount ?? 2} buổi</span>
                    </div>

                    <div className="flex items-center justify-between sm:justify-start gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-400" />
                        <span className="text-slate-700 font-medium">Có phép</span>
                      </div>
                      <span className="font-bold text-slate-900">{attendance?.excusedAbsenceCount ?? 1} buổi</span>
                    </div>

                    <div className="flex items-center justify-between sm:justify-start gap-4">
                      <div className="flex items-center gap-2">
                        <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                        <span className="text-slate-700 font-medium">Không phép</span>
                      </div>
                      <span className="font-bold text-slate-900">{attendance?.unexcusedAbsenceCount ?? 0} buổi</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Encouragement Box */}
              <div className="bg-amber-50/70 border border-amber-200/60 rounded-2xl p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                  <Trophy className="w-5 h-5 text-amber-600" />
                </div>
                <div>
                  <div className="font-bold text-xs sm:text-sm text-amber-950">
                    Bạn có tỷ lệ chuyên cần rất tốt!
                  </div>
                  <div className="text-xs text-amber-800 font-medium mt-0.5">
                    Tiếp tục duy trì nhé!
                  </div>
                </div>
              </div>
            </div>

            {/* RIGHT COLUMN: Chi tiết chuyên cần Table (7 Cols) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 border-b border-slate-100 mb-3 gap-2">
                  <div className="flex items-center gap-2">
                    <CalendarCheck className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-base">
                      Chi tiết chuyên cần
                    </h3>
                  </div>
                  <span className="text-xs text-slate-500 font-medium">
                    Tổng cộng: {filteredDailyDetails.length} / {dailyDetails.length} bản ghi
                  </span>
                </div>

                {/* Quick Status Filter Tabs */}
                <div className="flex flex-wrap items-center gap-1.5 pb-3.5 mb-2 border-b border-slate-100">
                  {[
                    { id: 'all', label: 'Tất cả', count: statusCounts.all, activeCls: 'bg-slate-900 text-white', inactiveCls: 'bg-slate-100 text-slate-700 hover:bg-slate-200' },
                    { id: 'present', label: 'Có mặt', count: statusCounts.present, activeCls: 'bg-emerald-600 text-white', inactiveCls: 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200/60' },
                    { id: 'late', label: 'Đi muộn', count: statusCounts.late, activeCls: 'bg-amber-600 text-white', inactiveCls: 'bg-amber-50 text-amber-700 hover:bg-amber-100 border border-amber-200/60' },
                    { id: 'excused', label: 'Có phép', count: statusCounts.excused, activeCls: 'bg-blue-600 text-white', inactiveCls: 'bg-blue-50 text-blue-700 hover:bg-blue-100 border border-blue-200/60' },
                    { id: 'unexcused', label: 'Không phép', count: statusCounts.unexcused, activeCls: 'bg-rose-600 text-white', inactiveCls: 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-200/60' },
                  ].map(tab => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => {
                        setDailyStatusFilter(tab.id as any);
                        setCurrentPage(1);
                      }}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                        dailyStatusFilter === tab.id ? `${tab.activeCls} shadow-xs` : tab.inactiveCls
                      }`}
                    >
                      <span>{tab.label}</span>
                      <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-black ${
                        dailyStatusFilter === tab.id ? 'bg-white/25 text-white' : 'bg-black/5 text-inherit'
                      }`}>
                        {tab.count}
                      </span>
                    </button>
                  ))}
                </div>

                <div className="overflow-x-auto -mx-1 sm:mx-0">
                  <table className="w-full min-w-[560px] text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-600 text-xs uppercase font-bold tracking-wider">
                        <th className="py-3 px-3">Ngày học</th>
                        <th className="py-3 px-3">Thứ</th>
                        <th className="py-3 px-3">Tiết học</th>
                        <th className="py-3 px-3">Môn học</th>
                        <th className="py-3 px-3 text-center">Trạng thái</th>
                        <th className="py-3 px-3 text-center">Ghi chú &amp; Thao tác</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs sm:text-sm">
                      {paginatedDaily.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="py-8 text-center text-slate-500">
                            <CalendarX className="w-7 h-7 mx-auto text-slate-300 mb-2" />
                            <p className="font-semibold text-xs text-slate-600">Không có bản ghi nào phù hợp với bộ lọc</p>
                            <button
                              type="button"
                              onClick={() => setDailyStatusFilter('all')}
                              className="mt-2 text-xs font-bold text-blue-600 hover:text-blue-700 underline cursor-pointer"
                            >
                              Hiển thị tất cả ({dailyDetails.length} bản ghi)
                            </button>
                          </td>
                        </tr>
                      ) : (
                        paginatedDaily.map((row, idx) => {
                          const rowKey = `${row.dateFormatted}-${row.periodRange}`;
                          const existingDispute = attendanceDisputes.find(
                            d => `${d.attendanceDate}-${d.periodRange}` === rowKey || (d.attendanceDate === row.dateFormatted && (!d.periodRange || d.periodRange === row.periodRange))
                          );
                          const isDisputed = Boolean(existingDispute) || disputedRecordKeys.includes(rowKey);

                          return (
                            <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                              <td className="py-3 px-3 font-semibold text-slate-900 whitespace-nowrap">
                                {row.dateFormatted}
                              </td>
                              <td className="py-3 px-3 text-slate-600 font-medium whitespace-nowrap">
                                {row.dayOfWeek}
                              </td>
                              <td className="py-3 px-3 text-slate-600 font-mono text-xs whitespace-nowrap">
                                {row.periodRange}
                              </td>
                              <td className="py-3 px-3 font-medium text-slate-800 max-w-[190px] truncate">
                                {row.subjectList}
                              </td>
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                {row.status === 'present' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 font-bold text-xs border border-emerald-200">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                    <span>Có mặt</span>
                                  </span>
                                )}
                                {row.status === 'late' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-700 font-bold text-xs border border-amber-200">
                                    <Clock className="w-3.5 h-3.5 text-amber-600" />
                                    <span>Đi muộn</span>
                                  </span>
                                )}
                                {row.status === 'excused' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-blue-50 text-blue-700 font-bold text-xs border border-blue-200">
                                    <CheckCircle2 className="w-3.5 h-3.5 text-blue-600" />
                                    <span>Có phép</span>
                                  </span>
                                )}
                                {row.status === 'unexcused' && (
                                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-700 font-bold text-xs border border-rose-200">
                                    <XCircle className="w-3.5 h-3.5 text-rose-600" />
                                    <span>Không phép</span>
                                  </span>
                                )}
                              </td>
                              <td className="py-3 px-3 text-center whitespace-nowrap">
                                <div className="flex items-center justify-center gap-2">
                                  {row.note && (
                                    <span className="text-slate-600 text-xs italic">
                                      {row.note}
                                    </span>
                                  )}

                                  {isDisputed ? (
                                    <button
                                      type="button"
                                      onClick={() => setIsDisputeListModalOpen(true)}
                                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[10px] font-bold cursor-pointer transition-colors ${
                                        existingDispute?.status === 'approved'
                                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200 hover:bg-emerald-100'
                                          : existingDispute?.status === 'rejected'
                                          ? 'bg-rose-50 text-rose-800 border border-rose-200 hover:bg-rose-100'
                                          : 'bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100'
                                      }`}
                                      title="Bấm để xem lịch sử khiếu nại"
                                    >
                                      <Clock className="w-3 h-3" />
                                      <span>
                                        {existingDispute?.status === 'approved'
                                          ? 'Đã duyệt sửa'
                                          : existingDispute?.status === 'rejected'
                                          ? 'Từ chối'
                                          : 'Đang khiếu nại'}
                                      </span>
                                    </button>
                                  ) : (
                                    row.status !== 'present' && (
                                      <button
                                        type="button"
                                        onClick={() => handleOpenDispute(row)}
                                        className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-bold text-rose-600 hover:text-rose-700 bg-rose-50 hover:bg-rose-100 border border-rose-200/70 transition-colors cursor-pointer"
                                        title="Báo sai điểm danh hoặc gửi khiếu nại"
                                      >
                                        <Flag className="w-3 h-3 text-rose-500" />
                                        <span>Khiếu nại</span>
                                      </button>
                                    )
                                  )}

                                  {!row.note && row.status === 'present' && !isDisputed && (
                                    <span className="text-slate-400 text-xs">-</span>
                                  )}
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Pagination controls matching Image 1 */}
              <div className="flex items-center justify-end gap-1.5 pt-4 border-t border-slate-100 mt-4">
                <button
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(page => (
                  <button
                    key={page}
                    onClick={() => setCurrentPage(page)}
                    className={`w-8 h-8 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                      currentPage === page
                        ? 'bg-blue-600 text-white'
                        : 'border border-slate-200 text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          {/* 5. Footer Information Bar matching Image 1 */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs text-slate-500 px-1">
            <div className="flex items-center gap-2">
              <Info className="w-4 h-4 text-blue-500" />
              <span>Dữ liệu chuyên cần được cập nhật từ giáo viên và nhà trường.</span>
            </div>

            <div className="flex items-center gap-2">
              <button
                onClick={handleRefresh}
                className="flex items-center gap-1.5 hover:text-blue-600 cursor-pointer font-medium"
              >
                <RotateCw className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
                <span>Cập nhật lần cuối: {attendance?.lastUpdated || '09/01/2026 14:30'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* ============================== TASK 2 VIEW ============================== */}
      {/* ========================================================================= */}
      {activeTask === 'task2' && (
        <div className="space-y-6">
          {/* 1. Header Banner matching Image 2 */}
          <div className="bg-gradient-to-r from-blue-50/80 via-sky-50 to-blue-100/60 rounded-3xl border border-blue-100 shadow-2xs p-6 sm:p-7 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-12 h-12 rounded-full bg-blue-600 text-white flex items-center justify-center shrink-0 shadow-md shadow-blue-500/20">
                <CheckCircle2 className="w-6 h-6" />
              </div>
              <div>
                <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight leading-tight">
                  Chuyên cần
                </h1>
                <p className="text-xs sm:text-sm text-slate-600 font-medium mt-1">
                  Thống kê xu hướng chuyên cần và theo dõi tiến độ tuần
                </p>
              </div>
            </div>

            {/* Right Controls: Action buttons & Academic Year Dropdown */}
            <div className="flex flex-wrap items-center gap-2.5 self-start md:self-auto">
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-sm shadow-blue-500/20 cursor-pointer transition-colors"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo đơn nghỉ</span>
              </button>

              <button
                type="button"
                onClick={() => setIsLeaveListModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              >
                <FileText className="w-4 h-4 text-blue-600" />
                <span>Đơn nghỉ</span>
                {leaveRequests.length > 0 && (
                  <span className="bg-blue-100 text-blue-800 text-[10px] font-black px-1.5 py-0.5 rounded-full ml-0.5">
                    {leaveRequests.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setIsDisputeListModalOpen(true)}
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
              >
                <History className="w-4 h-4 text-amber-600" />
                <span>Khiếu nại</span>
                {attendanceDisputes.length > 0 && (
                  <span className="bg-amber-100 text-amber-800 text-[10px] font-black px-1.5 py-0.5 rounded-full ml-0.5">
                    {attendanceDisputes.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={handleExportCsv}
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                title="Xuất dữ liệu Excel / CSV"
              >
                <Download className="w-4 h-4 text-emerald-600" />
              </button>

              <button
                type="button"
                onClick={handlePrintReport}
                className="px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                title="In phiếu báo cáo chuyên cần"
              >
                <Printer className="w-4 h-4 text-slate-600" />
              </button>

              <button
                type="button"
                onClick={() => setIsNotificationModalOpen(true)}
                className="relative px-3 py-2 rounded-xl bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs sm:text-sm font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
                title="Thông báo & Cảnh báo chuyên cần"
              >
                <Bell className="w-4 h-4 text-blue-600" />
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse absolute top-1.5 right-1.5" />
              </button>

              <div className="relative inline-block">
                <select
                  value={selectedAcademicYear}
                  onChange={(e) => setSelectedAcademicYear(e.target.value)}
                  className="appearance-none bg-white border border-slate-200 text-slate-800 text-xs sm:text-sm font-bold py-2 pl-8 pr-8 rounded-xl hover:border-slate-300 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer"
                >
                  <option value="2025 – 2026">Năm học: 2025 – 2026</option>
                  <option value="2024 – 2025">Năm học: 2024 – 2025</option>
                  <option value="2023 – 2024">Năm học: 2023 – 2024</option>
                </select>
                <Calendar className="w-3.5 h-3.5 text-slate-500 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              </div>
            </div>
          </div>

          {/* 2. Top 4 KPI Cards matching Image 2 */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Tổng số buổi */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Tổng số buổi
                </div>
                <div className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {attendance?.semesterSummary?.totalSessions ?? 72} <span className="text-sm font-medium text-slate-500">buổi</span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
                <Calendar className="w-6 h-6" />
              </div>
            </div>

            {/* Card 2: Có mặt */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Có mặt
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {attendance?.semesterSummary?.presentCount ?? 69} <span className="text-sm font-medium text-slate-500">buổi</span>
                  </span>
                  <span className="text-xs font-black text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                    {attendance?.semesterSummary?.presentRate ?? 95.8}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <CheckCircle2 className="w-6 h-6" />
              </div>
            </div>

            {/* Card 3: Đi muộn */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Đi muộn
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {attendance?.semesterSummary?.lateCount ?? 2} <span className="text-sm font-medium text-slate-500">buổi</span>
                  </span>
                  <span className="text-xs font-black text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200">
                    {attendance?.semesterSummary?.lateRate ?? 2.8}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Clock className="w-6 h-6" />
              </div>
            </div>

            {/* Card 4: Vắng mặt */}
            <div className="bg-white rounded-2xl p-5 border border-slate-100 shadow-2xs flex items-center justify-between">
              <div>
                <div className="text-xs text-slate-500 font-semibold mb-1">
                  Vắng mặt
                </div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                    {attendance?.semesterSummary?.absentCount ?? 1} <span className="text-sm font-medium text-slate-500">buổi</span>
                  </span>
                  <span className="text-xs font-black text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md border border-rose-200">
                    {attendance?.semesterSummary?.absentRate ?? 1.4}%
                  </span>
                </div>
              </div>
              <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
                <XCircle className="w-6 h-6" />
              </div>
            </div>
          </div>

          {/* 3. Main 2-Column Section matching Image 2 */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
            {/* LEFT COLUMN: Thống kê chuyên cần & Line Chart (7 Cols) */}
            <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
                  <BarChart2 className="w-5 h-5 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-base">
                    Thống kê chuyên cần
                  </h3>
                </div>

                {/* Sub-tabs & Legend */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
                  <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl">
                    <button
                      onClick={() => setFilterType('month')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        filterType === 'month' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Theo tháng
                    </button>
                    <button
                      onClick={() => setFilterType('semester')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        filterType === 'semester' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Theo học kỳ
                    </button>
                    <button
                      onClick={() => setFilterType('year')}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                        filterType === 'year' ? 'bg-blue-600 text-white shadow-xs' : 'text-slate-600'
                      }`}
                    >
                      Theo năm học
                    </button>
                  </div>

                  <div className="flex items-center gap-4 text-xs font-medium text-slate-600">
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-600" />
                      <span>Có mặt</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                      <span>Đi muộn</span>
                    </div>
                    <div className="flex items-center gap-1.5">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                      <span>Vắng mặt</span>
                    </div>
                  </div>
                </div>

                {/* SVG Line Chart */}
                {(() => {
                  const trendData = monthlyTrends.length > 0 ? monthlyTrends : [
                    { monthName: 'Tháng 8', presentRate: 94, lateRate: 3.5, absentRate: 2.5 },
                    { monthName: 'Tháng 9', presentRate: 96, lateRate: 2.5, absentRate: 1.5 },
                    { monthName: 'Tháng 10', presentRate: 95, lateRate: 3.0, absentRate: 2.0 },
                    { monthName: 'Tháng 11', presentRate: 97, lateRate: 1.8, absentRate: 1.2 },
                    { monthName: 'Tháng 12', presentRate: 96, lateRate: 2.2, absentRate: 1.8 }
                  ];

                  const xStep = trendData.length > 1 ? 410 / (trendData.length - 1) : 410;
                  const points = trendData.map((d, i) => ({
                    x: 60 + i * xStep,
                    yPresent: 190 - (d.presentRate / 100) * 160,
                    yLate: 190 - (d.lateRate / 100) * 160,
                    yAbsent: 190 - (d.absentRate / 100) * 160,
                    presentLabel: `${Math.round(d.presentRate)}%`,
                    month: d.monthName
                  }));

                  const presentPolyline = points.map(p => `${p.x},${p.yPresent}`).join(' ');
                  const presentArea = `60,190 ${presentPolyline} ${points[points.length - 1].x},190`;
                  const latePolyline = points.map(p => `${p.x},${p.yLate}`).join(' ');
                  const absentPolyline = points.map(p => `${p.x},${p.yAbsent}`).join(' ');

                  return (
                    <div className="h-64 w-full relative pt-4 pb-2">
                      <svg className="w-full h-full" viewBox="0 0 500 220">
                        {/* Horizontal grid lines */}
                        {[0, 20, 40, 60, 80, 100].map((val) => {
                          const y = 190 - (val / 100) * 160;
                          return (
                            <g key={val}>
                              <line x1="35" y1={y} x2="480" y2={y} stroke="#F1F5F9" strokeWidth="1" strokeDasharray="3 3" />
                              <text x="25" y={y + 4} textAnchor="end" className="text-[10px] fill-slate-400 font-mono">
                                {val}
                              </text>
                            </g>
                          );
                        })}

                        {/* Gradient area under Present line */}
                        <defs>
                          <linearGradient id="presentGrad" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#3B82F6" stopOpacity="0.15" />
                            <stop offset="100%" stopColor="#3B82F6" stopOpacity="0.0" />
                          </linearGradient>
                        </defs>

                        {/* Area fill */}
                        <polygon points={presentArea} fill="url(#presentGrad)" />

                        {/* Present Blue Line */}
                        <polyline fill="none" stroke="#2563EB" strokeWidth="2.5" points={presentPolyline} />

                        {/* Points & Labels for Present line */}
                        {points.map((pt, i) => (
                          <g key={i}>
                            <circle cx={pt.x} cy={pt.yPresent} r="4" fill="#2563EB" stroke="#FFFFFF" strokeWidth="2" />
                            <text
                              x={pt.x}
                              y={pt.yPresent - 8}
                              textAnchor="middle"
                              className="text-[11px] font-bold fill-slate-800 font-sans"
                            >
                              {pt.presentLabel}
                            </text>
                          </g>
                        ))}

                        {/* Late Amber Line */}
                        <polyline fill="none" stroke="#F59E0B" strokeWidth="2" points={latePolyline} />
                        {points.map((pt, i) => (
                          <circle key={`late-${i}`} cx={pt.x} cy={pt.yLate} r="3" fill="#F59E0B" />
                        ))}

                        {/* Absent Red Line */}
                        <polyline fill="none" stroke="#EF4444" strokeWidth="2" points={absentPolyline} />
                        {points.map((pt, i) => (
                          <circle key={`abs-${i}`} cx={pt.x} cy={pt.yAbsent} r="3" fill="#EF4444" />
                        ))}

                        {/* Month X Labels */}
                        {points.map((lbl, i) => (
                          <text
                            key={`lbl-${i}`}
                            x={lbl.x}
                            y="212"
                            textAnchor="middle"
                            className="text-[11px] font-semibold fill-slate-500"
                          >
                            {lbl.month}
                          </text>
                        ))}
                      </svg>
                    </div>
                  );
                })()}
              </div>

              <div className="pt-2 text-[11px] text-slate-400 font-medium">
                Biểu đồ tỷ lệ chuyên cần theo từng tháng trong năm học.
              </div>
            </div>

            {/* RIGHT COLUMN: Chi tiết chuyên cần tháng 10/2025 Table (5 Cols) */}
            <div className="lg:col-span-5 bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
                  <div className="flex items-center gap-2">
                    <Calendar className="w-5 h-5 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-base">
                      Chi tiết chuyên cần tháng 10/2025
                    </h3>
                  </div>

                  <button
                    onClick={() => setActiveTask('task1')}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-1 cursor-pointer"
                  >
                    <span>Xem chi tiết</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="overflow-x-auto -mx-1 sm:mx-0">
                  <table className="w-full min-w-[500px] text-center border-collapse text-xs sm:text-sm">
                    <thead>
                      <tr className="border-b border-slate-200 text-slate-700 font-bold">
                        <th className="py-3 px-2 text-left">Tuần</th>
                        <th className="py-3 px-2">Tổng buổi</th>
                        <th className="py-3 px-2">Có mặt</th>
                        <th className="py-3 px-2">Đi muộn</th>
                        <th className="py-3 px-2">Vắng mặt</th>
                        <th className="py-3 px-2">Tỷ lệ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {weeklyBreakdowns.map((wk, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                          <td className="py-3.5 px-2 text-left font-bold text-slate-900">
                            {wk.weekName}
                          </td>
                          <td className="py-3.5 px-2 font-medium text-slate-700">
                            {wk.totalSessions}
                          </td>
                          <td className="py-3.5 px-2 font-bold text-blue-600">
                            {wk.presentCount}
                          </td>
                          <td className="py-3.5 px-2 font-semibold text-amber-600">
                            {wk.lateCount}
                          </td>
                          <td className="py-3.5 px-2 font-semibold text-rose-600">
                            {wk.absentCount}
                          </td>
                          <td className="py-3.5 px-2 font-black text-slate-900">
                            {wk.rate}%
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-slate-100 text-xs text-slate-500 font-medium flex items-center justify-between">
                <span>Tổng cộng tháng: 20 buổi</span>
                <span className="font-bold text-emerald-600">Tỷ lệ tháng: 95.0%</span>
              </div>
            </div>
          </div>

          {/* 4. Bottom 2 Cards matching Image 2 */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Card Left: Ghi chú */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-blue-600">
                <Megaphone className="w-5 h-5" />
                <h3 className="font-bold text-slate-900 text-base">
                  Ghi chú
                </h3>
              </div>

              <div className="bg-blue-50/60 border border-blue-100 rounded-xl p-3.5 flex items-start gap-3">
                <Info className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                <div className="text-xs sm:text-sm text-slate-700 font-medium leading-relaxed">
                  Chuyên cần được tính dựa trên dữ liệu điểm danh từ giáo viên. Nếu có thắc mắc, vui lòng liên hệ giáo viên chủ nhiệm.
                </div>
              </div>
            </div>

            {/* Card Right: Quy định */}
            <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-sm space-y-3">
              <div className="flex items-center gap-2 pb-2 border-b border-slate-100 text-blue-600">
                <Lightbulb className="w-5 h-5" />
                <h3 className="font-bold text-slate-900 text-base">
                  Quy định
                </h3>
              </div>

              <div className="space-y-2 text-xs sm:text-sm text-slate-700">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Đi muộn:</strong> Có mặt nhưng đến sau giờ bắt đầu tiết học
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Vắng có phép:</strong> Có lý do được nhà trường chấp thuận
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <strong className="text-slate-900">Vắng không phép:</strong> Không có lý do hợp lệ
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* =========================================================================
          PRINTABLE ATTENDANCE REPORT (Visible only on window.print())
         ========================================================================= */}
      <div className="hidden print:block p-8 font-sans text-slate-900 bg-white">
        {/* School Header */}
        <div className="flex justify-between items-start border-b-2 border-slate-900 pb-4 mb-6">
          <div className="text-left">
            <h4 className="text-xs uppercase font-semibold tracking-wider text-slate-600">SỞ GIÁO DỤC VÀ ĐÀO TẠO TP. HỒ CHÍ MINH</h4>
            <h2 className="text-base font-black uppercase text-slate-900">TRƯỜNG THPT SOMS</h2>
            <p className="text-xs text-slate-500">Số 123 Đường Sáng Tạo, Quận 1, TP. Hồ Chí Minh</p>
          </div>
          <div className="text-right">
            <h4 className="text-xs uppercase font-semibold text-slate-600">CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM</h4>
            <p className="text-xs font-bold text-slate-800 italic">Độc lập – Tự do – Hạnh phúc</p>
            <p className="text-[11px] text-slate-500 mt-1">Ngày in: {new Date().toLocaleDateString('vi-VN')}</p>
          </div>
        </div>

        {/* Report Title */}
        <div className="text-center my-6">
          <h1 className="text-xl font-black uppercase tracking-tight text-slate-900">
            PHIẾU BÁO CÁO KẾT QUẢ CHUYÊN CẦN HỌC SINH
          </h1>
          <p className="text-xs text-slate-600 mt-1 italic">
            Áp dụng theo Quy chế đánh giá học sinh THPT – Thông tư 22/2021/TT-BGDĐT
          </p>
        </div>

        {/* Student Info Box */}
        <div className="grid grid-cols-2 gap-4 p-4 border border-slate-300 rounded-lg text-xs mb-6">
          <div className="space-y-1">
            <p><span className="font-bold text-slate-700">Họ và tên học sinh:</span> <span className="font-black text-slate-900 uppercase">Nguyễn Minh Anh</span></p>
            <p><span className="font-bold text-slate-700">Mã học sinh:</span> <span className="font-mono font-bold">HS230145</span></p>
            <p><span className="font-bold text-slate-700">Lớp:</span> 11A1 (Năm học 2025 – 2026)</p>
          </div>
          <div className="space-y-1">
            <p><span className="font-bold text-slate-700">Kỳ học:</span> {filterType === 'month' ? `Tháng ${selectedMonth}` : filterType === 'semester' ? (selectedSemester === 'hk2' ? 'Học kỳ II' : 'Học kỳ I') : selectedAcademicYear}</p>
            <p><span className="font-bold text-slate-700">Giáo viên chủ nhiệm:</span> GVCN Lớp 11A1</p>
            <p><span className="font-bold text-slate-700">Đánh giá an toàn:</span> <span className="font-bold text-emerald-800">{safetyStatus.label}</span></p>
          </div>
        </div>

        {/* Attendance Summary Table */}
        <div className="mb-6">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">1. Tổng hợp chuyên cần:</h3>
          <table className="w-full text-xs text-center border-collapse border border-slate-400">
            <thead className="bg-slate-100 font-bold">
              <tr>
                <th className="border border-slate-400 p-2">Tổng số buổi</th>
                <th className="border border-slate-400 p-2">Có mặt</th>
                <th className="border border-slate-400 p-2">Đi muộn</th>
                <th className="border border-slate-400 p-2">Vắng có phép</th>
                <th className="border border-slate-400 p-2">Vắng không phép</th>
                <th className="border border-slate-400 p-2">Tỷ lệ chuyên cần</th>
                <th className="border border-slate-400 p-2">Hạn mức quy chế (Tối đa 45)</th>
              </tr>
            </thead>
            <tbody>
              <tr className="font-semibold">
                <td className="border border-slate-400 p-2">{(attendance?.presentCount ?? 45) + totalAbsences}</td>
                <td className="border border-slate-400 p-2 text-emerald-800">{attendance?.presentCount ?? 45} buổi</td>
                <td className="border border-slate-400 p-2 text-amber-800">{attendance?.lateCount ?? 2} buổi</td>
                <td className="border border-slate-400 p-2 text-blue-800">{attendance?.excusedAbsenceCount ?? 1} buổi</td>
                <td className="border border-slate-400 p-2 text-rose-800">{attendance?.unexcusedAbsenceCount ?? 0} buổi</td>
                <td className="border border-slate-400 p-2 font-black">{attendance?.attendanceRate ?? 98.2}%</td>
                <td className="border border-slate-400 p-2">Còn {remainingAbsences} buổi an toàn</td>
              </tr>
            </tbody>
          </table>
        </div>

        {/* Detailed Records Table */}
        <div className="mb-8">
          <h3 className="text-xs font-bold uppercase tracking-wider text-slate-800 mb-2">2. Nhật ký chi tiết ({dailyDetails.length} buổi):</h3>
          <table className="w-full text-xs border-collapse border border-slate-400 text-left">
            <thead className="bg-slate-100 font-bold text-center">
              <tr>
                <th className="border border-slate-400 p-2 w-10">STT</th>
                <th className="border border-slate-400 p-2">Ngày học</th>
                <th className="border border-slate-400 p-2">Thứ</th>
                <th className="border border-slate-400 p-2">Tiết học</th>
                <th className="border border-slate-400 p-2">Môn học</th>
                <th className="border border-slate-400 p-2 text-center">Trạng thái</th>
                <th className="border border-slate-400 p-2">Ghi chú</th>
              </tr>
            </thead>
            <tbody>
              {dailyDetails.map((row, idx) => (
                <tr key={idx} className="border-b border-slate-300">
                  <td className="border border-slate-400 p-1.5 text-center">{idx + 1}</td>
                  <td className="border border-slate-400 p-1.5 font-semibold">{row.dateFormatted}</td>
                  <td className="border border-slate-400 p-1.5">{row.dayOfWeek}</td>
                  <td className="border border-slate-400 p-1.5 font-mono">{row.periodRange}</td>
                  <td className="border border-slate-400 p-1.5">{row.subjectList}</td>
                  <td className="border border-slate-400 p-1.5 text-center font-bold">
                    {row.status === 'present' ? 'Có mặt' : row.status === 'late' ? 'Đi muộn' : row.status === 'excused' ? 'Có phép' : 'Không phép'}
                  </td>
                  <td className="border border-slate-400 p-1.5 italic text-slate-600">{row.note || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Signatures */}
        <div className="grid grid-cols-3 gap-6 text-center text-xs mt-12 pt-6">
          <div>
            <p className="font-bold uppercase text-slate-800">HỌC SINH</p>
            <p className="italic text-slate-500 text-[11px]">(Ký và ghi rõ họ tên)</p>
            <div className="h-20" />
            <p className="font-bold text-slate-900">Nguyễn Minh Anh</p>
          </div>
          <div>
            <p className="font-bold uppercase text-slate-800">PHỤ HUYNH HỌC SINH</p>
            <p className="italic text-slate-500 text-[11px]">(Ký và ghi rõ họ tên)</p>
            <div className="h-20" />
            <p className="font-bold text-slate-900">Nguyễn Văn Bình</p>
          </div>
          <div>
            <p className="font-bold uppercase text-slate-800">GIÁO VIÊN CHỦ NHIỆM</p>
            <p className="italic text-slate-500 text-[11px]">(Ký và xác nhận)</p>
            <div className="h-20" />
            <p className="font-bold text-slate-900">GVCN Lớp 11A1</p>
          </div>
        </div>
      </div>

      {/* =========================================================================
          MODAL 1: TẠO ĐƠN XIN NGHỈ PHÉP
         ========================================================================= */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/80 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <CalendarX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Tạo đơn xin nghỉ phép
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gửi yêu cầu xin nghỉ buổi học hoặc tiết học đến GVCN Lớp 11A1
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLeaveRequest} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              {leaveSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{leaveSuccessMsg}</span>
                </div>
              )}

              {/* Date & Session Type */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Ngày xin nghỉ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="date"
                    value={leaveDate}
                    onChange={(e) => setLeaveDate(e.target.value)}
                    className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800 font-medium"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Phạm vi nghỉ <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={leaveSessionType}
                    onChange={(e) => setLeaveSessionType(e.target.value as any)}
                    className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800 font-medium"
                  >
                    <option value="full_day">Cả ngày học</option>
                    <option value="morning">Buổi sáng (Tiết 1 – 5)</option>
                    <option value="afternoon">Buổi chiều (Tiết 6 – 10)</option>
                    <option value="custom">Tiết học cụ thể</option>
                  </select>
                </div>
              </div>

              {leaveSessionType === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Tiết học xin nghỉ <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    value={leavePeriodRange}
                    onChange={(e) => setLeavePeriodRange(e.target.value)}
                    placeholder="Ví dụ: Tiết 2 – Tiết 3 (Toán, Hóa)"
                    className="w-full text-xs rounded-xl border border-slate-200 p-2.5 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800"
                    required
                  />
                </div>
              )}

              {/* Reason Category Selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Phân loại lý do nghỉ <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'medical', label: 'Lý do sức khỏe / Ốm đau' },
                    { id: 'family', label: 'Việc riêng gia đình' },
                    { id: 'official', label: 'Thi cử / Công vụ / Đoàn' },
                    { id: 'other', label: 'Lý do khác' },
                  ].map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setLeaveCategory(cat.id as any)}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                        leaveCategory === cat.id
                          ? 'border-blue-500 bg-blue-50 text-blue-800 shadow-2xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Reason */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Lý do chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Mô tả cụ thể lý do xin nghỉ để Giáo viên chủ nhiệm xem xét..."
                  rows={3}
                  className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800 placeholder-slate-400"
                  required
                />
              </div>

              {/* Parent Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Số điện thoại phụ huynh xác nhận <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={leaveParentPhone}
                    onChange={(e) => setLeaveParentPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full text-xs rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Giáo viên chủ nhiệm sẽ kiểm tra danh bạ phụ huynh trước khi duyệt đơn có phép.
                </p>
              </div>

              {/* Additional Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ghi chú thêm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={leaveNote}
                  onChange={(e) => setLeaveNote(e.target.value)}
                  placeholder="Ví dụ: Đã nhờ bạn chép bài và xin phép trước qua Zalo..."
                  className="w-full text-xs rounded-xl border border-slate-200 py-2 px-3 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800"
                />
              </div>

              {/* Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLeave}
                  className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingLeave ? 'Đang gửi...' : 'Gửi đơn xin nghỉ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 2: LỊCH SỬ ĐƠN XIN NGHỈ HỌC ĐÃ GỬI
         ========================================================================= */}
      {isLeaveListModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/70 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center font-bold">
                  <FileText className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Lịch sử đơn xin nghỉ phép
                  </h3>
                  <p className="text-xs text-slate-500">
                    Theo dõi trạng thái xét duyệt từ Giáo viên chủ nhiệm Lớp 11A1
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLeaveListModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {isFetchingLeaves ? (
                <div className="text-center py-8 text-slate-500 space-y-2">
                  <RotateCw className="w-6 h-6 animate-spin text-blue-600 mx-auto" />
                  <p className="text-xs font-medium">Đang tải lịch sử đơn xin nghỉ...</p>
                </div>
              ) : leaveRequests.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/70 rounded-2xl border border-slate-100 text-slate-500 space-y-2">
                  <CalendarX className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Chưa có đơn xin nghỉ phép nào</p>
                  <p className="text-[11px] text-slate-400">
                    Bạn có thể bấm "Tạo đơn xin nghỉ" để nộp đơn xin phép mới khi có việc bận hoặc ốm đau.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setIsLeaveListModalOpen(false);
                      setIsLeaveModalOpen(true);
                    }}
                    className="mt-2 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Tạo đơn xin nghỉ ngay</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map(req => (
                    <div
                      key={req.id}
                      className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2 text-left hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black text-slate-900">{req.subjectName || 'Nghỉ học'}</h4>
                            <span className="text-[11px] text-slate-500 font-medium">
                              • Ngày: {req.date} {req.periodRange && `(${req.periodRange})`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                            {req.reason}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : req.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {req.statusTextVi || (req.status === 'approved' ? 'Đã duyệt (Có phép)' : req.status === 'rejected' ? 'Từ chối duyệt' : 'Chờ GVCN duyệt')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 gap-2">
                        <span>SĐT Phụ huynh: <strong>{req.parentPhone || '0912 345 678'}</strong></span>
                        <span>Ngày gửi: {req.createdAt ? new Date(req.createdAt).toLocaleDateString('vi-VN') : 'Gần đây'}</span>
                      </div>

                      {req.status === 'pending' && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60">
                          <span className="text-[11px] text-amber-800 font-bold flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Thao tác xét duyệt nhanh (Dành cho GVCN):</span>
                          </span>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <button
                              type="button"
                              disabled={processingLeaveId === req.id}
                              onClick={() => handleUpdateLeaveStatus(req.id, true)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                            >
                              {processingLeaveId === req.id ? (
                                <RotateCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Duyệt đơn (Có phép)</span>
                            </button>
                            <button
                              type="button"
                              disabled={processingLeaveId === req.id}
                              onClick={() => handleUpdateLeaveStatus(req.id, false)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Từ chối</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500 font-medium">
                Tổng cộng: {leaveRequests.length} đơn
              </span>
              <button
                type="button"
                onClick={() => {
                  setIsLeaveListModalOpen(false);
                  setIsLeaveModalOpen(true);
                }}
                className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-2xs cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Tạo đơn mới</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 3: BÁO ĐIỂM DANH SAI / KHIẾU NẠI CHUYÊN CẦN
         ========================================================================= */}
      {isDisputeModalOpen && selectedDisputeRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/80 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <Flag className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Khiếu nại / Báo sai điểm danh
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gửi yêu cầu đính chính đến Giáo viên bộ môn &amp; GVCN Lớp 11A1
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDisputeModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitDispute} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              {disputeSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{disputeSuccessMsg}</span>
                </div>
              )}

              {/* Record Summary Box */}
              <div className="p-3.5 rounded-xl bg-rose-50/60 border border-rose-100 space-y-1.5 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900">
                    {selectedDisputeRow.dateFormatted} ({selectedDisputeRow.dayOfWeek})
                  </span>
                  <span className="px-2 py-0.5 rounded-full font-black text-[11px] bg-rose-100 text-rose-800">
                    Đang ghi nhận: {selectedDisputeRow.status === 'late' ? 'Đi muộn' : selectedDisputeRow.status === 'unexcused' ? 'Vắng không phép' : 'Vắng có phép'}
                  </span>
                </div>
                <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                  <span>Tiết: <strong>{selectedDisputeRow.periodRange}</strong></span>
                  <span>Môn học: <strong>{selectedDisputeRow.subjectList}</strong></span>
                </div>
              </div>

              {/* Dispute Type */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Lý do khiếu nại <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs">
                  {[
                    { id: 'marked_wrong', label: 'Điểm danh nhầm (Em có mặt)' },
                    { id: 'submitted_medical_note', label: 'Đã nộp giấy phép sau' },
                    { id: 'late_not_absent', label: 'Đi muộn nhưng bị tính vắng' },
                    { id: 'other', label: 'Lý do khác' },
                  ].map(item => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => setDisputeType(item.id as any)}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                        disputeType === item.id
                          ? 'border-rose-500 bg-rose-50 text-rose-800 shadow-2xs'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Detailed Explanation */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Nội dung giải trình chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={disputeReason}
                  onChange={(e) => setDisputeReason(e.target.value)}
                  placeholder="Ví dụ: Em có mặt đầy đủ tiết 2 làm bài kiểm tra 15 phút môn Hóa, cô bộ môn có thể xác nhận lại bài làm của em..."
                  rows={3}
                  className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-slate-800 placeholder-slate-400"
                  required
                />
              </div>

              {/* Contact Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Số điện thoại học sinh / phụ huynh liên hệ <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={disputeContactPhone}
                    onChange={(e) => setDisputeContactPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full text-xs rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-slate-800"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Nhà trường sẽ liên hệ xác minh với giáo viên bộ môn trước khi cập nhật lại dữ liệu.
                </p>
              </div>

              {/* Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsDisputeModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingDispute}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingDispute ? 'Đang gửi...' : 'Gửi khiếu nại'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          MODAL 4: LỊCH SỬ KHIẾU NẠI / BÁO SAI ĐIỂM DANH
         ========================================================================= */}
      {isDisputeListModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-amber-50/80 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-600 flex items-center justify-center font-bold">
                  <History className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Lịch sử khiếu nại điểm danh
                  </h3>
                  <p className="text-xs text-slate-500">
                    Theo dõi kết quả xác minh và phản hồi từ Ban Giám Thị &amp; GVCN Lớp 11A1
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsDisputeListModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {isFetchingDisputes ? (
                <div className="text-center py-8 text-slate-500 space-y-2">
                  <RotateCw className="w-6 h-6 animate-spin text-amber-600 mx-auto" />
                  <p className="text-xs font-medium">Đang tải danh sách khiếu nại điểm danh...</p>
                </div>
              ) : attendanceDisputes.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/70 rounded-2xl border border-slate-100 text-slate-500 space-y-2">
                  <Flag className="w-8 h-8 text-slate-300 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Chưa có đơn khiếu nại nào</p>
                  <p className="text-[11px] text-slate-400 max-w-md mx-auto">
                    Nếu phát hiện tiết học bị ghi nhận nhầm trạng thái (đi muộn, vắng), bạn có thể bấm nút "Khiếu nại" tại dòng tương ứng trong bảng nhật ký chuyên cần.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {attendanceDisputes.map(dispute => (
                    <div
                      key={dispute.id}
                      className="p-3.5 bg-white rounded-xl border border-slate-200 shadow-2xs space-y-2.5 text-left hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="text-xs font-black text-slate-900">
                              Ngày {dispute.attendanceDate}
                            </span>
                            <span className="text-[11px] font-semibold text-slate-500">
                              ({dispute.periodRange})
                            </span>
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200">
                              Ghi nhận: {dispute.recordedStatus === 'late' ? 'Đi muộn' : dispute.recordedStatus === 'unexcused' ? 'Vắng K.phép' : 'Vắng có phép'}
                            </span>
                          </div>
                          {dispute.subjectList && (
                            <p className="text-[11px] text-slate-600 font-medium mt-0.5">
                              Môn: {dispute.subjectList}
                            </p>
                          )}
                        </div>

                        {/* Status Badge */}
                        <div className="shrink-0">
                          {dispute.status === 'approved' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[11px]">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                              <span>{dispute.statusTextVi || 'Đã sửa điểm danh'}</span>
                            </span>
                          ) : dispute.status === 'rejected' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px]">
                              <XCircle className="w-3.5 h-3.5 text-rose-600" />
                              <span>{dispute.statusTextVi || 'Bị từ chối'}</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 border border-amber-200 font-bold text-[11px]">
                              <Clock className="w-3.5 h-3.5 text-amber-600" />
                              <span>{dispute.statusTextVi || 'Chờ GVCN xét duyệt'}</span>
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs text-slate-700 space-y-1">
                        <div className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                          Nội dung học sinh giải trình:
                        </div>
                        <p className="italic text-slate-800">
                          "{dispute.reason}"
                        </p>
                      </div>

                      {dispute.resolutionNote && (
                        <div className="p-2.5 rounded-lg bg-blue-50/70 border border-blue-100 text-xs text-blue-900 space-y-1">
                          <div className="text-[11px] font-bold text-blue-700 flex items-center gap-1">
                            <Info className="w-3.5 h-3.5" />
                            <span>Phản hồi từ Nhà trường &amp; GVCN:</span>
                          </div>
                          <p>{dispute.resolutionNote}</p>
                        </div>
                      )}

                      <div className="flex items-center justify-between pt-1 text-[11px] text-slate-400 border-t border-slate-100">
                        <span className="flex items-center gap-1">
                          <Phone className="w-3 h-3" />
                          <span>SĐT liên hệ: {dispute.contactPhone || '0912 345 678'}</span>
                        </span>
                        <span>Gửi lúc: {dispute.createdAt}</span>
                      </div>

                      {dispute.status === 'pending' && (
                        <div className="pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 bg-amber-50/60 p-2.5 rounded-xl border border-amber-200/60">
                          <span className="text-[11px] text-amber-800 font-bold flex items-center gap-1.5">
                            <Clock className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                            <span>Thao tác xử lý khiếu nại (Dành cho GVCN/Giám thị):</span>
                          </span>
                          <div className="flex items-center gap-1.5 ml-auto">
                            <button
                              type="button"
                              disabled={processingDisputeId === dispute.id}
                              onClick={() => handleResolveDispute(dispute.id, true)}
                              className="px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                            >
                              {processingDisputeId === dispute.id ? (
                                <RotateCw className="w-3 h-3 animate-spin" />
                              ) : (
                                <CheckCircle2 className="w-3.5 h-3.5" />
                              )}
                              <span>Chấp thuận &amp; Sửa thành Có mặt</span>
                            </button>
                            <button
                              type="button"
                              disabled={processingDisputeId === dispute.id}
                              onClick={() => handleResolveDispute(dispute.id, false)}
                              className="px-2.5 py-1.5 rounded-lg bg-white hover:bg-rose-50 text-rose-700 border border-rose-200 font-bold text-[11px] inline-flex items-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer shadow-2xs"
                            >
                              <XCircle className="w-3.5 h-3.5" />
                              <span>Bác bỏ</span>
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-3 sm:p-4 border-t border-slate-100 bg-slate-50 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsDisputeListModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 font-bold text-xs text-slate-700 cursor-pointer transition-colors shadow-2xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
      {/* =========================================================================
          MODAL 4: TRUNG TÂM THÔNG BÁO & CẢNH BÁO CHUYÊN CẦN THỜI GIAN THỰC
         ========================================================================= */}
      {isNotificationModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[85vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-blue-50/80 via-sky-50/60 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-600 text-white flex items-center justify-center shadow-xs">
                  <Bell className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Thông báo Chuyên cần &amp; Cảnh báo
                  </h3>
                  <p className="text-xs text-slate-500">
                    Cập nhật thời gian thực từ Cổng học sinh &amp; GVCN Lớp 11A1
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsNotificationModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5">
              {/* Alert 1: An toàn học vụ theo quy chế 45 buổi */}
              <div className={`p-4 rounded-xl border flex items-start gap-3 ${safetyStatus.bgClass}`}>
                {safetyStatus.level === 'safe' ? (
                  <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                ) : (
                  <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
                )}
                <div className="flex-1 text-xs">
                  <div className="flex items-center justify-between gap-2">
                    <span className={`font-black ${safetyStatus.textClass}`}>
                      {safetyStatus.label}
                    </span>
                    <span className="text-[11px] font-bold text-slate-500">
                      Đã nghỉ {totalAbsences}/45 buổi
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">
                    {safetyStatus.desc}
                  </p>
                </div>
              </div>

              {/* Alert 2: Trạng thái Đơn xin nghỉ phép */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <FileText className="w-4 h-4 text-blue-600" />
                    <span>Đơn xin nghỉ phép gần nhất</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationModalOpen(false);
                      setIsLeaveListModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                  >
                    Xem lịch sử đơn &rarr;
                  </button>
                </div>

                {leaveRequests.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Chưa có đơn xin nghỉ học nào.</p>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    {leaveRequests.slice(0, 2).map(req => (
                      <div key={req.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-800">Ngày {req.date}</span>
                          <span className="text-slate-500 text-[11px] ml-1.5">• {req.reason}</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          req.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : req.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {req.statusTextVi || (req.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Alert 3: Trạng thái Khiếu nại điểm danh */}
              <div className="p-4 rounded-xl border border-slate-200 bg-white shadow-2xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-black text-slate-900 flex items-center gap-1.5">
                    <History className="w-4 h-4 text-amber-600" />
                    <span>Khiếu nại điểm danh</span>
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      setIsNotificationModalOpen(false);
                      setIsDisputeListModalOpen(true);
                    }}
                    className="text-[11px] font-bold text-amber-600 hover:text-amber-700 cursor-pointer"
                  >
                    Xem tất cả ({attendanceDisputes.length}) &rarr;
                  </button>
                </div>

                {attendanceDisputes.length === 0 ? (
                  <p className="text-xs text-slate-400 italic">Chưa có khiếu nại báo sai điểm danh nào.</p>
                ) : (
                  <div className="space-y-1.5 pt-1">
                    {attendanceDisputes.slice(0, 2).map(dispute => (
                      <div key={dispute.id} className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 flex items-center justify-between text-xs">
                        <div>
                          <span className="font-bold text-slate-800">Ngày {dispute.attendanceDate}</span>
                          <span className="text-slate-500 text-[11px] ml-1.5">({dispute.periodRange})</span>
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          dispute.status === 'approved' ? 'bg-emerald-100 text-emerald-800' : dispute.status === 'rejected' ? 'bg-rose-100 text-rose-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {dispute.statusTextVi || (dispute.status === 'approved' ? 'Đã chấp thuận' : 'Chờ xét duyệt')}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            <div className="p-3 sm:p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => setIsNotificationModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-white border border-slate-200 hover:bg-slate-100 font-bold text-xs text-slate-700 cursor-pointer transition-colors shadow-2xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
