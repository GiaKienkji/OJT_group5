import React, { useState, useEffect, useRef } from 'react';
import {
  Sparkles,
  Bot,
  Send,
  X,
  RotateCcw,
  ExternalLink,
  ChevronDown,
  Check,
  Copy,
  ThumbsUp,
  ThumbsDown,
  MessageSquare
} from 'lucide-react';
import { studentApi } from '../services/studentApi';
import { AiAssistantResponse } from '../types/student.types';

interface ChatMessage {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  timestamp: string;
  suggestedQuestions?: string[];
  actionLink?: string;
  actionText?: string;
  liked?: boolean;
  disliked?: boolean;
}

const INITIAL_SUGGESTED_CHIPS = [
  'Cách xin Giấy xác nhận học sinh trực tuyến?',
  'Công thức tính ĐTB theo Thông tư 22?',
  'Lịch thi giữa kỳ I bắt đầu khi nào?',
  'Cách thanh toán học phí qua VietQR?'
];

export const AiAssistantWidget: React.FC = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    {
      id: 'init-1',
      sender: 'ai',
      text: 'Chào em! Tôi là **Trợ lý ảo SOMS AI (24/7)** của Trường THPT Chuyên SOMS.\n\nTôi có thể giải đáp ngay lập tức cho em các quy chế học tập, lịch thi, thủ tục cấp giấy tờ một cửa và hướng dẫn sử dụng hệ thống. Em muốn hỏi điều gì hôm nay?',
      timestamp: 'Vừa xong',
      suggestedQuestions: INITIAL_SUGGESTED_CHIPS
    }
  ]);
  const [inputText, setInputText] = useState('');
  const [isTyping, setIsTyping] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
        inputRef.current?.focus();
      }, 150);
    }
  }, [isOpen, messages, isTyping]);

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

    setMessages((prev) => [...prev, userMsg]);
    setInputText('');
    setIsTyping(true);

    try {
      const response: AiAssistantResponse = await studentApi.askAiAssistant({
        message: text
      });

      const aiMsg: ChatMessage = {
        id: `ai-${Date.now()}`,
        sender: 'ai',
        text: response.response,
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: response.suggestedQuestions,
        actionLink: response.actionLink,
        actionText: response.actionText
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

  const handleResetChat = () => {
    setMessages([
      {
        id: `init-${Date.now()}`,
        sender: 'ai',
        text: 'Đã làm mới cuộc trò chuyện. Em có câu hỏi nào khác về quy chế, điểm số hoặc dịch vụ một cửa của trường không?',
        timestamp: new Date().toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' }),
        suggestedQuestions: INITIAL_SUGGESTED_CHIPS
      }
    ]);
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
          {/* Avatar Icon */}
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
              <div className="relative shrink-0">
                <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-xs flex items-center justify-center text-white border border-white/20 shadow-xs">
                  <Bot className="w-5 h-5 text-amber-300" />
                </div>
                <span className="absolute -bottom-0.5 -right-0.5 w-3 h-3 bg-emerald-400 rounded-full border-2 border-blue-700" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h3 className="font-extrabold text-xs sm:text-sm tracking-tight truncate">
                    Trợ lý ảo SOMS AI
                  </h3>
                  <span className="px-1.5 py-0.2 rounded text-[9px] font-black uppercase bg-emerald-500/30 text-emerald-100 border border-emerald-400/30">
                    Online
                  </span>
                </div>
                <p className="text-[11px] text-blue-100/90 truncate">
                  Tư vấn quy chế, lịch thi & một cửa
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0 text-white/80">
              <button
                type="button"
                onClick={handleResetChat}
                className="w-7 h-7 rounded-lg hover:bg-white/20 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
                title="Làm mới đoạn hội thoại"
              >
                <RotateCcw className="w-3.5 h-3.5" />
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

          {/* Messages Feed */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/60 text-xs">
            {messages.map((msg) => {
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
                    {/* Message Content with bold and line break handling */}
                    <div className="whitespace-pre-line space-y-2">
                      {msg.text}
                    </div>

                    {/* Action Callout Button if provided */}
                    {msg.actionLink && msg.actionText && (
                      <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center">
                        <a
                          href={msg.actionLink}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-blue-50 hover:bg-blue-600 text-blue-700 hover:text-white font-bold text-[11px] transition-all cursor-pointer shadow-2xs"
                        >
                          <span>{msg.actionText}</span>
                          <ExternalLink className="w-3 h-3" />
                        </a>
                      </div>
                    )}
                  </div>

                  {/* Message Meta & Feedback for AI */}
                  <div className="flex items-center gap-2 px-1 text-[10px] text-slate-400 font-medium">
                    <span>{msg.timestamp}</span>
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

                  {/* Suggested Question Chips (if any on this message) */}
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
            })}

            {/* Typing Indicator */}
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
        </div>
      )}
    </div>
  );
};
