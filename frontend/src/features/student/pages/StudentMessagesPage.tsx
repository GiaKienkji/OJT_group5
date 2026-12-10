import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  MessageSquare,
  Search,
  Send,
  Paperclip,
  ChevronLeft,
  CheckCheck,
  User,
  Sparkles,
  X
} from 'lucide-react';
import { useStudentProfile } from '../hooks/useStudentProfile';
import { studentApi } from '../services/studentApi';
import { studentToast } from '../components/StudentFeedbackHost';

interface ChatMessage {
  id: string;
  sender: 'student' | 'teacher';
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

const STORAGE_KEY = 'soms_student_teacher_messages';

const QUICK_TEMPLATES = [
  'Em chào thầy/cô ạ, em muốn hỏi thêm về bài tập tuần này.',
  'Thưa thầy/cô, em đã nộp bài trên hệ thống, nhờ thầy/cô kiểm tra giúp em ạ.',
  'Em xin phép hẹn gặp thầy/cô giờ ra chơi để trao đổi về bài kiểm tra sắp tới ạ.'
];

function buildDefaultThreads(homeroomTeacher: string, className: string): TeacherThread[] {
  return [
    {
      id: 'thread-gvcn',
      teacherName: homeroomTeacher,
      roleLabel: `GVCN Lớp ${className}`,
      subject: 'Chủ nhiệm & Tiếng Anh',
      initials: 'CN',
      accentBg: 'bg-blue-100 text-blue-700',
      unreadCount: 1,
      online: true,
      messages: [
        {
          id: 'm1',
          sender: 'teacher',
          text: `Chào em! Cô nhắc lớp ${className} nhớ chuẩn bị đầy đủ phiếu đăng ký chuyên đề tuần này và hoàn thành bài tập Tiếng Anh trước tối Thứ Năm nhé.`,
          time: '08:15'
        }
      ]
    },
    {
      id: 'thread-toan',
      teacherName: 'Thầy Trần Quốc Huy',
      roleLabel: 'Giáo viên Bộ môn',
      subject: 'Toán học',
      initials: 'QH',
      accentBg: 'bg-rose-100 text-rose-700',
      unreadCount: 0,
      online: true,
      messages: [
        {
          id: 'm2',
          sender: 'teacher',
          text: 'Thầy đã đăng đề cương ôn tập Chương 3 lên Kho Tài liệu. Các em xem trước phần phương trình tiếp tuyến nhé.',
          time: 'Hôm qua'
        }
      ]
    },
    {
      id: 'thread-van',
      teacherName: 'Cô Lê Thị Mai',
      roleLabel: 'Giáo viên Bộ môn',
      subject: 'Ngữ văn',
      initials: 'LM',
      accentBg: 'bg-purple-100 text-purple-700',
      unreadCount: 0,
      online: false,
      messages: [
        {
          id: 'm3',
          sender: 'teacher',
          text: 'Bài nghị luận vừa rồi em viết rất tốt, cô đã chấm điểm và gửi nhận xét trên mục Bài tập rồi nhé.',
          time: '05/12'
        }
      ]
    },
    {
      id: 'thread-ly',
      teacherName: 'Thầy Nguyễn Văn An',
      roleLabel: 'Giáo viên Bộ môn',
      subject: 'Vật lý',
      initials: 'VA',
      accentBg: 'bg-amber-100 text-amber-700',
      unreadCount: 0,
      online: false,
      messages: [
        {
          id: 'm4',
          sender: 'teacher',
          text: 'Nhóm thực hành nhớ mang theo máy tính cầm tay và bảng số liệu thí nghiệm giao thoa vào tiết thứ Tư nhé.',
          time: '04/12'
        }
      ]
    }
  ];
}

export const StudentMessagesPage: React.FC = () => {
  const { profile } = useStudentProfile();
  const homeroomTeacher = profile?.homeroomTeacher || 'Cô Phạm Minh Thư';
  const className = profile?.className || 'Lớp hiện tại';

  const [threads, setThreads] = useState<TeacherThread[]>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return JSON.parse(saved);
    } catch {
      // ignore
    }
    return buildDefaultThreads(homeroomTeacher, className);
  });

  const [selectedId, setSelectedId] = useState<string | null>('thread-gvcn');
  const [searchQuery, setSearchQuery] = useState('');
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<File | null>(null);
  const [isSending, setIsSending] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(threads));
    } catch {
      // ignore
    }
  }, [threads]);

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

      const nowStr = new Date().toLocaleTimeString('vi-VN', {
        hour: '2-digit',
        minute: '2-digit'
      });

      const newMsg: ChatMessage = {
        id: `msg-${Date.now()}`,
        sender: 'student',
        text: draft.trim() || 'Đã gửi tệp đính kèm',
        time: nowStr,
        attachmentName,
        attachmentUrl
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
      studentToast(err?.message || 'Không thể tải tệp đính kèm lên. Vui lòng thử lại.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div className="space-y-5 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-600 via-blue-600 to-indigo-700 rounded-3xl p-5 sm:p-6 text-white shadow-md flex items-center gap-4">
        <div className="w-13 h-13 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
          <MessageSquare className="w-6 h-6 text-amber-300" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">Nhắn tin GVCN &amp; Giáo viên bộ môn</h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-0.5">
            Trao đổi trực tiếp về bài học, bài tập và các vấn đề học vụ của lớp {className}.
          </p>
        </div>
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
            {filteredThreads.map((t) => {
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
