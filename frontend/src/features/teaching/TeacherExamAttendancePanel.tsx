import React, { useEffect, useState, useCallback } from 'react';
import {
  ClipboardCheck,
  RefreshCw,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  ShieldAlert,
  Save,
  Calendar,
  MapPin,
  Users
} from 'lucide-react';

interface ExamSessionSummary {
  examKey: string;
  examTitle: string;
  subjectCode: string;
  subjectName: string;
  className: string;
  examDate: string;
  roomName: string;
  presentCount: number;
  absentExcusedCount: number;
  absentUnexcusedCount: number;
  suspendedCount: number;
}

type ExamAttendanceStatus = 'present' | 'absent_excused' | 'absent_unexcused' | 'suspended';

interface ExamRosterStudent {
  studentUserId: string;
  studentCode: string;
  studentName: string;
  className: string;
  status: ExamAttendanceStatus;
  note?: string | null;
  recordedByName?: string | null;
  recordedAt?: string | null;
  isSaved: boolean;
  hasApprovedPostponement: boolean;
  makeupInfo?: string | null;
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

function authHeaders(): HeadersInit {
  const token = localStorage.getItem('soms_access_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

const STATUS_OPTIONS: {
  value: ExamAttendanceStatus;
  label: string;
  activeClass: string;
  idleClass: string;
}[] = [
  {
    value: 'present',
    label: 'Có mặt',
    activeClass: 'bg-emerald-600 text-white border-emerald-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:text-emerald-700',
  },
  {
    value: 'absent_excused',
    label: 'Hoãn / Có phép',
    activeClass: 'bg-amber-500 text-white border-amber-500 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-amber-300 hover:text-amber-700',
  },
  {
    value: 'absent_unexcused',
    label: 'Bỏ thi (KP)',
    activeClass: 'bg-rose-600 text-white border-rose-600 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-rose-300 hover:text-rose-700',
  },
  {
    value: 'suspended',
    label: 'Đình chỉ',
    activeClass: 'bg-purple-700 text-white border-purple-700 shadow-xs',
    idleClass: 'bg-white text-slate-600 border-slate-200 hover:border-purple-300 hover:text-purple-700',
  },
];

export const TeacherExamAttendancePanel: React.FC = () => {
  const [sessions, setSessions] = useState<ExamSessionSummary[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [roster, setRoster] = useState<ExamRosterStudent[]>([]);
  const [loadingSessions, setLoadingSessions] = useState(true);
  const [loadingRoster, setLoadingRoster] = useState(false);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadSessions = useCallback(async () => {
    setLoadingSessions(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/exam-attendance/teacher/sessions`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`Không tải được danh sách ca kiểm tra (${res.status})`);
      const data: ExamSessionSummary[] = await res.json();
      setSessions(Array.isArray(data) ? data : []);
      if (Array.isArray(data) && data.length > 0) {
        setSelectedKey(prev => (prev && data.some(s => s.examKey === prev) ? prev : data[0].examKey));
      }
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi tải danh sách ca kiểm tra');
    } finally {
      setLoadingSessions(false);
    }
  }, []);

  useEffect(() => {
    void loadSessions();
  }, [loadSessions]);

  const selectedSession = sessions.find(s => s.examKey === selectedKey) || null;

  const loadRoster = useCallback(async (session: ExamSessionSummary | null) => {
    if (!session) {
      setRoster([]);
      return;
    }
    setLoadingRoster(true);
    setError('');
    setMessage('');
    try {
      const params = new URLSearchParams({
        examKey: session.examKey,
        className: session.className,
        subjectName: session.subjectName,
      });
      const res = await fetch(`${API_BASE}/exam-attendance/teacher/roster?${params.toString()}`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Không tải được danh sách thí sinh (${res.status})`);
      const data: ExamRosterStudent[] = await res.json();
      setRoster(Array.isArray(data) ? data : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi tải danh sách thí sinh');
    } finally {
      setLoadingRoster(false);
    }
  }, []);

  useEffect(() => {
    void loadRoster(selectedSession);
  }, [selectedSession?.examKey, loadRoster]);

  const updateStudentStatus = (userId: string, status: ExamAttendanceStatus) => {
    setRoster(prev =>
      prev.map(s => (s.studentUserId === userId ? { ...s, status } : s))
    );
  };

  const updateStudentNote = (userId: string, note: string) => {
    setRoster(prev =>
      prev.map(s => (s.studentUserId === userId ? { ...s, note } : s))
    );
  };

  const markAllPresent = () => {
    setRoster(prev =>
      prev.map(s =>
        s.hasApprovedPostponement
          ? { ...s, status: 'absent_excused' }
          : { ...s, status: 'present' }
      )
    );
  };

  const handleSave = async () => {
    if (!selectedSession || roster.length === 0) return;
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const res = await fetch(`${API_BASE}/exam-attendance/teacher/records`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          examKey: selectedSession.examKey,
          examTitle: selectedSession.examTitle,
          subjectCode: selectedSession.subjectCode,
          subjectName: selectedSession.subjectName,
          className: selectedSession.className,
          examDate: selectedSession.examDate,
          records: roster.map(s => ({
            studentUserId: s.studentUserId,
            studentCode: s.studentCode,
            studentName: s.studentName,
            status: s.status,
            note: s.note || undefined,
          })),
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Lỗi lưu điểm danh (${res.status})`);
      setMessage(payload.message || 'Đã lưu điểm danh phòng thi thành công.');
      await loadSessions();
      await loadRoster(selectedSession);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi lưu điểm danh phòng thi');
    } finally {
      setSaving(false);
    }
  };

  const counts = roster.reduce(
    (acc, s) => {
      acc[s.status] = (acc[s.status] || 0) + 1;
      return acc;
    },
    { present: 0, absent_excused: 0, absent_unexcused: 0, suspended: 0 } as Record<ExamAttendanceStatus, number>
  );

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-2xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
            <ClipboardCheck className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Điểm danh Phòng thi &amp; Ghi nhận Bỏ thi
            </h2>
            <p className="text-xs text-slate-500">
              Mặc định học sinh tự động được tính là Đã dự thi khi hết giờ; giáo viên chỉ cần đánh dấu các trường hợp vắng/bỏ thi hoặc đình chỉ (nếu có).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void loadSessions()}
          disabled={loadingSessions}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loadingSessions ? 'animate-spin' : ''}`} />
          <span>Làm mới</span>
        </button>
      </div>

      {/* Session Selector */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
        <div className="md:col-span-7">
          <label className="block text-xs font-bold text-slate-700 mb-1">
            Chọn ca kiểm tra / phòng thi
          </label>
          <select
            value={selectedKey}
            onChange={e => setSelectedKey(e.target.value)}
            className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
          >
            {sessions.map(s => {
              const totalRecorded = s.presentCount + s.absentExcusedCount + s.absentUnexcusedCount + s.suspendedCount;
              return (
                <option key={s.examKey} value={s.examKey}>
                  {s.examTitle} · Lớp {s.className} · {s.examDate} (Phòng {s.roomName})
                  {totalRecorded > 0 ? ` — Đã điểm danh: ${s.presentCount} CM / ${s.absentUnexcusedCount} bỏ thi` : ''}
                </option>
              );
            })}
          </select>
        </div>

        {selectedSession && (
          <div className="md:col-span-5 flex flex-wrap items-center gap-2 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold">
              <Calendar className="w-3.5 h-3.5 text-slate-500" />
              {selectedSession.examDate}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-slate-500" />
              Phòng {selectedSession.roomName}
            </span>
            <span className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 text-indigo-700 px-2.5 py-1.5 font-bold">
              <Users className="w-3.5 h-3.5" />
              {roster.length} thí sinh
            </span>
          </div>
        )}
      </div>

      {/* Live Summary Badges */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5">
        <div className="flex flex-wrap items-center gap-2 text-xs font-bold">
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800">
            <CheckCircle2 className="w-3.5 h-3.5" />
            Có mặt: {counts.present}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800">
            <AlertTriangle className="w-3.5 h-3.5" />
            Hoãn / Có phép: {counts.absent_excused}
          </span>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-rose-100 text-rose-800">
            <XCircle className="w-3.5 h-3.5" />
            Bỏ thi (KP): {counts.absent_unexcused}
          </span>
          {counts.suspended > 0 && (
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-purple-100 text-purple-800">
              <ShieldAlert className="w-3.5 h-3.5" />
              Đình chỉ: {counts.suspended}
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={markAllPresent}
            disabled={loadingRoster || roster.length === 0}
            className="px-3 py-1.5 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-700 text-xs font-bold hover:bg-emerald-100 transition-colors cursor-pointer disabled:opacity-50"
          >
            Tất cả Có mặt
          </button>
          <button
            type="button"
            onClick={() => void handleSave()}
            disabled={saving || loadingRoster || roster.length === 0}
            className="px-3.5 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <Save className="w-3.5 h-3.5" />
            <span>{saving ? 'Đang lưu...' : 'Lưu điểm danh phòng thi'}</span>
          </button>
        </div>
      </div>

      {message && (
        <div className="rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {/* Roster Table */}
      {loadingRoster ? (
        <p className="text-xs text-slate-500 py-4 text-center">Đang tải danh sách thí sinh...</p>
      ) : roster.length === 0 ? (
        <p className="text-xs text-slate-500 py-4 text-center">Chưa có danh sách học sinh cho ca kiểm tra này.</p>
      ) : (
        <div className="overflow-x-auto border border-slate-200 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-bold uppercase text-slate-500">
                <th className="py-2.5 px-3">Mã HS</th>
                <th className="py-2.5 px-3">Họ và tên</th>
                <th className="py-2.5 px-3">Trạng thái dự thi</th>
                <th className="py-2.5 px-3">Ghi chú phòng thi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {roster.map(st => {
                const rowBg =
                  st.status === 'absent_unexcused'
                    ? 'bg-rose-50/60'
                    : st.status === 'absent_excused'
                    ? 'bg-amber-50/60'
                    : st.status === 'suspended'
                    ? 'bg-purple-50/60'
                    : 'bg-white';
                return (
                  <tr key={st.studentUserId} className={`${rowBg} transition-colors`}>
                    <td className="py-2.5 px-3 font-mono font-semibold text-slate-600 whitespace-nowrap">
                      {st.studentCode || '—'}
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="font-bold text-slate-900">{st.studentName}</div>
                      <div className="text-[11px] text-slate-500 flex flex-wrap items-center gap-1.5 mt-0.5">
                        <span>Lớp {st.className}</span>
                        {st.hasApprovedPostponement && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-amber-100 text-amber-800 font-semibold text-[10px]">
                            {st.makeupInfo || 'Đã duyệt hoãn thi'}
                          </span>
                        )}
                        {st.isSaved && st.recordedAt && (
                          <span className="text-[10px] text-slate-400">
                            · Đã lưu {st.recordedAt}
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 px-3">
                      <div className="flex flex-wrap gap-1.5">
                        {STATUS_OPTIONS.map(opt => (
                          <button
                            key={opt.value}
                            type="button"
                            onClick={() => updateStudentStatus(st.studentUserId, opt.value)}
                            className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold transition-all cursor-pointer ${
                              st.status === opt.value ? opt.activeClass : opt.idleClass
                            }`}
                          >
                            {opt.label}
                          </button>
                        ))}
                      </div>
                    </td>
                    <td className="py-2.5 px-3 min-w-[180px]">
                      <input
                        type="text"
                        value={st.note ?? ''}
                        onChange={e => updateStudentNote(st.studentUserId, e.target.value)}
                        placeholder="Ghi chú (nếu vắng/vi phạm)..."
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
                      />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
};
