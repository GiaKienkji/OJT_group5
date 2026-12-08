import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  X,
  ExternalLink,
  ChevronDown,
  Check,
  Copy,
  ThumbsUp,
  ThumbsDown,
  MessageSquare,
  History,
  Plus,
  Trash2,
  ArrowLeft,
  Clock,
  Loader2
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import { AiAssistantResponse, AiConversationSummary } from '../types/student.types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestedQuestions?: string[];
  actionLink?: string;
  actionText?: string;
  source?: string;
  liked?: boolean;
  disliked?: boolean;
}

function renderInlineMarkdown(text: string): React.ReactNode[] {
  const tokens = text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
  return tokens.map((token, idx) => {
    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={idx} className="font-bold">
          {token.slice(2, -2)}
        </strong>
      );
    }
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code key={idx} className="px-1 py-0.5 rounded bg-slate-100 text-indigo-700 font-mono text-[11px]">
          {token.slice(1, -1)}
        </code>
      );
    }
    return <React.Fragment key={idx}>{token}</React.Fragment>;
  });
}

function renderMessageContent(text: string): React.ReactNode {
  const lines = text.split('\n');
  return lines.map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) {
      return <div key={idx} className="h-1.5" />;
    }

    const bulletMatch = trimmed.match(/^([*\-•])\s+(.*)$/);
    if (bulletMatch) {
      return (
        <div key={idx} className="flex items-start gap-1.5 pl-1">
          <span className="text-blue-500 font-bold leading-relaxed">•</span>
          <span className="flex-1">{renderInlineMarkdown(bulletMatch[2])}</span>
        </div>
      );
    }

    const numberedMatch = trimmed.match(/^(\d+\.)\s+(.*)$/);
    if (numberedMatch) {
      return (
        <div key={idx} className="flex items-start gap-1.5 pl-0.5">
          <span className="font-bold text-blue-600 shrink-0">{numberedMatch[1]}</span>
          <span className="flex-1">{renderInlineMarkdown(numberedMatch[2])}</span>
        </div>
      );
    }

    return <p key={idx}>{renderInlineMarkdown(line)}</p>;
  });
}

function formatMessageTime(isoOrText: string): string {
  const d = new Date(isoOrText);
  if (Number.isNaN(d.getTime())) return isoOrText;
  return d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

function formatConversationDate(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const now = new Date();
  const isToday =
    d.getDate() === now.getDate() &&
    d.getMonth() === now.getMonth() &&
    d.getFullYear() === now.getFullYear();

  if (isToday) {
    return `Hôm nay, ${d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })}`;
  }
  return d.toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit' }) +
    ' ' +
    d.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' });
}

const INITIAL_SUGGESTED_CHIPS = [
  'Cách xin Giấy xác nhận học sinh trực tuyến?',
  'Công thức tính ĐTB theo Thông tư 22?',
  'Lịch thi giữa kỳ I bắt đầu khi nào?',
  'Cách thanh toán học phí qua VietQR?'
];

const createWelcomeMessage = (): ChatMessage => ({
  id: `init-${Date.now()}`,
  sender: 'ai',
  text: 'Chào em! Tôi là **Trợ lý ảo SOMS AI (24/7)** của Trường THPT Chuyên SOMS.\n\nTôi có thể giải đáp ngay lập tức cho em các quy chế học tập, lịch thi, thủ tục cấp giấy tờ một cửa và hướng dẫn sử dụng hệ thống. Em muốn hỏi điều gì hôm nay?',
  timestamp: 'Vừa xong',
  suggestedQuestions: INITIAL_SUGGESTED_CHIPS
});

interface AiAssistantWidgetProps {
  onNavigate?: (path: string) => void;
}

export const AiAssistantWidget: React.FC<AiAssistantWidgetProps> = ({ onNavigate }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const [conversations, setConversations] = useState<AiConversationSummary[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(false);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [activeConversationTitle, setActiveConversationTitle] = useState<string | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);

  const [messages, setMessages] = useState<ChatMessage[]>([createWelcomeMessage()]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadConversations = useCallback(async () => {
    setLoadingConversations(true);
    try {
      const list = await studentApi.getAiConversations();
      setConversations(list);
    } catch {
      // Ignore silent load errors when unauthenticated or offline
    } finally {
      setLoadingConversations(false);
    }
  }, []);

  useEffect(() => {
    if (isOpen) {
      loadConversations();
    }
  }, [isOpen, loadConversations]);

  useEffect(() => {
    if (isOpen && !showHistory) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen, showHistory, messages, isTyping]);

  const handleOpenConversation = async (convId: string) => {
    setLoadingDetail(true);
    setShowHistory(false);
    setConfirmClearAll(false);
    try {
      const detail = await studentApi.getAiConversationDetail(convId);
      setActiveConversationId(detail.id);
      setActiveConversationTitle(detail.title);
      setMessages(
        detail.messages.length > 0
          ? detail.messages.map((m) => ({
              id: m.id,
              sender: m.sender,
              text: m.text,
              timestamp: formatMessageTime(m.timestamp),
              actionLink: m.actionLink,
              actionText: m.actionText,
              suggestedQuestions: m.suggestedQuestions,
              source: m.source
            }))
          : [createWelcomeMessage()]
      );
    } catch {
      // Keep current chat if failed
    } finally {
      setLoadingDetail(false);
    }
  };

  const handleNewChat = () => {
    setActiveConversationId(null);
    setActiveConversationTitle(null);
    setShowHistory(false);
    setConfirmClearAll(false);
    setMessages([createWelcomeMessage()]);
    setTimeout(() => inputRef.current?.focus(), 100);
  };

  const handleDeleteConversation = async (e: React.MouseEvent, convId: string) => {
    e.stopPropagation();
    try {
      await studentApi.deleteAiConversation(convId);
      setConversations((prev) => prev.filter((c) => c.id !== convId));
      if (activeConversationId === convId) {
        setActiveConversationId(null);
        setActiveConversationTitle(null);
        setMessages([createWelcomeMessage()]);
      }
    } catch {
      // Ignore error
    }
  };

  const handleClearAllConversations = async () => {
    if (!confirmClearAll) {
      setConfirmClearAll(true);
      return;
    }
    try {
      await studentApi.clearAiConversations();
      setConversations([]);
      setActiveConversationId(null);
      setActiveConversationTitle(null);
      setMessages([createWelcomeMessage()]);
      setConfirmClearAll(false);
    } catch {
      setConfirmClearAll(false);
    }
  };

  const handleSendMessage = async (textToSend?: string) => {
    const text = (textToSend || inputText).trim();
    if (!text || isTyping) return;

    const userMsgId = `user-${Date.now()}`;
    const userMsg: ChatMessage = {
      id: userMsgId,
      sender: 'user',
      text,
      timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })
    };

    const currentMessages = messages;
    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const history = currentMessages
        .filter((m) => !m.id.startsWith('init-') && !m.id.startsWith('ai-err-'))
        .slice(-10)
        .map((m) => ({
          role: (m.sender === 'user' ? 'user' : 'model') as 'user' | 'model',
          text: m.text
        }));

      const response: AiAssistantResponse = await studentApi.askAiAssistant({
        message: text,
        conversationId: activeConversationId ?? undefined,
        history
      });

      if (response.conversationId) {
        setActiveConversationId(response.conversationId);
        if (response.conversationTitle) {
          setActiveConversationTitle(response.conversationTitle);
        }
        loadConversations();
      }

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.response,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: response.suggestedQuestions,
        actionLink: response.actionLink,
        actionText: response.actionText,
        source: response.source
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch {
      const fallbackMsg: ChatMessage = {
        id: `ai-err-${Date.now()}`,
        sender: 'ai',
        text: 'Xin lỗi em, hiện tại kết nối đến hệ thống máy chủ AI đang bận. Em vui lòng thử lại sau ít phút hoặc tạo Phiếu hỗ trợ gửi Phòng Giáo vụ nhé!',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        actionLink: '/student/support',
        actionText: 'Tạo phiếu hỗ trợ'
      };
      setMessages((prev) => [...prev, fallbackMsg]);
    } finally {
      setIsTyping(false);
    }
  };

  const handleCopy = (id: string, text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleToggleLike = (id: string, isLike: boolean) => {
    setMessages((prev) =>
      prev.map((m) => {
        if (m.id !== id) return m;
        if (isLike) {
          return { ...m, liked: !m.liked, disliked: false };
        } else {
          return { ...m, disliked: !m.disliked, liked: false };
        }
      })
    );
  };

  return (
    <div className="fixed bottom-5 right-5 z-40 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* 1. FLOATING ACTION TRIGGER BUTTON */}
      {!isOpen && (
        <button
          onClick={() => setIsOpen(true)}
          className="group relative flex items-center gap-3 px-4 py-3 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 hover:from-blue-700 hover:to-indigo-800 text-white rounded-full shadow-xl shadow-blue-500/30 hover:shadow-blue-500/50 hover:scale-105 active:scale-95 transition-all cursor-pointer animate-fade-in border border-white/20"
          title="Mở Trợ lý ảo AI tư vấn 24/7"
        >
          <div className="relative">
            <div className="w-9 h-9 rounded-full bg-white/20 backdrop-blur-xs flex items-center justify-center text-white shadow-inner">
              <Bot className="w-5 h-5 text-amber-300" />
            </div>
            <span className="absolute -top-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-white animate-pulse" />
          </div>

          <div className="text-left pr-1">
            <div className="flex items-center gap-1.5">
              <span className="font-extrabold text-xs tracking-tight">SOMS AI Assistant</span>
              <span className="px-1.5 py-0.2 rounded-md bg-amber-400/30 text-amber-200 text-[9px] font-black tracking-wider uppercase border border-amber-300/30">
                24/7
              </span>
            </div>
            <p className="text-[11px] text-blue-100 font-medium">Hỏi đáp quy chế & giấy tờ</p>
          </div>

          <Sparkles className="w-4 h-4 text-amber-300 animate-spin-slow group-hover:rotate-45 transition-transform" />
        </button>
      )}

      {/* 2. CHAT WINDOW DIALOG */}
      {isOpen && (
        <div className="w-[360px] sm:w-[420px] h-[580px] max-h-[85vh] bg-white rounded-3xl shadow-2xl border border-slate-200/80 flex flex-col overflow-hidden animate-zoom-in">
          {/* Window Header */}
          <div className="px-4 py-3.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-blue-700 text-white flex items-center justify-between shrink-0 shadow-sm">
            <div className="flex items-center gap-2.5 min-w-0">
              {showHistory ? (
                <button
                  type="button"
                  onClick={() => {
                    setShowHistory(false);
                    setConfirmClearAll(false);
                  }}
                  className="w-9 h-9 rounded-xl bg-white/20 hover:bg-white/30 flex items-center justify-center text-white border border-white/20 transition-colors cursor-pointer shrink-0"
                  title="Quay lại khung chat"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
              ) : (
                <div className="relative shrink-0">
                  <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white border border-white/20 shadow-xs">
                    <Bot className="w-5 h-5 text-amber-300" />
                  </div>
                  <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-blue-700" />
                </div>
              )}

              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-xs sm:text-sm tracking-tight truncate">
                    {showHistory ? 'Lịch sử trò chuyện' : 'Trợ lý ảo SOMS AI'}
                  </h3>
                  {!showHistory && (
                    <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-emerald-500/30 text-emerald-100 border border-emerald-400/30">
                      Online
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-blue-100/90 truncate">
                  {showHistory
                    ? `${conversations.length} cuộc trò chuyện đã lưu`
                    : activeConversationTitle || 'Tư vấn quy chế, lịch thi & một cửa'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 text-white/80">
              <button
                type="button"
                onClick={() => {
                  const next = !showHistory;
                  setShowHistory(next);
                  setConfirmClearAll(false);
                  if (next) loadConversations();
                }}
                className={`relative w-7 h-7 rounded-lg hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer ${
                  showHistory ? 'bg-white/25 text-white' : ''
                }`}
                title="Lịch sử trò chuyện"
              >
                <History className="w-3.5 h-3.5" />
                {conversations.length > 0 && !showHistory && (
                  <span className="absolute -top-1 -right-1 min-w-[14px] h-[14px] px-0.5 rounded-full bg-amber-400 text-blue-950 text-[8px] font-black flex items-center justify-center">
                    {conversations.length > 9 ? '9+' : conversations.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={handleNewChat}
                className="w-7 h-7 rounded-lg hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Cuộc trò chuyện mới"
              >
                <Plus className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Thu nhỏ cửa sổ"
              >
                <ChevronDown className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                className="w-7 h-7 rounded-lg hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Đóng"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {/* 2A. HISTORY DRAWER VIEW */}
          {showHistory ? (
            <div className="flex-1 flex flex-col overflow-hidden bg-slate-50/70">
              <div className="p-3 bg-white border-b border-slate-100">
                <button
                  type="button"
                  onClick={handleNewChat}
                  className="w-full py-2.5 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center justify-center gap-1.5 shadow-xs transition-all cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>Cuộc trò chuyện mới</span>
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-3 space-y-2">
                {loadingConversations ? (
                  <div className="py-12 flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    <span className="text-xs font-medium">Đang tải lịch sử...</span>
                  </div>
                ) : conversations.length === 0 ? (
                  <div className="py-12 px-4 text-center space-y-2">
                    <div className="w-11 h-11 rounded-2xl bg-slate-100 text-slate-400 flex items-center justify-center mx-auto">
                      <MessageSquare className="w-5 h-5" />
                    </div>
                    <p className="text-xs font-bold text-slate-700">Chưa có lịch sử trò chuyện</p>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      Các cuộc trò chuyện của em với SOMS AI sẽ được tự động lưu lại tại đây để xem lại bất cứ lúc nào.
                    </p>
                  </div>
                ) : (
                  conversations.map((conv) => {
                    const isActive = conv.id === activeConversationId;
                    return (
                      <div
                        key={conv.id}
                        onClick={() => handleOpenConversation(conv.id)}
                        className={`group p-3 rounded-2xl border transition-all cursor-pointer ${
                          isActive
                            ? 'bg-blue-50/80 border-blue-300 shadow-2xs'
                            : 'bg-white border-slate-200/80 hover:border-blue-200 hover:bg-blue-50/30'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0 flex-1">
                            <p
                              className={`text-xs font-bold truncate ${
                                isActive ? 'text-blue-700' : 'text-slate-800'
                              }`}
                            >
                              {conv.title}
                            </p>
                            {conv.lastMessagePreview && (
                              <p className="text-[11px] text-slate-500 line-clamp-2 mt-1 leading-relaxed">
                                {conv.lastMessagePreview}
                              </p>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={(e) => handleDeleteConversation(e, conv.id)}
                            className="opacity-70 sm:opacity-0 group-hover:opacity-100 w-7 h-7 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 flex items-center justify-center transition-all shrink-0 cursor-pointer"
                            title="Xóa cuộc trò chuyện này"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="mt-2 flex items-center justify-between text-[10px] text-slate-400 font-medium">
                          <span className="flex items-center gap-1">
                            <Clock className="w-2.5 h-2.5" />
                            {formatConversationDate(conv.updatedAt)}
                          </span>
                          <span>{conv.messageCount} tin nhắn</span>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>

              {conversations.length > 0 && (
                <div className="p-2.5 bg-white border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-medium px-1">
                    Đồng bộ tự động theo tài khoản
                  </span>
                  <button
                    type="button"
                    onClick={handleClearAllConversations}
                    className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold transition-colors cursor-pointer flex items-center gap-1 ${
                      confirmClearAll
                        ? 'bg-rose-600 text-white hover:bg-rose-700'
                        : 'text-rose-600 hover:bg-rose-50'
                    }`}
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{confirmClearAll ? 'Bấm lại để xác nhận xóa' : 'Xóa tất cả'}</span>
                  </button>
                </div>
              )}
            </div>
          ) : (
            <>
              {/* 2B. MESSAGES FEED */}
              <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60 text-xs">
                {loadingDetail ? (
                  <div className="py-16 flex flex-col items-center justify-center text-slate-400 gap-2">
                    <Loader2 className="w-5 h-5 animate-spin text-blue-600" />
                    <span className="text-xs font-medium">Đang tải cuộc trò chuyện...</span>
                  </div>
                ) : (
                  messages.map((msg) => {
                    const isUser = msg.sender === 'user';
                    return (
                      <div
                        key={msg.id}
                        className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1.5`}
                      >
                        <div
                          className={`max-w-[88%] rounded-2xl p-3.5 text-xs leading-relaxed shadow-2xs ${
                            isUser
                              ? 'bg-blue-600 text-white rounded-br-xs font-medium'
                              : 'bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs'
                          }`}
                        >
                          <div className="space-y-1">
                            {isUser ? (
                              <div className="whitespace-pre-line">{msg.text}</div>
                            ) : (
                              renderMessageContent(msg.text)
                            )}
                          </div>

                          {msg.actionLink && msg.actionText && (
                            <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center">
                              <button
                                type="button"
                                onClick={() => {
                                  const target = msg.actionLink!;
                                  if (onNavigate) {
                                    onNavigate(target);
                                    setIsOpen(false);
                                  } else {
                                    window.location.href = target;
                                  }
                                }}
                                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] transition-all cursor-pointer shadow-2xs"
                              >
                                <span>{msg.actionText}</span>
                                <ExternalLink className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 px-1 text-[10px] text-slate-400 font-medium">
                          <span>{msg.timestamp}</span>
                          {!isUser && msg.source === 'gemini' && (
                            <span className="px-1.5 py-0.2 rounded bg-indigo-50 text-indigo-600 font-bold text-[9px]">
                              Gemini AI
                            </span>
                          )}
                          {!isUser && (
                            <div className="flex items-center gap-1.5 ml-1">
                              <button
                                type="button"
                                onClick={() => handleCopy(msg.id, msg.text)}
                                className="hover:text-slate-700 transition-colors cursor-pointer"
                                title="Sao chép câu trả lời"
                              >
                                {copiedId === msg.id ? (
                                  <Check className="w-3 h-3 text-emerald-600" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleLike(msg.id, true)}
                                className={`hover:text-blue-600 transition-colors cursor-pointer ${
                                  msg.liked ? 'text-blue-600 font-bold' : ''
                                }`}
                                title="Hữu ích"
                              >
                                <ThumbsUp className="w-3 h-3" />
                              </button>
                              <button
                                type="button"
                                onClick={() => handleToggleLike(msg.id, false)}
                                className={`hover:text-rose-600 transition-colors cursor-pointer ${
                                  msg.disliked ? 'text-rose-600 font-bold' : ''
                                }`}
                                title="Chưa hài lòng"
                              >
                                <ThumbsDown className="w-3 h-3" />
                              </button>
                            </div>
                          )}
                        </div>

                        {!isUser && msg.suggestedQuestions && msg.suggestedQuestions.length > 0 && (
                          <div className="flex flex-wrap gap-1.5 mt-2 pt-1 max-w-[92%]">
                            {msg.suggestedQuestions.map((chip, idx) => (
                              <button
                                key={idx}
                                type="button"
                                onClick={() => handleSendMessage(chip)}
                                className="text-left px-2.5 py-1.5 rounded-xl bg-white hover:bg-blue-50 text-slate-700 hover:text-blue-700 border border-slate-200/80 hover:border-blue-300 text-[11px] font-semibold transition-all shadow-2xs cursor-pointer flex items-center gap-1"
                              >
                                <Sparkles className="w-3 h-3 text-amber-500 shrink-0" />
                                <span>{chip}</span>
                              </button>
                            ))}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}

                {isTyping && (
                  <div className="flex items-center gap-2 text-slate-500 bg-white border border-slate-200/80 px-3.5 py-2.5 rounded-2xl rounded-bl-xs w-fit shadow-2xs">
                    <Bot className="w-4 h-4 text-indigo-600 animate-bounce" />
                    <span className="text-[11px] font-semibold text-slate-600">SOMS AI đang suy nghĩ...</span>
                    <span className="flex gap-1 items-center ml-1">
                      <span className="w-1.5 h-1.5 bg-blue-600 rounded-full animate-pulse" />
                      <span className="w-1.5 h-1.5 bg-indigo-600 rounded-full animate-pulse delay-150" />
                      <span className="w-1.5 h-1.5 bg-purple-600 rounded-full animate-pulse delay-300" />
                    </span>
                  </div>
                )}

                <div ref={messagesEndRef} />
              </div>

              {/* Input Footer */}
              <div className="p-3 bg-white border-t border-slate-100 shrink-0 space-y-2">
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleSendMessage();
                  }}
                  className="flex items-center gap-2"
                >
                  <div className="relative flex-1">
                    <input
                      ref={inputRef}
                      type="text"
                      value={inputText}
                      onChange={(e) => setInputText(e.target.value)}
                      placeholder="Hỏi về quy chế, điểm số, thủ tục một cửa..."
                      className="w-full pl-3.5 pr-8 py-2.5 bg-slate-50 hover:bg-white focus:bg-white border border-slate-200 focus:border-blue-600 rounded-xl text-xs font-medium outline-none transition-all shadow-2xs placeholder:text-slate-400"
                    />
                    {inputText && (
                      <button
                        type="button"
                        onClick={() => setInputText('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                      >
                        <X className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={!inputText.trim() || isTyping}
                    className="w-9 h-9 rounded-xl bg-blue-600 hover:bg-blue-700 text-white flex items-center justify-center transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-xs shrink-0"
                    title="Gửi câu hỏi"
                  >
                    <Send className="w-4 h-4" />
                  </button>
                </form>

                <div className="flex items-center justify-between text-[10px] text-slate-400 px-1 font-medium">
                  <span>Hỗ trợ tự động 24/7 Trường THPT SOMS</span>
                  <span className="flex items-center gap-1 text-blue-600 font-bold">
                    <MessageSquare className="w-2.5 h-2.5" />
                    Trực tuyến
                  </span>
                </div>
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};
