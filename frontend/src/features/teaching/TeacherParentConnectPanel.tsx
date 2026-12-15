import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { CalendarCheck2, CheckCircle2, MessageCircle, Paperclip, RefreshCw, Send, XCircle } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface ParentMsgDto {
  id: string;
  senderRole: 'parent' | 'teacher';
  message: string;
  timestampText: string;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  createdAt: string;
}

interface ParentThreadDto {
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  teacherRole: string;
  unreadCount: number;
  lastMessageAt: string;
  messages: ParentMsgDto[];
}

interface AppointmentDto {
  id: string;
  studentId: string;
  studentName: string;
  teacherId: string;
  teacherName: string;
  teacherRole: string;
  appointmentDate: string;
  timeSlot: string;
  format: string;
  content: string;
  status: string;
  statusTextVi: string;
  createdAt: string;
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function threadKey(t: { studentId: string; teacherId: string }) {
  return `${t.studentId}::${t.teacherId}`;
}

export function TeacherParentConnectPanel() {
  const [tab, setTab] = useState<'messages' | 'appointments'>('messages');
  const [threads, setThreads] = useState<ParentThreadDto[]>([]);
  const [appointments, setAppointments] = useState<AppointmentDto[]>([]);
  const [selectedKey, setSelectedKey] = useState('');
  const [replyText, setReplyText] = useState('');
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadAll = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const [tRes, aRes] = await Promise.all([
        fetch(`${API_BASE}/staff/parent-connect/threads`, { headers: authHeaders() }),
        fetch(`${API_BASE}/staff/parent-connect/appointments`, { headers: authHeaders() }),
      ]);
      if (!tRes.ok || !aRes.ok) throw new Error('Không thể tải dữ liệu trao đổi phụ huynh.');
      const [tData, aData]: [ParentThreadDto[], AppointmentDto[]] = await Promise.all([tRes.json(), aRes.json()]);
      setThreads(Array.isArray(tData) ? tData : []);
      setAppointments(Array.isArray(aData) ? aData : []);
      setSelectedKey((prev) => {
        if (prev && tData.some((x) => threadKey(x) === prev)) return prev;
        return tData[0] ? threadKey(tData[0]) : '';
      });
    } catch (e: unknown) {
      if (!silent) setError(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(false);
    const timer = window.setInterval(() => void loadAll(true), 10000);
    return () => window.clearInterval(timer);
  }, [loadAll]);

  const activeThread = useMemo(
    () => threads.find((t) => threadKey(t) === selectedKey) ?? null,
    [threads, selectedKey]
  );

  const handleSendReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyText.trim()) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(
        `${API_BASE}/staff/parent-connect/threads/${activeThread.studentId}/${encodeURIComponent(activeThread.teacherId)}/messages`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ message: replyText.trim() }),
        }
      );
      if (!res.ok) throw new Error('Không thể gửi tin nhắn tới phụ huynh.');
      setReplyText('');
      await loadAll(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi gửi tin nhắn');
    } finally {
      setBusy(false);
    }
  };

  const handleReviewAppointment = async (id: string, confirm: boolean) => {
    setBusy(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`${API_BASE}/staff/parent-connect/appointments/${id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ confirm }),
      });
      if (!res.ok) throw new Error('Không thể cập nhật lịch hẹn.');
      setNotice(confirm ? 'Đã xác nhận lịch hẹn với phụ huynh.' : 'Đã hủy lịch hẹn.');
      await loadAll(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi xử lý lịch hẹn');
    } finally {
      setBusy(false);
    }
  };

  const pendingAppts = appointments.filter((a) => a.status === 'pending').length;

  return (
    <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageCircle className="h-5 w-5 text-indigo-600" />
            Kết nối Phụ huynh (Tin nhắn &amp; Lịch hẹn)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đồng bộ trực tiếp với Cổng Phụ huynh: đọc, trả lời tin nhắn và xác nhận lịch hẹn gặp phụ huynh.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadAll(false)}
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
          onClick={() => setTab('messages')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'messages' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <MessageCircle className="h-4 w-4" />
          Tin nhắn Phụ huynh ({threads.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('appointments')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'appointments' ? 'bg-indigo-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <CalendarCheck2 className="h-4 w-4" />
          Lịch hẹn gặp Phụ huynh ({appointments.length})
          {pendingAppts > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'appointments' ? 'bg-white text-indigo-700' : 'bg-amber-500 text-white'}`}>
              {pendingAppts} chờ
            </span>
          )}
        </button>
      </div>

      {notice && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</div>}
      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}

      {loading && threads.length === 0 && appointments.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Đang tải dữ liệu kết nối phụ huynh...</p>
      ) : tab === 'messages' ? (
        threads.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">Chưa có tin nhắn nào từ phụ huynh.</p>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <div className="lg:col-span-4 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[360px] overflow-y-auto">
              {threads.map((t) => {
                const k = threadKey(t);
                const last = t.messages[t.messages.length - 1];
                return (
                  <button
                    key={k}
                    type="button"
                    onClick={() => setSelectedKey(k)}
                    className={`w-full p-3 text-left transition ${k === selectedKey ? 'bg-indigo-50/80' : 'hover:bg-slate-50'}`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900 truncate">PH em {t.studentName}</span>
                      {t.unreadCount > 0 && (
                        <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white">{t.unreadCount}</span>
                      )}
                    </div>
                    <div className="text-[11px] font-semibold text-indigo-700 truncate">{t.teacherName}</div>
                    <p className="text-[11px] text-slate-500 truncate mt-0.5">{last?.message}</p>
                  </button>
                );
              })}
            </div>

            <div className="lg:col-span-8 border border-slate-200 rounded-xl flex flex-col bg-slate-50/40 overflow-hidden">
              {activeThread ? (
                <>
                  <div className="px-4 py-2.5 bg-white border-b border-slate-200">
                    <div className="text-sm font-bold text-slate-900">Phụ huynh em {activeThread.studentName}</div>
                    <div className="text-[11px] text-slate-500">{activeThread.teacherName} · {activeThread.teacherRole}</div>
                  </div>
                  <div className="flex-1 p-3.5 space-y-2.5 max-h-[250px] overflow-y-auto">
                    {activeThread.messages.map((m) => {
                      const isTeacher = m.senderRole === 'teacher';
                      return (
                        <div key={m.id} className={`flex ${isTeacher ? 'justify-end' : 'justify-start'}`}>
                          <div className={`max-w-[82%] rounded-xl px-3.5 py-2 text-xs space-y-1 ${isTeacher ? 'bg-indigo-600 text-white' : 'bg-white border border-slate-200 text-slate-800'}`}>
                            <p className="whitespace-pre-wrap break-words">{m.message}</p>
                            {m.attachmentName && (
                              <div className={`inline-flex items-center gap-1 text-[11px] ${isTeacher ? 'text-indigo-100' : 'text-indigo-600'}`}>
                                <Paperclip className="h-3 w-3" />
                                {m.attachmentUrl ? (
                                  <a href={m.attachmentUrl} target="_blank" rel="noopener noreferrer" className="underline">{m.attachmentName}</a>
                                ) : (
                                  <span>{m.attachmentName}</span>
                                )}
                              </div>
                            )}
                            <div className={`text-[10px] ${isTeacher ? 'text-indigo-200' : 'text-slate-400'}`}>{m.timestampText}</div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <form onSubmit={handleSendReply} className="p-3 bg-white border-t border-slate-200 flex gap-2">
                    <input
                      type="text"
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Nhập tin nhắn trả lời phụ huynh..."
                      className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900"
                    />
                    <button
                      type="submit"
                      disabled={busy || !replyText.trim()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-indigo-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                    >
                      <Send className="h-3.5 w-3.5" />
                      Gửi
                    </button>
                  </form>
                </>
              ) : (
                <p className="p-6 text-center text-xs text-slate-400">Chọn một hội thoại phụ huynh.</p>
              )}
            </div>
          </div>
        )
      ) : appointments.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Chưa có lịch hẹn nào từ phụ huynh.</p>
      ) : (
        <div className="grid gap-3">
          {appointments.map((a) => (
            <article key={a.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">PH em {a.studentName}</span>
                  <span className="text-xs font-semibold text-indigo-700">{a.appointmentDate} · {a.timeSlot}</span>
                  <span className="rounded bg-slate-200 px-2 py-0.5 text-[11px] font-semibold text-slate-700">{a.format}</span>
                </div>
                <p className="text-xs text-slate-700">{a.content}</p>
                <p className="text-[11px] text-slate-500">Giáo viên: {a.teacherName} ({a.teacherRole})</p>
              </div>
              <div className="flex items-center gap-2">
                {a.status === 'pending' ? (
                  <>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewAppointment(a.id, true)}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700"
                    >
                      <CheckCircle2 className="h-3.5 w-3.5" /> Xác nhận hẹn
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleReviewAppointment(a.id, false)}
                      className="inline-flex items-center gap-1 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700"
                    >
                      <XCircle className="h-3.5 w-3.5" /> Từ chối
                    </button>
                  </>
                ) : (
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${a.status === 'confirmed' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                    {a.statusTextVi}
                  </span>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
