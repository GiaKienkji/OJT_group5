import React, { useState, useEffect, useCallback } from 'react';
import {
  BookOpenCheck,
  Plus,
  RefreshCw,
  CheckCircle2,
  Clock,
  FileText,
  Link2,
  Paperclip,
  Award,
  Send
} from 'lucide-react';

interface TeacherSubmission {
  id: string;
  assignmentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  submissionMethod: string;
  submissionFileName?: string | null;
  submissionFileSize?: string | null;
  submissionFileUrl?: string | null;
  submissionText?: string | null;
  submissionLink?: string | null;
  studentNote?: string | null;
  submittedAt: string;
  grade?: number | null;
  teacherFeedback?: string | null;
  gradedAt?: string | null;
  gradedByName?: string | null;
}

interface TeacherAssignment {
  id: string;
  title: string;
  subjectName: string;
  className: string;
  teacherName: string;
  deadline: string;
  dueTime: string;
  description: string;
  createdAt: string;
  submissions: TeacherSubmission[];
}

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('soms_access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

export const TeacherHomeworkPanel: React.FC = () => {
  const [assignments, setAssignments] = useState<TeacherAssignment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  // Create assignment form
  const [showCreateForm, setShowCreateForm] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newSubject, setNewSubject] = useState('Toán');
  const [newClass, setNewClass] = useState('11A1');
  const [newDeadline, setNewDeadline] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().split('T')[0];
  });
  const [newDueTime, setNewDueTime] = useState('23:59');
  const [newDescription, setNewDescription] = useState('');
  const [creating, setCreating] = useState(false);

  // Inline grading inputs keyed by submissionId
  const [gradeInputs, setGradeInputs] = useState<Record<string, { grade: string; feedback: string }>>({});
  const [gradingId, setGradingId] = useState<string | null>(null);

  const loadAssignments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch('/api/homework/teacher', { headers: getAuthHeaders() });
      if (!res.ok) throw new Error(`Không tải được danh sách bài tập (${res.status})`);
      const data: TeacherAssignment[] = await res.json();
      setAssignments(data);
      const initialGrades: Record<string, { grade: string; feedback: string }> = {};
      data.forEach((a) => {
        a.submissions.forEach((s) => {
          initialGrades[s.id] = {
            grade: s.grade != null ? String(s.grade) : '',
            feedback: s.teacherFeedback || ''
          };
        });
      });
      setGradeInputs(initialGrades);
    } catch (err: any) {
      setError(err?.message || 'Lỗi tải bài tập.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAssignments();
  }, [loadAssignments]);

  const handleCreateAssignment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim() || !newSubject.trim() || !newDeadline) return;
    setCreating(true);
    setStatusMessage(null);
    try {
      const res = await fetch('/api/homework/teacher', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          title: newTitle.trim(),
          subjectName: newSubject.trim(),
          className: newClass.trim() || '11A1',
          deadline: newDeadline,
          dueTime: newDueTime || '23:59',
          description: newDescription.trim()
        })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Không thể giao bài tập mới.');
      setNewTitle('');
      setNewDescription('');
      setShowCreateForm(false);
      setStatusMessage('Đã giao bài tập mới thành công! Học sinh sẽ thấy ngay ở mục Bài tập & Nhiệm vụ.');
      await loadAssignments();
    } catch (err: any) {
      setError(err?.message || 'Không thể tạo bài tập.');
    } finally {
      setCreating(false);
    }
  };

  const handleGradeSubmission = async (submissionId: string) => {
    const entry = gradeInputs[submissionId];
    const parsed = parseFloat((entry?.grade || '').replace(',', '.'));
    if (Number.isNaN(parsed) || parsed < 0 || parsed > 10) {
      setError('Điểm chấm phải là số hợp lệ từ 0 đến 10.');
      return;
    }
    setGradingId(submissionId);
    setError(null);
    setStatusMessage(null);
    try {
      const res = await fetch(`/api/homework/teacher/submissions/${submissionId}/grade`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({
          grade: parsed,
          teacherFeedback: entry?.feedback?.trim() || ''
        })
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(body.message || 'Không thể lưu điểm.');
      setStatusMessage('Đã chấm điểm và gửi nhận xét về Cổng Học sinh!');
      await loadAssignments();
    } catch (err: any) {
      setError(err?.message || 'Lỗi khi chấm bài.');
    } finally {
      setGradingId(null);
    }
  };

  const totalSubmissions = assignments.reduce((sum, a) => sum + a.submissions.length, 0);
  const ungradedCount = assignments.reduce(
    (sum, a) => sum + a.submissions.filter((s) => s.grade == null).length,
    0
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Giao bài tập &amp; Chấm bài học sinh
            </h2>
            <p className="text-xs text-slate-500">
              {assignments.length} bài tập • {totalSubmissions} bài đã nộp ({ungradedCount} bài chờ chấm)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadAssignments()}
            disabled={loading}
            className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
          <button
            type="button"
            onClick={() => setShowCreateForm(!showCreateForm)}
            className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>{showCreateForm ? 'Đóng form' : 'Giao bài tập mới'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
          {error}
        </div>
      )}
      {statusMessage && (
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {/* Create Assignment Form */}
      {showCreateForm && (
        <form onSubmit={handleCreateAssignment} className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề bài tập *</label>
              <input
                type="text"
                required
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="VD: Bài tập ôn thi học kỳ I môn Toán..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Môn học *</label>
              <input
                type="text"
                required
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
                placeholder="VD: Toán, Ngữ văn..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Lớp áp dụng</label>
              <input
                type="text"
                value={newClass}
                onChange={(e) => setNewClass(e.target.value)}
                placeholder="11A1"
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Hạn nộp (Ngày) *</label>
              <input
                type="date"
                required
                value={newDeadline}
                onChange={(e) => setNewDeadline(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Giờ hết hạn</label>
              <input
                type="time"
                value={newDueTime}
                onChange={(e) => setNewDueTime(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả / Yêu cầu</label>
              <input
                type="text"
                value={newDescription}
                onChange={(e) => setNewDescription(e.target.value)}
                placeholder="Hướng dẫn làm bài, định dạng nộp..."
                className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs font-medium"
              />
            </div>
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCreateForm(false)}
              className="px-3.5 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-600 hover:bg-white cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={creating}
              className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer disabled:opacity-60"
            >
              <Send className="w-3.5 h-3.5" />
              <span>{creating ? 'Đang giao...' : 'Giao bài ngay'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Assignments & Submissions List */}
      {loading ? (
        <p className="text-xs text-slate-500 py-4">Đang tải danh sách bài tập...</p>
      ) : assignments.length === 0 ? (
        <p className="text-xs text-slate-500 py-4">Chưa có bài tập nào được giao.</p>
      ) : (
        <div className="space-y-3">
          {assignments.map((hw) => (
            <div key={hw.id} className="rounded-2xl border border-slate-200 p-4 space-y-3 bg-slate-50/40">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-md bg-blue-100 text-blue-800 text-[11px] font-bold">
                      {hw.subjectName}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-200 text-slate-700 text-[11px] font-bold">
                      Lớp {hw.className}
                    </span>
                    <span className="text-[11px] text-slate-500 flex items-center gap-1 font-medium">
                      <Clock className="w-3 h-3" />
                      Hạn: {hw.deadline} {hw.dueTime}
                    </span>
                  </div>
                  <h3 className="font-bold text-slate-900 text-sm mt-1">{hw.title}</h3>
                  {hw.description && <p className="text-xs text-slate-600 mt-0.5">{hw.description}</p>}
                </div>
                <span className="px-2.5 py-1 rounded-full bg-indigo-50 text-indigo-700 text-xs font-bold">
                  {hw.submissions.length} bài nộp
                </span>
              </div>

              {hw.submissions.length === 0 ? (
                <p className="text-xs text-slate-400 italic">Chưa có học sinh nào nộp bài tập này.</p>
              ) : (
                <div className="space-y-2.5 pt-1">
                  {hw.submissions.map((sub) => {
                    const inputState = gradeInputs[sub.id] || { grade: '', feedback: '' };
                    const isGraded = sub.grade != null;
                    return (
                      <div key={sub.id} className="rounded-xl border border-slate-200 bg-white p-3.5 space-y-2.5">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="text-xs">
                            <span className="font-bold text-slate-900">{sub.studentName}</span>
                            <span className="text-slate-500 ml-1.5">({sub.studentCode} • Lớp {sub.className})</span>
                            <span className="text-slate-400 ml-2">Nộp lúc: {sub.submittedAt}</span>
                          </div>
                          {isGraded ? (
                            <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-black flex items-center gap-1">
                              <Award className="w-3.5 h-3.5" />
                              <span>{sub.grade}/10</span>
                            </span>
                          ) : (
                            <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                              Chờ chấm điểm
                            </span>
                          )}
                        </div>

                        {/* Submitted content */}
                        <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-100 text-xs space-y-1">
                          {sub.submissionFileName && (
                            <div className="flex items-center gap-1.5 text-blue-700 font-semibold">
                              <Paperclip className="w-3.5 h-3.5 shrink-0" />
                              {sub.submissionFileUrl ? (
                                <a href={sub.submissionFileUrl} target="_blank" rel="noopener noreferrer" className="underline">
                                  {sub.submissionFileName} {sub.submissionFileSize ? `(${sub.submissionFileSize})` : ''}
                                </a>
                              ) : (
                                <span>{sub.submissionFileName}</span>
                              )}
                            </div>
                          )}
                          {sub.submissionLink && (
                            <div className="flex items-center gap-1.5 text-indigo-700 font-semibold">
                              <Link2 className="w-3.5 h-3.5 shrink-0" />
                              <a href={sub.submissionLink} target="_blank" rel="noopener noreferrer" className="underline break-all">
                                {sub.submissionLink}
                              </a>
                            </div>
                          )}
                          {sub.submissionText && (
                            <div className="flex items-start gap-1.5 text-slate-700">
                              <FileText className="w-3.5 h-3.5 shrink-0 mt-0.5 text-slate-400" />
                              <p className="whitespace-pre-wrap break-words">{sub.submissionText}</p>
                            </div>
                          )}
                          {sub.studentNote && (
                            <p className="text-[11px] text-slate-500 italic">Lời nhắn HS: {sub.studentNote}</p>
                          )}
                        </div>

                        {/* Grading controls */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <input
                            type="number"
                            min={0}
                            max={10}
                            step={0.25}
                            value={inputState.grade}
                            onChange={(e) =>
                              setGradeInputs((prev) => ({
                                ...prev,
                                [sub.id]: { ...inputState, grade: e.target.value }
                              }))
                            }
                            placeholder="Điểm (0–10)"
                            className="w-28 px-2.5 py-1.5 rounded-lg border border-slate-200 text-xs font-bold text-slate-900"
                          />
                          <input
                            type="text"
                            value={inputState.feedback}
                            onChange={(e) =>
                              setGradeInputs((prev) => ({
                                ...prev,
                                [sub.id]: { ...inputState, feedback: e.target.value }
                              }))
                            }
                            placeholder="Nhận xét của giáo viên gửi học sinh..."
                            className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg border border-slate-200 text-xs text-slate-800"
                          />
                          <button
                            type="button"
                            disabled={gradingId === sub.id}
                            onClick={() => void handleGradeSubmission(sub.id)}
                            className="px-3.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
                          >
                            {gradingId === sub.id ? 'Đang lưu...' : isGraded ? 'Cập nhật điểm' : 'Chấm điểm'}
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
