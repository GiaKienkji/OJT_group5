import { FormEvent, useCallback, useEffect, useMemo, useState } from 'react';
import { MessageSquare, Paperclip, RefreshCw, Send } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface ChatMessageDto {
  id: string;
  senderRole: 'student' | 'teacher';
  senderName: string;
  body: string;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  createdAt: string;
}

interface ThreadDto {
  threadKey: string;
  studentUserId: string;
  studentName: string;
  className: string;
  teacherName: string;
  teacherRole: string;
  subjectName: string;
  unreadCount: number;
  lastMessageAt: string;
  messages: ChatMessageDto[];
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function threadCompositeKey(t: { studentUserId: string; threadKey: string }) {
  return `${t.studentUserId}::${t.threadKey}`;
}

export function TeacherStudentMessagesPanel() {
  const [threads, setThreads] = useState<ThreadDto[]>([]);
  const [selectedKey, setSelectedKey] = useState<string>('');
  const [replyBody, setReplyBody] = useState('');
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState('');

  const loadThreads = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/student-teacher-chat/teacher/threads`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Không thể tải tin nhắn học sinh (${res.status})`);
      const data: ThreadDto[] = await res.json();
      setThreads(Array.isArray(data) ? data : []);
      setSelectedKey((prev) => {
        if (prev && data.some((t) => threadCompositeKey(t) === prev)) return prev;
        return data[0] ? threadCompositeKey(data[0]) : '';
      });
    } catch (e: unknown) {
      if (!silent) setError(e instanceof Error ? e.message : 'Lỗi tải tin nhắn');
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadThreads(false);
    const timer = window.setInterval(() => {
      void loadThreads(true);
    }, 10000);
    return () => window.clearInterval(timer);
  }, [loadThreads]);

  const activeThread = useMemo(
    () => threads.find((t) => threadCompositeKey(t) === selectedKey) ?? null,
    [threads, selectedKey]
  );

  const handleSelectThread = (t: ThreadDto) => {
    const key = threadCompositeKey(t);
    setSelectedKey(key);
    if (t.unreadCount > 0) {
      setThreads((prev) =>
        prev.map((item) => (threadCompositeKey(item) === key ? { ...item, unreadCount: 0 } : item))
      );
      void fetch(
        `${API_BASE}/student-teacher-chat/teacher/threads/${t.studentUserId}/${encodeURIComponent(t.threadKey)}/read`,
        { method: 'POST', headers: authHeaders() }
      ).catch(() => {});
    }
  };

  const handleReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!activeThread || !replyBody.trim()) return;
    setSending(true);
    setError('');
    try {
      const res = await fetch(
        `${API_BASE}/student-teacher-chat/teacher/threads/${activeThread.studentUserId}/${encodeURIComponent(activeThread.threadKey)}/messages`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({ body: replyBody.trim() }),
        }
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Không thể gửi phản hồi (${res.status})`);
      }
      setReplyBody('');
      await loadThreads(true);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi gửi tin nhắn');
    } finally {
      setSending(false);
    }
  };

  const totalUnread = threads.reduce((sum, t) => sum + t.unreadCount, 0);

  return (
    <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <MessageSquare className="h-5 w-5 text-blue-600" />
            Tin nhắn trao đổi với Học sinh
            {totalUnread > 0 && (
              <span className="rounded-full bg-rose-500 px-2 py-0.5 text-[11px] font-bold text-white">
                {totalUnread} mới
              </span>
            )}
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Hộp thư 2 chiều kết nối trực tiếp với mục Nhắn tin giáo viên trên Cổng Học sinh.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadThreads(false)}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700">
          {error}
        </div>
      )}

      {loading && threads.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Đang tải hộp thư học sinh...</p>
      ) : threads.length === 0 ? (
        <p className="text-xs text-slate-500 py-3">Chưa có tin nhắn nào từ học sinh.</p>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* Left list */}
          <div className="lg:col-span-4 border border-slate-200 rounded-xl divide-y divide-slate-100 max-h-[380px] overflow-y-auto">
            {threads.map((t) => {
              const key = threadCompositeKey(t);
              const active = key === selectedKey;
              const last = t.messages[t.messages.length - 1];
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleSelectThread(t)}
                  className={`w-full p-3 text-left transition ${active ? 'bg-blue-50/80' : 'hover:bg-slate-50'}`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-slate-900 truncate">
                      {t.studentName} ({t.className})
                    </span>
                    {t.unreadCount > 0 && (
                      <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold text-white shrink-0">
                        {t.unreadCount}
                      </span>
                    )}
                  </div>
                  <div className="text-[11px] font-semibold text-blue-700 truncate">
                    {t.teacherName} • {t.subjectName || t.teacherRole}
                  </div>
                  <p className="text-[11px] text-slate-500 truncate mt-0.5">{last?.body}</p>
                </button>
              );
            })}
          </div>

          {/* Right chat pane */}
          <div className="lg:col-span-8 border border-slate-200 rounded-xl flex flex-col bg-slate-50/40 overflow-hidden">
            {activeThread ? (
              <>
                <div className="px-4 py-2.5 bg-white border-b border-slate-200 flex items-center justify-between gap-2">
                  <div>
                    <div className="text-sm font-bold text-slate-900">
                      {activeThread.studentName} · Lớp {activeThread.className}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Kênh: {activeThread.teacherName} ({activeThread.subjectName || activeThread.teacherRole})
                    </div>
                  </div>
                </div>

                <div className="flex-1 p-3.5 space-y-2.5 max-h-[260px] overflow-y-auto">
                  {activeThread.messages.map((m) => {
                    const isTeacher = m.senderRole === 'teacher';
                    return (
                      <div key={m.id} className={`flex ${isTeacher ? 'justify-end' : 'justify-start'}`}>
                        <div
                          className={`max-w-[82%] rounded-xl px-3.5 py-2 text-xs space-y-1 ${
                            isTeacher
                              ? 'bg-blue-600 text-white'
                              : 'bg-white border border-slate-200 text-slate-800'
                          }`}
                        >
                          <div className={`text-[10px] font-semibold ${isTeacher ? 'text-blue-100' : 'text-slate-500'}`}>
                            {m.senderName} · {new Date(m.createdAt).toLocaleString('vi-VN')}
                          </div>
                          <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          {m.attachmentName && (
                            <div className={`inline-flex items-center gap-1 text-[11px] font-semibold ${isTeacher ? 'text-blue-100' : 'text-blue-600'}`}>
                              <Paperclip className="h-3 w-3" />
                              {m.attachmentUrl ? (
                                <a href={m.attachmentUrl} target="_blank" rel="noopener noreferrer" className="underline">
                                  {m.attachmentName}
                                </a>
                              ) : (
                                <span>{m.attachmentName}</span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleReply} className="p-3 bg-white border-t border-slate-200 flex gap-2">
                  <input
                    type="text"
                    value={replyBody}
                    onChange={(e) => setReplyBody(e.target.value)}
                    placeholder={`Trả lời ${activeThread.studentName}...`}
                    className="flex-1 rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={sending || !replyBody.trim()}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-blue-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-blue-700 disabled:opacity-50"
                  >
                    <Send className="h-3.5 w-3.5" />
                    {sending ? 'Đang gửi...' : 'Trả lời'}
                  </button>
                </form>
              </>
            ) : (
              <p className="p-6 text-center text-xs text-slate-400">Chọn một học sinh để xem hội thoại.</p>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
