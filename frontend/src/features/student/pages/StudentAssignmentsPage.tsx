import React, { useState, useEffect, useMemo } from 'react';
import {
  BookOpenCheck,
  Clock,
  CheckCircle2,
  AlertCircle,
  Search,
  Upload,
  Link2,
  FileText,
  Award,
  X,
  Paperclip,
  RotateCcw,
  Send,
  Calendar,
  User,
  Sparkles
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import { studentToast } from '../components/StudentFeedbackHost';
import { TimetableHomework, SubmitHomeworkPayload } from '../types/student.types';

interface AssignmentItem extends TimetableHomework {
  subjectName: string;
  teacherName: string;
  isFromApi?: boolean;
}

const DEFAULT_ASSIGNMENTS: AssignmentItem[] = [
  {
    id: 'hw-toan-01',
    title: 'Bài tập Chương 3: Đạo hàm và Ứng dụng tiếp tuyến',
    subjectName: 'Toán',
    teacherName: 'Thầy Trần Quốc Huy',
    deadline: '2026-12-18',
    dueTime: '23:59',
    description: 'Hoàn thành bài 1 đến bài 6 trang 84 SGK. Chụp ảnh bài làm rõ nét hoặc nộp file PDF có trình bày đầy đủ các bước giải.',
    submissionType: 'online',
    submissionMethod: 'all',
    isSubmitted: false,
    notes: 'Khuyến khích làm thêm bài nâng cao số 7 để lấy điểm cộng thường xuyên.'
  },
  {
    id: 'hw-anh-01',
    title: 'Unit 5 Writing: Essay on Global Warming Solutions (250 words)',
    subjectName: 'Tiếng Anh',
    teacherName: 'Cô Phạm Minh Thư',
    deadline: '2026-12-17',
    dueTime: '21:00',
    description: 'Viết bài luận tiếng Anh khoảng 220–250 từ nêu 3 giải pháp thiết thực cho học sinh THPT nhằm giảm phát thải khí nhà kính.',
    submissionType: 'online',
    submissionMethod: 'all',
    isSubmitted: false
  },
  {
    id: 'hw-ly-01',
    title: 'Báo cáo thực hành: Đo bước sóng ánh sáng bằng giao thoa khe Y-âng',
    subjectName: 'Vật lý',
    teacherName: 'Thầy Nguyễn Văn An',
    deadline: '2026-12-20',
    dueTime: '17:00',
    description: 'Tổng hợp bảng số liệu đo tại phòng thí nghiệm, tính sai số tuyệt đối, sai số tỉ đối và rút ra nhận xét.',
    submissionType: 'online',
    submissionMethod: 'all',
    isSubmitted: false
  },
  {
    id: 'hw-van-01',
    title: 'Phân tích vẻ đẹp nhân vật Chí Phèo trong tác phẩm cùng tên',
    subjectName: 'Ngữ văn',
    teacherName: 'Cô Lê Thị Mai',
    deadline: '2026-12-16',
    dueTime: '22:00',
    description: 'Viết bài văn nghị luận văn học hoàn chỉnh, chú ý phân tích diễn biến tâm lý sau khi gặp Thị Nở.',
    submissionType: 'online',
    submissionMethod: 'all',
    isSubmitted: false
  },
  {
    id: 'hw-tin-01',
    title: 'Lập trình Python: Quản lý danh sách điểm học sinh bằng mảng 2 chiều',
    subjectName: 'Tin học',
    teacherName: 'Cô Đặng Thu Trang',
    deadline: '2026-12-06',
    dueTime: '23:59',
    description: 'Viết chương trình nhập, tìm kiếm, sắp xếp điểm trung bình và xuất kết quả ra tệp văn bản. Nộp link GitHub/Replit hoặc file .py.',
    submissionType: 'online',
    submissionMethod: 'all',
    isSubmitted: true,
    submittedAt: '2026-12-06T19:40:00Z',
    submissionLinkUrl: 'https://replit.com/@student/python-grade-manager',
    grade: 9.5,
    teacherFeedback: 'Code sạch, có xử lý ngoại lệ tốt và giao diện console rõ ràng.'
  },
  {
    id: 'hw-hoa-01',
    title: 'Phiếu bài tập ôn tập Hiđrocacbon không no (Anken & Ankin)',
    subjectName: 'Hóa học',
    teacherName: 'Cô Vũ Ngọc Hà',
    deadline: '2026-12-07',
    dueTime: '18:00',
    description: 'Hoàn thành 20 câu trắc nghiệm và 3 bài tập tự luận phản ứng cộng, phản ứng trùng hợp.',
    submissionType: 'in_class',
    isSubmitted: false,
    notes: 'Nộp trực tiếp vở bài tập đầu giờ tiết Hóa thứ Năm.'
  }
];

const STORAGE_KEY = 'soms_student_assignments_state';

function parseDeadlineDate(deadline: string, dueTime?: string): Date {
  const clean = deadline.includes('T') ? deadline : `${deadline}T${dueTime || '23:59'}:00`;
  const d = new Date(clean);
  return Number.isNaN(d.getTime()) ? new Date() : d;
}

function getAssignmentStatus(item: AssignmentItem): 'graded' | 'submitted' | 'overdue' | 'pending' {
  if (typeof item.grade === 'number') return 'graded';
  if (item.isSubmitted) return 'submitted';
  const due = parseDeadlineDate(item.deadline, item.dueTime);
  if (due.getTime() < Date.now()) return 'overdue';
  return 'pending';
}

export const StudentAssignmentsPage: React.FC = () => {
  const [assignments, setAssignments] = useState<AssignmentItem[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return DEFAULT_ASSIGNMENTS;
  });
  const [isLoading, setIsLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'submitted' | 'graded' | 'overdue'>('all');
  const [subjectFilter, setSubjectFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal state
  const [selectedHw, setSelectedHw] = useState<AssignmentItem | null>(null);
  const [submitMode, setSubmitMode] = useState<'file' | 'text' | 'link'>('file');
  const [submitFile, setSubmitFile] = useState<File | null>(null);
  const [submitText, setSubmitText] = useState('');
  const [submitLink, setSubmitLink] = useState('');
  const [studentNote, setStudentNote] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const loadAssignmentsFromDb = async () => {
    try {
      const rows = await studentApi.getStudentHomeworkList();
      if (Array.isArray(rows) && rows.length > 0) {
        const mapped: AssignmentItem[] = rows.map((r: any) => ({
          id: r.id,
          title: r.title,
          subjectName: r.subjectName || 'Môn học',
          teacherName: r.teacherName || 'Giáo viên bộ môn',
          deadline: r.deadline,
          dueTime: r.dueTime || '23:59',
          description: r.description || '',
          submissionType: r.submissionType || 'online',
          submissionMethod: r.submissionMethod || 'all',
          notes: r.notes || undefined,
          isSubmitted: !!r.isSubmitted,
          submittedAt: r.submittedAt || undefined,
          submissionFileName: r.submissionFileName || undefined,
          submissionFileSize: r.submissionFileSize || undefined,
          submissionFileUrl: r.submissionFileUrl || undefined,
          submissionText: r.submissionText || undefined,
          submissionLinkUrl: r.submissionLink || undefined,
          studentNote: r.studentNote || undefined,
          grade: r.grade !== null && r.grade !== undefined ? Number(r.grade) : undefined,
          teacherFeedback: r.teacherFeedback || undefined,
          isFromApi: true
        }));
        setAssignments(mapped);
      }
    } catch {
      // Keep local / default assignments if offline
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    void loadAssignmentsFromDb();
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(assignments));
    } catch {
      // ignore
    }
  }, [assignments]);

  const subjects = useMemo(() => {
    const set = new Set(assignments.map((a) => a.subjectName));
    return Array.from(set);
  }, [assignments]);

  const stats = useMemo(() => {
    let pending = 0;
    let submitted = 0;
    let graded = 0;
    let overdue = 0;
    let totalScore = 0;
    assignments.forEach((a) => {
      const st = getAssignmentStatus(a);
      if (st === 'pending') pending++;
      else if (st === 'submitted') submitted++;
      else if (st === 'graded') {
        graded++;
        totalScore += a.grade || 0;
      } else if (st === 'overdue') overdue++;
    });
    return {
      total: assignments.length,
      pending,
      submitted: submitted + graded,
      graded,
      overdue,
      avgScore: graded > 0 ? (totalScore / graded).toFixed(1) : '—'
    };
  }, [assignments]);

  const filtered = useMemo(() => {
    return assignments.filter((a) => {
      const st = getAssignmentStatus(a);
      if (statusFilter !== 'all' && st !== statusFilter) return false;
      if (subjectFilter !== 'all' && a.subjectName !== subjectFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          a.title.toLowerCase().includes(q) ||
          a.subjectName.toLowerCase().includes(q) ||
          a.teacherName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [assignments, statusFilter, subjectFilter, searchQuery]);

  const openModal = (hw: AssignmentItem) => {
    setSelectedHw(hw);
    setSubmitFile(null);
    setSubmitText(hw.submissionText || '');
    setSubmitLink(hw.submissionLinkUrl || '');
    setStudentNote(hw.studentNote || '');
    setSubmitMode('file');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedHw) return;

    if (submitMode === 'file' && !submitFile) {
      studentToast('Vui lòng chọn tệp bài làm cần nộp.', 'warning');
      return;
    }
    if (submitMode === 'text' && !submitText.trim()) {
      studentToast('Vui lòng nhập nội dung bài làm.', 'warning');
      return;
    }
    if (submitMode === 'link' && !submitLink.trim()) {
      studentToast('Vui lòng nhập đường dẫn bài làm hợp lệ.', 'warning');
      return;
    }

    setIsSubmitting(true);
    try {
      let uploadedFileName: string | undefined;
      let uploadedFileUrl: string | undefined;
      let uploadedFileSize: string | undefined;

      if (submitMode === 'file' && submitFile) {
        const res = await studentApi.uploadFile(submitFile, 'homework');
        uploadedFileName = res.fileName || submitFile.name;
        uploadedFileUrl = res.url;
        uploadedFileSize = `${Math.max(1, Math.round(submitFile.size / 1024))} KB`;
      }

      const payload: SubmitHomeworkPayload = {
        homeworkId: selectedHw.id,
        submissionType: submitMode,
        textContent: submitMode === 'text' ? submitText.trim() : undefined,
        fileName: uploadedFileName,
        fileSize: uploadedFileSize,
        fileUrl: uploadedFileUrl,
        linkUrl: submitMode === 'link' ? submitLink.trim() : undefined,
        studentNote: studentNote.trim() || undefined
      };

      if (selectedHw.isFromApi) {
        await studentApi.submitStudentHomeworkDb(selectedHw.id, {
          submissionMethod: submitMode,
          submissionFileName: uploadedFileName,
          submissionFileSize: uploadedFileSize,
          submissionFileUrl: uploadedFileUrl,
          submissionText: submitMode === 'text' ? submitText.trim() : undefined,
          submissionLink: submitMode === 'link' ? submitLink.trim() : undefined,
          studentNote: studentNote.trim() || undefined
        });
      }

      const updated: AssignmentItem = {
        ...selectedHw,
        isSubmitted: true,
        submittedAt: new Date().toISOString(),
        submissionText: payload.textContent,
        submissionFileName: payload.fileName,
        submissionFileSize: payload.fileSize,
        submissionFileUrl: payload.fileUrl,
        submissionLinkUrl: payload.linkUrl,
        studentNote: payload.studentNote
      };

      setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedHw(updated);
      studentToast('Đã nộp bài tập thành công!', 'success');
    } catch (err: any) {
      studentToast(err?.message || 'Không thể nộp bài tập lúc này. Vui lòng thử lại.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleUnsubmit = async (hw: AssignmentItem) => {
    setIsSubmitting(true);
    try {
      if (hw.isFromApi) {
        await studentApi.unsubmitStudentHomeworkDb(hw.id);
      }
      const updated: AssignmentItem = {
        ...hw,
        isSubmitted: false,
        submittedAt: undefined
      };
      setAssignments((prev) => prev.map((a) => (a.id === updated.id ? updated : a)));
      setSelectedHw(updated);
      studentToast('Đã hủy nộp bài. Em có thể chỉnh sửa và nộp lại trước hạn.', 'info');
    } catch (err: any) {
      studentToast(err?.message || 'Không thể hủy nộp bài lúc này.', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Top Banner */}
      <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-indigo-700 rounded-3xl p-6 sm:p-7 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Trung tâm Bài tập &amp; Nhiệm vụ</h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-1">
              Theo dõi hạn nộp, nộp bài trực tuyến và xem điểm nhận xét của giáo viên bộ môn.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs font-bold bg-white/15 px-3.5 py-2 rounded-xl border border-white/20 self-start md:self-auto">
          <Sparkles className="w-4 h-4 text-amber-300" />
          <span>Điểm TB bài tập: {stats.avgScore}</span>
        </div>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <Clock className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Cần hoàn thành</div>
            <div className="text-2xl font-black text-slate-900">{stats.pending}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertCircle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Quá hạn nộp</div>
            <div className="text-2xl font-black text-rose-600">{stats.overdue}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Đã nộp bài</div>
            <div className="text-2xl font-black text-emerald-700">{stats.submitted}</div>
          </div>
        </div>
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Đã chấm điểm</div>
            <div className="text-2xl font-black text-amber-700">{stats.graded}</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tất cả (${stats.total})` },
            { id: 'pending', label: `Cần làm (${stats.pending})` },
            { id: 'overdue', label: `Quá hạn (${stats.overdue})` },
            { id: 'submitted', label: `Đã nộp (${stats.submitted - stats.graded})` },
            { id: 'graded', label: `Đã chấm (${stats.graded})` }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                statusFilter === tab.id
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-blue-500 cursor-pointer"
          >
            <option value="all">Tất cả môn học</option>
            {subjects.map((sub) => (
              <option key={sub} value={sub}>{sub}</option>
            ))}
          </select>

          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm bài tập, môn học..."
              className="w-full sm:w-56 pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Assignments List */}
      {isLoading ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center text-xs text-slate-400 animate-pulse">
          Đang tải danh sách bài tập...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-slate-100 p-10 text-center space-y-2">
          <BookOpenCheck className="w-10 h-10 text-slate-300 mx-auto" />
          <p className="text-sm font-bold text-slate-700">Không có bài tập nào phù hợp bộ lọc</p>
          <p className="text-xs text-slate-500">Thử chuyển tab trạng thái hoặc chọn tất cả môn học.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((hw) => {
            const st = getAssignmentStatus(hw);
            const dueDate = parseDeadlineDate(hw.deadline, hw.dueTime);
            const badge =
              st === 'graded'
                ? { text: `Đã chấm: ${hw.grade?.toFixed(1)} đ`, cls: 'bg-emerald-50 text-emerald-700 border-emerald-200' }
                : st === 'submitted'
                ? { text: 'Đã nộp bài', cls: 'bg-blue-50 text-blue-700 border-blue-200' }
                : st === 'overdue'
                ? { text: 'Quá hạn nộp', cls: 'bg-rose-50 text-rose-700 border-rose-200' }
                : { text: 'Chưa nộp', cls: 'bg-amber-50 text-amber-700 border-amber-200' };

            return (
              <div
                key={hw.id}
                onClick={() => openModal(hw)}
                className="bg-white rounded-2xl border border-slate-100 hover:border-blue-300 p-5 shadow-2xs hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <span className="px-2.5 py-0.5 rounded-lg bg-indigo-50 text-indigo-700 text-[11px] font-extrabold border border-indigo-100">
                      {hw.subjectName}
                    </span>
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${badge.cls}`}>
                      {badge.text}
                    </span>
                  </div>

                  <h3 className="text-sm sm:text-base font-extrabold text-slate-900 leading-snug">
                    {hw.title}
                  </h3>

                  {hw.description && (
                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {hw.description}
                    </p>
                  )}

                  {hw.teacherFeedback && (
                    <div className="p-2.5 rounded-xl bg-emerald-50/70 border border-emerald-100 text-[11px] text-emerald-800">
                      <strong>Nhận xét GV:</strong> {hw.teacherFeedback}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2 text-[11px] text-slate-500">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="inline-flex items-center gap-1 truncate">
                      <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                      <span className="truncate">{hw.teacherName}</span>
                    </span>
                    <span className="inline-flex items-center gap-1 shrink-0 font-semibold text-slate-700">
                      <Calendar className="w-3.5 h-3.5 text-blue-500" />
                      <span>Hạn: {dueDate.toLocaleDateString('vi-VN')} ({hw.dueTime || '23:59'})</span>
                    </span>
                  </div>
                  <span className="text-blue-600 font-bold shrink-0">
                    {hw.isSubmitted ? 'Xem bài nộp' : hw.submissionType === 'in_class' ? 'Xem yêu cầu' : 'Nộp bài →'}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Detail & Submission Modal */}
      {selectedHw && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-xl w-full shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-6 py-4 bg-gradient-to-r from-blue-600 to-indigo-700 text-white flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-bold uppercase tracking-wider text-blue-100">
                  {selectedHw.subjectName} • {selectedHw.teacherName}
                </div>
                <h3 className="text-base font-black mt-0.5 leading-snug">{selectedHw.title}</h3>
              </div>
              <button
                type="button"
                onClick={() => setSelectedHw(null)}
                className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 overflow-y-auto space-y-4 text-xs">
              <div className="flex flex-wrap items-center gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-bold">
                  Hạn nộp: {parseDeadlineDate(selectedHw.deadline, selectedHw.dueTime).toLocaleString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                </span>
                <span className="px-2.5 py-1 rounded-lg bg-blue-50 text-blue-700 font-bold">
                  {selectedHw.submissionType === 'online' ? 'Nộp trực tuyến' : 'Nộp trực tiếp trên lớp'}
                </span>
              </div>

              {selectedHw.description && (
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/70 text-slate-700 leading-relaxed">
                  <div className="font-bold text-slate-900 mb-1">Yêu cầu bài tập</div>
                  {selectedHw.description}
                </div>
              )}

              {selectedHw.notes && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200/70 text-amber-900">
                  <strong>Lưu ý của giáo viên:</strong> {selectedHw.notes}
                </div>
              )}

              {typeof selectedHw.grade === 'number' && (
                <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-1">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-emerald-900">Kết quả chấm điểm</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-emerald-600 text-white font-black text-sm">
                      {selectedHw.grade.toFixed(1)} / 10
                    </span>
                  </div>
                  {selectedHw.teacherFeedback && (
                    <p className="text-emerald-800">{selectedHw.teacherFeedback}</p>
                  )}
                </div>
              )}

              {selectedHw.isSubmitted ? (
                <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-extrabold text-blue-900 flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4 text-blue-600" />
                      <span>Bài đã nộp</span>
                    </span>
                    {selectedHw.submittedAt && (
                      <span className="text-[11px] text-blue-700">
                        {new Date(selectedHw.submittedAt).toLocaleString('vi-VN')}
                      </span>
                    )}
                  </div>
                  {selectedHw.submissionFileName && (
                    <div className="flex items-center gap-1.5 text-slate-800 font-semibold">
                      <Paperclip className="w-3.5 h-3.5 text-blue-600" />
                      {selectedHw.submissionFileUrl ? (
                        <a href={selectedHw.submissionFileUrl} target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">
                          {selectedHw.submissionFileName}
                        </a>
                      ) : (
                        <span>{selectedHw.submissionFileName}</span>
                      )}
                      {selectedHw.submissionFileSize && <span className="text-slate-400">({selectedHw.submissionFileSize})</span>}
                    </div>
                  )}
                  {selectedHw.submissionLinkUrl && (
                    <a href={selectedHw.submissionLinkUrl} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1.5 text-blue-700 font-semibold hover:underline break-all">
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{selectedHw.submissionLinkUrl}</span>
                    </a>
                  )}
                  {selectedHw.submissionText && (
                    <div className="p-2.5 rounded-lg bg-white border border-blue-100 text-slate-700 whitespace-pre-wrap">
                      {selectedHw.submissionText}
                    </div>
                  )}
                  {selectedHw.studentNote && (
                    <p className="text-[11px] text-slate-600 italic">Ghi chú của em: {selectedHw.studentNote}</p>
                  )}

                  {typeof selectedHw.grade !== 'number' && (
                    <div className="pt-2">
                      <button
                        type="button"
                        disabled={isSubmitting}
                        onClick={() => handleUnsubmit(selectedHw)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-rose-600 hover:bg-rose-50 font-bold text-[11px] cursor-pointer"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Hủy nộp để chỉnh sửa / nộp lại</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : selectedHw.submissionType === 'online' ? (
                <form onSubmit={handleSubmit} className="space-y-3 pt-2 border-t border-slate-100">
                  <div className="font-extrabold text-slate-900">Nộp bài trực tuyến</div>
                  <div className="grid grid-cols-3 gap-2">
                    {[
                      { id: 'file', label: 'Tải tệp lên', icon: Upload },
                      { id: 'text', label: 'Nhập trực tiếp', icon: FileText },
                      { id: 'link', label: 'Gửi đường dẫn', icon: Link2 }
                    ].map((m) => {
                      const Icon = m.icon;
                      return (
                        <button
                          key={m.id}
                          type="button"
                          onClick={() => setSubmitMode(m.id as any)}
                          className={`py-2 px-2.5 rounded-xl border text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                            submitMode === m.id
                              ? 'bg-blue-50 border-blue-500 text-blue-700'
                              : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          <Icon className="w-3.5 h-3.5" />
                          <span>{m.label}</span>
                        </button>
                      );
                    })}
                  </div>

                  {submitMode === 'file' && (
                    <label className="flex flex-col items-center justify-center p-5 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 hover:border-blue-400 hover:bg-blue-50/40 transition-colors cursor-pointer text-center gap-1.5">
                      <Upload className="w-6 h-6 text-blue-600" />
                      <span className="font-bold text-slate-800">
                        {submitFile ? submitFile.name : 'Bấm để chọn file bài làm (PDF, DOCX, ảnh, ZIP...)'}
                      </span>
                      <span className="text-[11px] text-slate-400">Dung lượng tối đa 10MB</span>
                      <input
                        type="file"
                        onChange={(e) => setSubmitFile(e.target.files?.[0] || null)}
                        className="hidden"
                      />
                    </label>
                  )}

                  {submitMode === 'text' && (
                    <textarea
                      rows={5}
                      value={submitText}
                      onChange={(e) => setSubmitText(e.target.value)}
                      placeholder="Nhập nội dung bài làm của em tại đây..."
                      className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  )}

                  {submitMode === 'link' && (
                    <input
                      type="url"
                      value={submitLink}
                      onChange={(e) => setSubmitLink(e.target.value)}
                      placeholder="https://docs.google.com/... hoặc https://github.com/..."
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                    />
                  )}

                  <input
                    type="text"
                    value={studentNote}
                    onChange={(e) => setStudentNote(e.target.value)}
                    placeholder="Ghi chú thêm cho giáo viên (tùy chọn)..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                  />

                  <div className="flex justify-end gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => setSelectedHw(null)}
                      className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                    >
                      Đóng
                    </button>
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmitting ? 'Đang nộp...' : 'Nộp bài ngay'}</span>
                    </button>
                  </div>
                </form>
              ) : (
                <div className="p-3.5 rounded-xl bg-slate-100 text-slate-700 font-medium">
                  Bài tập này nộp trực tiếp trên lớp cho giáo viên bộ môn.
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
