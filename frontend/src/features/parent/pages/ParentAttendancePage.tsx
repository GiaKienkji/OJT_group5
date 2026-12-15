import React, { useState, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { LeaveAttachment } from '../../teaching/TeachingPortals';
import { studentToast } from '../../student/components/StudentFeedbackHost';
import { 
  ChildAttendanceSummary, 
  ParentLeaveRequest, 
  CreateLeaveRequestInput,
  AttendanceRecordItem
} from '../types/parent.types';
import { 
  Calendar as CalendarIcon, 
  FileText, 
  Plus, 
  Check, 
  X, 
  ChevronRight, 
  ChevronLeft, 
  ChevronDown,
  Clock, 
  Info, 
  User, 
  AlertCircle,
  FileCheck2,
  CalendarCheck,
  Send,
  Upload,
  XCircle,
  Download,
  CheckCircle2,
  Printer,
  AlertTriangle
} from 'lucide-react';
import { markParentConfirmed } from '../../student/utils/procedureSync';

export const ParentAttendancePage: React.FC = () => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();
  const [activeTab, setActiveTab] = useState<'attendance' | 'leave_requests'>('attendance');
  const [selectedYear, setSelectedYear] = useState('2025 – 2026');

  const [attendance, setAttendance] = useState<ChildAttendanceSummary | null>(null);
  const [leaveRequests, setLeaveRequests] = useState<ParentLeaveRequest[]>([]);
  const [leaveFilter, setLeaveFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [isLoading, setIsLoading] = useState(true);

  // Month navigation for calendar view (default to current real month/year)
  const [currentMonth, setCurrentMonth] = useState(() => {
    const now = new Date();
    return { month: now.getMonth() + 1, year: now.getFullYear() };
  });

  // Selected attendance record for detail view / tooltip
  const [selectedDateDetail, setSelectedDateDetail] = useState<{ day: number; status: string; note: string } | null>(null);

  // Modals
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
  const [selectedLeaveDetail, setSelectedLeaveDetail] = useState<ParentLeaveRequest | null>(null);
  const [isAllRecordsModalOpen, setIsAllRecordsModalOpen] = useState(false);

  // Form states
  const [formLeaveType, setFormLeaveType] = useState('Xin nghỉ 1 ngày (Có phép)');
  const [formStartDate, setFormStartDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formEndDate, setFormEndDate] = useState(() => new Date().toISOString().split('T')[0]);
  const [formReason, setFormReason] = useState('');
  const [formAttachmentName, setFormAttachmentName] = useState<string | null>(null);
  const [formAttachmentFile, setFormAttachmentFile] = useState<File | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  useEffect(() => {
    if (!selectedChild) return;

    let isMounted = true;
    const loadData = async () => {
      setIsLoading(true);
      try {
        const [attData, leaveData] = await Promise.all([
          parentApi.getChildAttendance(selectedChild.studentId, undefined, selectedYear),
          parentApi.getLeaveRequests(selectedChild.studentId)
        ]);

        if (isMounted) {
          setAttendance(attData);
          setLeaveRequests(leaveData);
        }
      } catch (err) {
        console.error('Error loading attendance data:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    loadData();
    return () => {
      isMounted = false;
    };
  }, [selectedChild, selectedYear]);

  // Handle leave request creation
  const handleCreateLeaveRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !formReason.trim()) return;

    const effectiveEndDate = formEndDate || formStartDate;
    if (formStartDate && effectiveEndDate && effectiveEndDate < formStartDate) {
      studentToast('Ngày kết thúc phải lớn hơn hoặc bằng ngày bắt đầu nghỉ học.', 'warning');
      return;
    }

    if (formAttachmentFile) {
      if (formAttachmentFile.size > 5 * 1024 * 1024) {
        studentToast('Tệp minh chứng vượt quá giới hạn tối đa 5MB.', 'warning');
        return;
      }
      const lowerName = formAttachmentFile.name.toLowerCase();
      if (!/\.(pdf|jpg|jpeg|png|webp)$/.test(lowerName)) {
        studentToast('Chỉ hỗ trợ định dạng tệp PDF, JPG, PNG hoặc WEBP.', 'warning');
        return;
      }
    }

    setIsSubmitting(true);
    try {
      // Format start and end dates to DD/MM/YYYY
      const formatDateStr = (dateStr: string) => {
        if (!dateStr) return '';
        const parts = dateStr.split('-');
        if (parts.length === 3) return `${parts[2]}/${parts[1]}/${parts[0]}`;
        return dateStr;
      };

      let uploadedUrl: string | undefined;
      if (formAttachmentFile) {
        const uploaded = await parentApi.uploadLeaveAttachment(formAttachmentFile);
        uploadedUrl = uploaded.url;
      }

      const input: CreateLeaveRequestInput = {
        studentId: selectedChild.studentId,
        startDate: formatDateStr(formStartDate),
        endDate: formatDateStr(formEndDate || formStartDate),
        reason: `${formLeaveType}: ${formReason.trim()}`,
        attachmentUrl: uploadedUrl
      };

      const newReq = await parentApi.createLeaveRequest(input);
      setLeaveRequests(prev => [newReq, ...prev]);
      setSubmitSuccess(true);
      setTimeout(() => {
        setIsCreateModalOpen(false);
        setSubmitSuccess(false);
        setFormReason('');
        setFormAttachmentName(null);
        setFormAttachmentFile(null);
      }, 1200);
    } catch (err: any) {
      studentToast(err?.message || 'Không thể gửi đơn xin nghỉ. Vui lòng thử lại sau.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const [isConfirmingLeave, setIsConfirmingLeave] = useState(false);
  const [isCancellingLeave, setIsCancellingLeave] = useState(false);

  const handleCancelLeaveRequest = async (requestId: string) => {
    setIsCancellingLeave(true);
    try {
      const updated = await parentApi.cancelLeaveRequest(requestId);
      setLeaveRequests(prev => prev.map(r => r.id === requestId ? updated : r));
      setSelectedLeaveDetail(updated);
      studentToast('Đã hủy đơn xin nghỉ học.', 'success');
    } catch (err: any) {
      studentToast(err?.message || 'Không thể hủy đơn xin nghỉ học.', 'error');
    } finally {
      setIsCancellingLeave(false);
    }
  };

  const handleConfirmLeaveByParent = async (requestId: string) => {
    setIsConfirmingLeave(true);
    try {
      const updated = await parentApi.confirmLeaveRequest(requestId);
      setLeaveRequests(prev => prev.map(r => r.id === requestId ? updated : r));
      setSelectedLeaveDetail(updated);
      markParentConfirmed(`leave-${requestId}`, 'Phụ huynh');
    } catch (err) {
      console.error(err);
    } finally {
      setIsConfirmingLeave(false);
    }
  };

  const handleQuickExplain = (dateStr: string, statusText: string) => {
    let isoDate = new Date().toISOString().split('T')[0];
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(dateStr)) {
      const [dd, mm, yyyy] = dateStr.split('/');
      isoDate = `${yyyy}-${mm}-${dd}`;
    } else if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
      isoDate = dateStr;
    }
    setFormLeaveType('Giải trình nghỉ / đi muộn (Bổ sung)');
    setFormStartDate(isoDate);
    setFormEndDate(isoDate);
    setFormReason(`Giải trình lý do ${statusText.toLowerCase()} ngày ${dateStr}: `);
    setIsAllRecordsModalOpen(false);
    setIsCreateModalOpen(true);
  };

  const handleExportCsv = () => {
    const list = attendance?.recentRecords || [];
    if (list.length === 0) {
      studentToast('Không có dữ liệu điểm danh để xuất báo cáo.', 'warning');
      return;
    }

    const headers = ['STT', 'Ngày', 'Buổi học', 'Trạng thái', 'Lý do / Ghi chú'];
    const rows = list.map((item, idx) => [
      idx + 1,
      `"${item.date}"`,
      `"${item.session}"`,
      `"${item.statusTextVi}"`,
      `"${(item.reason || '-').replace(/"/g, '""')}"`
    ]);

    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `Diem_danh_${selectedChild?.fullName || 'Con'}_${selectedYear.replace(/\s+/g, '_')}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Filter leave requests
  const filteredLeaveRequests = leaveRequests.filter(req => {
    if (leaveFilter === 'all') return true;
    return req.status === leaveFilter;
  });

  const pendingCount = leaveRequests.filter(r => r.status === 'pending').length;
  const approvedCount = leaveRequests.filter(r => r.status === 'approved').length;
  const rejectedCount = leaveRequests.filter(r => r.status === 'rejected').length;

  // Dynamic calendar matrix computed from currentMonth & attendance records
  const calendarDays = React.useMemo(() => {
    const { month, year } = currentMonth;
    const firstDayOfMonth = new Date(year, month - 1, 1);
    const daysInMonth = new Date(year, month, 0).getDate();
    const prevMonthDays = new Date(year, month - 1, 0).getDate();
    // Monday-first offset (Mon=0 ... Sun=6)
    const startOffset = (firstDayOfMonth.getDay() + 6) % 7;

    const recordMap = new Map<number, { status: string; note?: string }>();
    (attendance?.recentRecords || []).forEach((rec) => {
      const parts = rec.date.split('/');
      if (parts.length === 3) {
        const d = parseInt(parts[0], 10);
        const m = parseInt(parts[1], 10);
        const y = parseInt(parts[2], 10);
        if (m === month && y === year) {
          const mapped = rec.status === 'excused' || rec.status === 'absent' ? 'absent' : rec.status;
          recordMap.set(d, { status: mapped, note: rec.reason && rec.reason !== '-' ? rec.reason : rec.statusTextVi });
        }
      }
    });

    const today = new Date();
    const cells: Array<{ day: number; isCurrentMonth: boolean; status?: string; note?: string }> = [];

    for (let i = startOffset - 1; i >= 0; i--) {
      cells.push({ day: prevMonthDays - i, isCurrentMonth: false });
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const cellDate = new Date(year, month - 1, d);
      const dow = cellDate.getDay();
      const rec = recordMap.get(d);
      if (dow === 0 || dow === 6) {
        cells.push({ day: d, isCurrentMonth: true, status: 'weekend' });
      } else if (rec) {
        cells.push({ day: d, isCurrentMonth: true, status: rec.status, note: rec.note });
      } else if (cellDate > today) {
        cells.push({ day: d, isCurrentMonth: true, status: 'future' });
      } else {
        cells.push({ day: d, isCurrentMonth: true, status: 'none' });
      }
    }

    const trailing = (7 - (cells.length % 7)) % 7;
    for (let d = 1; d <= trailing; d++) {
      cells.push({ day: d, isCurrentMonth: false });
    }
    return cells;
  }, [currentMonth, attendance]);

  return (
    <div className="space-y-5">
      {/* 1. TOP BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-50/90 via-sky-50/70 to-indigo-50/40 border border-blue-100 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <CalendarCheck className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Chuyên cần &amp; Nghỉ học
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Theo dõi tình hình chuyên cần và gửi đơn xin nghỉ học cho con em.
              </p>
            </div>
          </div>

          {/* Right decorative visual illustration */}
          <div className="hidden lg:flex items-center gap-3 pr-2">
            <div className="relative">
              <div className="w-24 h-16 bg-white/80 rounded-xl border border-blue-200/60 p-2 shadow-xs flex flex-col justify-between">
                <div className="flex items-center justify-between border-b border-slate-100 pb-1">
                  <div className="w-6 h-1.5 bg-blue-500 rounded-full" />
                  <div className="w-3 h-1.5 bg-emerald-400 rounded-full" />
                </div>
                <div className="grid grid-cols-4 gap-1 py-0.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                  <span className="w-2 h-2 rounded-full bg-amber-400" />
                  <span className="w-2 h-2 rounded-full bg-emerald-400" />
                </div>
                <div className="text-[9px] font-bold text-blue-600 flex items-center gap-1">
                  <Check className="w-2.5 h-2.5" /> 97,8% Tốt
                </div>
              </div>
              <div className="absolute -bottom-2 -right-2 w-8 h-8 rounded-full bg-sky-100 border border-sky-300 text-sky-700 flex items-center justify-center text-xs shadow-xs">
                <Clock className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>

        {/* Ambient background decoration */}
        <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-blue-200/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* 2. FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        {/* Child selector */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-600">Chọn con em:</span>
          <div className="relative inline-flex items-center">
            {selectedChild?.avatarUrl && (
              <img
                src={selectedChild.avatarUrl}
                alt={selectedChild.fullName}
                className="w-6 h-6 rounded-full object-cover border border-blue-200 absolute left-2 z-10 pointer-events-none"
              />
            )}
            <select
              value={selectedChild?.studentId || ''}
              onChange={(e) => {
                const found = childrenList.find(c => c.studentId === e.target.value);
                if (found) setSelectedChild(found);
              }}
              className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-9 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {childrenList.map((child) => (
                <option key={child.studentId} value={child.studentId}>
                  {child.fullName} – Lớp {child.className}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>

        {/* Academic Year selector */}
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <CalendarIcon className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-600">Năm học:</span>
          <div className="relative inline-block">
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-3 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              <option value="2025 – 2026">2025 – 2026</option>
              <option value="2024 – 2025">2024 – 2025</option>
              <option value="2023 – 2024">2023 – 2024</option>
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. TABS */}
      <div className="flex items-center gap-2">
        <button
          onClick={() => setActiveTab('attendance')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
            activeTab === 'attendance'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <CalendarCheck className="w-4 h-4" />
          <span>Chuyên cần</span>
        </button>

        <button
          onClick={() => setActiveTab('leave_requests')}
          className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer shadow-xs ${
            activeTab === 'leave_requests'
              ? 'bg-[#1877F2] text-white'
              : 'bg-white text-slate-700 hover:bg-slate-50 border border-slate-200/80'
          }`}
        >
          <FileText className="w-4 h-4" />
          <span>Đơn xin nghỉ học</span>
        </button>
      </div>

      {isLoading ? (
        <div className="bg-white p-12 rounded-2xl border border-slate-200 text-center">
          <div className="w-8 h-8 border-3 border-blue-600/30 border-t-blue-600 rounded-full animate-spin mx-auto mb-3" />
          <div className="text-sm font-semibold text-slate-700">Đang tải dữ liệu chuyên cần...</div>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Attendance Threshold Warning / Status Strip */}
          {attendance && (
            attendance.unexcusedAbsenceCount >= 3 || attendance.attendanceRate < 90 ? (
              <div className="bg-amber-50 border border-amber-200 rounded-2xl px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-900">
                <div className="flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span>
                    <strong>Cảnh báo chuyên cần:</strong> Học sinh có {attendance.unexcusedAbsenceCount} buổi vắng không phép (tỷ lệ {attendance.attendanceRate}%). Cần theo dõi để không ảnh hưởng điều kiện dự thi (tối thiểu 80%).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsAllRecordsModalOpen(true)}
                  className="font-bold text-amber-800 hover:underline shrink-0 cursor-pointer"
                >
                  Xem &amp; Giải trình →
                </button>
              </div>
            ) : (
              <div className="bg-emerald-50/70 border border-emerald-200/80 rounded-2xl px-4 py-2.5 flex items-center justify-between gap-2 text-xs text-emerald-800">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>
                    <strong>Chuyên cần đạt chuẩn quy chế:</strong> Tỷ lệ hiện tại {attendance.attendanceRate}% (ngưỡng tối thiểu 80%).
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1 font-bold text-emerald-700 hover:underline cursor-pointer print:hidden"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In báo cáo</span>
                </button>
              </div>
            )
          )}

          {/* MAIN 2-COLUMN VIEW */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
          {/* ================= LEFT COLUMN (8 COLS) ================= */}
          <div className={`${activeTab === 'leave_requests' ? 'hidden' : 'lg:col-span-8'} space-y-4`}>
            {/* ROW 1: TWO CARDS SIDE BY SIDE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* CARD 1A: TỶ LỆ CHUYÊN CẦN */}
              {(() => {
                const rate = typeof attendance?.attendanceRate === 'number' ? attendance.attendanceRate : 97.8;
                const clampedRate = Math.max(0, Math.min(100, rate));
                const dashOffset = +(251.2 * (1 - clampedRate / 100)).toFixed(1);
                const presentCnt = attendance?.presentCount ?? 0;
                const excusedCnt = attendance?.excusedAbsenceCount ?? 0;
                const unexcusedCnt = attendance?.unexcusedAbsenceCount ?? 0;
                const lateCnt = attendance?.lateArrivalCount ?? 0;
                const totalSessions = attendance?.totalSessions ?? (presentCnt + excusedCnt + unexcusedCnt + lateCnt);
                const totalAbsent = excusedCnt + unexcusedCnt;

                return (
                  <>
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-4">
                  {/* Circular Donut Ring */}
                  <div className="relative w-28 h-28 shrink-0 flex items-center justify-center">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 100 100">
                      {/* Background circle */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="#F1F5F9"
                        strokeWidth="10"
                      />
                      {/* Dynamic Attendance stroke */}
                      <circle
                        cx="50"
                        cy="50"
                        r="40"
                        fill="transparent"
                        stroke="#10B981"
                        strokeWidth="10"
                        strokeDasharray="251.2"
                        strokeDashoffset={dashOffset}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-xl font-black text-slate-900 leading-none">
                        {`${clampedRate.toFixed(1).replace('.', ',')}%`}
                      </span>
                      <span className="text-[10px] text-slate-500 font-medium mt-0.5">
                        Tỷ lệ chuyên cần
                      </span>
                    </div>
                  </div>

                  {/* Breakdown details */}
                  <div className="space-y-1.5 text-xs text-slate-700">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-slate-600">Có mặt:</span>
                      <span className="font-bold text-slate-900">{presentCnt} buổi</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                      <span className="text-slate-600">Nghỉ có phép:</span>
                      <span className="font-bold text-slate-900">{excusedCnt} buổi</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                      <span className="text-slate-600">Nghỉ không phép:</span>
                      <span className="font-bold text-slate-900">{unexcusedCnt} buổi</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                      <span className="text-slate-600">Đi muộn:</span>
                      <span className="font-bold text-slate-900">{lateCnt} buổi</span>
                    </div>
                  </div>
                </div>
              </div>

              {/* CARD 1B: TÓM TẮT HỌC KỲ I */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900 pb-2 border-b border-slate-100">
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <CalendarIcon className="w-3.5 h-3.5" />
                  </div>
                  <span>Tóm tắt chuyên cần ({selectedYear})</span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center pt-2">
                  <div className="p-2 rounded-xl bg-blue-50/50">
                    <div className="text-2xl font-black text-blue-600">
                      {totalSessions}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-1">
                      Tổng số buổi
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-emerald-50/50">
                    <div className="text-2xl font-black text-emerald-600">
                      {presentCnt}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-1">
                      Có mặt
                    </div>
                  </div>

                  <div className="p-2 rounded-xl bg-orange-50/50">
                    <div className="text-2xl font-black text-orange-500">
                      {totalAbsent}
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 mt-1">
                      Vắng học
                    </div>
                  </div>
                </div>
              </div>
                  </>
                );
              })()}
            </div>

            {/* ROW 2: TWO CARDS SIDE BY SIDE */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* CARD 2A: LỊCH CHUYÊN CẦN */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
                {/* Header with month navigation */}
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                      <CalendarIcon className="w-3.5 h-3.5" />
                    </div>
                    <span className="text-xs font-bold text-slate-900">Lịch chuyên cần</span>
                  </div>

                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-700">
                    <button 
                      onClick={() => setCurrentMonth(prev => prev.month === 1 ? { month: 12, year: prev.year - 1 } : { ...prev, month: prev.month - 1 })}
                      className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors cursor-pointer"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <span>Tháng {currentMonth.month}/{currentMonth.year}</span>
                    <button 
                      onClick={() => setCurrentMonth(prev => prev.month === 12 ? { month: 1, year: prev.year + 1 } : { ...prev, month: prev.month + 1 })}
                      className="p-1 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors cursor-pointer"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>

                {/* Calendar Days Matrix */}
                <div className="mt-3">
                  {/* Weekday headers */}
                  <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-bold text-slate-500 pb-2">
                    <span>T2</span>
                    <span>T3</span>
                    <span>T4</span>
                    <span>T5</span>
                    <span>T6</span>
                    <span>T7</span>
                    <span>CN</span>
                  </div>

                  {/* Day tiles */}
                  <div className="grid grid-cols-7 gap-1 text-center text-xs">
                    {calendarDays.map((item, idx) => {
                      if (!item.isCurrentMonth) {
                        return (
                          <div key={idx} className="h-8 flex items-center justify-center text-slate-300 text-[11px]">
                            {item.day}
                          </div>
                        );
                      }

                      // Render based on status
                      let cellContent = (
                        <span className="text-slate-700 text-xs">{item.day}</span>
                      );

                      const monthYearLabel = `${String(currentMonth.month).padStart(2, '0')}/${currentMonth.year}`;

                      if (item.status === 'present') {
                        cellContent = (
                          <div 
                            title={`Ngày ${item.day}/${monthYearLabel}: Có mặt`}
                            className="w-7 h-7 rounded-full bg-emerald-500 text-white flex items-center justify-center text-[11px] font-bold mx-auto cursor-pointer hover:scale-105 transition-transform"
                          >
                            {item.day}
                          </div>
                        );
                      } else if (item.status === 'late') {
                        cellContent = (
                          <div 
                            onClick={() => setSelectedDateDetail({ day: item.day, status: 'Đi muộn', note: item.note || 'Vào lớp muộn' })}
                            title={`Ngày ${item.day}/${monthYearLabel}: Đi muộn`}
                            className="w-7 h-7 rounded-full bg-amber-400 text-white flex items-center justify-center text-[11px] font-bold mx-auto cursor-pointer ring-2 ring-amber-200 hover:scale-105 transition-transform"
                          >
                            {item.day}
                          </div>
                        );
                      } else if (item.status === 'absent') {
                        cellContent = (
                          <div 
                            onClick={() => setSelectedDateDetail({ day: item.day, status: 'Vắng học', note: item.note || 'Vắng học' })}
                            title={`Ngày ${item.day}/${monthYearLabel}: Vắng học`}
                            className="w-7 h-7 rounded-full bg-rose-500 text-white flex items-center justify-center text-[11px] font-bold mx-auto cursor-pointer ring-2 ring-rose-200 hover:scale-105 transition-transform"
                          >
                            {item.day}
                          </div>
                        );
                      } else if (item.status === 'weekend') {
                        cellContent = (
                          <span className="text-slate-400 text-xs">{item.day}</span>
                        );
                      } else {
                        cellContent = (
                          <span className="text-slate-600 text-xs">{item.day}</span>
                        );
                      }

                      return (
                        <div key={idx} className="h-8 flex items-center justify-center">
                          {cellContent}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Calendar Legend */}
                <div className="mt-3 pt-3 border-t border-slate-100 flex items-center justify-between text-[10px] text-slate-600 flex-wrap gap-1">
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                    <span>Có mặt</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-amber-400 shrink-0" />
                    <span>Đi muộn</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shrink-0" />
                    <span>Vắng học</span>
                  </div>
                  <div className="flex items-center gap-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-blue-500 shrink-0" />
                    <span>Nghỉ có phép</span>
                  </div>
                </div>
              </div>

              {/* CARD 2B: CHI TIẾT CHUYÊN CẦN GẦN ĐÂY */}
              <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                        <FileCheck2 className="w-3.5 h-3.5" />
                      </div>
                      <span className="text-xs font-bold text-slate-900">Chi tiết chuyên cần gần đây</span>
                    </div>

                    <div className="flex items-center gap-2">
                      <button 
                        type="button"
                        onClick={handleExportCsv}
                        className="text-xs font-bold text-emerald-600 hover:text-emerald-700 flex items-center gap-1 transition-colors cursor-pointer bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded-lg border border-emerald-200"
                        title="Xuất bảng điểm danh dạng Excel CSV"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Xuất CSV</span>
                      </button>

                      <button 
                        onClick={() => setIsAllRecordsModalOpen(true)}
                        className="text-xs font-bold text-blue-600 hover:text-blue-700 flex items-center gap-0.5 transition-colors cursor-pointer"
                      >
                        <span>Xem tất cả</span>
                        <ChevronRight className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  {/* 5 Rows Table */}
                  <div className="mt-2 overflow-x-auto">
                    <table className="w-full min-w-[460px] text-left text-xs">
                      <thead>
                        <tr className="text-[11px] font-semibold text-slate-500 border-b border-slate-100">
                          <th className="py-2 font-semibold">Ngày</th>
                          <th className="py-2 font-semibold">Buổi</th>
                          <th className="py-2 font-semibold">Trạng thái</th>
                          <th className="py-2 font-semibold">Ghi chú</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-slate-700">
                        {attendance?.recentRecords?.slice(0, 5).map((rec: AttendanceRecordItem, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                            <td className="py-2.5 font-bold text-slate-900 whitespace-nowrap">
                              {rec.date}
                            </td>
                            <td className="py-2.5 whitespace-nowrap text-slate-600">
                              {rec.session}
                            </td>
                            <td className="py-2.5 whitespace-nowrap">
                              {rec.status === 'absent' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                                  <XCircle className="w-3 h-3" />
                                  <span>Vắng học</span>
                                </span>
                              )}
                              {rec.status === 'late' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                  <Clock className="w-3 h-3" />
                                  <span>Đi muộn</span>
                                </span>
                              )}
                              {rec.status === 'present' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                                  <Check className="w-3 h-3" />
                                  <span>Có mặt</span>
                                </span>
                              )}
                              {rec.status === 'excused' && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                                  <Check className="w-3 h-3" />
                                  <span>Nghỉ có phép</span>
                                </span>
                              )}
                            </td>
                            <td className="py-2.5 text-slate-500 text-[11px] max-w-[130px] truncate" title={rec.reason || '-'}>
                              {rec.reason || '-'}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ================= RIGHT COLUMN (4 COLS) ================= */}
          <div className={`${activeTab === 'leave_requests' ? 'lg:col-span-12' : 'lg:col-span-4'} space-y-4`}>
            {/* CARD 1: ĐƠN XIN NGHỈ HỌC */}
            <div className="bg-white p-5 rounded-2xl border border-slate-200/80 shadow-xs">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <FileText className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs font-bold text-slate-900">Đơn xin nghỉ học</span>
                </div>

                <button
                  onClick={() => setIsCreateModalOpen(true)}
                  className="px-3 py-1.5 bg-[#1877F2] hover:bg-blue-600 text-white rounded-xl text-xs font-semibold flex items-center gap-1 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Tạo đơn xin nghỉ</span>
                </button>
              </div>

              {/* Filter Pills */}
              <div className="flex items-center gap-1.5 mt-3 overflow-x-auto pb-1 text-[11px]">
                <button
                  onClick={() => setLeaveFilter('all')}
                  className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    leaveFilter === 'all'
                      ? 'bg-[#1877F2] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Tất cả ({leaveRequests.length})
                </button>

                <button
                  onClick={() => setLeaveFilter('pending')}
                  className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    leaveFilter === 'pending'
                      ? 'bg-[#1877F2] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Chờ duyệt ({pendingCount})
                </button>

                <button
                  onClick={() => setLeaveFilter('approved')}
                  className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    leaveFilter === 'approved'
                      ? 'bg-[#1877F2] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Đã duyệt ({approvedCount})
                </button>

                <button
                  onClick={() => setLeaveFilter('rejected')}
                  className={`px-3 py-1 rounded-full font-bold whitespace-nowrap transition-colors cursor-pointer ${
                    leaveFilter === 'rejected'
                      ? 'bg-[#1877F2] text-white shadow-xs'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  Từ chối ({rejectedCount})
                </button>
              </div>

              {/* 3 Leave Request Cards */}
              <div className="mt-3 space-y-2.5">
                {filteredLeaveRequests.length === 0 ? (
                  <div className="p-6 text-center text-xs text-slate-400">
                    Không có đơn xin nghỉ nào phù hợp.
                  </div>
                ) : (
                  filteredLeaveRequests.map((req) => (
                    <div
                      key={req.id}
                      onClick={() => setSelectedLeaveDetail(req)}
                      className="p-3 rounded-xl border border-slate-200/80 hover:border-blue-300 hover:shadow-xs bg-white transition-all cursor-pointer flex items-center justify-between gap-2"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        {/* Blue calendar icon badge */}
                        <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                          <CalendarIcon className="w-4 h-4" />
                        </div>

                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-900 truncate">
                            Xin nghỉ {req.totalDays} ngày {req.status === 'approved' || req.status === 'pending' ? '(Có phép)' : ''}
                          </div>
                          <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                            <span>{req.startDate}{req.startDate !== req.endDate ? ` – ${req.endDate}` : ''}</span>
                            <span className="mx-1 text-slate-300">|</span>
                            <span>Lý do: {req.reason.replace(/^.*:\s*/, '')}</span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* Status badge */}
                        {req.status === 'pending' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-50 text-amber-700 border border-amber-200 flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            <span>Chờ duyệt</span>
                          </span>
                        )}
                        {req.status === 'approved' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 flex items-center gap-1">
                            <Check className="w-2.5 h-2.5" />
                            <span>Đã duyệt</span>
                          </span>
                        )}
                        {req.status === 'rejected' && (
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1">
                            <X className="w-2.5 h-2.5" />
                            <span>Từ chối</span>
                          </span>
                        )}

                        <ChevronRight className="w-4 h-4 text-slate-400" />
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>

            {/* CARD 2: LƯU Ý KHI GỬI ĐƠN XIN NGHỈ HỌC */}
            <div className="relative overflow-hidden bg-gradient-to-br from-blue-50/90 to-sky-50/50 p-4 rounded-2xl border border-blue-100 text-xs text-slate-700 shadow-xs">
              <div className="flex items-center gap-2 font-bold text-blue-900 mb-2">
                <Info className="w-4 h-4 text-blue-600 shrink-0" />
                <span>Lưu ý khi gửi đơn xin nghỉ học</span>
              </div>

              <ul className="space-y-1.5 text-[11px] text-slate-600 pr-12">
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-500 font-bold">•</span>
                  <span>Gửi đơn trước ít nhất 01 ngày (trừ trường hợp đột xuất).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-500 font-bold">•</span>
                  <span>Nêu rõ lý do, thời gian nghỉ và đính kèm minh chứng (nếu có).</span>
                </li>
                <li className="flex items-start gap-1.5">
                  <span className="text-blue-500 font-bold">•</span>
                  <span>Theo dõi trạng thái duyệt đơn và thông báo từ giáo viên chủ nhiệm.</span>
                </li>
              </ul>

              {/* Watermark Document/Pen icon */}
              <div className="absolute right-3 bottom-2 text-blue-200/70 pointer-events-none">
                <FileCheck2 className="w-16 h-16 stroke-1" />
              </div>
            </div>
          </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 1: TẠO ĐƠN XIN NGHỈ HỌC ================= */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Tạo đơn xin nghỉ học</h3>
              </div>
              <button
                onClick={() => setIsCreateModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {submitSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-base">Đã gửi đơn xin nghỉ thành công!</h4>
                <p className="text-xs text-slate-500">
                  Đơn đã được chuyển trực tiếp đến giáo viên chủ nhiệm <strong>{selectedChild?.homeroomTeacher}</strong> (Lớp {selectedChild?.className}).
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateLeaveRequest} className="mt-4 space-y-4 text-xs">
                {/* Child info reminder */}
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-blue-900 text-[11px] flex items-center justify-between">
                  <div>
                    <span className="font-bold block">Học sinh: {selectedChild?.fullName} – Lớp {selectedChild?.className}</span>
                    <span className="text-slate-600 text-[10px]">Giáo viên nhận đơn: {selectedChild?.homeroomTeacher}</span>
                  </div>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 font-bold rounded-md text-[10px]">
                    Năm học 2025-2026
                  </span>
                </div>

                {/* Leave type dropdown */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Loại xin nghỉ</label>
                  <select
                    value={formLeaveType}
                    onChange={(e) => setFormLeaveType(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Xin nghỉ 1 ngày (Có phép)">Nghỉ 1 ngày (Có phép)</option>
                    <option value="Xin nghỉ 2 ngày (Có phép)">Nghỉ nhiều ngày (Có phép)</option>
                    <option value="Xin nghỉ buổi sáng">Nghỉ buổi sáng</option>
                    <option value="Xin nghỉ buổi chiều">Nghỉ buổi chiều</option>
                  </select>
                </div>

                {/* Dates row */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Từ ngày *</label>
                    <input
                      type="date"
                      required
                      value={formStartDate}
                      onChange={(e) => setFormStartDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Đến ngày</label>
                    <input
                      type="date"
                      value={formEndDate}
                      onChange={(e) => setFormEndDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>

                {/* Reason */}
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="font-bold text-slate-700">Lý do xin nghỉ học *</label>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => setFormReason('Ốm, sốt cần đi khám và nghỉ ngơi tại nhà.')}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md text-slate-600 transition-colors"
                      >
                        + Ốm
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormReason('Khám bệnh định kỳ tại bệnh viện.')}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md text-slate-600 transition-colors"
                      >
                        + Khám bệnh
                      </button>
                      <button
                        type="button"
                        onClick={() => setFormReason('Gia đình có việc hiếu/việc quan trọng cần giải quyết.')}
                        className="text-[10px] bg-slate-100 hover:bg-slate-200 px-2 py-0.5 rounded-md text-slate-600 transition-colors"
                      >
                        + Việc gia đình
                      </button>
                    </div>
                  </div>
                  <textarea
                    rows={3}
                    required
                    value={formReason}
                    onChange={(e) => setFormReason(e.target.value)}
                    placeholder="Nêu rõ lý do cụ thể..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 resize-none text-xs"
                  />
                </div>

                {/* Attachment */}
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Tài liệu / Đơn thuốc / Giấy khám (nếu có)</label>
                  <div className="border border-dashed border-slate-300 rounded-xl p-3 text-center bg-slate-50/50 hover:bg-slate-50 transition-colors">
                    <input
                      type="file"
                      id="leave-file-input"
                      className="hidden"
                      onChange={(e) => {
                        if (e.target.files && e.target.files[0]) {
                          setFormAttachmentFile(e.target.files[0]);
                          setFormAttachmentName(e.target.files[0].name);
                        }
                      }}
                    />
                    <label htmlFor="leave-file-input" className="cursor-pointer flex flex-col items-center gap-1">
                      <Upload className="w-5 h-5 text-blue-500" />
                      <span className="text-[11px] font-semibold text-blue-600">
                        {formAttachmentName ? formAttachmentName : 'Bấm để tải tệp minh chứng (PDF, JPG, PNG)'}
                      </span>
                      <span className="text-[10px] text-slate-400">Dung lượng tối đa 5MB</span>
                    </label>
                  </div>
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsCreateModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmitting}
                    className="px-4 py-2 bg-[#1877F2] hover:bg-blue-600 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmitting ? 'Đang gửi...' : 'Gửi đơn cho GVCN'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 2: CHI TIẾT ĐƠN XIN NGHỈ HỌC ================= */}
      {selectedLeaveDetail && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <FileText className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Chi tiết đơn xin nghỉ học</h3>
              </div>
              <button
                onClick={() => setSelectedLeaveDetail(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-3.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Học sinh:</span>
                  <span className="font-bold text-slate-900">{selectedLeaveDetail.studentName} ({selectedLeaveDetail.className})</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Thời gian nghỉ:</span>
                  <span className="font-bold text-slate-900">
                    {selectedLeaveDetail.startDate}
                    {selectedLeaveDetail.startDate !== selectedLeaveDetail.endDate ? ` – ${selectedLeaveDetail.endDate}` : ''}
                    {' '}({selectedLeaveDetail.totalDays} ngày)
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500 font-semibold">Trạng thái:</span>
                  {selectedLeaveDetail.status === 'pending' && (
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-amber-50 text-amber-700 border border-amber-200">
                      Chờ duyệt
                    </span>
                  )}
                  {selectedLeaveDetail.status === 'approved' && (
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                      Đã duyệt
                    </span>
                  )}
                  {selectedLeaveDetail.status === 'rejected' && (
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-rose-50 text-rose-700 border border-rose-200">
                      Từ chối
                    </span>
                  )}
                  {selectedLeaveDetail.status === 'cancelled' && (
                    <span className="px-2.5 py-0.5 rounded-full font-bold bg-slate-100 text-slate-600 border border-slate-200">
                      Đã hủy
                    </span>
                  )}
                </div>
              </div>

              <div>
                <span className="font-bold text-slate-700 block mb-1">Lý do xin nghỉ:</span>
                <p className="p-3 bg-white border border-slate-200 rounded-xl text-slate-700 text-xs">
                  {selectedLeaveDetail.reason}
                </p>
              </div>

              {selectedLeaveDetail.attachmentUrl?.startsWith('/api/parent/leave-requests/') &&
                <LeaveAttachment url={selectedLeaveDetail.attachmentUrl} />}
              {selectedLeaveDetail.responseNote && (
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-blue-900">
                  <div className="flex items-center justify-between mb-1">
                    <span className="font-bold text-xs">Phản hồi từ {selectedLeaveDetail.decidedBy || 'GVCN'}:</span>
                    {selectedLeaveDetail.decidedAt && (
                      <span className="text-[10px] text-blue-700">{selectedLeaveDetail.decidedAt}</span>
                    )}
                  </div>
                  <p className="text-[11px] text-blue-800">{selectedLeaveDetail.responseNote}</p>
                </div>
              )}

              {/* Parent Confirmation Section */}
              {selectedLeaveDetail.status === 'pending' && !selectedLeaveDetail.isConfirmedByParent && (
                <div className="p-3 bg-amber-50/70 border border-amber-200/70 rounded-xl flex items-center justify-between gap-2">
                  <div className="text-[11px] text-amber-900 font-semibold">
                    Đơn đang chờ GVCN duyệt. Phụ huynh có thể ký xác nhận:
                  </div>
                  <button
                    type="button"
                    disabled={isConfirmingLeave}
                    onClick={() => handleConfirmLeaveByParent(selectedLeaveDetail.id)}
                    className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs cursor-pointer transition-colors shrink-0 disabled:opacity-50"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Ký xác nhận</span>
                  </button>
                </div>
              )}

              {selectedLeaveDetail.isConfirmedByParent && (
                <div className="flex items-center gap-1.5 text-xs text-emerald-700 font-bold bg-emerald-50 px-3 py-2 rounded-xl border border-emerald-200">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>Phụ huynh đã ký xác nhận trực tuyến {selectedLeaveDetail.confirmedAt ? `(${selectedLeaveDetail.confirmedAt})` : ''}</span>
                </div>
              )}

              {(selectedLeaveDetail.status === 'pending' || selectedLeaveDetail.status === 'submitted') && (
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    disabled={isCancellingLeave}
                    onClick={() => handleCancelLeaveRequest(selectedLeaveDetail.id)}
                    className="px-3.5 py-1.5 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold cursor-pointer transition-colors disabled:opacity-50"
                  >
                    {isCancellingLeave ? 'Đang hủy...' : 'Hủy đơn xin nghỉ'}
                  </button>
                </div>
              )}

              <div className="text-[10px] text-slate-400 pt-1 flex items-center justify-between">
                <span>Thời điểm gửi: {selectedLeaveDetail.createdAt}</span>
                <span>Hệ thống SOMS Parent</span>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setSelectedLeaveDetail(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 3: TẤT CẢ LỊCH SỬ CHUYÊN CẦN ================= */}
      {isAllRecordsModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 max-h-[85vh] flex flex-col">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CalendarCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Toàn bộ lịch sử chuyên cần</h3>
                  <p className="text-xs text-slate-500">
                    Học sinh: {selectedChild?.fullName} • {attendance?.semester || 'Học kỳ I'} ({attendance?.academicYear || '2025 – 2026'})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsAllRecordsModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 overflow-x-auto overflow-y-auto flex-1 pr-1">
              <table className="w-full min-w-[500px] text-left text-xs">
                <thead className="bg-slate-50 text-slate-600 font-bold sticky top-0 border-b border-slate-200">
                  <tr>
                    <th className="py-2.5 px-3">Ngày</th>
                    <th className="py-2.5 px-3">Buổi</th>
                    <th className="py-2.5 px-3">Trạng thái</th>
                    <th className="py-2.5 px-3">Ghi chú</th>
                    <th className="py-2.5 px-3 text-right">Thao tác</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {attendance?.recentRecords?.map((rec: AttendanceRecordItem, idx: number) => (
                    <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-2.5 px-3 font-bold text-slate-900 whitespace-nowrap">
                        {rec.date}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-slate-600">
                        {rec.session}
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap">
                        {(rec.status === 'absent' || rec.status === 'unexcused') && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                            {rec.statusTextVi || 'Vắng không phép'}
                          </span>
                        )}
                        {rec.status === 'late' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                            Đi muộn
                          </span>
                        )}
                        {rec.status === 'present' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700">
                            Có mặt
                          </span>
                        )}
                        {rec.status === 'excused' && (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700">
                            Nghỉ có phép
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-slate-500 text-[11px]">
                        {rec.reason || '-'}
                      </td>
                      <td className="py-2.5 px-3 text-right whitespace-nowrap">
                        {(rec.status === 'absent' || rec.status === 'unexcused' || rec.status === 'late') && (
                          <button
                            type="button"
                            onClick={() => handleQuickExplain(rec.date, rec.statusTextVi || (rec.status === 'late' ? 'Đi muộn' : 'Vắng học'))}
                            className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-[11px] cursor-pointer"
                          >
                            Giải trình
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between shrink-0 text-xs">
              <span className="text-slate-500">
                Tỷ lệ có mặt: <strong className="text-emerald-600">{attendance?.attendanceRate}%</strong> ({attendance?.presentCount}/{attendance?.totalSessions} buổi)
              </span>
              <div className="flex items-center gap-2 print:hidden">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In / Lưu PDF</span>
                </button>
                <button
                  onClick={() => setIsAllRecordsModalOpen(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                >
                  Đóng
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mini notification popup for date click */}
      {selectedDateDetail && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white p-4 rounded-2xl shadow-xl max-w-xs animate-in slide-in-from-bottom duration-200 flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-1.5 font-bold text-xs text-amber-400">
              <AlertCircle className="w-3.5 h-3.5" />
              <span>Ngày {selectedDateDetail.day}/11/2026: {selectedDateDetail.status}</span>
            </div>
            <p className="text-[11px] text-slate-300 mt-1">{selectedDateDetail.note}</p>
          </div>
          <button 
            onClick={() => setSelectedDateDetail(null)}
            className="p-0.5 hover:bg-slate-800 rounded text-slate-400 hover:text-white"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
};
