import React, { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  ChevronLeft,
  CheckCheck,
  User,
  Sparkles,
  RefreshCw,
  X
} from 'lucide-react';
import { useStudentProfile } from '../hooks/useStudentProfile';
import { studentApi } from '../services/studentApi';
import { studentToast } from '../components/StudentFeedbackHost';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface ApiChatMessage {
  id: string;
  senderRole: 'student' | 'teacher';
  senderName: string;
  body: string;
  attachmentName?: string | null;
  attachmentUrl?: string | null;
  createdAt: string;
}

interface ApiTeacherThread {
  threadKey: string;
  studentUserId: string;
  studentName: string;
  className: string;
  teacherName: string;
  teacherRole: string;
  subjectName: string;
  unreadCount: number;
  lastMessageAt: string;
  messages: ApiChatMessage[];
}

interface ChatMessage {
  id: string;
  sender: 'student' | 'teacher';
  senderName: string;
  text: string;
  time: string;
  attachmentName?: string;
  attachmentUrl?: string;
}

interface TeacherThread {
  id: string;
  teacherName: string;
  roleLabel: string;
  subject: string;
  initials: string;
  accentBg: string;
  unreadCount: number;
  online: boolean;
  messages: ChatMessage[];
}

const QUICK_TEMPLATES = [
  'Em chào thầy/cô ạ, em muốn hỏi thêm về bài tập tuần này.',
  'Thưa thầy/cô, em đã nộp bài trên hệ thống, nhờ thầy/cô kiểm tra giúp em ạ.',
  'Em xin phép hẹn gặp thầy/cô giờ ra chơi để trao đổi về bài kiểm tra sắp tới ạ.'
];

const ACCENT_PALETTE = [
  'bg-blue-100 text-blue-700',
  'bg-rose-100 text-rose-700',
  'bg-purple-100 text-purple-700',
  'bg-amber-100 text-amber-700',
  'bg-emerald-100 text-emerald-700',
];

function getInitials(name: string, threadKey: string): string {
  if (threadKey === 'thread-gvcn') return 'CN';
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return (parts[parts.length - 2][0] + parts[parts.length - 1][0]).toUpperCase();
  }
  return (parts[0]?.slice(0, 2) || 'GV').toUpperCase();
}

function formatMessageTime(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return '';
  const now = new Date();
  const sameDay =
    dt.getFullYear() === now.getFullYear() &&
    dt.getMonth() === now.getMonth() &&
    dt.getDate() === now.getDate();
  if (sameDay) {
    return dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
  }
  return dt.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) +
    ' ' + dt.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function mapApiThread(t: ApiTeacherThread, idx: number): TeacherThread {
  return {
    id: t.threadKey,
    teacherName: t.teacherName,
    roleLabel: t.teacherRole,
    subject: t.subjectName || 'Học vụ',
    initials: getInitials(t.teacherName, t.threadKey),
    accentBg: ACCENT_PALETTE[idx % ACCENT_PALETTE.length],
    unreadCount: t.unreadCount,
    online: t.threadKey === 'thread-gvcn' || t.threadKey === 'thread-toan',
    messages: t.messages.map((m) => ({
      id: m.id,
      sender: m.senderRole,
      senderName: m.senderName,
      text: m.body,
      time: formatMessageTime(m.createdAt),
      attachmentName: m.attachmentName || undefined,
      attachmentUrl: m.attachmentUrl || undefined,
    })),
  };
}

export const StudentMessagesPage: React.FC = () => {
  const { profile } = useStudentProfile();
  const className = profile?.className || '11A1';

  const [threads, setThreads] = useState<TeacherThread[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>('thread-gvcn');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const loadThreads = useCallback(async (silent = false) => {
    if (!silent) setIsLoading(true);
    try {
      const res = await fetch(`${API_BASE}/student-teacher-chat/student/threads`, {
        headers: authHeaders(),
      });
      if (!res.ok) throw new Error(`Lỗi tải tin nhắn (${res.status})`);
      const data: ApiTeacherThread[] = await res.json();
      const mapped = data.map(mapApiThread);
      setThreads(mapped);
      setSelectedId((prev) => {
        if (prev && mapped.some((t) => t.id === prev)) return prev;
        return mapped[0]?.id ?? null;
      });
    } catch (err: any) {
      if (!silent) {
        studentToast(err?.message || 'Không thể tải danh sách tin nhắn.', 'error');
      }
    } finally {
      if (!silent) setIsLoading(false);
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
    () => threads.find((t) => t.id === selectedId) || null,
    [threads, selectedId]
  );

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeThread?.messages.length]);

  const filteredThreads = useMemo(() => {
    if (!searchQuery.trim()) return threads;
    const q = searchQuery.toLowerCase();
    return threads.filter(
      (t) =>
        t.teacherName.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.roleLabel.toLowerCase().includes(q)
    );
  }, [threads, searchQuery]);

  const handleSelectThread = (id: string) => {
    setSelectedId(id);
    setThreads((prev) =>
      prev.map((t) => (t.id === id ? { ...t, unreadCount: 0 } : t))
    );
    void fetch(`${API_BASE}/student-teacher-chat/student/threads/${encodeURIComponent(id)}/read`, {
      method: 'POST',
      headers: authHeaders(),
    }).catch(() => {});
  };

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeThread) return;
    if (!draft.trim() && !attachment) return;

    setIsSending(true);
    try {
      let attachmentName: string | undefined;
      let attachmentUrl: string | undefined;
      if (attachment) {
        const uploaded = await studentApi.uploadFile(attachment, 'general');
        attachmentName = uploaded.fileName || attachment.name;
        attachmentUrl = uploaded.url;
      }

      const res = await fetch(
        `${API_BASE}/student-teacher-chat/student/threads/${encodeURIComponent(activeThread.id)}/messages`,
        {
          method: 'POST',
          headers: authHeaders(),
          body: JSON.stringify({
            body: draft.trim() || 'Đã gửi tệp đính kèm',
            attachmentName,
            attachmentUrl,
            teacherName: activeThread.teacherName,
            teacherRole: activeThread.roleLabel,
            subjectName: activeThread.subject,
          }),
        }
      );
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        throw new Error(errBody.error || `Không thể gửi tin nhắn (${res.status})`);
      }

      const saved: ApiChatMessage = await res.json();
      const newMsg: ChatMessage = {
        id: saved.id,
        sender: 'student',
        senderName: saved.senderName,
        text: saved.body,
        time: formatMessageTime(saved.createdAt),
        attachmentName: saved.attachmentName || undefined,
        attachmentUrl: saved.attachmentUrl || undefined,
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === activeThread.id
            ? { ...t, messages: [...t.messages, newMsg] }
            : t
        )
      );
      setDraft('');
      setAttachment(null);
    } catch (err: any) {
      studentToast(err?.message || 'Không thể gửi tin nhắn. Vui lòng thử lại.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 rounded-3xl p-5 sm:p-6 text-white shadow-md flex items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-13 h-13 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
            <MessageSquare className="w-6 h-6 text-amber-300" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Nhắn tin GVCN &amp; Giáo viên bộ môn</h1>
            <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
              Trao đổi trực tiếp 2 chiều với giáo viên lớp {className} (đồng bộ thời gian thực qua hệ thống SOMS).
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={() => void loadThreads(false)}
          disabled={isLoading}
          className="px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
          <span className="hidden sm:inline">Đồng bộ</span>
        </button>
      </div>

      {/* Split-View Chat Container */}
      <div className="bg-white rounded-3xl border border-slate-200/80 shadow-sm overflow-hidden grid grid-cols-1 lg:grid-cols-12 min-h-[560px]">
        {/* Left: Teacher Threads List */}
        <div className={`${selectedId ? 'hidden lg:flex' : 'flex'} lg:col-span-4 border-r border-slate-100 flex-col`}>
          <div className="p-4 border-b border-slate-100">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm tên giáo viên, môn học..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs font-medium focus:outline-none focus:bg-white focus:border-blue-500"
              />
            </div>
          </div>

          <div className="divide-y divide-slate-100 overflow-y-auto flex-1">
            {isLoading && threads.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-400">Đang tải danh sách giáo viên...</div>
            ) : filteredThreads.map((t) => {
              const lastMsg = t.messages[t.messages.length - 1];
              const isActive = t.id === selectedId;
              return (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => handleSelectThread(t.id)}
                  className={`w-full p-4 text-left flex items-start gap-3 transition-colors cursor-pointer ${
                    isActive ? 'bg-blue-50/70' : 'hover:bg-slate-50'
                  }`}
                >
                  <div className="relative shrink-0">
                    <div className={`w-11 h-11 rounded-2xl font-black text-xs flex items-center justify-center ${t.accentBg}`}>
                      {t.initials}
                    </div>
                    {t.online && (
                      <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-extrabold text-slate-900 truncate">{t.teacherName}</span>
                      <span className="text-[10px] text-slate-400 shrink-0">{lastMsg?.time}</span>
                    </div>
                    <div className="text-[11px] font-semibold text-blue-600 truncate">
                      {t.roleLabel} • {t.subject}
                    </div>
                    <div className="flex items-center justify-between gap-2 mt-1">
                      <p className="text-[11px] text-slate-500 truncate">{lastMsg?.text}</p>
                      {t.unreadCount > 0 && (
                        <span className="px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[10px] font-black shrink-0">
                          {t.unreadCount}
                        </span>
                      )}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Active Conversation */}
        <div className={`${selectedId ? 'flex' : 'hidden lg:flex'} lg:col-span-8 flex-col bg-slate-50/40`}>
          {activeThread ? (
            <>
              {/* Chat Header */}
              <div className="px-4 sm:px-5 py-3.5 bg-white border-b border-slate-100 flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <button
                    type="button"
                    onClick={() => setSelectedId(null)}
                    className="lg:hidden p-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 cursor-pointer"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <div className={`w-10 h-10 rounded-xl font-black text-xs flex items-center justify-center shrink-0 ${activeThread.accentBg}`}>
                    {activeThread.initials}
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-extrabold text-slate-900 truncate">{activeThread.teacherName}</div>
                    <div className="text-[11px] text-slate-500 truncate">
                      {activeThread.roleLabel} • {activeThread.subject}
                    </div>
                  </div>
                </div>
                <span className={`px-2.5 py-1 rounded-full text-[10px] font-bold shrink-0 ${activeThread.online ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                  {activeThread.online ? 'Đang trực tuyến' : 'Ngoại tuyến'}
                </span>
              </div>

              {/* Messages List */}
              <div className="flex-1 p-4 sm:p-5 space-y-3 overflow-y-auto max-h-[380px]">
                {activeThread.messages.map((msg) => {
                  const isMine = msg.sender === 'student';
                  return (
                    <div key={msg.id} className={`flex ${isMine ? 'justify-end' : 'justify-start'}`}>
                      <div
                        className={`max-w-[82%] rounded-2xl px-4 py-2.5 text-xs space-y-1 shadow-2xs ${
                          isMine
                            ? 'bg-blue-600 text-white rounded-br-md'
                            : 'bg-white border border-slate-200/80 text-slate-800 rounded-bl-md'
                        }`}
                      >
                        <p className="leading-relaxed whitespace-pre-wrap">{msg.text}</p>
                        {msg.attachmentName && (
                          <div className={`inline-flex items-center gap-1.5 text-[11px] font-semibold pt-1 ${isMine ? 'text-blue-100' : 'text-blue-600'}`}>
                            <Paperclip className="w-3 h-3" />
                            {msg.attachmentUrl ? (
                              <a href={msg.attachmentUrl} target="_blank" rel="noopener noreferrer" className="underline">
                                {msg.attachmentName}
                              </a>
                            ) : (
                              <span>{msg.attachmentName}</span>
                            )}
                          </div>
                        )}
                        <div className={`flex items-center justify-end gap-1 text-[10px] ${isMine ? 'text-blue-200' : 'text-slate-400'}`}>
                          <span>{msg.time}</span>
                          {isMine && <CheckCheck className="w-3 h-3" />}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Quick Templates */}
              <div className="px-4 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 overflow-x-auto">
                <Sparkles className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                {QUICK_TEMPLATES.map((tpl, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setDraft(tpl)}
                    className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 hover:text-blue-700 text-[11px] font-medium text-slate-600 whitespace-nowrap transition-colors cursor-pointer"
                  >
                    {tpl}
                  </button>
                ))}
              </div>

              {/* Composer */}
              <form onSubmit={handleSend} className="p-3.5 bg-white border-t border-slate-100 space-y-2">
                {attachment && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-lg bg-blue-50 text-blue-700 text-xs font-semibold">
                    <Paperclip className="w-3.5 h-3.5" />
                    <span className="truncate max-w-[220px]">{attachment.name}</span>
                    <button type="button" onClick={() => setAttachment(null)} className="text-blue-500 hover:text-rose-600 cursor-pointer">
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                )}
                <div className="flex items-center gap-2">
                  <label className="p-2.5 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer shrink-0" title="Đính kèm tệp">
                    <Paperclip className="w-4 h-4" />
                    <input
                      type="file"
                      onChange={(e) => setAttachment(e.target.files?.[0] || null)}
                      className="hidden"
                    />
                  </label>
                  <input
                    type="text"
                    value={draft}
                    onChange={(e) => setDraft(e.target.value)}
                    placeholder={`Nhắn tin cho ${activeThread.teacherName}...`}
                    className="flex-1 px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-blue-500"
                  />
                  <button
                    type="submit"
                    disabled={isSending || (!draft.trim() && !attachment)}
                    className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shrink-0"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">{isSending ? 'Đang gửi...' : 'Gửi'}</span>
                  </button>
                </div>
              </form>
            </>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center text-slate-400 p-8 text-center">
              <User className="w-10 h-10 mb-2 text-slate-300" />
              <p className="text-sm font-bold text-slate-600">Chọn một giáo viên để bắt đầu trò chuyện</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
