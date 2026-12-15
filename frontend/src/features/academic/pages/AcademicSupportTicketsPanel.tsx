import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, LifeBuoy, RefreshCw, Send } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface StudentTicketMsg {
  id: string;
  senderRole: string;
  senderName: string;
  message: string;
  createdAt: string;
}

interface StudentTicket {
  id: string;
  requestCode: string;
  requestTypeTextVi: string;
  subject: string;
  description: string;
  department: string;
  status: string;
  statusTextVi: string;
  createdAt: string;
  messages: StudentTicketMsg[];
}

interface ParentTicketReply {
  id: string;
  senderRole: string;
  senderName: string;
  content: string;
  createdAtText: string;
}

interface ParentTicket {
  id: string;
  requestCode: string;
  studentName: string;
  requestTypeTextVi: string;
  subject: string;
  description: string;
  status: string;
  statusTextVi: string;
  responseNote?: string | null;
  createdAtText: string;
  replies: ParentTicketReply[];
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export function AcademicSupportTicketsPanel() {
  const [tab, setTab] = useState<'student' | 'parent'>('student');
  const [studentTickets, setStudentTickets] = useState<StudentTicket[]>([]);
  const [parentTickets, setParentTickets] = useState<ParentTicket[]>([]);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const loadTickets = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/support-tickets`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`Không thể tải phiếu hỗ trợ (${res.status})`);
      const data = await res.json();
      setStudentTickets(Array.isArray(data.studentTickets) ? data.studentTickets : []);
      setParentTickets(Array.isArray(data.parentTickets) ? data.parentTickets : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi tải phiếu hỗ trợ');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadTickets();
  }, [loadTickets]);

  const sendReply = async (kind: 'student' | 'parent', id: string, markResolved: boolean) => {
    const msg = drafts[id]?.trim();
    if (!msg) {
      setError('Vui lòng nhập nội dung phản hồi trước khi gửi.');
      return;
    }
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`${API_BASE}/staff/support-tickets/${kind}/${id}/reply`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({ message: msg, markResolved }),
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || 'Không thể gửi phản hồi.');
      }
      setDrafts((prev) => ({ ...prev, [id]: '' }));
      setNotice(markResolved ? 'Đã phản hồi và đánh dấu hoàn tất phiếu hỗ trợ.' : 'Đã gửi phản hồi tới người gửi.');
      await loadTickets();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi phản hồi phiếu hỗ trợ');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <section className="academic-surface space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <LifeBuoy className="h-5 w-5 text-blue-600" />
            Tiếp nhận &amp; Phản hồi Phiếu Hỗ trợ (Học sinh &amp; Phụ huynh)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Đọc và trả lời trực tiếp các phiếu hỗ trợ, phản ánh từ Cổng Học sinh và Cổng Phụ huynh.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadTickets()}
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
          onClick={() => setTab('student')}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold ${tab === 'student' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
        >
          Phiếu Hỗ trợ Học sinh ({studentTickets.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('parent')}
          className={`rounded-lg px-3.5 py-2 text-xs font-bold ${tab === 'parent' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700'}`}
        >
          Phiếu Hỗ trợ Phụ huynh ({parentTickets.length})
        </button>
      </div>

      {notice && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</div>}
      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}

      {loading ? (
        <p className="text-xs text-slate-500 py-3">Đang tải danh sách phiếu hỗ trợ...</p>
      ) : tab === 'student' ? (
        studentTickets.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">Chưa có phiếu hỗ trợ nào từ học sinh.</p>
        ) : (
          <div className="grid gap-3">
            {studentTickets.map((t) => (
              <article key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">{t.requestCode}</span>
                      <span className="font-bold text-sm text-slate-900">{t.subject}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">{t.requestTypeTextVi} · {t.department}</p>
                  </div>
                  <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-800">{t.statusTextVi}</span>
                </div>
                <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">{t.description}</p>
                {t.messages?.length > 1 && (
                  <div className="space-y-1.5 pl-3 border-l-2 border-blue-200">
                    {t.messages.slice(-3).map((m) => (
                      <div key={m.id} className="text-xs">
                        <span className="font-bold text-slate-800">{m.senderName}: </span>
                        <span className="text-slate-700">{m.message}</span>
                      </div>
                    ))}
                  </div>
                )}
                <div className="flex flex-wrap gap-2">
                  <input
                    type="text"
                    placeholder="Nhập nội dung trả lời học sinh..."
                    value={drafts[t.id] ?? ''}
                    onChange={(e) => setDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                    className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                  />
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => void sendReply('student', t.id, false)}
                    className="inline-flex items-center gap-1 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" /> Trả lời
                  </button>
                  <button
                    type="button"
                    disabled={busyId === t.id}
                    onClick={() => void sendReply('student', t.id, true)}
                    className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                  >
                    <CheckCircle2 className="h-3.5 w-3.5" /> Trả lời &amp; Đóng phiếu
                  </button>
                </div>
              </article>
            ))}
          </div>
        )
      ) : parentTickets.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Chưa có phiếu hỗ trợ nào từ phụ huynh.</p>
      ) : (
        <div className="grid gap-3">
          {parentTickets.map((t) => (
            <article key={t.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono text-xs font-bold text-indigo-700 bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">{t.requestCode}</span>
                    <span className="font-bold text-sm text-slate-900">{t.subject}</span>
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">PH em {t.studentName} · {t.requestTypeTextVi} · {t.createdAtText}</p>
                </div>
                <span className="rounded-full bg-amber-50 border border-amber-200 px-2.5 py-0.5 text-xs font-bold text-amber-800">{t.statusTextVi}</span>
              </div>
              <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">{t.description}</p>
              {t.replies.length > 0 && (
                <div className="space-y-1.5 pl-3 border-l-2 border-indigo-200">
                  {t.replies.slice(-3).map((r) => (
                    <div key={r.id} className="text-xs">
                      <span className="font-bold text-slate-800">{r.senderName} ({r.createdAtText}): </span>
                      <span className="text-slate-700">{r.content}</span>
                    </div>
                  ))}
                </div>
              )}
              <div className="flex flex-wrap gap-2">
                <input
                  type="text"
                  placeholder="Nhập nội dung phản hồi phụ huynh..."
                  value={drafts[t.id] ?? ''}
                  onChange={(e) => setDrafts((prev) => ({ ...prev, [t.id]: e.target.value }))}
                  className="flex-1 min-w-[220px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs"
                />
                <button
                  type="button"
                  disabled={busyId === t.id}
                  onClick={() => void sendReply('parent', t.id, false)}
                  className="inline-flex items-center gap-1 rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
                >
                  <Send className="h-3.5 w-3.5" /> Trả lời
                </button>
                <button
                  type="button"
                  disabled={busyId === t.id}
                  onClick={() => void sendReply('parent', t.id, true)}
                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" /> Hoàn tất
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
