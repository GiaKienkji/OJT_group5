import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ClipboardCheck, FileWarning, RefreshCw, XCircle } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface GradeDisputeItem {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  academicYear: string;
  semester: string;
  gradeComponent: string;
  currentScore: number;
  expectedScore?: number | null;
  reason: string;
  attachmentFileName?: string | null;
  status: string;
  statusTextVi: string;
  resolutionNote?: string | null;
  newScore?: number | null;
  createdAt: string;
  resolvedAt?: string | null;
}

interface AttendanceDisputeItem {
  id: string;
  studentId: string;
  studentName: string;
  attendanceDate: string;
  periodRange: string;
  subjectList?: string | null;
  recordedStatus: string;
  disputeType: string;
  reason: string;
  contactPhone?: string | null;
  status: string;
  statusTextVi: string;
  resolutionNote?: string | null;
  createdAt: string;
  resolvedAt?: string | null;
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function statusBadge(status: string, textVi: string) {
  if (status === 'approved' || status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" /> {textVi}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-200">
        <XCircle className="h-3.5 w-3.5" /> {textVi}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
      {textVi || 'Chờ xử lý'}
    </span>
  );
}

export function TeacherStudentRequestsPanel() {
  const [tab, setTab] = useState<'grade' | 'attendance'>('grade');
  const [gradeDisputes, setGradeDisputes] = useState<GradeDisputeItem[]>([]);
  const [attendanceDisputes, setAttendanceDisputes] = useState<AttendanceDisputeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  // Per-item draft inputs
  const [scoreDrafts, setScoreDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/teacher`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Không thể tải danh sách yêu cầu (${res.status})`);
      const data = await res.json();
      setGradeDisputes(Array.isArray(data.gradeDisputes) ? data.gradeDisputes : []);
      setAttendanceDisputes(Array.isArray(data.attendanceDisputes) ? data.attendanceDisputes : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const handleReviewGrade = async (item: GradeDisputeItem, approve: boolean) => {
    setBusyId(item.id);
    setMessage('');
    setError('');
    try {
      const rawScore = scoreDrafts[item.id];
      const parsedScore = rawScore !== undefined && rawScore.trim() !== '' ? Number(rawScore) : item.expectedScore ?? undefined;
      if (approve && parsedScore !== undefined && (Number.isNaN(parsedScore) || parsedScore < 0 || parsedScore > 10)) {
        setError('Điểm sau phúc khảo phải nằm trong khoảng 0 – 10.');
        setBusyId(null);
        return;
      }
      const res = await fetch(`${API_BASE}/staff/student-requests/grade-disputes/${item.id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          approve,
          newScore: approve ? parsedScore : null,
          resolutionNote: noteDrafts[item.id]?.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Không thể cập nhật (${res.status})`);
      setMessage(approve ? `Đã duyệt phúc khảo môn ${item.subjectName} cho ${item.studentName}.` : `Đã từ chối phúc khảo môn ${item.subjectName} của ${item.studentName}.`);
      await loadInbox();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi duyệt phúc khảo');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewAttendance = async (item: AttendanceDisputeItem, approve: boolean) => {
    setBusyId(item.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/attendance-disputes/${item.id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          approve,
          resolutionNote: noteDrafts[item.id]?.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Không thể cập nhật (${res.status})`);
      setMessage(approve ? `Đã chấp thuận khiếu nại điểm danh ngày ${item.attendanceDate}.` : `Đã từ chối khiếu nại điểm danh ngày ${item.attendanceDate}.`);
      await loadInbox();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi duyệt khiếu nại');
    } finally {
      setBusyId(null);
    }
  };

  const pendingGradeCount = gradeDisputes.filter(g => g.status === 'pending' || g.status === 'reviewing').length;
  const pendingAttCount = attendanceDisputes.filter(a => a.status === 'pending' || a.status === 'reviewing').length;

  return (
    <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-blue-600" />
            Tiếp nhận Phúc khảo điểm &amp; Khiếu nại điểm danh
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Học sinh gửi đơn từ Cổng Học sinh sẽ hiển thị trực tiếp tại đây để GVBM / GVCN xác minh và phản hồi.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadInbox()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('grade')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'grade' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <FileWarning className="h-4 w-4" />
          Phúc khảo điểm thi ({gradeDisputes.length})
          {pendingGradeCount > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'grade' ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'}`}>
              {pendingGradeCount} chờ duyệt
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('attendance')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'attendance' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <ClipboardCheck className="h-4 w-4" />
          Khiếu nại điểm danh ({attendanceDisputes.length})
          {pendingAttCount > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'attendance' ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'}`}>
              {pendingAttCount} chờ duyệt
            </span>
          )}
        </button>
      </div>

      {message && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500 py-4">Đang tải danh sách đơn từ học sinh...</p>
      ) : tab === 'grade' ? (
        gradeDisputes.length === 0 ? (
          <p className="text-xs text-slate-500 py-4">Chưa có đơn phúc khảo điểm nào từ học sinh.</p>
        ) : (
          <div className="grid gap-3">
            {gradeDisputes.map(item => {
              const isPending = item.status === 'pending' || item.status === 'reviewing';
              return (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{item.studentName}</span>
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">{item.className}</span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.subjectName} • {item.gradeComponent}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Điểm hiện tại: <strong className="text-slate-800">{item.currentScore}</strong>
                        {item.expectedScore != null && (
                          <> · Điểm đề nghị xem lại: <strong className="text-blue-700">{item.expectedScore}</strong></>
                        )}
                        {item.newScore != null && (
                          <> · Điểm sau phúc khảo: <strong className="text-emerald-700">{item.newScore}</strong></>
                        )}
                      </p>
                    </div>
                    {statusBadge(item.status, item.statusTextVi)}
                  </div>

                  <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">
                    <span className="font-semibold text-slate-900">Lý do học sinh gửi:</span> {item.reason}
                  </p>

                  {isPending ? (
                    <div className="flex flex-wrap items-end gap-2 pt-1">
                      <label className="grid gap-1 text-[11px] font-semibold text-slate-600">
                        Điểm sau chấm lại (0–10)
                        <input
                          type="number"
                          step="0.25"
                          min="0"
                          max="10"
                          placeholder={item.expectedScore != null ? String(item.expectedScore) : String(item.currentScore)}
                          value={scoreDrafts[item.id] ?? ''}
                          onChange={e => setScoreDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <label className="grid gap-1 flex-1 min-w-[200px] text-[11px] font-semibold text-slate-600">
                        Ghi chú phản hồi học sinh
                        <input
                          type="text"
                          placeholder="VD: Đã đối chiếu bài thi gốc, cộng thêm 0.5 điểm câu 3..."
                          value={noteDrafts[item.id] ?? ''}
                          onChange={e => setNoteDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewGrade(item, true)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Duyệt &amp; Cập nhật điểm
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewGrade(item, false)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Giữ nguyên điểm
                        </button>
                      </div>
                    </div>
                  ) : (
                    item.resolutionNote && (
                      <p className="text-xs text-slate-600 italic">Phản hồi của giáo viên: {item.resolutionNote}</p>
                    )
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : attendanceDisputes.length === 0 ? (
        <p className="text-xs text-slate-500 py-4">Chưa có khiếu nại điểm danh nào từ học sinh.</p>
      ) : (
        <div className="grid gap-3">
          {attendanceDisputes.map(item => {
            const isPending = item.status === 'pending' || item.status === 'reviewing';
            return (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{item.studentName}</span>
                      <span className="text-xs font-semibold text-slate-700">
                        Ngày {item.attendanceDate} • {item.periodRange}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Trạng thái đang ghi nhận: <strong className="text-rose-700">{item.recordedStatus}</strong>
                      {item.subjectList ? ` · Môn: ${item.subjectList}` : ''}
                    </p>
                  </div>
                  {statusBadge(item.status, item.statusTextVi)}
                </div>

                <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">
                  <span className="font-semibold text-slate-900">Nội dung khiếu nại:</span> {item.reason}
                </p>

                {isPending ? (
                  <div className="flex flex-wrap items-end gap-2 pt-1">
                    <label className="grid gap-1 flex-1 min-w-[220px] text-[11px] font-semibold text-slate-600">
                      Ghi chú xác minh của GVCN
                      <input
                        type="text"
                        placeholder="VD: Đã đối chiếu sổ đầu bài, xác nhận học sinh có mặt..."
                        value={noteDrafts[item.id] ?? ''}
                        onChange={e => setNoteDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleReviewAttendance(item, true)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Chấp thuận &amp; Sửa điểm danh
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleReviewAttendance(item, false)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        Từ chối
                      </button>
                    </div>
                  </div>
                ) : (
                  item.resolutionNote && (
                    <p className="text-xs text-slate-600 italic">Kết luận xác minh: {item.resolutionNote}</p>
                  )
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
