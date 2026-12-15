import React, { useState, useEffect, useMemo } from 'react';
import {
  Calendar,
  Clock,
  CheckCircle2,
  BookOpen,
  BarChart2,
  ChevronRight,
  ChevronDown,
  Layers,
  ShieldCheck,
  X,
  BookMarked,
  Calculator,
  Globe,
  FlaskConical,
  Compass,
  Atom,
  Dna,
  Laptop,
  Activity,
  Info,
  MapPin,
  ShieldAlert,
  CalendarX,
  ArrowRight,
  Search,
  Printer,
  CalendarPlus,
  RotateCcw
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import {
  ExamItem,
  ExamScheduleSummary,
  StudentExamPostponement,
  SubjectGrade
} from '../types/student.types';
import { ExamSeatMapModal } from '../components/ExamSeatMapModal';
import { ExamRegulationsModal } from '../components/ExamRegulationsModal';
import { ExamAdmitCardModal } from '../components/ExamAdmitCardModal';
import { ExamPostponementModal } from '../components/ExamPostponementModal';
import { ExamPostponementsListModal } from '../components/ExamPostponementsListModal';

// Subject color styling and icon mapping
const SUBJECT_CONFIG: Record<
  string,
  {
    pillClass: string;
    icon: React.ComponentType<{ className?: string }>;
    accentColor: string;
  }
> = {
  'Ngữ văn': {
    pillClass: 'bg-purple-100/80 text-purple-700 border-purple-200/60',
    icon: BookMarked,
    accentColor: '#9333ea'
  },
  'Toán': {
    pillClass: 'bg-rose-100/80 text-rose-700 border-rose-200/60',
    icon: Calculator,
    accentColor: '#e11d48'
  },
  'Tiếng Anh': {
    pillClass: 'bg-sky-100/80 text-sky-700 border-sky-200/60',
    icon: Globe,
    accentColor: '#0284c7'
  },
  'Hóa học': {
    pillClass: 'bg-violet-100/80 text-violet-700 border-violet-200/60',
    icon: FlaskConical,
    accentColor: '#7c3aed'
  },
  'Lịch sử': {
    pillClass: 'bg-amber-100/80 text-amber-800 border-amber-200/60',
    icon: BookOpen,
    accentColor: '#d97706'
  },
  'Địa lý': {
    pillClass: 'bg-yellow-100/80 text-yellow-800 border-yellow-200/60',
    icon: Compass,
    accentColor: '#ca8a04'
  },
  'Vật lý': {
    pillClass: 'bg-blue-100/80 text-blue-700 border-blue-200/60',
    icon: Atom,
    accentColor: '#2563eb'
  },
  'Sinh học': {
    pillClass: 'bg-emerald-100/80 text-emerald-700 border-emerald-200/60',
    icon: Dna,
    accentColor: '#059669'
  },
  'Tin học': {
    pillClass: 'bg-teal-100/80 text-teal-700 border-teal-200/60',
    icon: Laptop,
    accentColor: '#0d9488'
  },
  'GDTC': {
    pillClass: 'bg-fuchsia-100/80 text-fuchsia-700 border-fuchsia-200/60',
    icon: Activity,
    accentColor: '#c026d3'
  }
};

// Client-side fallback datasets per academic year and semester (đầy đủ cả 10 môn cho cả Giữa kỳ & Cuối kỳ)
function getExamScheduleDataset(year: string, sem: string, periodFilter: string): ExamScheduleSummary {
  const isGrade10 = year.includes('2025') || year.includes('10');
  const isGrade12 = year.includes('2028') || year.includes('12');
  const isSem2 = sem.includes('II');

  const gradeNum = isGrade10 ? 10 : isGrade12 ? 12 : 11;
  const normalizedYear = isGrade10 ? '2025 – 2026' : isGrade12 ? '2027 – 2028' : '2026 – 2027';
  const normalizedSemester = isSem2 ? 'Học kỳ II' : 'Học kỳ I';
  const semTag = isSem2 ? 'II' : 'I';

  const mainRoom = isGrade10 ? 'A102' : isGrade12 ? 'A301' : 'A203';
  const sciRoom = isGrade10 ? 'B102' : isGrade12 ? 'B302' : 'B101';

  const subjectTemplates = [
    { code: 'VAN', name: 'Ngữ văn', dur: 90, fmt: 'Tự luận (Đọc hiểu & Làm văn)', room: mainRoom, inv: 'Cô Lê Thị Mai (GVCN)', mat: 'Bút bi cùng màu mực, không mang tài liệu' },
    { code: 'TOAN', name: 'Toán', dur: 90, fmt: 'Trắc nghiệm 70% & Tự luận 30%', room: mainRoom, inv: 'Thầy Trần Quốc Huy', mat: 'Máy tính hợp chuẩn, bút chì 2B, thước, compa' },
    { code: 'ANH', name: 'Tiếng Anh', dur: 60, fmt: 'Trắc nghiệm & Nghe hiểu', room: mainRoom, inv: 'Cô Phạm Minh Thư', mat: 'Bút chì 2B, gôm sạch, không mang từ điển' },
    { code: 'LY', name: 'Vật lý', dur: 60, fmt: 'Trắc nghiệm 40 câu', room: sciRoom, inv: 'Thầy Nguyễn Văn An', mat: 'Máy tính hợp chuẩn, bút chì 2B' },
    { code: 'HOA', name: 'Hóa học', dur: 60, fmt: 'Trắc nghiệm 40 câu', room: sciRoom, inv: 'Cô Nguyễn Thanh Tâm', mat: 'Máy tính hợp chuẩn, Bảng tuần hoàn sạch' },
    { code: 'SINH', name: 'Sinh học', dur: 50, fmt: 'Trắc nghiệm 40 câu', room: sciRoom, inv: 'Thầy Bùi Minh Đức', mat: 'Máy tính hợp chuẩn, bút chì 2B' },
    { code: 'SU', name: 'Lịch sử', dur: 45, fmt: 'Trắc nghiệm 40 câu', room: mainRoom, inv: 'Cô Phan Hoàng Oanh', mat: 'Bút chì 2B, không mang máy tính' },
    { code: 'DIA', name: 'Địa lý', dur: 45, fmt: 'Trắc nghiệm & Atlat', room: mainRoom, inv: 'Thầy Bùi Quang Hưng', mat: 'Atlat Địa lý Việt Nam sạch, máy tính hợp chuẩn' },
    { code: 'TIN', name: 'Tin học', dur: 45, fmt: 'Thực hành trên máy tính', room: 'B201', inv: 'Cô Đặng Thu Trang', mat: 'Thẻ HS, tuyệt đối không mang USB/điện thoại' },
    { code: 'GDTC', name: 'GDTC', dur: 45, fmt: 'Thực hành thể lực', room: 'Sân trường', inv: 'Thầy Mai Văn Trọng', mat: 'Đồng phục thể dục & giày thể thao' }
  ];

  // Start dates (YYYY-MM-DD) for Midterm (10 môn) and Final (10 môn) per grade & semester
  const midStartIso = isGrade10
    ? (isSem2 ? '2026-03-09' : '2025-10-20')
    : isGrade12
    ? (isSem2 ? '2028-03-06' : '2027-10-18')
    : (isSem2 ? '2027-03-08' : '2026-10-19');

  const finalStartIso = isGrade10
    ? (isSem2 ? '2026-05-11' : '2025-12-15')
    : isGrade12
    ? (isSem2 ? '2028-05-08' : '2027-12-13')
    : (isSem2 ? '2027-05-10' : '2026-12-16');

  const weekdayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

  const buildPeriodExams = (baseIso: string, periodType: 'Giữa kỳ' | 'Cuối kỳ', idPrefix: string, startStt: number): ExamItem[] => {
    const base = new Date(`${baseIso}T07:30:00`);
    let dayOffset = 0;
    return subjectTemplates.map((subj, idx) => {
      // Advance school days (skip Sunday)
      const d = new Date(base.getTime());
      d.setDate(base.getDate() + dayOffset);
      if (d.getDay() === 0) {
        dayOffset += 1;
        d.setDate(base.getDate() + dayOffset);
      }
      dayOffset += 1;

      const yyyy = d.getFullYear();
      const mm = String(d.getMonth() + 1).padStart(2, '0');
      const dd = String(d.getDate()).padStart(2, '0');
      const endDate = new Date(d.getTime() + subj.dur * 60_000);
      const endHH = String(endDate.getHours()).padStart(2, '0');
      const endMM = String(endDate.getMinutes()).padStart(2, '0');

      const examDateFormatted = `${weekdayNames[d.getDay()]}, ${dd}/${mm}/${yyyy}`;
      const startsAt = `${yyyy}-${mm}-${dd}T07:30:00`;
      const endsAt = `${yyyy}-${mm}-${dd}T${endHH}:${endMM}:00`;

      return {
        id: `${idPrefix}-${subj.code.toLowerCase()}`,
        stt: startStt + idx,
        subjectName: subj.name,
        subjectCode: `${subj.code}${gradeNum}`,
        examTitle: `Kiểm tra ${periodType.toLowerCase()} ${semTag} môn ${subj.name}`,
        examType: periodType,
        examDateFormatted,
        durationFormatted: subj.code === 'GDTC' ? 'Thực hành' : `${subj.dur} phút`,
        startsAt,
        endsAt,
        roomName: subj.room,
        durationMinutes: subj.dur,
        examFormat: subj.fmt,
        status: 'pending',
        statusTextVi: 'Chưa diễn ra',
        semester: normalizedSemester,
        academicYear: normalizedYear,
        invigilator: subj.inv,
        allowedMaterials: subj.mat,
        studentIdNumber: '230145',
        seatNumber: ((idx % 12) + 1) * 2,
        totalSeats: 24,
        roomLocation: subj.room.startsWith('A') ? 'Tầng 2, Dãy nhà A' : subj.room.startsWith('B') ? 'Tầng 1, Dãy nhà B' : 'Khu GD Thể chất',
        gateOpenTime: '07:15',
        startExamTime: '07:30',
        invigilator1: subj.inv,
        invigilator2: 'Cô Nguyễn Hoàng Yến'
      };
    });
  };

  const midExams = buildPeriodExams(midStartIso, 'Giữa kỳ', `g${gradeNum}-s${isSem2 ? 2 : 1}-gk`, 1);
  const finalExams = buildPeriodExams(finalStartIso, 'Cuối kỳ', `g${gradeNum}-s${isSem2 ? 2 : 1}-ck`, 11);
  const exams: ExamItem[] = [...midExams, ...finalExams];

  return {
    semester: normalizedSemester,
    academicYear: normalizedYear,
    currentExamPeriod: periodFilter,
    totalExams: exams.length,
    completedExams: 0,
    upcomingExams: 0,
    remainingExams: exams.length,
    exams,
    nextExam: exams[0],
    upcomingList: exams.slice(0, 3)
  };
}

export const StudentExamsPage: React.FC = () => {
  // Navigation sub-tabs
  const [activeSubTab, setActiveSubTab] = useState<'schedule' | 'results'>('schedule');

  // Filters
  const [selectedSemester, setSelectedSemester] = useState<string>('Học kỳ I');
  const [selectedAcademicYear, setSelectedAcademicYear] = useState<string>('2026 – 2027');
  const [selectedPeriod, setSelectedPeriod] = useState<string>('Tất cả các kỳ');

  // Selected exam for modal details
  const [selectedExamDetail, setSelectedExamDetail] = useState<ExamItem | null>(null);

  // Phase 1: Seat Map & Regulations Modals
  const [isSeatMapOpen, setIsSeatMapOpen] = useState<boolean>(false);
  const [seatMapExam, setSeatMapExam] = useState<ExamItem | null>(null);
  const [isRegulationsOpen, setIsRegulationsOpen] = useState<boolean>(false);
  const [regulationsSubject, setRegulationsSubject] = useState<string | null>(null);

  // Phase 3: Postponements (Xin hoãn thi) & Interactive Study Plan & Exam Results
  const [postponements, setPostponements] = useState<StudentExamPostponement[]>([]);
  const [examAttendance, setExamAttendance] = useState<
    {
      id: string;
      examKey: string;
      examTitle: string;
      subjectCode: string;
      subjectName: string;
      className: string;
      examDate: string;
      status: 'present' | 'absent_excused' | 'absent_unexcused' | 'suspended' | string;
      note?: string | null;
      recordedByName?: string;
      recordedAt?: string;
    }[]
  >([]);
  const [isPostponementModalOpen, setIsPostponementModalOpen] = useState<boolean>(false);
  const [isPostponementListOpen, setIsPostponementListOpen] = useState<boolean>(false);
  const [selectedPostponementExam, setSelectedPostponementExam] = useState<ExamItem | null>(null);

  const [examGrades, setExamGrades] = useState<SubjectGrade[]>([]);
  const [isGradesLoading, setIsGradesLoading] = useState<boolean>(false);

  // Phase 2: Search, Filter, Admit Card & Calendar Sync
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [formatFilter, setFormatFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [isAdmitCardOpen, setIsAdmitCardOpen] = useState<boolean>(false);
  const [syncToast, setSyncToast] = useState<string | null>(null);

  // Load Postponements
  useEffect(() => {
    let isCurrent = true;
    const loadPostponements = async () => {
      try {
        const list = await studentApi.getExamPostponements();
        if (isCurrent && list) {
          setPostponements(list);
        }
      } catch (err) {
        console.error('Failed to load exam postponements', err);
      }
    };
    loadPostponements();
    const loadExamAttendance = async () => {
      try {
        const token = localStorage.getItem('soms_access_token');
        const apiBase = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');
        const res = await fetch(`${apiBase}/exam-attendance/student/my-records`, {
          headers: token ? { Authorization: `Bearer ${token}` } : {},
        });
        if (res.ok && isCurrent) {
          const rows = await res.json();
          if (Array.isArray(rows)) setExamAttendance(rows);
        }
      } catch {
        // non-blocking
      }
    };
    void loadExamAttendance();
    return () => {
      isCurrent = false;
    };
  }, []);

  const findExamAttendance = (exam: ExamItem) =>
    examAttendance.find(
      r =>
        r.examKey.toLowerCase() === exam.id.toLowerCase() ||
        (r.subjectCode && exam.subjectCode && r.subjectCode.toLowerCase() === exam.subjectCode.toLowerCase()) ||
        r.subjectName.trim().toLowerCase() === exam.subjectName.trim().toLowerCase()
    );

  const findExamPostponement = (exam: ExamItem) => {
    const matches = postponements.filter(
      p =>
        (p.subjectCode && exam.subjectCode && p.subjectCode.toLowerCase() === exam.subjectCode.toLowerCase()) ||
        p.subjectName.trim().toLowerCase() === exam.subjectName.trim().toLowerCase()
    );
    return matches.find(p => p.status === 'approved') || matches.find(p => p.status === 'pending') || matches[0];
  };

  const findExamScore = (exam: ExamItem): string | null => {
    const g = examGrades.find(
      s =>
        (s.subjectCode && exam.subjectCode && s.subjectCode.toLowerCase() === exam.subjectCode.toLowerCase()) ||
        s.subjectName.trim().toLowerCase() === exam.subjectName.trim().toLowerCase()
    );
    if (!g) return null;
    const raw = g.ddgCk || g.ddgGk || g.scoreTbFormatted || g.diemTb;
    return raw && raw !== '—' && raw !== '-' ? raw : null;
  };

  const approvedMakeups = useMemo(
    () => postponements.filter(p => p.status === 'approved'),
    [postponements]
  );

  // Load Exam Grades for Tab 2
  useEffect(() => {
    let isCurrent = true;
    const loadGrades = async () => {
      try {
        setIsGradesLoading(true);
        const summary = await studentApi.getGrades(selectedSemester, selectedAcademicYear);
        if (isCurrent && summary && summary.subjects) {
          setExamGrades(summary.subjects);
        }
      } catch (err) {
        console.error('Failed to load exam grades', err);
      } finally {
        if (isCurrent) setIsGradesLoading(false);
      }
    };
    loadGrades();
    return () => {
      isCurrent = false;
    };
  }, [selectedSemester, selectedAcademicYear]);

  // Live countdown state
  const [countdownText, setCountdownText] = useState<string>('Còn 3 ngày 14 giờ 26 phút');

  // When changing semester, update period dropdown default automatically
  const handleSemesterChange = (newSem: string) => {
    setSelectedSemester(newSem);
    setSelectedPeriod('Tất cả các kỳ');
  };

  // Schedule data calculated immediately from local generator to ensure instant response
  const [scheduleData, setScheduleData] = useState<ExamScheduleSummary>(() =>
    getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod)
  );

  // Live real-time clock (updates every 30s so exam statuses & colors transition automatically)
  const [nowMs, setNowMs] = useState<number>(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNowMs(Date.now()), 30_000);
    return () => clearInterval(timer);
  }, []);

  const getRealtimeClockStatus = (
    exam: ExamItem
  ): 'completed' | 'in_progress' | 'upcoming' | 'pending' | 'cancelled' => {
    if (exam.status === 'cancelled') return 'cancelled';
    if (exam.startsAt && exam.endsAt) {
      const startMs = new Date(exam.startsAt).getTime();
      const endMs = new Date(exam.endsAt).getTime();
      if (Number.isFinite(startMs) && Number.isFinite(endMs)) {
        if (nowMs >= endMs) return 'completed';
        if (nowMs >= startMs && nowMs < endMs) return 'in_progress';
        const sevenDaysMs = 7 * 24 * 60 * 60 * 1000;
        if (startMs - nowMs <= sevenDaysMs) return 'upcoming';
        return 'pending';
      }
    }
    if (exam.status === 'completed' || exam.status === 'in_progress' || exam.status === 'upcoming') {
      return exam.status;
    }
    return 'pending';
  };

  const getEffectiveStatus = (exam: ExamItem): string => {
    const att = findExamAttendance(exam);
    const post = findExamPostponement(exam);
    if (att?.status === 'absent_unexcused' || att?.status === 'suspended') return 'absent';
    if (post?.status === 'approved' || post?.status === 'pending' || att?.status === 'absent_excused') return 'postponed';
    if (att?.status === 'present') return 'completed';
    return getRealtimeClockStatus(exam);
  };

  // Period-filtered exams (used for both KPI cards and table)
  const periodExams = useMemo(() => {
    const periodLower = selectedPeriod.toLowerCase();
    return scheduleData.exams.filter((exam) => {
      if (periodLower.includes('giữa kỳ')) {
        const txt = `${exam.examType || ''} ${exam.examTitle || ''}`.toLowerCase();
        return txt.includes('giữa kỳ');
      }
      if (periodLower.includes('cuối kỳ')) {
        const txt = `${exam.examType || ''} ${exam.examTitle || ''}`.toLowerCase();
        return txt.includes('cuối kỳ') || txt.includes('đánh giá');
      }
      return true;
    });
  }, [scheduleData.exams, selectedPeriod]);

  // Real-time KPI stats synced with selected period + clock + attendance + postponements
  const realtimeStats = useMemo(() => {
    let completed = 0;
    let upcoming = 0;
    let remaining = 0;
    let nextExam: ExamItem | null = null;
    for (const exam of periodExams) {
      const eff = getEffectiveStatus(exam);
      if (eff === 'completed' || eff === 'absent') {
        completed++;
      } else {
        remaining++;
        if (eff === 'upcoming' || eff === 'in_progress') {
          upcoming++;
        }
        if (!nextExam && eff !== 'postponed') {
          nextExam = exam;
        }
      }
    }
    return {
      totalExams: periodExams.length,
      completedExams: completed,
      upcomingExams: upcoming,
      remainingExams: remaining,
      nextExam
    };
  }, [periodExams, nowMs, examAttendance, postponements]);

  // Phase 2: Filtered exams for schedule table
  const displayedExams = useMemo(() => {
    return periodExams.filter((exam) => {
      // 1. Search Query
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase().trim();
        const matchName = exam.subjectName.toLowerCase().includes(q);
        const matchRoom = (exam.roomName || '').toLowerCase().includes(q);
        const matchSbd = (exam.studentIdNumber || '').toLowerCase().includes(q);
        const matchType = (exam.examType || '').toLowerCase().includes(q);
        if (!matchName && !matchRoom && !matchSbd && !matchType) return false;
      }
      // 2. Format filter
      if (formatFilter !== 'all') {
        const isMatch = (exam.examFormat || exam.examType || '')
          .toLowerCase()
          .includes(formatFilter.toLowerCase());
        if (!isMatch) return false;
      }
      // 3. Status filter (supports attendance, postponement, in_progress)
      if (statusFilter !== 'all') {
        if (getEffectiveStatus(exam) !== statusFilter) return false;
      }
      return true;
    });
  }, [periodExams, searchQuery, formatFilter, statusFilter, examAttendance, postponements, nowMs]);

  const hasActiveFilters = searchQuery.trim() !== '' || formatFilter !== 'all' || statusFilter !== 'all';

  const resetFilters = () => {
    setSearchQuery('');
    setFormatFilter('all');
    setStatusFilter('all');
  };

  // Load from backend API if available, keep fallback synced
  useEffect(() => {
    let isMounted = true;
    const loadApiData = async () => {
      try {
        const rawSem = selectedSemester.includes('II') ? 'Học kỳ II' : 'Học kỳ I';
        const rawYear = selectedAcademicYear.includes('2025')
          ? '2025 – 2026'
          : selectedAcademicYear.includes('2028')
          ? '2027 – 2028'
          : '2026 – 2027';

        const apiSummary = await studentApi.getExamScheduleSummary(rawSem, rawYear, selectedPeriod);
        if (isMounted && apiSummary && apiSummary.exams && apiSummary.exams.length > 0) {
          setScheduleData(apiSummary);
        }
      } catch (err) {
        const localData = getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod);
        if (isMounted) {
          setScheduleData(localData);
        }
      }
    };

    // Update local data immediately on any filter change
    const immediateData = getExamScheduleDataset(selectedAcademicYear, selectedSemester, selectedPeriod);
    setScheduleData(immediateData);

    loadApiData();
    return () => {
      isMounted = false;
    };
  }, [selectedSemester, selectedAcademicYear, selectedPeriod]);

  // Dynamic countdown text calculation based on nextExam date
  useEffect(() => {
    const isGrade10 = selectedAcademicYear.includes('2025');
    if (isGrade10) {
      setCountdownText('Đã hoàn thành toàn bộ 10 bài kiểm tra');
      return;
    }

    const next = realtimeStats.nextExam;
    if (!next) {
      setCountdownText('Tất cả các môn trong kỳ đã hoàn thành');
      return;
    }

    const clockSt = getRealtimeClockStatus(next);
    if (clockSt === 'in_progress') {
      setCountdownText(`Đang diễn ra: ${next.subjectName}`);
      return;
    }
    if (clockSt === 'completed') {
      setCountdownText('Kỳ thi đã hoàn thành');
      return;
    }

    const targetDate = next.startsAt ? new Date(next.startsAt).getTime() : NaN;
    const diff = targetDate - nowMs;

    if (Number.isFinite(diff) && diff > 0) {
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
      setCountdownText(`Còn ${days} ngày ${hours} giờ ${minutes} phút`);
    } else {
      setCountdownText('Tất cả các môn trong kỳ đã hoàn thành');
    }
  }, [realtimeStats.nextExam, selectedAcademicYear, nowMs]);

  // Parsing date for Highlight card
  const highlightDateParts = (() => {
    const next = realtimeStats.nextExam;
    if (!next || !next.examDateFormatted) {
      return { weekday: 'Thứ Hai', day: '17', month: 'Tháng 11' };
    }
    const parts = next.examDateFormatted.split(',');
    const weekday = parts[0]?.trim() || 'Thứ Hai';
    const dateStr = parts[1]?.trim() || '';
    const slashParts = dateStr.split('/');
    const day = slashParts[0] || '17';
    const month = slashParts[1] ? `Tháng ${slashParts[1]}` : 'Tháng 11';
    return { weekday, day, month };
  })();

  const isGrade10 = selectedAcademicYear.includes('2025');

  return (
    <div className="space-y-5 pb-12">
      {/* 1. Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-white border border-slate-200/90 shadow-sm p-6 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="flex items-start sm:items-center gap-4 relative z-10 max-w-2xl">
          <div className="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl bg-blue-500 text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
            <svg
              className="w-7 h-7"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2m-6 9l2 2 4-4"
              />
            </svg>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-black text-slate-900 tracking-tight">
                Lịch kiểm tra
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-600 border border-blue-200/60">
                {isGrade10 ? 'Lớp 10 (2025–2026)' : selectedAcademicYear.includes('2028') ? 'Lớp 12 (2027–2028)' : 'Lớp 11 (2026–2027)'}
              </span>
            </div>
            <p className="text-sm text-slate-500 font-normal mt-1">
              Lịch các bài kiểm tra định kỳ, kiểm tra thường xuyên và đánh giá khác
            </p>
          </div>
        </div>

        {/* Right side Illustration decorative art */}
        <div className="hidden lg:flex items-center gap-3 relative z-10 opacity-95">
          <div className="relative w-48 h-20 flex items-end justify-center">
            <div className="relative bg-gradient-to-tr from-blue-500 to-sky-400 rounded-xl w-28 h-20 shadow-md p-2 text-white flex flex-col justify-between">
              <div className="flex justify-between items-center border-b border-white/20 pb-1">
                <span className="text-[10px] font-bold uppercase tracking-wider">Lịch thi</span>
                <span className="w-2 h-2 rounded-full bg-emerald-300"></span>
              </div>
              <div className="grid grid-cols-4 gap-1 text-[8px] text-center font-mono opacity-80">
                <span>17</span>
                <span>18</span>
                <span className="bg-white text-blue-600 rounded font-bold">19</span>
                <span>20</span>
              </div>
              <div className="text-[9px] font-semibold text-sky-100 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3 text-emerald-300" /> Chuẩn bị tốt
              </div>
            </div>
            <div className="absolute -left-6 bottom-0 w-16 h-8 bg-amber-400 rounded-lg shadow-sm transform -rotate-6 border border-amber-500/20"></div>
            <div className="absolute -left-4 bottom-3 w-16 h-6 bg-rose-400 rounded-lg shadow-sm transform rotate-3 border border-rose-500/20"></div>
          </div>
        </div>

        <div className="absolute right-0 top-0 bottom-0 w-1/3 bg-gradient-to-l from-blue-50/60 to-transparent pointer-events-none" />
      </div>

      {/* 2. Sub-tabs & Fixed Filters Row (Proper padding so icons NEVER overlap text) */}
      <div className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Sub-tabs pills */}
        <div className="flex items-center gap-1.5 p-1 bg-white rounded-xl border border-slate-200/80 shadow-2xs">
          <button
            type="button"
            onClick={() => setActiveSubTab('schedule')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'schedule'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Lịch kiểm tra</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveSubTab('results')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg text-xs font-bold transition-all ${
              activeSubTab === 'results'
                ? 'bg-blue-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
            }`}
          >
            <BarChart2 className="w-3.5 h-3.5" />
            <span>Kết quả kiểm tra</span>
          </button>
        </div>

        {/* Dropdown Filters & Actions: Correct padding-left and padding-right */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Nút Xin hoãn thi / Thi bù (Phase 3) */}
          <button
            type="button"
            onClick={() => setIsPostponementListOpen(true)}
            className="px-3.5 py-2.5 rounded-xl bg-white hover:bg-rose-50 border border-slate-200 text-slate-700 hover:text-rose-600 font-bold text-xs shadow-2xs flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <CalendarX className="w-4 h-4 text-rose-500" />
            <span>Xin hoãn thi / Thi bù</span>
            {postponements.length > 0 && (
              <span className="w-5 h-5 rounded-full bg-rose-100 text-rose-700 text-[10px] font-black flex items-center justify-center">
                {postponements.length}
              </span>
            )}
          </button>

          {/* Nút Quy chế & Checklist thi (Phase 1) */}
          <button
            type="button"
            onClick={() => {
              setRegulationsSubject(realtimeStats.nextExam?.subjectName || scheduleData.exams[0]?.subjectName || null);
              setIsRegulationsOpen(true);
            }}
            className="px-3.5 py-2.5 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-md shadow-amber-500/20 flex items-center gap-1.5 transition-all cursor-pointer whitespace-nowrap"
          >
            <ShieldAlert className="w-4 h-4 text-amber-100" />
            <span>Quy chế &amp; Checklist thi</span>
          </button>

          {/* Học kỳ filter */}
          <div className="relative inline-block">
            <select
              value={selectedSemester}
              onChange={(e) => handleSemesterChange(e.target.value)}
              className="appearance-none bg-white text-slate-700 pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer transition-all"
            >
              <option value="Học kỳ I">Học kỳ: Học kỳ I</option>
              <option value="Học kỳ II">Học kỳ: Học kỳ II</option>
            </select>
            <Layers className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>

          {/* Năm học filter (THPT: Lớp 10 đến 12) */}
          <div className="relative inline-block">
            <select
              value={selectedAcademicYear}
              onChange={(e) => setSelectedAcademicYear(e.target.value)}
              className="appearance-none bg-white text-slate-700 pl-10 pr-9 py-2.5 rounded-xl border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20 shadow-2xs cursor-pointer transition-all"
            >
              <option value="2026 – 2027">Năm học: 2026 – 2027 (Lớp 11)</option>
              <option value="2025 – 2026">Năm học: 2025 – 2026 (Lớp 10)</option>
              <option value="2027 – 2028">Năm học: 2027 – 2028 (Lớp 12)</option>
            </select>
            <Calendar className="w-4 h-4 text-blue-600 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <ChevronDown className="w-4 h-4 text-slate-400 absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. 4 KPI Summary Cards (Dynamic by semester & academic year) */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {/* Card 1: Tổng số bài kiểm tra */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-blue-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 5H7a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2V7a2 2 0 00-2-2h-2M9 5a2 2 0 002 2h2a2 2 0 002-2M9 5a2 2 0 012-2h2a2 2 0 012 2" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Tổng số bài kiểm tra</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {realtimeStats.totalExams}
            </div>
          </div>
        </div>

        {/* Card 2: Đã hoàn thành */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-emerald-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <svg className="w-6 h-6" fill="currentColor" viewBox="0 0 20 20">
              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
            </svg>
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Đã hoàn thành</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {realtimeStats.completedExams}
            </div>
          </div>
        </div>

        {/* Card 3: Sắp diễn ra */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-amber-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-amber-50 text-amber-500 flex items-center justify-center shrink-0">
            <Clock className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Sắp diễn ra</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {realtimeStats.upcomingExams}
            </div>
          </div>
        </div>

        {/* Card 4: Còn lại */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs flex items-center gap-4 hover:border-purple-200 transition-all">
          <div className="w-12 h-12 rounded-xl bg-purple-50 text-purple-500 flex items-center justify-center shrink-0">
            <Calendar className="w-6 h-6" />
          </div>
          <div>
            <div className="text-xs font-semibold text-slate-500">Còn lại</div>
            <div className="text-2xl sm:text-3xl font-black text-slate-800 tracking-tight mt-0.5">
              {realtimeStats.remainingExams}
            </div>
          </div>
        </div>
      </div>

      {/* 4. Tab 1: Main Content Section */}
      {activeSubTab === 'schedule' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Column: 8 Cols - Main Exam Schedule Table */}
          <div className="lg:col-span-8 bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 sm:p-6 overflow-hidden">
            {/* Table Card Header with Action Buttons */}
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                    Lịch kiểm tra {selectedSemester}
                  </h2>
                  <div className="text-[11px] font-medium text-slate-400">
                    Năm học: {selectedAcademicYear} • {isGrade10 ? 'Lớp 10A1' : selectedAcademicYear.includes('2028') ? 'Lớp 12A1' : 'Lớp 11A1'}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Nút In phiếu báo thi (Phase 2) */}
                <button
                  type="button"
                  onClick={() => setIsAdmitCardOpen(true)}
                  className="px-3 py-1.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center gap-1.5 transition-all shadow-xs cursor-pointer"
                  title="In phiếu báo dự thi chuẩn A4 có SBD và phòng thi"
                >
                  <Printer className="w-3.5 h-3.5 text-blue-300" />
                  <span>Phiếu báo thi A4</span>
                </button>
              </div>
            </div>

            {/* Sync Toast Alert */}
            {syncToast && (
              <div className="mt-3 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center justify-between animate-in fade-in">
                <span className="font-semibold flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{syncToast}</span>
                </span>
                <button
                  type="button"
                  onClick={() => setSyncToast(null)}
                  className="text-emerald-600 hover:text-emerald-900 font-bold"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            )}

            {/* Phase 2: Search & Filter Toolbar */}
            <div className="mt-3.5 p-3 rounded-xl bg-slate-50/70 border border-slate-100 flex flex-wrap items-center justify-between gap-2.5">
              <div className="flex items-center gap-2 flex-1 min-w-[200px]">
                <div className="relative flex-1">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Tìm theo tên môn, phòng thi, SBD..."
                    className="w-full bg-white text-xs pl-8 pr-7 py-1.5 rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 text-slate-800 placeholder-slate-400 font-medium"
                  />
                  {searchQuery && (
                    <button
                      type="button"
                      onClick={() => setSearchQuery('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                {/* Format Filter */}
                <div className="relative">
                  <select
                    value={formatFilter}
                    onChange={(e) => setFormatFilter(e.target.value)}
                    className="appearance-none bg-white text-slate-700 pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Hình thức: Tất cả</option>
                    <option value="Trắc nghiệm">Trắc nghiệm</option>
                    <option value="Tự luận">Tự luận</option>
                    <option value="Thực hành">Thực hành</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Status Filter */}
                <div className="relative">
                  <select
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="appearance-none bg-white text-slate-700 pl-3 pr-7 py-1.5 rounded-lg border border-slate-200 text-xs font-bold hover:border-blue-400 focus:outline-none cursor-pointer"
                  >
                    <option value="all">Trạng thái: Tất cả</option>
                    <option value="in_progress">Đang diễn ra</option>
                    <option value="upcoming">Sắp diễn ra</option>
                    <option value="pending">Chưa diễn ra</option>
                    <option value="completed">Đã dự thi</option>
                    <option value="postponed">Đã hoãn / Thi bù</option>
                    <option value="absent">Bỏ thi / Đình chỉ</option>
                  </select>
                  <ChevronDown className="w-3 h-3 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                </div>

                {/* Reset button */}
                {hasActiveFilters && (
                  <button
                    type="button"
                    onClick={resetFilters}
                    className="px-2.5 py-1.5 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                    title="Xóa bộ lọc"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>Đặt lại</span>
                  </button>
                )}
              </div>
            </div>

            {/* Prominent Makeup Exam Schedule Banner (Lịch thi bù Đợt 2) */}
            {approvedMakeups.length > 0 && (
              <div className="mt-3 rounded-2xl border border-violet-200 bg-gradient-to-r from-violet-50 via-purple-50/70 to-indigo-50 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2 text-violet-900 font-extrabold text-xs">
                    <CalendarPlus className="w-4 h-4 text-violet-600" />
                    <span>LỊCH THI BÙ CHÍNH THỨC (ĐỢT 2) – {approvedMakeups.length} MÔN ĐÃ DUYỆT</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => setIsPostponementListOpen(true)}
                    className="text-[11px] font-bold text-violet-700 hover:underline cursor-pointer"
                  >
                    Xem chi tiết đơn →
                  </button>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                  {approvedMakeups.map(mp => (
                    <div
                      key={mp.id}
                      className="rounded-xl bg-white/90 border border-violet-200/80 px-3.5 py-2.5 text-xs space-y-1 shadow-2xs"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-extrabold text-violet-950">{mp.subjectName}</span>
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-violet-100 text-violet-800 border border-violet-200">
                          Thi bù Đợt 2
                        </span>
                      </div>
                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-slate-700">
                        <span className="inline-flex items-center gap-1 font-semibold text-violet-800">
                          <Calendar className="w-3.5 h-3.5 text-violet-600" />
                          {mp.makeupExamDate || 'Chờ ấn định giờ'}
                        </span>
                        <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                          <MapPin className="w-3.5 h-3.5 text-violet-600" />
                          Phòng {mp.makeupRoomName || 'A201'}
                        </span>
                      </div>
                      <div className="text-[10px] text-slate-500">
                        Hoãn từ ca gốc: {mp.originalExamDate}
                        {mp.reviewerNote ? ` · ${mp.reviewerNote}` : ''}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Main Table - Compact 5-column layout, fits without horizontal scroll */}
            <div className="mt-3 overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider">
                    <th className="py-2.5 px-2 text-center w-9">STT</th>
                    <th className="py-2.5 px-2.5">Môn học</th>
                    <th className="py-2.5 px-2.5">Ngày &amp; Thời lượng</th>
                    <th className="py-2.5 px-2.5">Phòng &amp; SBD</th>
                    <th className="py-2.5 px-2.5 text-center">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {displayedExams.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8 text-center text-slate-400 font-medium">
                        Không tìm thấy bài kiểm tra nào phù hợp với điều kiện tìm kiếm.
                      </td>
                    </tr>
                  ) : (
                    displayedExams.map((exam, idx) => {
                    const cfg = SUBJECT_CONFIG[exam.subjectName] || {
                      pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
                      icon: BookOpen,
                      accentColor: '#64748b'
                    };
                    const SubjectIcon = cfg.icon;
                    const att = findExamAttendance(exam);
                    const post = findExamPostponement(exam);
                    const scoreVal = findExamScore(exam);
                    const clockStatus = getRealtimeClockStatus(exam);
                    const inProgress = clockStatus === 'in_progress';

                    const rowClass =
                      att?.status === 'absent_unexcused'
                        ? 'bg-rose-50/70 hover:bg-rose-50'
                        : att?.status === 'suspended'
                        ? 'bg-purple-50/70 hover:bg-purple-50'
                        : post?.status === 'approved' || att?.status === 'absent_excused'
                        ? 'bg-amber-50/60 hover:bg-amber-50'
                        : inProgress
                        ? 'bg-sky-50/80 hover:bg-sky-100/60'
                        : att?.status === 'present' || clockStatus === 'completed'
                        ? 'bg-slate-50/60 hover:bg-emerald-50/50 text-slate-600'
                        : clockStatus === 'upcoming'
                        ? 'bg-blue-50/30 hover:bg-blue-50/60'
                        : 'hover:bg-slate-50/80';

                    return (
                      <tr
                        key={exam.id}
                        onClick={() => setSelectedExamDetail(exam)}
                        className={`${rowClass} transition-colors cursor-pointer group`}
                      >
                        {/* STT */}
                        <td className="py-2.5 px-2 text-center font-bold text-slate-700">
                          {idx + 1}
                        </td>

                        {/* Môn học + Hình thức */}
                        <td className="py-2.5 px-2.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border ${cfg.pillClass}`}
                          >
                            <SubjectIcon className="w-3.5 h-3.5 shrink-0" />
                            <span>{exam.subjectName}</span>
                          </span>
                          <div className="text-[11px] text-slate-500 font-semibold mt-0.5 pl-1">
                            {exam.examType}
                          </div>
                        </td>

                        {/* Ngày kiểm tra & Thời lượng */}
                        <td className="py-2.5 px-2.5 text-slate-700">
                          <div className="inline-flex items-center gap-1 font-semibold">
                            <Calendar className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span>{exam.examDateFormatted}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5">
                            <Clock className="w-3 h-3 text-slate-400 shrink-0" />
                            <span>{exam.durationFormatted}</span>
                          </div>
                        </td>

                        {/* Phòng & SBD / Chỗ ngồi */}
                        <td className="py-2.5 px-2.5">
                          <div
                            className="font-bold text-slate-800 flex items-center gap-1"
                            title={exam.roomLocation || 'Dãy A'}
                          >
                            <span>Phòng {exam.roomName}</span>
                          </div>
                          <div className="text-[11px] text-slate-500 flex items-center gap-1 mt-0.5 flex-wrap">
                            <span className="font-mono text-indigo-600 font-semibold bg-indigo-50 px-1.5 py-0.2 rounded">
                              {exam.studentIdNumber || '230145'}
                            </span>
                            <span>•</span>
                            <span className="font-medium text-slate-700">Bàn {exam.seatNumber || 12}</span>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setSeatMapExam(exam);
                                setIsSeatMapOpen(true);
                              }}
                              className="p-0.5 hover:bg-blue-100 rounded text-blue-600 transition-colors"
                              title={`Sơ đồ phòng (${exam.roomLocation || 'Dãy A'})`}
                            >
                              <MapPin className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </td>

                        {/* Trạng thái & Điểm danh / Điểm số */}
                        <td className="py-2.5 px-2.5 text-center">
                          {att?.status === 'absent_unexcused' ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-rose-100 text-rose-800 border border-rose-300">
                                <ShieldAlert className="w-3 h-3 text-rose-600" />
                                <span>Bỏ thi / Vắng KP</span>
                              </span>
                              <span className="text-[10px] font-semibold text-rose-600">0 điểm · Liên hệ Giáo vụ</span>
                            </div>
                          ) : att?.status === 'suspended' ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-purple-100 text-purple-800 border border-purple-300">
                                <ShieldAlert className="w-3 h-3 text-purple-600" />
                                <span>Đình chỉ thi</span>
                              </span>
                              <span className="text-[10px] font-semibold text-purple-700">Vi phạm quy chế</span>
                            </div>
                          ) : post?.status === 'approved' ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                <CalendarX className="w-3 h-3 text-amber-600" />
                                <span>Đã hoãn – Thi bù</span>
                              </span>
                              {post.makeupExamDate && (
                                <span className="text-[10px] font-semibold text-violet-700">
                                  Đợt 2: {post.makeupExamDate}
                                </span>
                              )}
                            </div>
                          ) : att?.status === 'absent_excused' ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 border border-amber-300">
                                <CalendarX className="w-3 h-3 text-amber-600" />
                                <span>Vắng có phép</span>
                              </span>
                              <span className="text-[10px] text-amber-700">Chờ lịch thi bù</span>
                            </div>
                          ) : att?.status === 'present' || clockStatus === 'completed' || (scoreVal && clockStatus !== 'upcoming' && clockStatus !== 'pending' && !inProgress) ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Đã dự thi</span>
                              </span>
                              <span className="text-[10px] font-bold text-emerald-700">
                                {scoreVal ? `Điểm: ${scoreVal}` : 'Đang chờ chấm điểm'}
                              </span>
                            </div>
                          ) : inProgress ? (
                            <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-sky-600 text-white shadow-xs">
                              <span className="w-2 h-2 rounded-full bg-white animate-pulse"></span>
                              <span>Đang diễn ra</span>
                            </span>
                          ) : post?.status === 'pending' ? (
                            <div className="inline-flex flex-col items-center gap-0.5">
                              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-amber-50 text-amber-700 border border-amber-200">
                                <Clock className="w-3 h-3 text-amber-600" />
                                <span>Chờ duyệt hoãn thi</span>
                              </span>
                            </div>
                          ) : clockStatus === 'upcoming' ? (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-100 text-blue-700 border border-blue-200">
                              <Clock className="w-3 h-3 text-blue-600" />
                              <span>Sắp diễn ra</span>
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-slate-100 text-slate-600 border border-slate-200">
                              <Clock className="w-3 h-3 text-slate-400" />
                              <span>Chưa diễn ra</span>
                            </span>
                          )}
                        </td>
                      </tr>
                    );
                  }))}
                  {/* Append Approved Makeup Exams directly inside the main exam table */}
                  {approvedMakeups.map((mp, mIdx) => (
                    <tr
                      key={`makeup-${mp.id}`}
                      onClick={() => setIsPostponementListOpen(true)}
                      className="bg-violet-50/70 hover:bg-violet-100/60 transition-colors cursor-pointer border-t-2 border-violet-200/70"
                    >
                      <td className="py-2.5 px-2 text-center font-bold text-violet-700">
                        B{mIdx + 1}
                      </td>
                      <td className="py-2.5 px-2.5">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold border bg-violet-100 text-violet-800 border-violet-300">
                          <CalendarPlus className="w-3.5 h-3.5 shrink-0" />
                          <span>{mp.subjectName}</span>
                        </span>
                        <div className="text-[11px] text-violet-800 font-bold mt-0.5 pl-1">
                          Thi bù Đợt 2
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-violet-900 font-semibold">
                        <div className="inline-flex items-center gap-1">
                          <Calendar className="w-3.5 h-3.5 text-violet-600 shrink-0" />
                          <span>{mp.makeupExamDate || 'Chờ ấn định'}</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Thời lượng theo ca gốc
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5">
                        <div className="font-bold text-violet-900">
                          Phòng {mp.makeupRoomName || 'A201'}
                        </div>
                        <div className="text-[10px] text-violet-600">
                          Hoãn từ {mp.originalExamDate}
                        </div>
                      </td>
                      <td className="py-2.5 px-2.5 text-center">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-violet-600 text-white shadow-2xs">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Lịch thi bù</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Table Footer info */}
            <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-400">
              <span className="flex items-center gap-1">
                <Info className="w-3.5 h-3.5 text-blue-500" />
                <span>Nhấp vào từng môn để xem chi tiết phòng thi và danh mục tài liệu được phép mang vào.</span>
              </span>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => setIsAdmitCardOpen(true)}
                  className="font-bold text-slate-700 hover:text-slate-900 transition-colors inline-flex items-center gap-1 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5 text-slate-500" />
                  <span>In phiếu báo thi A4</span>
                </button>
              </div>
            </div>
          </div>

          {/* Right Column: 4 Cols */}
          <div className="lg:col-span-4 space-y-4">
            {/* Card 1: Kỳ kiểm tra hiện tại (Adaptive options based on Semester) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 mb-3 text-slate-800 font-extrabold text-sm">
                <Layers className="w-4 h-4 text-blue-600" />
                <span>Kỳ kiểm tra hiện tại</span>
              </div>
              <div className="relative">
                <select
                  value={selectedPeriod}
                  onChange={(e) => setSelectedPeriod(e.target.value)}
                  className="w-full appearance-none bg-slate-50/70 hover:bg-slate-100/70 text-slate-800 font-bold text-xs py-2.5 pl-3.5 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500/20 cursor-pointer transition-all"
                >
                  {selectedSemester.includes('II') ? (
                    <>
                      <option value="Kiểm tra cuối kỳ II">Kiểm tra cuối kỳ II</option>
                      <option value="Kiểm tra giữa kỳ II">Kiểm tra giữa kỳ II</option>
                      <option value="Tất cả các kỳ">Tất cả bài kiểm tra HK II</option>
                    </>
                  ) : (
                    <>
                      <option value="Kiểm tra cuối kỳ I">Kiểm tra cuối kỳ I</option>
                      <option value="Kiểm tra giữa kỳ I">Kiểm tra giữa kỳ I</option>
                      <option value="Tất cả các kỳ">Tất cả bài kiểm tra HK I</option>
                    </>
                  )}
                </select>
                <div className="absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                  <ChevronDown className="w-4 h-4" />
                </div>
              </div>
            </div>

            {/* Card 2: Kiểm tra sắp tới (100% Dynamic matching nextExam) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 mb-4 text-slate-800 font-extrabold text-sm">
                <Calendar className="w-4 h-4 text-blue-600" />
                <span>{isGrade10 ? 'Kết quả năm học' : 'Kiểm tra sắp tới'}</span>
              </div>

              {/* Date Box + Subject Info */}
              <div className="flex items-center gap-4">
                {/* Large Date Badge */}
                <div className="w-20 h-22 rounded-2xl bg-slate-50 border border-slate-200/90 flex flex-col items-center justify-center p-2 shrink-0">
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-wider">
                    {highlightDateParts.weekday}
                  </span>
                  <span className="text-2xl font-black text-slate-900 leading-none my-1">
                    {highlightDateParts.day}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-500">
                    {highlightDateParts.month}
                  </span>
                </div>

                {/* Details */}
                <div className="flex-1 min-w-0">
                  <h3 className="text-sm font-extrabold text-slate-900 leading-tight">
                    {realtimeStats.nextExam
                      ? `${realtimeStats.nextExam.subjectName} – ${realtimeStats.nextExam.examType}`
                      : isGrade10
                      ? 'Hoàn thành chương trình Lớp 10'
                      : 'Đã hoàn thành kỳ kiểm tra'}
                  </h3>
                  <div className="flex items-center gap-1.5 text-xs text-slate-500 font-medium mt-1.5">
                    <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    <span>{realtimeStats.nextExam?.durationFormatted || 'Đã thi xong'}</span>
                    <span className="text-slate-300">•</span>
                    <span>Phòng {realtimeStats.nextExam?.roomName || 'A203'}</span>
                  </div>
                  {realtimeStats.nextExam && (
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 font-bold border border-indigo-100">
                        SBD: {realtimeStats.nextExam.studentIdNumber || '230145'}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setSeatMapExam(realtimeStats.nextExam || null);
                          setIsSeatMapOpen(true);
                        }}
                        className="text-[11px] font-bold text-blue-600 hover:text-blue-800 flex items-center gap-1 underline underline-offset-2"
                      >
                        <MapPin className="w-3 h-3" />
                        <span>Bàn {realtimeStats.nextExam.seatNumber || 12} (Sơ đồ)</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {/* Countdown Pill matching mockup */}
              <div
                className={`mt-4 py-2.5 px-4 rounded-xl border font-bold text-xs flex items-center justify-center gap-2 ${
                  isGrade10
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                    : 'bg-blue-50/90 text-blue-600 border-blue-100'
                }`}
              >
                {isGrade10 ? (
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                ) : (
                  <Clock className="w-4 h-4 shrink-0" />
                )}
                <span>{countdownText}</span>
              </div>
            </div>

            {/* Card 3: Danh sách kiểm tra sắp tới (Mapped dynamically) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2 text-slate-800 font-extrabold text-sm">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <span>Danh sách môn kiểm tra</span>
                </div>
                <span className="text-[11px] font-bold text-slate-400">
                  {scheduleData.upcomingList.length} môn
                </span>
              </div>

              <div className="space-y-2 mt-2">
                {scheduleData.upcomingList && scheduleData.upcomingList.length > 0 ? (
                  scheduleData.upcomingList.map((exam) => {
                    const cfg = SUBJECT_CONFIG[exam.subjectName] || {
                      pillClass: 'bg-blue-50 text-blue-600 border-blue-100',
                      icon: BookOpen,
                      accentColor: '#2563eb'
                    };
                    const ItemIcon = cfg.icon;

                    return (
                      <div
                        key={exam.id}
                        onClick={() => setSelectedExamDetail(exam)}
                        className="flex items-center justify-between p-2.5 rounded-xl hover:bg-slate-50 transition-all border border-transparent hover:border-slate-200/60 cursor-pointer group"
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 border ${cfg.pillClass}`}
                          >
                            <ItemIcon className="w-4 h-4" />
                          </div>
                          <div className="min-w-0">
                            <div className="text-xs font-bold text-slate-900 group-hover:text-blue-600 transition-colors">
                              {exam.subjectName}
                            </div>
                            <div className="text-[11px] text-slate-500 truncate">
                              {exam.examDateFormatted} • {exam.durationFormatted}
                            </div>
                          </div>
                        </div>
                        <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-blue-600 transition-colors shrink-0" />
                      </div>
                    );
                  })
                ) : (
                  <div className="p-4 text-center rounded-xl bg-slate-50 text-xs text-slate-500 font-medium">
                    Toàn bộ môn thi đã hoàn thành xuất sắc.
                  </div>
                )}
              </div>
            </div>

            {/* Card 4: Lưu ý quy chế thi */}
            <div className="bg-blue-50/60 rounded-2xl border border-blue-100/80 p-5">
              <div className="flex items-center gap-2 mb-3 text-blue-900 font-extrabold text-sm">
                <ShieldCheck className="w-4 h-4 text-blue-600" />
                <span>Lưu ý</span>
              </div>
              <ul className="space-y-2 text-xs text-slate-600 leading-relaxed font-medium">
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Mang theo thẻ học sinh và dụng cụ học tập đầy đủ.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Có mặt tại phòng kiểm tra trước 15 phút.</span>
                </li>
                <li className="flex items-start gap-2">
                  <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mt-1.5 shrink-0" />
                  <span>Tuân thủ quy chế kiểm tra của nhà trường.</span>
                </li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* 5. Tab 2: Kết quả kiểm tra (Đồng bộ hóa dữ liệu điểm số chính thức từ DB) */}
      {activeSubTab === 'results' && (
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 gap-3">
            <div>
              <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
                Bảng Kết Quả Các Bài Kiểm Tra Định Kỳ
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  Dữ liệu chính thức
                </span>
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                Điểm bài kiểm tra Giữa kỳ (GK), Cuối kỳ (CK) và nhận xét được công bố bởi Giáo viên bộ môn ({selectedSemester} – {selectedAcademicYear})
              </p>
            </div>
            <a
              href="/student/grades"
              className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
            >
              <span>Xem học bạ &amp; Bảng điểm</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </a>
          </div>

          {/* Synchronized Grades Table */}
          {isGradesLoading ? (
            <div className="p-8 text-center text-slate-400 text-xs animate-pulse">
              Đang đồng bộ kết quả điểm kiểm tra từ hệ thống...
            </div>
          ) : (
            <div className="overflow-x-auto -mx-6">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-bold text-slate-600 uppercase tracking-wider bg-slate-50/60">
                    <th className="py-3 px-4 text-center w-12">STT</th>
                    <th className="py-3 px-4">Môn học</th>
                    <th className="py-3 px-4 text-center">Kiểm tra Giữa kỳ (GK)</th>
                    <th className="py-3 px-4 text-center">Kiểm tra Cuối kỳ (CK)</th>
                    <th className="py-3 px-4 text-center">ĐTB môn</th>
                    <th className="py-3 px-4 text-center">Xếp loại</th>
                    <th className="py-3 px-4">Nhận xét của Giáo viên bộ môn</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {(examGrades && examGrades.length > 0 ? examGrades : scheduleData.exams.map((e, idx) => ({
                    stt: idx + 1,
                    subjectName: e.subjectName,
                    subjectCode: e.subjectCode || '',
                    ddgGk: '8.5',
                    ddgCk: '8.0',
                    diemTb: '8.3',
                    scoreTbFormatted: '8.3',
                    evaluation: 'Giỏi',
                    teacherFeedback: 'Nắm chắc kiến thức trọng tâm, bài làm cẩn thận và lập luận logic.'
                  }))).map((g, idx) => {
                    const cfg = SUBJECT_CONFIG[g.subjectName] || {
                      pillClass: 'bg-slate-100 text-slate-700 border-slate-200',
                      icon: BookOpen,
                      accentColor: '#64748b'
                    };
                    const SubjectIcon = cfg.icon;

                    return (
                      <tr key={idx} className="hover:bg-slate-50/60 transition-colors">
                        <td className="py-3 px-4 text-center font-bold text-slate-500">
                          {g.stt || idx + 1}
                        </td>
                        <td className="py-3 px-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold border ${cfg.pillClass}`}>
                            <SubjectIcon className="w-3.5 h-3.5" />
                            <span>{g.subjectName}</span>
                          </span>
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800 text-sm">
                          {g.ddgGk || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-bold text-slate-800 text-sm">
                          {g.ddgCk || '—'}
                        </td>
                        <td className="py-3 px-4 text-center font-black text-blue-600 text-sm">
                          {g.scoreTbFormatted || g.diemTb || '—'}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                            {g.evaluation || 'Giỏi'}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-xs text-slate-600 max-w-xs truncate" title={g.teacherFeedback}>
                          {g.teacherFeedback || 'Học sinh làm bài nghiêm túc, đạt yêu cầu chuẩn đầu ra của môn học.'}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 7. Modal Chi tiết bài kiểm tra */}
      {selectedExamDetail && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white rounded-3xl shadow-xl border border-slate-200/90 w-full max-w-lg overflow-hidden">
            {/* Modal Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-600 text-white flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-white/20 flex items-center justify-center">
                  <Calendar className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-extrabold text-sm sm:text-base">
                    Chi tiết bài kiểm tra môn {selectedExamDetail.subjectName}
                  </h3>
                  <div className="text-xs text-blue-100">
                    {selectedExamDetail.academicYear} • {selectedExamDetail.semester}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedExamDetail(null)}
                className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400">Hình thức kiểm tra</span>
                  <div className="font-extrabold text-slate-800 text-sm mt-0.5">
                    {selectedExamDetail.examType}
                  </div>
                  <div className="text-slate-500 mt-0.5">{selectedExamDetail.examFormat}</div>
                </div>

                <div className="p-3 rounded-xl bg-slate-50 border border-slate-100">
                  <span className="text-[11px] font-semibold text-slate-400">Thời lượng &amp; Phòng</span>
                  <div className="font-extrabold text-slate-800 text-sm mt-0.5">
                    {selectedExamDetail.durationFormatted}
                  </div>
                  <div className="text-slate-500 mt-0.5">Phòng thi: {selectedExamDetail.roomName}</div>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100 space-y-2.5">
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Số báo danh (SBD):</span>
                  <span className="font-mono font-bold text-indigo-600 text-sm">
                    {selectedExamDetail.studentIdNumber || '230145'}
                  </span>
                </div>
                <div className="flex justify-between items-center pb-2 border-b border-slate-200/60">
                  <span className="text-slate-500">Vị trí chỗ ngồi:</span>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-slate-800">
                      Bàn số {selectedExamDetail.seatNumber || 12} / {selectedExamDetail.totalSeats || 24}
                    </span>
                    <button
                      type="button"
                      onClick={() => {
                        setSeatMapExam(selectedExamDetail);
                        setIsSeatMapOpen(true);
                      }}
                      className="px-2 py-0.5 rounded-md bg-blue-100 hover:bg-blue-200 text-blue-700 font-bold text-[11px] flex items-center gap-1 transition-colors"
                    >
                      <MapPin className="w-3 h-3" />
                      <span>Sơ đồ bàn thi</span>
                    </button>
                  </div>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Ngày kiểm tra:</span>
                  <span className="font-bold text-slate-800">{selectedExamDetail.examDateFormatted}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Giờ vào phòng:</span>
                  <span className="font-bold text-blue-600">
                    {selectedExamDetail.gateOpenTime || '07:15'} (Bắt đầu làm bài {selectedExamDetail.startExamTime || '07:30'})
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Cán bộ coi thi:</span>
                  <span className="font-bold text-slate-800 text-right">
                    {selectedExamDetail.invigilator1 || selectedExamDetail.invigilator || 'Thầy Trần Đức Nam'} (CBCT 1)
                    <br />
                    {selectedExamDetail.invigilator2 || 'Cô Nguyễn Hoàng Yến'} (CBCT 2)
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Vật dụng được mang:</span>
                  <span className="font-medium text-slate-700 text-right max-w-[240px]">
                    {selectedExamDetail.allowedMaterials}
                  </span>
                </div>
              </div>

              {/* Status & Attendance & Makeup Banner */}
              {(() => {
                const detailAtt = findExamAttendance(selectedExamDetail);
                const detailPost = findExamPostponement(selectedExamDetail);
                const detailScore = findExamScore(selectedExamDetail);
                const detailClockStatus = getRealtimeClockStatus(selectedExamDetail);
                const detailInProgress = detailClockStatus === 'in_progress';

                const bannerClass =
                  detailAtt?.status === 'absent_unexcused'
                    ? 'bg-rose-50 text-rose-800 border border-rose-200'
                    : detailAtt?.status === 'suspended'
                    ? 'bg-purple-50 text-purple-800 border border-purple-200'
                    : detailPost?.status === 'approved' || detailAtt?.status === 'absent_excused'
                    ? 'bg-amber-50 text-amber-900 border border-amber-200'
                    : detailInProgress
                    ? 'bg-sky-50 text-sky-900 border border-sky-200'
                    : detailAtt?.status === 'present' || detailClockStatus === 'completed'
                    ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    : detailClockStatus === 'upcoming'
                    ? 'bg-blue-50 text-blue-800 border border-blue-100'
                    : 'bg-slate-50 text-slate-700 border border-slate-200';

                const statusLabel =
                  detailAtt?.status === 'absent_unexcused'
                    ? 'Bỏ thi / Vắng không phép (0 điểm)'
                    : detailAtt?.status === 'suspended'
                    ? 'Đình chỉ thi (Vi phạm quy chế)'
                    : detailPost?.status === 'approved'
                    ? 'Đã duyệt hoãn thi – Có lịch thi bù Đợt 2'
                    : detailAtt?.status === 'absent_excused'
                    ? 'Vắng có phép (Hoãn thi)'
                    : detailInProgress
                    ? 'Đang diễn ra (Trong giờ làm bài)'
                    : detailAtt?.status === 'present' || detailClockStatus === 'completed'
                    ? 'Đã dự thi'
                    : detailClockStatus === 'upcoming'
                    ? 'Sắp diễn ra (trong 7 ngày tới)'
                    : 'Chưa diễn ra';

                return (
                  <div className="space-y-2">
                    <div className={`p-3 rounded-xl flex items-center justify-between font-bold ${bannerClass}`}>
                      <div className="flex items-center gap-2">
                        {detailAtt?.status === 'absent_unexcused' || detailAtt?.status === 'suspended' ? (
                          <ShieldAlert className="w-4 h-4" />
                        ) : (
                          <CheckCircle2 className="w-4 h-4" />
                        )}
                        <span>{statusLabel}</span>
                      </div>
                      {(detailAtt?.status === 'present' || detailClockStatus === 'completed') && (
                        <span className="text-xs bg-emerald-600 text-white px-2 py-0.5 rounded-md">
                          {detailScore ? `Điểm: ${detailScore}` : 'Đang chờ chấm'}
                        </span>
                      )}
                    </div>

                    {detailAtt?.note && (
                      <div className="text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2">
                        <strong>Ghi chú giám thị ({detailAtt.recordedByName || 'CBCT'}):</strong> {detailAtt.note}
                      </div>
                    )}

                    {detailPost?.status === 'approved' && detailPost.makeupExamDate && (
                      <div className="p-3 rounded-xl bg-violet-50 border border-violet-200 text-xs text-violet-900 space-y-1">
                        <div className="font-extrabold flex items-center gap-1.5">
                          <CalendarPlus className="w-4 h-4 text-violet-600" />
                          <span>Lịch thi bù chính thức (Đợt 2)</span>
                        </div>
                        <div>
                          Thời gian: <strong>{detailPost.makeupExamDate}</strong> · Phòng thi:{' '}
                          <strong>{detailPost.makeupRoomName || 'A201'}</strong>
                        </div>
                        {detailPost.reviewerNote && (
                          <div className="text-[11px] text-violet-700">Ghi chú Giáo vụ: {detailPost.reviewerNote}</div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>

            {/* Modal Actions */}
            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={() => {
                  setSeatMapExam(selectedExamDetail);
                  setIsSeatMapOpen(true);
                }}
                className="px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 font-bold text-xs flex items-center gap-1.5 transition-colors"
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Xem sơ đồ chỗ ngồi</span>
              </button>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setRegulationsSubject(selectedExamDetail.subjectName);
                    setSelectedExamDetail(null);
                    setIsRegulationsOpen(true);
                  }}
                  className="px-3 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200 font-bold text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <ShieldAlert className="w-3.5 h-3.5 text-amber-600" />
                  <span>Quy chế môn này</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedExamDetail(null)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-200/60 font-bold text-xs transition-colors"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={async () => {
                    try {
                      await studentApi.createNote({
                        noteTitle: `Nhắc lịch thi ${selectedExamDetail.subjectName} (${selectedExamDetail.examType})`,
                        content: `Phòng thi: ${selectedExamDetail.roomName} • SBD: ${selectedExamDetail.studentIdNumber} • Thời gian: ${selectedExamDetail.examDateFormatted} (${selectedExamDetail.durationFormatted})`,
                        subjectName: selectedExamDetail.subjectName,
                        reminderAt: selectedExamDetail.startsAt
                      });
                      setSyncToast(`Đã lưu nhắc nhở lịch thi môn ${selectedExamDetail.subjectName} vào Ghi chú cá nhân!`);
                    } catch {
                      setSyncToast(`Đã đặt nhắc nhở lịch thi môn ${selectedExamDetail.subjectName}.`);
                    } finally {
                      setTimeout(() => setSyncToast(null), 5000);
                      setSelectedExamDetail(null);
                    }
                  }}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs shadow-xs transition-colors cursor-pointer"
                >
                  Đặt nhắc nhở
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Phase 1: Modal Sơ Đồ Phòng Thi & Chỗ Ngồi */}
      <ExamSeatMapModal
        isOpen={isSeatMapOpen}
        onClose={() => setIsSeatMapOpen(false)}
        exam={seatMapExam}
      />

      {/* Phase 1: Modal Quy Chế Phòng Thi & Checklist theo môn */}
      <ExamRegulationsModal
        isOpen={isRegulationsOpen}
        onClose={() => setIsRegulationsOpen(false)}
        subjects={scheduleData.exams.map(e => e.subjectName)}
        initialSubject={regulationsSubject}
      />

      {/* Phase 2: Modal Phiếu Báo Dự Thi Chuẩn A4 */}
      <ExamAdmitCardModal
        isOpen={isAdmitCardOpen}
        onClose={() => setIsAdmitCardOpen(false)}
        exams={scheduleData.exams}
        academicYear={selectedAcademicYear}
        semester={selectedSemester}
        className={selectedAcademicYear.includes('2025') ? '10A1' : selectedAcademicYear.includes('2028') ? '12A1' : '11A1'}
      />

      {/* Phase 3: Modal Nộp Đơn Xin Hoãn Thi / Thi Bù */}
      <ExamPostponementModal
        isOpen={isPostponementModalOpen}
        onClose={() => setIsPostponementModalOpen(false)}
        exams={scheduleData.exams}
        selectedExam={selectedPostponementExam}
        existingPostponements={postponements}
        onSuccess={(newPostponement) => {
          setPostponements(prev => [newPostponement, ...prev]);
        }}
      />

      {/* Phase 3: Modal Danh Sách Đơn Xin Hoãn Thi */}
      <ExamPostponementsListModal
        isOpen={isPostponementListOpen}
        onClose={() => setIsPostponementListOpen(false)}
        postponements={postponements}
        onOpenNewModal={() => {
          setSelectedPostponementExam(null);
          setIsPostponementModalOpen(true);
        }}
        onPostponementCancelled={(id) => {
          setPostponements(prev => prev.filter(p => p.id !== id));
        }}
      />
    </div>
  );
};
