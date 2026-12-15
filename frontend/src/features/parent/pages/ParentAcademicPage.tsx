import React, { useState, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { 
  ChildGradesSummary, 
  ChildTimetableItem, 
  ChildExamItem
} from '../types/parent.types';
import { 
  BookOpen, 
  Calendar, 
  BarChart2, 
  FileText, 
  Star, 
  Medal, 
  Check, 
  ChevronDown, 
  User, 
  Clock, 
  MapPin, 
  PieChart, 
  X,
  Search,
  AlertTriangle,
  TrendingUp,
  Printer,
  MessageSquare,
  Send,
  CheckCircle2,
  ClipboardCheck
} from 'lucide-react';

interface ParentAcademicPageProps {
  onNavigate?: (route: string) => void;
}

export const ParentAcademicPage: React.FC<ParentAcademicPageProps> = ({ onNavigate }) => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();

  // Navigation tab (supports deep-linking via ?tab=timetable | exams | evaluations | homework)
  const [activeTab, setActiveTab] = useState<'grades' | 'timetable' | 'exams' | 'evaluations' | 'homework'>(() => {
    const param = new URLSearchParams(window.location.search).get('tab');
    if (param === 'timetable' || param === 'exams' || param === 'evaluations' || param === 'homework') {
      return param;
    }
    return 'grades';
  });
  const [homeworkFilter, setHomeworkFilter] = useState<'all' | 'pending' | 'submitted'>('all');
  const [homeworkItems, setHomeworkItems] = useState<Array<{
    id: string;
    title: string;
    subject: string;
    className: string;
    teacher: string;
    dueDate: string;
    dueTime: string;
    description: string;
    status: 'pending' | 'submitted';
    submittedAt?: string | null;
    grade?: number | null;
    teacherFeedback?: string | null;
    isReminded: boolean;
  }>>([]);
  const [remindingId, setRemindingId] = useState<string | null>(null);

  // Filters state
  const [selectedYear, setSelectedYear] = useState('2025 – 2026');
  const [selectedSemester, setSelectedSemester] = useState('Học kỳ I');
  const [isChildDropdownOpen, setIsChildDropdownOpen] = useState(false);

  // Timetable weekday selector inside widget
  const [selectedWeekday, setSelectedWeekday] = useState<number>(2); // 2: Thứ 2

  // Data states
  const [grades, setGrades] = useState<ChildGradesSummary | null>(null);
  const [timetable, setTimetable] = useState<ChildTimetableItem[]>([]);
  const [exams, setExams] = useState<ChildExamItem[]>([]);

  // Modal for "Xem chi tiết cả năm"
  const [isYearModalOpen, setIsYearModalOpen] = useState(false);

  // Phase 1: Subject search & filter
  const [subjectSearch, setSubjectSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | 'attention' | 'strength'>('all');

  // Phase 2: Quick teacher reply modal
  const [replyTarget, setReplyTarget] = useState<{ subjectName: string; teacherName: string } | null>(null);
  const [replyText, setReplyText] = useState('');
  const [isSendingReply, setIsSendingReply] = useState(false);
  const [replySuccess, setReplySuccess] = useState('');

  const handleSendTeacherReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !replyTarget || !replyText.trim()) return;
    setIsSendingReply(true);
    try {
      let targetTeacherId: string | undefined;
      let targetTeacherName = replyTarget.teacherName;
      let targetTeacherRole: string | undefined;
      try {
        const conversations = await parentApi.getTeacherConversations(selectedChild.studentId);
        const match = conversations.find(
          (t) =>
            t.teacherName.toLowerCase().includes(replyTarget.teacherName.toLowerCase()) ||
            (t.subject && t.subject.toLowerCase().includes(replyTarget.subjectName.toLowerCase()))
        ) || conversations[0];
        targetTeacherId = match?.teacherId;
        if (match?.teacherName) targetTeacherName = match.teacherName;
        targetTeacherRole = match?.role;
      } catch {
        // fallback to default routing
      }

      await parentApi.sendTeacherMessage(
        selectedChild.studentId,
        `[Trao đổi môn ${replyTarget.subjectName} - ${replyTarget.teacherName}] ${replyText.trim()}`,
        targetTeacherId || '',
        targetTeacherName,
        targetTeacherRole
      );
      setReplySuccess('Đã gửi phản hồi tới giáo viên thành công!');
      setReplyText('');
      setTimeout(() => {
        setReplySuccess('');
        setReplyTarget(null);
      }, 1300);
    } finally {
      setIsSendingReply(false);
    }
  };

  // Fetch data
  useEffect(() => {
    if (!selectedChild) return;

    let isMounted = true;
    const fetchAcademicData = async () => {
      try {
        const [grdData, ttData, exData, hwData] = await Promise.all([
          parentApi.getChildGrades(selectedChild.studentId, selectedSemester, selectedYear),
          parentApi.getChildTimetable(selectedChild.studentId),
          parentApi.getChildExams(selectedChild.studentId),
          parentApi.getChildHomework(selectedChild.studentId)
        ]);

        if (isMounted) {
          setGrades(grdData);
          setTimetable(ttData);
          setExams(exData);
          setHomeworkItems(hwData);
        }
      } catch (err) {
        console.error('Lỗi khi tải dữ liệu học tập:', err);
      }
    };

    fetchAcademicData();
    return () => {
      isMounted = false;
    };
  }, [selectedChild, selectedSemester, selectedYear]);

  // Timetable items for selected weekday
  const currentDaySchedule = timetable.filter(t => t.weekday === selectedWeekday);

  // Calculation for donut chart
  const subjectsList = grades?.subjects || [];
  const totCount = subjectsList.length || 6;
  const totSubjects = subjectsList.filter(s => s.evaluation === 'Tốt').length;
  const khaSubjects = subjectsList.filter(s => s.evaluation === 'Khá').length;
  const datSubjects = subjectsList.filter(s => s.evaluation === 'Đạt').length;
  const chuaDatSubjects = subjectsList.filter(s => s.evaluation === 'Chưa đạt').length;

  const totPct = totCount > 0 ? ((totSubjects / totCount) * 100).toFixed(1) : '66.7';
  const khaPct = totCount > 0 ? ((khaSubjects / totCount) * 100).toFixed(1) : '33.3';

  const filteredSubjects = subjectsList.filter((sub) => {
    if (subjectFilter === 'attention' && sub.averageScore >= 6.5) return false;
    if (subjectFilter === 'strength' && sub.averageScore < 8.0) return false;
    if (subjectSearch.trim()) {
      return sub.subjectName.toLowerCase().includes(subjectSearch.trim().toLowerCase());
    }
    return true;
  });

  const attentionCount = subjectsList.filter((s) => s.averageScore > 0 && s.averageScore < 6.5).length;
  const strengthCount = subjectsList.filter((s) => s.averageScore >= 8.0).length;

  return (
    <div className="space-y-4 pb-12 font-sans select-none">
      {/* 1. TOP BANNER (Exact layout matching image) */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-[#EBF5FF] via-[#E2F0FE] to-[#DCEEFE] p-4 sm:p-5 shadow-xs">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Left: Book Icon + Title */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-blue-100/90 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
              <BookOpen className="w-7 h-7" />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-[#0F2D5C] tracking-tight">
                Học tập
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-normal mt-0.5">
                Theo dõi kết quả học tập, thời khóa biểu và lịch kiểm tra của con em.
              </p>
            </div>
          </div>

          {/* Right: Illustration with graduation cap on books and ribbon certificate */}
          <div className="hidden lg:flex items-center shrink-0 pr-4">
            <div className="relative w-44 h-22 flex items-center justify-center">
              {/* Green leaf / foliage background */}
              <div className="absolute right-0 w-16 h-16 bg-emerald-400 rounded-full blur-xl opacity-60" />
              <div className="absolute right-2 w-7 h-12 bg-emerald-500 rounded-t-full transform rotate-12 opacity-80" />
              <div className="absolute left-1 w-6 h-10 bg-emerald-600 rounded-t-full transform -rotate-12 opacity-75" />

              {/* Stack of books */}
              <div className="absolute bottom-2 w-28 h-5 bg-amber-400 border border-amber-500 rounded-sm shadow-xs" />
              <div className="absolute bottom-5 w-24 h-5 bg-sky-200 border border-sky-300 rounded-sm shadow-xs" />

              {/* Graduation Cap */}
              <div className="absolute top-0 w-20 h-10 flex flex-col items-center z-10">
                <div className="w-18 h-4 bg-blue-600 transform -rotate-6 rounded-xs shadow-md" />
                <div className="w-8 h-4 bg-blue-700 rounded-b-md -mt-1" />
                {/* Golden tassel */}
                <div className="absolute right-2 top-2.5 w-1.5 h-6 bg-amber-400 rounded-full" />
              </div>

              {/* Certificate Scroll with red ribbon */}
              <div className="absolute -left-1 bottom-1 w-8 h-8 bg-amber-100 border border-amber-300 rounded-md transform -rotate-12 shadow-sm flex items-center justify-center">
                <div className="w-2 h-2 rounded-full bg-red-500" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. FILTER BAR: CHỌN CON EM + NĂM HỌC + HỌC KỲ */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-white/70 p-1.5 rounded-2xl">
        {/* Item 1: Chọn con em */}
        <div className="flex items-center gap-2.5">
          <div className="flex items-center gap-2 text-[#0F2D5C] font-bold text-sm">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <span>Chọn con em:</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setIsChildDropdownOpen(!isChildDropdownOpen)}
              className="flex items-center gap-2.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-full shadow-2xs transition-all cursor-pointer"
            >
              <img
                src={selectedChild?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                alt={selectedChild?.fullName || 'Học sinh'}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-blue-500"
              />
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                {selectedChild?.fullName} – {selectedChild?.className}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isChildDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {isChildDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                  Danh sách con em
                </div>
                {childrenList.map((c) => {
                  const isSelected = selectedChild?.studentId === c.studentId;
                  return (
                    <button
                      key={c.studentId}
                      onClick={() => {
                        setSelectedChild(c);
                        setIsChildDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-50/80 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <img
                        src={c.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                        alt={c.fullName}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs truncate ${isSelected ? 'font-bold text-blue-700' : 'font-semibold text-slate-800'}`}>
                            {c.fullName}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 bg-blue-100 text-blue-700 rounded-full">
                            {c.className}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Mã: {c.studentCode} • {c.relationship}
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

        {/* Item 2 & 3: Năm học + Học kỳ Dropdowns */}
        <div className="flex items-center gap-3">
          {/* Năm học */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600 flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-blue-600" />
              Năm học:
            </span>
            <select
              value={selectedYear}
              onChange={(e) => setSelectedYear(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:outline-none focus:border-blue-400 cursor-pointer"
            >
              <option value="2025 – 2026">2025 – 2026</option>
              <option value="2024 – 2025">2024 – 2025</option>
              <option value="2023 – 2024">2023 – 2024</option>
            </select>
          </div>

          {/* Học kỳ */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-600">Học kỳ:</span>
            <select
              value={selectedSemester}
              onChange={(e) => setSelectedSemester(e.target.value)}
              className="px-3 py-1.5 bg-white border border-slate-200 rounded-xl text-xs font-bold text-slate-800 shadow-2xs focus:outline-none focus:border-blue-400 cursor-pointer"
            >
              <option value="Học kỳ I">Học kỳ I</option>
              <option value="Học kỳ II">Học kỳ II</option>
              <option value="Cả năm">Cả năm</option>
            </select>
          </div>
        </div>
      </div>

      {/* 3. NAVIGATION TABS (4 Horizontal Pills) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('grades')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'grades'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <BarChart2 className="w-3.5 h-3.5" />
          <span>Kết quả học tập</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('timetable')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'timetable'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Calendar className="w-3.5 h-3.5" />
          <span>Thời khóa biểu</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('exams')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'exams'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          <span>Lịch kiểm tra</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('evaluations')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'evaluations'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Star className="w-3.5 h-3.5" />
          <span>Nhận xét &amp; Đánh giá</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('homework')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'homework'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Bài tập &amp; Ôn thi</span>
        </button>
      </div>

      {/* 4. TAB 1: KẾT QUẢ HỌC TẬP (Matching exact screenshot layout) */}
      {activeTab === 'grades' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* ==================== LEFT COLUMN (8 of 12 cols) ==================== */}
          <div className="lg:col-span-8 space-y-4">
            {/* CARD 1: KẾT QUẢ HỌC TẬP - BẢNG ĐIỂM CHI TIẾT */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              {/* Header */}
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <div className="w-6 h-6 rounded-full bg-amber-100 text-amber-600 flex items-center justify-center">
                    <Medal className="w-4 h-4" />
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                    Kết quả học tập – {selectedSemester}
                  </h3>
                </div>

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer print:hidden"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>In / Lưu PDF</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setIsYearModalOpen(true)}
                    className="text-xs font-bold text-blue-600 hover:text-blue-700 transition-colors cursor-pointer"
                  >
                    Xem chi tiết cả năm →
                  </button>
                </div>
              </div>

              {/* Phase 1: Search & Filter Strip */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 mb-3">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSubjectFilter('all')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors ${
                      subjectFilter === 'all'
                        ? 'bg-slate-900 text-white'
                        : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                    }`}
                  >
                    Tất cả ({subjectsList.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjectFilter('attention')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                      subjectFilter === 'attention'
                        ? 'bg-amber-600 text-white'
                        : 'bg-amber-50 text-amber-700 hover:bg-amber-100'
                    }`}
                  >
                    <AlertTriangle className="w-3 h-3" />
                    <span>Cần chú ý ({attentionCount})</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSubjectFilter('strength')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold cursor-pointer transition-colors inline-flex items-center gap-1 ${
                      subjectFilter === 'strength'
                        ? 'bg-emerald-600 text-white'
                        : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                    }`}
                  >
                    <TrendingUp className="w-3 h-3" />
                    <span>Thế mạnh ({strengthCount})</span>
                  </button>
                </div>

                <div className="relative w-full sm:w-52">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={subjectSearch}
                    onChange={(e) => setSubjectSearch(e.target.value)}
                    placeholder="Tìm tên môn học..."
                    className="w-full pl-8 pr-3 py-1.5 text-xs rounded-lg border border-slate-200 focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              {/* Grades Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px] text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 bg-slate-50/60 text-slate-500 font-bold">
                      <th className="py-2.5 px-3 text-center w-12">STT</th>
                      <th className="py-2.5 px-3">Môn học</th>
                      <th className="py-2.5 px-3 text-center">Điểm ĐGTX</th>
                      <th className="py-2.5 px-3 text-center">Điểm giữa kỳ</th>
                      <th className="py-2.5 px-3 text-center">Điểm cuối kỳ</th>
                      <th className="py-2.5 px-3 text-center font-black text-blue-600">Điểm TB</th>
                      <th className="py-2.5 px-3 text-center">Đánh giá</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    {filteredSubjects.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-8 text-center text-xs text-slate-400">
                          Không có môn học nào phù hợp với bộ lọc.
                        </td>
                      </tr>
                    ) : (
                      filteredSubjects.map((sub, index) => {
                        const isLow = sub.averageScore > 0 && sub.averageScore < 6.5;
                        const isHigh = sub.averageScore >= 8.0;
                        return (
                          <tr
                            key={sub.subjectCode || index}
                            className={`transition-colors ${
                              isLow
                                ? 'bg-amber-50/40 hover:bg-amber-50/70'
                                : 'hover:bg-slate-50/70'
                            }`}
                          >
                            <td className="py-2.5 px-3 text-center font-medium text-slate-400">
                              {index + 1}
                            </td>
                            <td className="py-2.5 px-3 font-bold text-slate-900">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <span>{sub.subjectName}</span>
                                {isLow && (
                                  <span className="px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 text-[10px] font-bold">
                                    Cần chú ý
                                  </span>
                                )}
                                {isHigh && (
                                  <span className="px-1.5 py-0.5 rounded bg-emerald-100 text-emerald-700 text-[10px] font-bold">
                                    Thế mạnh
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {(sub.regularScore ?? 8.0).toFixed(1).replace('.', ',')}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {(sub.midtermScore ?? 8.5).toFixed(1).replace('.', ',')}
                            </td>
                            <td className="py-2.5 px-3 text-center font-semibold">
                              {(sub.finalScore ?? 8.6).toFixed(1).replace('.', ',')}
                            </td>
                            <td
                              className={`py-2.5 px-3 text-center font-black text-sm ${
                                isLow ? 'text-amber-600' : 'text-blue-600'
                              }`}
                            >
                              {sub.averageScore.toFixed(1).replace('.', ',')}
                            </td>
                            <td className="py-2.5 px-3 text-center">
                              <span
                                className={`px-3 py-0.5 rounded-full font-bold text-[11px] inline-block ${
                                  sub.evaluation === 'Tốt'
                                    ? 'bg-emerald-100 text-emerald-700'
                                    : isLow
                                    ? 'bg-amber-100 text-amber-800'
                                    : 'bg-blue-100 text-blue-700'
                                }`}
                              >
                                {sub.evaluation}
                              </span>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Phase 1: Subject Score Comparison Bar Chart */}
            {subjectsList.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
                <div className="flex items-center justify-between pb-2.5 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <BarChart2 className="w-4 h-4 text-indigo-600" />
                    <h3 className="font-bold text-slate-900 text-sm">
                      So sánh điểm trung bình giữa các môn
                    </h3>
                  </div>
                  <span className="text-[11px] text-slate-400">Thang điểm 10</span>
                </div>
                <div className="space-y-2.5">
                  {subjectsList.map((sub, idx) => {
                    const pct = Math.min(100, Math.max(0, (sub.averageScore / 10) * 100));
                    const barColor =
                      sub.averageScore >= 8.0
                        ? 'bg-emerald-500'
                        : sub.averageScore >= 6.5
                        ? 'bg-blue-500'
                        : 'bg-amber-500';
                    return (
                      <div key={sub.subjectCode || idx} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">{sub.subjectName}</span>
                          <span className="font-extrabold text-slate-900">
                            {sub.averageScore.toFixed(1).replace('.', ',')}
                          </span>
                        </div>
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-500 ${barColor}`}
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* CARD 2: BOTTOM ROW (KẾT QUẢ TỔNG HỢP + TỶ LỆ MỨC ĐÁNH GIÁ) */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 2A: Kết quả tổng hợp */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
                  <BarChart2 className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Kết quả tổng hợp ({selectedSemester})
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-4">
                  {/* Big GPA number */}
                  <div className="p-3 bg-blue-50/50 rounded-2xl border border-blue-100/70 text-center min-w-[120px]">
                    <div className="text-[11px] font-bold text-slate-500">
                      Điểm trung bình chung
                    </div>
                    <div className="text-4xl font-black text-blue-600 mt-1">
                      {(grades?.overallGpa ?? 8.6).toFixed(1).replace('.', ',')}
                    </div>
                  </div>

                  {/* Badges / Rankings */}
                  <div className="space-y-2 text-xs">
                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <span className="text-emerald-500 font-bold">✔</span>
                      <span>Xếp loại học lực: <strong className="text-emerald-600">{grades?.academicRank || 'Tốt'}</strong></span>
                    </div>

                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <span className="text-amber-500">⭐</span>
                      <span>Xếp loại rèn luyện: <strong className="text-slate-900">{grades?.conductRank || 'Tốt'}</strong></span>
                    </div>

                    <div className="flex items-center gap-2 font-bold text-slate-800">
                      <span className="text-amber-500">🏆</span>
                      <span>Danh hiệu: <strong className="text-amber-600">{grades?.honorTitle || 'Học sinh giỏi'}</strong></span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Card 2B: Tỷ lệ mức đánh giá các môn (Donut chart representation) */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
                  <PieChart className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">
                    Tỷ lệ mức đánh giá các môn
                  </h3>
                </div>

                <div className="flex items-center justify-between gap-4">
                  {/* Donut representation */}
                  <div className="relative w-24 h-24 flex items-center justify-center shrink-0">
                    <svg className="w-full h-full -rotate-90" viewBox="0 0 36 36">
                      {/* Background Circle */}
                      <path
                        className="text-slate-100"
                        strokeWidth="4"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      {/* Green segment (Tốt) */}
                      <path
                        className="text-emerald-500"
                        strokeDasharray={`${totPct}, 100`}
                        strokeWidth="4"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                      {/* Blue segment (Khá) */}
                      <path
                        className="text-blue-500"
                        strokeDasharray={`${khaPct}, 100`}
                        strokeDashoffset={`-${totPct}`}
                        strokeWidth="4"
                        strokeLinecap="round"
                        stroke="currentColor"
                        fill="none"
                        d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                      <span className="text-base font-black text-slate-800 leading-none">{totCount}</span>
                      <span className="text-[9px] text-slate-400 font-semibold mt-0.5 leading-none">môn học</span>
                    </div>
                  </div>

                  {/* Legend */}
                  <div className="space-y-1.5 text-xs">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-emerald-500 shrink-0" />
                      <span className="text-slate-700 font-semibold">Tốt: {totPct}% ({totSubjects} môn)</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-sm bg-blue-500 shrink-0" />
                      <span className="text-slate-700 font-semibold">Khá: {khaPct}% ({khaSubjects} môn)</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="w-2.5 h-2.5 rounded-sm bg-slate-300 shrink-0" />
                      <span>Đạt: {totCount > 0 ? Math.round((datSubjects / totCount) * 100) : 0}% ({datSubjects} môn)</span>
                    </div>
                    <div className="flex items-center gap-2 text-slate-500">
                      <span className="w-2.5 h-2.5 rounded-sm bg-slate-200 shrink-0" />
                      <span>Chưa đạt: {totCount > 0 ? Math.round((chuaDatSubjects / totCount) * 100) : 0}% ({chuaDatSubjects} môn)</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== RIGHT COLUMN (4 of 12 cols) ==================== */}
          <div className="lg:col-span-4 space-y-4">
            {/* CARD 1: THỜI KHÓA BIỂU (TUẦN 12) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm">Thời khóa biểu tuần hiện tại</h3>
                    <p className="text-[10px] text-slate-400 font-medium">Năm học {selectedYear}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('timetable')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Xem đầy đủ →
                </button>
              </div>

              {/* Weekday Switcher Pills: T2, T3, T4, T5, T6, T7 */}
              <div className="flex items-center justify-between gap-1 mb-3">
                {[
                  { day: 2, label: 'T2' },
                  { day: 3, label: 'T3' },
                  { day: 4, label: 'T4' },
                  { day: 5, label: 'T5' },
                  { day: 6, label: 'T6' },
                  { day: 7, label: 'T7' }
                ].map((w) => (
                  <button
                    key={w.day}
                    type="button"
                    onClick={() => setSelectedWeekday(w.day)}
                    className={`flex-1 py-1 text-xs font-bold rounded-lg transition-colors cursor-pointer text-center ${
                      selectedWeekday === w.day
                        ? 'bg-[#1877F2] text-white shadow-2xs'
                        : 'bg-slate-100 hover:bg-slate-200/70 text-slate-600'
                    }`}
                  >
                    {w.label}
                  </button>
                ))}
              </div>

              {/* Weekday Schedule Table */}
              <div className="overflow-x-auto">
                <table className="w-full min-w-[540px] text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-slate-400 font-bold text-[11px]">
                      <th className="py-1.5 px-2 text-center w-8">Tiết</th>
                      <th className="py-1.5 px-2">Thời gian</th>
                      <th className="py-1.5 px-2">Môn học</th>
                      <th className="py-1.5 px-2 text-center">Phòng</th>
                      <th className="py-1.5 px-2">Giáo viên</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {currentDaySchedule.length > 0 ? (
                      currentDaySchedule.slice(0, 4).map((p) => (
                        <tr key={p.periodNo} className="hover:bg-slate-50/70">
                          <td className="py-2 px-2 text-center font-bold text-slate-600">
                            {p.periodNo}
                          </td>
                          <td className="py-2 px-2 text-slate-500 font-medium whitespace-nowrap">
                            {p.startTime} – {p.endTime}
                          </td>
                          <td className="py-2 px-2 font-bold text-slate-900">
                            {p.subjectName}
                          </td>
                          <td className="py-2 px-2 text-center text-slate-500">
                            {p.roomName}
                          </td>
                          <td className="py-2 px-2 text-slate-700 truncate max-w-[100px]" title={p.teacherName}>
                            {p.teacherName}
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan={5} className="py-4 text-center text-slate-400 italic">
                          Không có tiết học trong ngày này
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* CARD 2: LỊCH KIỂM TRA SẮP TỚI */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
                <div className="flex items-center gap-2">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">Lịch kiểm tra sắp tới</h3>
                </div>

                <button
                  type="button"
                  onClick={() => setActiveTab('exams')}
                  className="text-xs font-bold text-blue-600 hover:text-blue-700 cursor-pointer"
                >
                  Xem tất cả →
                </button>
              </div>

              {/* Exam items matching screenshot */}
              <div className="space-y-3">
                {exams.map((ex) => {
                  const dateParts = ex.examDate.split('/');
                  const dayStr = dateParts[0] || '--';
                  const monthStr = dateParts[1] || '--';
                  const yearNum = Number(dateParts[2]) || new Date().getFullYear();
                  const parsedDate = new Date(yearNum, (Number(monthStr) || 1) - 1, Number(dayStr) || 1);
                  const viDays = ['CN', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
                  const weekdayText = Number.isNaN(parsedDate.getTime()) ? 'Lịch thi' : viDays[parsedDate.getDay()];

                  return (
                    <div key={ex.id} className="flex items-center gap-3 p-2.5 rounded-xl bg-slate-50 hover:bg-blue-50/50 transition-colors border border-slate-100">
                      {/* Date badge */}
                      <div className="w-12 py-1.5 rounded-xl bg-blue-100 text-blue-700 flex flex-col items-center justify-center shrink-0">
                        <span className="text-[10px] font-bold leading-none">{weekdayText}</span>
                        <span className="text-xs font-black leading-none mt-0.5">{dayStr}/{monthStr}</span>
                      </div>

                      {/* Exam details */}
                      <div className="flex-1 min-w-0 text-xs">
                        <h4 className="font-bold text-slate-900 truncate">
                          {ex.examName}
                        </h4>
                        <div className="flex items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                          <span className="flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-400" />
                            {ex.startTime}
                          </span>
                          <span>•</span>
                          <span className="flex items-center gap-1">
                            <MapPin className="w-3 h-3 text-slate-400" />
                            {ex.roomName}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* 5. TAB 2: THỜI KHÓA BIỂU TOÀN TUẦN */}
      {activeTab === 'timetable' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Thời khóa biểu học tập chi tiết</h3>
              <p className="text-xs text-slate-500">Lớp {selectedChild?.className} – Năm học {selectedChild?.academicYear || selectedYear}</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/parent/procedures')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Thủ tục hoãn thi &amp; Xác nhận</span>
                </button>
              )}
              <button
                onClick={() => setActiveTab('grades')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                ← Quay lại bảng điểm
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-6 gap-3 text-xs">
            {[2, 3, 4, 5, 6, 7].map((w) => {
              const dayItems = timetable.filter(t => t.weekday === w);
              const dayTitles: Record<number, string> = {
                2: 'Thứ 2',
                3: 'Thứ 3',
                4: 'Thứ 4',
                5: 'Thứ 5',
                6: 'Thứ 6',
                7: 'Thứ 7'
              };
              return (
                <div key={w} className="bg-slate-50 rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="font-bold text-blue-700 border-b border-slate-200 pb-1.5 flex justify-between">
                    <span>{dayTitles[w]}</span>
                    <span className="text-[10px] text-slate-400 font-normal">{dayItems.length} tiết</span>
                  </div>
                  {dayItems.length === 0 ? (
                    <div className="text-[11px] text-slate-400 py-3 text-center">Không có tiết</div>
                  ) : dayItems.map((item) => (
                    <div key={`${item.weekday}-${item.session || 'morning'}-${item.periodNo}-${item.startTime}`} className="bg-white p-2 rounded-lg border border-slate-100 shadow-2xs space-y-0.5">
                      <div className="flex justify-between text-[10px] text-slate-400">
                        <span>{item.periodName} ({item.session === 'afternoon' ? 'Chiều' : 'Sáng'})</span>
                        <span>{item.startTime}</span>
                      </div>
                      <div className="font-bold text-slate-900 text-xs truncate">{item.subjectName}</div>
                      <div className="text-[10px] text-slate-500 flex justify-between">
                        <span>{item.roomName}</span>
                        <span className="truncate max-w-[60px]" title={item.teacherName}>{item.teacherName}</span>
                      </div>
                    </div>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* 6. TAB 3: LỊCH KIỂM TRA ĐẦY ĐỦ */}
      {activeTab === 'exams' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Kế hoạch kiểm tra &amp; Thi học kỳ</h3>
              <p className="text-xs text-slate-500">Danh sách các bài kiểm tra 15 phút, 1 tiết, giữa kỳ và học kỳ</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/parent/procedures')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Thủ tục hoãn thi &amp; Xác nhận</span>
                </button>
              )}
              <button
                onClick={() => setActiveTab('grades')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                ← Quay lại bảng điểm
              </button>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-[500px] text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold">
                  <th className="py-2.5 px-3">Môn học</th>
                  <th className="py-2.5 px-3">Nội dung bài kiểm tra</th>
                  <th className="py-2.5 px-3">Ngày thi</th>
                  <th className="py-2.5 px-3">Thời gian</th>
                  <th className="py-2.5 px-3">Thời lượng</th>
                  <th className="py-2.5 px-3">Phòng thi</th>
                  <th className="py-2.5 px-3">Trạng thái</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {exams.map((ex) => (
                  <tr key={ex.id} className="hover:bg-slate-50/70">
                    <td className="py-2.5 px-3 font-bold text-slate-900">{ex.subjectName}</td>
                    <td className="py-2.5 px-3 font-medium text-slate-800">{ex.examName}</td>
                    <td className="py-2.5 px-3 text-slate-600">{ex.examDate}</td>
                    <td className="py-2.5 px-3 text-slate-600">{ex.startTime}</td>
                    <td className="py-2.5 px-3 text-slate-600">{ex.durationMinutes} phút</td>
                    <td className="py-2.5 px-3 text-slate-600 font-semibold">{ex.roomName}</td>
                    <td className="py-2.5 px-3">
                      <span className={`px-2 py-0.5 rounded-full font-bold text-[10px] ${
                        ex.status === 'completed'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-blue-100 text-blue-700'
                      }`}>
                        {ex.status === 'completed' ? 'Đã hoàn thành' : 'Sắp diễn ra'}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* 7. TAB 4: NHẬN XÉT & ĐÁNH GIÁ */}
      {activeTab === 'evaluations' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Nhận xét của Giáo viên bộ môn ({selectedSemester})</h3>
              <p className="text-xs text-slate-500">Ý kiến đóng góp và hướng dẫn rèn luyện từ các thầy cô</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              {onNavigate && (
                <button
                  type="button"
                  onClick={() => onNavigate('/parent/procedures')}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer"
                >
                  <ClipboardCheck className="w-3.5 h-3.5" />
                  <span>Thủ tục hoãn thi &amp; Xác nhận</span>
                </button>
              )}
              <button
                onClick={() => setActiveTab('grades')}
                className="text-xs font-bold text-blue-600 hover:underline cursor-pointer"
              >
                ← Quay lại bảng điểm
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {subjectsList.map((sub, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{sub.subjectName}</span>
                  <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 font-bold rounded-full text-[10px]">
                    Đánh giá: {sub.evaluation}
                  </span>
                </div>
                <div className="text-slate-500">Giáo viên: <strong className="text-slate-800">{sub.teacherName}</strong></div>
                <p className="text-slate-700 bg-white p-3 rounded-xl border border-slate-100 italic leading-relaxed">
                  "{sub.teacherComment}"
                </p>
                <div className="flex justify-end pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget({ subjectName: sub.subjectName, teacherName: sub.teacherName });
                      setReplyText('');
                      setReplySuccess('');
                    }}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:border-blue-300 text-blue-600 font-bold text-[11px] cursor-pointer transition-colors"
                  >
                    <MessageSquare className="w-3.5 h-3.5" />
                    <span>Trao đổi với giáo viên</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. TAB 5: BÀI TẬP VỀ NHÀ & TIẾN ĐỘ ÔN THI */}
      {activeTab === 'homework' && (() => {
        const filteredHw = homeworkItems.filter(
          (hw) => homeworkFilter === 'all' || hw.status === homeworkFilter
        );

        const handleRemindHomework = async (hwId: string, title: string) => {
          if (!selectedChild) return;
          setRemindingId(hwId);
          try {
            await parentApi.remindChildHomework(selectedChild.studentId, hwId, title);
            setHomeworkItems((prev) =>
              prev.map((item) => (item.id === hwId ? { ...item, isReminded: true } : item))
            );
          } catch (err) {
            console.error('Không thể gửi nhắc nhở bài tập:', err);
          } finally {
            setRemindingId(null);
          }
        };

        return (
          <div className="space-y-4">
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
                <div>
                  <h3 className="font-bold text-slate-900 text-base">
                    Theo dõi Bài tập về nhà ({selectedChild?.fullName})
                  </h3>
                  <p className="text-xs text-slate-500">
                    Nắm bắt bài tập sắp đến hạn để kịp thời nhắc nhở con hoàn thành đúng thời gian
                  </p>
                </div>
                <div className="flex items-center gap-1.5">
                  {(
                    [
                      { id: 'all', label: 'Tất cả' },
                      { id: 'pending', label: 'Chưa nộp' },
                      { id: 'submitted', label: 'Đã nộp' }
                    ] as const
                  ).map((f) => (
                    <button
                      key={f.id}
                      type="button"
                      onClick={() => setHomeworkFilter(f.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-bold cursor-pointer ${
                        homeworkFilter === f.id
                          ? 'bg-slate-900 text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {f.label}
                    </button>
                  ))}
                </div>
              </div>

              {filteredHw.length === 0 ? (
                <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                  Hiện chưa có bài tập về nhà nào phù hợp cho lớp {selectedChild?.className || 'của học sinh'}.
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredHw.map((hw) => {
                    const isReminded = hw.isReminded;
                    return (
                      <div
                        key={hw.id}
                        className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="px-2 py-0.5 rounded-md bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-bold">
                              {hw.subject}
                            </span>
                            <span className="text-[11px] text-slate-500">
                              Hạn nộp: <strong>{hw.dueDate}</strong> • GV: {hw.teacher}
                            </span>
                          </div>
                          <div className="text-sm font-bold text-slate-900">{hw.title}</div>
                          {hw.grade != null && (
                            <div className="text-[11px] text-emerald-700 font-semibold">
                              Điểm chấm: {hw.grade}/10 {hw.teacherFeedback ? `• ${hw.teacherFeedback}` : ''}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <span
                            className={`px-2.5 py-1 rounded-full text-[11px] font-bold ${
                              hw.status === 'submitted'
                                ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                                : 'bg-amber-50 text-amber-700 border border-amber-200'
                            }`}
                          >
                            {hw.status === 'submitted' ? '✓ Đã nộp bài' : 'Chưa nộp'}
                          </span>

                          {hw.status === 'pending' && (
                            <button
                              type="button"
                              disabled={remindingId === hw.id}
                              onClick={() => void handleRemindHomework(hw.id, hw.title)}
                              className={`px-3 py-1.5 rounded-lg text-[11px] font-bold cursor-pointer transition-colors disabled:opacity-50 ${
                                isReminded
                                  ? 'bg-emerald-100 text-emerald-700'
                                  : 'bg-blue-600 hover:bg-blue-700 text-white'
                              }`}
                            >
                              {remindingId === hw.id ? 'Đang gửi...' : isReminded ? 'Đã gửi nhắc nhở' : 'Nhắc con làm bài'}
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* Upcoming Exam Overview */}
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <div>
                <h3 className="font-bold text-slate-900 text-base">Kế hoạch kỳ thi &amp; kiểm tra sắp tới</h3>
                <p className="text-xs text-slate-500">
                  Tổng hợp từ lịch kiểm tra chính thức của lớp {selectedChild?.className}
                </p>
              </div>
              {exams.length === 0 ? (
                <div className="text-xs text-slate-400 py-4">Chưa có lịch thi sắp tới.</div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {exams.slice(0, 4).map((ex) => (
                    <div key={ex.id} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-2">
                      <div className="flex items-center justify-between text-xs gap-2">
                        <span className="font-bold text-slate-900">
                          {ex.subjectName} — {ex.examName}
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          ex.status === 'completed'
                            ? 'bg-emerald-100 text-emerald-700'
                            : 'bg-blue-100 text-blue-700'
                        }`}>
                          {ex.status === 'completed' ? 'Đã thi' : 'Sắp tới'}
                        </span>
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Ngày thi: <strong>{ex.examDate}</strong> • Giờ: <strong>{ex.startTime}</strong> • Phòng: <strong>{ex.roomName || 'Chưa xếp phòng'}</strong>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        );
      })()}

      {/* ========================================================================= */}
      {/* MODAL: XEM CHI TIẾT CẢ NĂM                                                */}
      {/* ========================================================================= */}
      {isYearModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsYearModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Medal className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Bảng tổng hợp kết quả cả năm học {selectedYear}</h3>
                <p className="text-xs text-slate-500">Học sinh: {selectedChild?.fullName} ({selectedChild?.className})</p>
              </div>
            </div>

            <div className="overflow-x-auto mb-4">
              <table className="w-full min-w-[500px] text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 font-bold text-slate-500">
                    <th className="py-2.5 px-3">Môn học</th>
                    <th className="py-2.5 px-3 text-center">Học kỳ I</th>
                    <th className="py-2.5 px-3 text-center">Học kỳ II</th>
                    <th className="py-2.5 px-3 text-center font-bold text-blue-600">Cả năm</th>
                    <th className="py-2.5 px-3 text-center">Xếp loại</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {subjectsList.map((s, idx) => (
                    <tr key={idx} className="hover:bg-slate-50/70">
                      <td className="py-2 px-3 font-bold text-slate-900">{s.subjectName}</td>
                      <td className="py-2 px-3 text-center">{s.averageScore.toFixed(1).replace('.', ',')}</td>
                      <td className="py-2 px-3 text-center text-slate-400">Chưa có</td>
                      <td className="py-2 px-3 text-center font-bold text-blue-600">{s.averageScore.toFixed(1).replace('.', ',')}</td>
                      <td className="py-2 px-3 text-center">
                        <span className="px-2 py-0.5 bg-emerald-100 text-emerald-800 rounded-full font-bold text-[10px]">
                          {s.evaluation}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-slate-100 print:hidden">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs rounded-xl cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In / Lưu PDF</span>
              </button>
              <button
                type="button"
                onClick={() => setIsYearModalOpen(false)}
                className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 2: TRAO ĐỔI NHANH VỚI GIÁO VIÊN BỘ MÔN */}
      {replyTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative">
            <button
              type="button"
              onClick={() => setReplyTarget(null)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <MessageSquare className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Trao đổi môn {replyTarget.subjectName}</h3>
                <p className="text-xs text-slate-500">Giáo viên: {replyTarget.teacherName}</p>
              </div>
            </div>

            {replySuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-xs font-bold">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                <span>{replySuccess}</span>
              </div>
            ) : (
              <form onSubmit={handleSendTeacherReply} className="space-y-3">
                <textarea
                  rows={3}
                  required
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder="Nhập nội dung cần trao đổi về tình hình học tập của con..."
                  className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                />
                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setReplyTarget(null)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50 cursor-pointer"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingReply}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white font-bold text-xs rounded-xl cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingReply ? 'Đang gửi...' : 'Gửi tin nhắn'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};