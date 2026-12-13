import React, { useState, useEffect, useRef } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { studentToast } from '../../student/components/StudentFeedbackHost';
import { ParentTeacherMessage, TeacherConversationItem, TeacherAppointment } from '../types/parent.types';
import { 
  MessagesSquare, 
  MessageSquare, 
  Calendar as CalendarIcon, 
  Search, 
  Filter, 
  Phone, 
  Video, 
  MoreVertical, 
  Paperclip, 
  Smile, 
  Send, 
  Check, 
  CheckCheck, 
  Download, 
  UserCheck, 
  GraduationCap, 
  CalendarCheck, 
  Users, 
  CheckSquare, 
  MoreHorizontal, 
  ChevronLeft,
  ChevronRight, 
  ChevronDown, 
  X, 
  Info,
  User
} from 'lucide-react';

export const ParentMessagesPage: React.FC = () => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();
  const [messages, setMessages] = useState<ParentTeacherMessage[]>([]);
  const [inputText, setInputText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  // Active sub-tab in left column: 'messages' | 'appointments'
  const [activeTab, setActiveTab] = useState<'messages' | 'appointments'>('messages');

  // Teacher conversations list
  const [teachersList, setTeachersList] = useState<TeacherConversationItem[]>([
    {
      teacherId: 't1',
      teacherName: 'Cô Lê Thu Hà (GVCN)',
      subject: 'Ngữ văn',
      role: 'Giáo viên chủ nhiệm – Lớp 11A1',
      avatarUrl: 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?w=200&h=200&fit=crop&crop=face',
      lastMessage: 'Dạ em cảm ơn cô, gia đình sẽ theo dõi...',
      lastMessageTime: '09:24',
      unreadCount: 2,
      isOnline: true,
      phoneNumber: '0987 654 321',
      email: 'gv.lethuha@nguyentrai.edu.vn',
      officeRoom: 'Phòng Tổ chuyên môn A201'
    },
    {
      teacherId: 't2',
      teacherName: 'Thầy Nguyễn Văn Minh (Toán)',
      subject: 'Toán học',
      role: 'Giáo viên bộ môn Toán',
      avatarUrl: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
      lastMessage: 'Bài tập tuần này em đã nắm được rồi ạ.',
      lastMessageTime: 'Hôm qua',
      unreadCount: 0,
      isOnline: true,
      phoneNumber: '0912 888 999',
      email: 'gv.nguyenvanminh@nguyentrai.edu.vn',
      officeRoom: 'Phòng Tổ Toán A104'
    },
    {
      teacherId: 't3',
      teacherName: 'Cô Phạm Thị Mai (Ngữ văn)',
      subject: 'Ngữ văn',
      role: 'Giáo viên bộ môn Ngữ văn',
      avatarUrl: 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face',
      lastMessage: 'Cô gửi tài liệu ôn tập cho các bạn lớp...',
      lastMessageTime: '10/11',
      unreadCount: 0,
      isOnline: true,
      phoneNumber: '0934 555 666',
      email: 'gv.phamthimai@nguyentrai.edu.vn',
      officeRoom: 'Phòng Tổ Văn A202'
    },
    {
      teacherId: 't4',
      teacherName: 'Thầy Trần Quốc Bảo (Vật lí)',
      subject: 'Vật lí',
      role: 'Giáo viên bộ môn Vật lí',
      avatarUrl: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
      lastMessage: 'Kết quả bài kiểm tra giữa kỳ đã có ạ.',
      lastMessageTime: '08/11',
      unreadCount: 0,
      isOnline: true,
      phoneNumber: '0978 111 222',
      email: 'gv.tranquocbao@nguyentrai.edu.vn',
      officeRoom: 'Phòng Thí nghiệm Lý B101'
    },
    {
      teacherId: 't5',
      teacherName: 'Cô Nguyễn Thị Trang (Tiếng Anh)',
      subject: 'Tiếng Anh',
      role: 'Giáo viên bộ môn Tiếng Anh',
      avatarUrl: 'https://images.unsplash.com/photo-1517841905240-472988babdf9?w=200&h=200&fit=crop&crop=face',
      lastMessage: 'Mời phụ huynh xem kế hoạch hoạt động...',
      lastMessageTime: '05/11',
      unreadCount: 0,
      isOnline: true,
      phoneNumber: '0983 444 333',
      email: 'gv.nguyenthitrang@nguyentrai.edu.vn',
      officeRoom: 'Phòng Ngoại ngữ A301'
    }
  ]);

  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('t1');
  const [teacherSearch, setTeacherSearch] = useState('');
  const [mobileTab, setMobileTab] = useState<'teachers' | 'chat'>('teachers');

  // Modals
  const [isAppointmentModalOpen, setIsAppointmentModalOpen] = useState(false);
  const [isProfileModalOpen, setIsProfileModalOpen] = useState(false);
  const [isCallModalOpen, setIsCallModalOpen] = useState(false);
  const [callType, setCallType] = useState<'voice' | 'video'>('voice');

  // Appointment form & list
  const [appointments, setAppointments] = useState<TeacherAppointment[]>([]);
  const [aptDate, setAptDate] = useState('2026-11-22');
  const [aptTime, setAptTime] = useState('16:30 – 17:00');
  const [aptFormat, setAptFormat] = useState('Trực tiếp tại trường (Phòng A201)');
  const [aptContent, setAptContent] = useState('');
  const [aptSuccess, setAptSuccess] = useState(false);

  // Attachment & Emoji state
  const [pendingAttachment, setPendingAttachment] = useState<{
    attachmentName: string;
    attachmentSize: string;
    attachmentUrl: string;
  } | null>(null);
  const [isUploadingAttachment, setIsUploadingAttachment] = useState(false);
  const [isEmojiPickerOpen, setIsEmojiPickerOpen] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement>(null);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  useEffect(() => {
    if (!selectedChild) return;

    let isMounted = true;
    const loadConversations = async () => {
      try {
        const [convs, apts] = await Promise.all([
          parentApi.getTeacherConversations(selectedChild.studentId),
          parentApi.getTeacherAppointments(selectedChild.studentId)
        ]);
        if (isMounted) {
          if (convs.length > 0) {
            setTeachersList(convs);
            setSelectedTeacherId(convs[0].teacherId);
          }
          setAppointments(apts);
        }
      } catch (err) {
        console.error('Error fetching teacher conversations:', err);
      }
    };

    void loadConversations();
    return () => {
      isMounted = false;
    };
  }, [selectedChild?.studentId]);

  useEffect(() => {
    if (!selectedChild || !selectedTeacherId) return;

    let isMounted = true;
    const loadMessages = async () => {
      setIsLoading(true);
      try {
        const data = await parentApi.getTeacherMessages(selectedChild.studentId, selectedTeacherId);
        if (isMounted) setMessages(data);
      } catch (err) {
        console.error('Error fetching teacher messages:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    };

    void loadMessages();
    return () => {
      isMounted = false;
    };
  }, [selectedChild?.studentId, selectedTeacherId]);

  // Real-time SSE sync for incoming teacher messages & appointment updates
  useEffect(() => {
    if (!selectedChild) return;
    const onRealtime = async (ev: Event) => {
      const detail = (ev as CustomEvent)?.detail;
      const type = detail?.type || '';
      if (
        type === 'teacher_message' ||
        type === 'appointment_created' ||
        type === 'appointment_confirmed'
      ) {
        try {
          const [convs, msgs, apts] = await Promise.all([
            parentApi.getTeacherConversations(selectedChild.studentId),
            parentApi.getTeacherMessages(selectedChild.studentId, selectedTeacherId),
            parentApi.getTeacherAppointments(selectedChild.studentId)
          ]);
          if (convs.length > 0) setTeachersList(convs);
          setMessages(msgs);
          setAppointments(apts);
        } catch {
          // Ignore transient refresh errors
        }
      }
    };
    window.addEventListener('soms-parent-realtime', onRealtime);
    return () => window.removeEventListener('soms-parent-realtime', onRealtime);
  }, [selectedChild?.studentId, selectedTeacherId]);

  // Scroll to bottom
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const currentTeacher = teachersList.find(t => t.teacherId === selectedTeacherId) || teachersList[0];

  const handleUploadMessageFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      showToast('Tệp đính kèm không được vượt quá 5MB.');
      e.target.value = '';
      return;
    }
    setIsUploadingAttachment(true);
    try {
      const uploaded = await parentApi.uploadTeacherMessageAttachment(file);
      setPendingAttachment(uploaded);
    } catch (err: any) {
      showToast(err?.message || 'Không thể tải tệp lên.');
    } finally {
      setIsUploadingAttachment(false);
      e.target.value = '';
    }
  };

  // Send message handler (persisted to DB)
  const handleSendMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if ((!inputText.trim() && !pendingAttachment) || !selectedChild || isSending) return;

    const textToSend = inputText.trim() || `Đã gửi tệp đính kèm: ${pendingAttachment?.attachmentName}`;
    const attToSend = pendingAttachment || undefined;
    setInputText('');
    setPendingAttachment(null);
    setIsEmojiPickerOpen(false);
    setIsSending(true);

    try {
      const newMsg = await parentApi.sendTeacherMessage(
        selectedChild.studentId,
        textToSend,
        currentTeacher.teacherId,
        currentTeacher.teacherName.replace(/\s*\(.*\)/, ''),
        currentTeacher.role,
        attToSend
      );
      setMessages(prev => [...prev, newMsg]);

      // Update last message in teachers list
      setTeachersList(prev =>
        prev.map(t =>
          t.teacherId === selectedTeacherId
            ? { ...t, lastMessage: textToSend, lastMessageTime: newMsg.timestamp || new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) }
            : t
        )
      );
    } catch (err) {
      studentToast('Không thể gửi tin nhắn. Vui lòng thử lại.', 'error');
    } finally {
      setIsSending(false);
    }
  };

  // Quick prompt click handler
  const handleSelectQuickPrompt = (promptText: string) => {
    setInputText(promptText);
  };

  // Create appointment handler (persisted to DB)
  const handleCreateAppointment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !aptContent.trim()) return;
    try {
      const created = await parentApi.createTeacherAppointment({
        studentId: selectedChild.studentId,
        teacherId: currentTeacher.teacherId,
        teacherName: currentTeacher.teacherName,
        teacherRole: currentTeacher.role,
        appointmentDate: aptDate,
        timeSlot: aptTime,
        format: aptFormat,
        content: aptContent.trim()
      });
      setAppointments(prev => [created, ...prev]);
      setAptSuccess(true);
      setTimeout(() => {
        setIsAppointmentModalOpen(false);
        setAptSuccess(false);
        setAptContent('');
        showToast('Đã đặt lịch hẹn với giáo viên thành công!');
      }, 900);
    } catch {
      showToast('Không thể đặt lịch hẹn. Vui lòng thử lại.');
    }
  };

  const handleCancelAppointment = async (id: string) => {
    const ok = await parentApi.cancelTeacherAppointment(id);
    if (ok) {
      setAppointments(prev =>
        prev.map(a => a.id === id ? { ...a, status: 'cancelled', statusTextVi: 'Đã hủy lịch hẹn' } : a)
      );
      showToast('Đã hủy lịch hẹn.');
    }
  };

  // Filtered teachers list
  const filteredTeachers = teachersList.filter(t =>
    t.teacherName.toLowerCase().includes(teacherSearch.toLowerCase()) ||
    t.subject.toLowerCase().includes(teacherSearch.toLowerCase()) ||
    t.lastMessage.toLowerCase().includes(teacherSearch.toLowerCase())
  );

  return (
    <div className="space-y-5">
      {/* 1. TOP BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-blue-50/90 via-sky-50/70 to-indigo-50/40 border border-blue-100 p-5 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 relative z-10">
          <div className="flex items-center gap-4">
            <div className="w-13 h-13 rounded-2xl bg-[#1877F2] text-white flex items-center justify-center shadow-md shadow-blue-500/20 shrink-0">
              <MessagesSquare className="w-7 h-7" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">
                Trao đổi với giáo viên
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Kết nối, trao đổi và phối hợp cùng giáo viên trong việc học tập, rèn luyện của con em.
              </p>
            </div>
          </div>

          {/* Right illustration: Female teacher with speech bubbles */}
          <div className="hidden lg:flex items-center gap-3 pr-2">
            <div className="relative flex items-center">
              <div className="w-20 h-14 bg-white/90 rounded-xl border border-blue-200/70 p-2 shadow-xs flex flex-col justify-between">
                <div className="flex items-center gap-1 text-[9px] font-bold text-blue-600">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Cô Lê Thu Hà</span>
                </div>
                <div className="text-[9px] text-slate-500 truncate">
                  Tiến bộ môn Toán &amp; Anh
                </div>
              </div>
              <div className="w-10 h-10 rounded-full bg-blue-600 border-2 border-white shadow-md -ml-3 flex items-center justify-center text-white">
                <MessagesSquare className="w-5 h-5" />
              </div>
            </div>
          </div>
        </div>

        {/* Ambient background blur */}
        <div className="absolute -right-8 -bottom-8 w-48 h-48 bg-blue-200/20 rounded-full blur-2xl pointer-events-none" />
      </div>

      {/* 2. FILTER BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3 rounded-2xl border border-slate-200/80 shadow-xs">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <User className="w-4 h-4" />
          </div>
          <span className="text-xs font-semibold text-slate-600">Chọn con em:</span>
          <div className="relative inline-flex items-center">
            {selectedChild?.avatarUrl && (
              <img
                src={selectedChild.avatarUrl}
                alt={selectedChild.fullName}
                className="w-6 h-6 rounded-full object-cover border border-blue-200 absolute left-2 z-10 pointer-events-none"
              />
            )}
            <select
              value={selectedChild?.studentId || ''}
              onChange={(e) => {
                const found = childrenList.find(c => c.studentId === e.target.value);
                if (found) setSelectedChild(found);
              }}
              className="appearance-none bg-slate-50 hover:bg-slate-100 text-slate-900 text-xs font-bold py-1.5 pl-9 pr-8 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 cursor-pointer"
            >
              {childrenList.map((child) => (
                <option key={child.studentId} value={child.studentId}>
                  {child.fullName} – {child.className.startsWith('Lớp') ? child.className : `Lớp ${child.className}`}
                </option>
              ))}
            </select>
            <ChevronDown className="w-3.5 h-3.5 text-slate-500 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          </div>
        </div>
      </div>

      {/* 3. MAIN 3-COLUMN CHAT LAYOUT */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start min-h-[640px]">
        {/* ================= COLUMN 1: DANH SÁCH GIÁO VIÊN (3 COLS) ================= */}
        <div className={`lg:col-span-3 min-w-0 space-y-3 ${mobileTab === 'chat' ? 'hidden lg:block' : 'block'}`}>
          <div className="bg-white p-3.5 rounded-2xl border border-slate-200/80 shadow-xs">
            {/* Top Tabs */}
            <div className="grid grid-cols-2 gap-1.5 p-1 bg-slate-100/80 rounded-xl mb-3 text-xs font-bold">
              <button
                onClick={() => setActiveTab('messages')}
                className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'messages'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5 shrink-0" />
                <span>Tin nhắn</span>
              </button>

              <button
                onClick={() => setActiveTab('appointments')}
                className={`py-2 px-2 rounded-lg flex items-center justify-center gap-1.5 whitespace-nowrap transition-all cursor-pointer ${
                  activeTab === 'appointments'
                    ? 'bg-[#1877F2] text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <CalendarIcon className="w-3.5 h-3.5 shrink-0" />
                <span>Cuộc hẹn ({appointments.filter(a => a.status !== 'cancelled').length})</span>
              </button>
            </div>

            {activeTab === 'appointments' ? (
              <div className="space-y-2.5">
                <button
                  type="button"
                  onClick={() => setIsAppointmentModalOpen(true)}
                  className="w-full py-2 px-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer flex items-center justify-center gap-1.5"
                >
                  <CalendarCheck className="w-3.5 h-3.5" />
                  <span>Đặt lịch hẹn mới</span>
                </button>
                {appointments.length === 0 ? (
                  <div className="py-8 text-center text-xs text-slate-400 border border-dashed border-slate-200 rounded-xl">
                    Chưa có lịch hẹn nào với giáo viên.
                  </div>
                ) : (
                  <div className="space-y-2 max-h-[440px] overflow-y-auto">
                    {appointments.map((apt) => (
                      <div key={apt.id} className="p-3 rounded-xl border border-slate-200 bg-slate-50/70 text-xs space-y-1.5">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-bold text-slate-900 truncate">{apt.teacherName}</span>
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                            apt.status === 'cancelled'
                              ? 'bg-slate-200 text-slate-600'
                              : apt.status === 'confirmed'
                              ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              : 'bg-amber-50 text-amber-700 border border-amber-200'
                          }`}>
                            {apt.statusTextVi}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-blue-700">
                          {apt.appointmentDate} • {apt.timeSlot}
                        </div>
                        <div className="text-[11px] text-slate-500">{apt.format}</div>
                        <div className="text-[11px] text-slate-700">{apt.content}</div>
                        {apt.status !== 'cancelled' && (
                          <button
                            type="button"
                            onClick={() => handleCancelAppointment(apt.id)}
                            className="text-[11px] font-bold text-rose-600 hover:underline cursor-pointer"
                          >
                            Hủy lịch hẹn
                          </button>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
            <>

            {/* Search and filter input */}
            <div className="flex items-center gap-2 mb-3">
              <div className="relative flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={teacherSearch}
                  onChange={(e) => setTeacherSearch(e.target.value)}
                  placeholder="Tìm giáo viên, nội dung..."
                  className="w-full pl-8 pr-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                />
              </div>
              <button 
                onClick={() => showToast('Đang lọc danh sách giáo viên phụ trách')}
                className="p-1.5 border border-slate-200 hover:bg-slate-50 rounded-xl text-slate-600 cursor-pointer"
                title="Lọc giáo viên"
              >
                <Filter className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Teacher list items */}
            <div className="space-y-1.5">
              {filteredTeachers.map((t) => {
                const isSelected = t.teacherId === selectedTeacherId;

                return (
                  <div
                    key={t.teacherId}
                    onClick={() => {
                      setSelectedTeacherId(t.teacherId);
                      setMobileTab('chat');
                      if (selectedChild && t.unreadCount > 0) {
                        setTeachersList(prev => prev.map(item => item.teacherId === t.teacherId ? { ...item, unreadCount: 0 } : item));
                        void parentApi.markTeacherMessagesRead(selectedChild.studentId, t.teacherId);
                      }
                    }}
                    className={`p-2.5 rounded-xl border transition-all cursor-pointer flex items-center gap-2.5 ${
                      isSelected
                        ? 'bg-blue-50/70 border-blue-300 shadow-2xs'
                        : 'bg-white border-transparent hover:bg-slate-50 hover:border-slate-200'
                    }`}
                  >
                    {/* Avatar with online dot */}
                    <div className="relative shrink-0">
                      <img
                        src={t.avatarUrl}
                        alt={t.teacherName}
                        className="w-10 h-10 rounded-full object-cover border border-slate-200"
                      />
                      {t.isOnline && (
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white absolute bottom-0 right-0" />
                      )}
                    </div>

                    {/* Teacher info & last message snippet */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-1">
                        <h4 className={`text-xs font-bold truncate ${
                          isSelected ? 'text-blue-900' : 'text-slate-900'
                        }`}>
                          {t.teacherName}
                        </h4>
                        <span className="text-[10px] text-slate-400 shrink-0">
                          {t.lastMessageTime}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-1 mt-0.5">
                        <p className="text-[11px] text-slate-500 truncate">
                          {t.lastMessage}
                        </p>
                        {t.unreadCount > 0 && (
                          <span className="w-4 h-4 rounded-full bg-rose-500 text-white font-bold text-[9px] flex items-center justify-center shrink-0">
                            {t.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
            </>
            )}
          </div>
        </div>

        {/* ================= COLUMN 2: KHUNG CHAT CHI TIẾT (6 COLS) ================= */}
        <div className={`lg:col-span-6 min-w-0 space-y-3 ${mobileTab === 'teachers' ? 'hidden lg:block' : 'block'}`}>
          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-xs flex flex-col h-[640px] overflow-hidden">
            {/* Chat Header */}
            <div className="p-3.5 border-b border-slate-100 flex items-center justify-between shrink-0">
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Mobile Back Button to teacher list */}
                <button
                  type="button"
                  onClick={() => setMobileTab('teachers')}
                  className="lg:hidden p-1.5 -ml-1 rounded-lg text-slate-500 hover:text-slate-800 hover:bg-slate-100 cursor-pointer"
                  title="Quay lại danh sách"
                >
                  <ChevronLeft className="w-5 h-5" />
                </button>
                <div className="relative">
                  <img
                    src={currentTeacher.avatarUrl}
                    alt={currentTeacher.teacherName}
                    className="w-10 h-10 rounded-full object-cover border border-slate-200"
                  />
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white absolute bottom-0 right-0" />
                </div>
                <div>
                  <h3 className="font-bold text-xs text-slate-900 leading-tight">
                    {currentTeacher.teacherName.replace(/\s*\(.*\)/, '')} ({currentTeacher.teacherName.includes('GVCN') ? 'Giáo viên chủ nhiệm' : currentTeacher.subject})
                  </h3>
                  <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-semibold mt-0.5">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
                    <span>Đang hoạt động</span>
                  </div>
                </div>
              </div>

              {/* Action buttons */}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => {
                    setCallType('voice');
                    setIsCallModalOpen(true);
                  }}
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                  title="Gọi thoại cho giáo viên"
                >
                  <Phone className="w-4 h-4" />
                </button>
                <button
                  onClick={() => {
                    setCallType('video');
                    setIsCallModalOpen(true);
                  }}
                  className="p-2 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer"
                  title="Gọi video trực tuyến"
                >
                  <Video className="w-4 h-4" />
                </button>
                <button
                  onClick={() => setIsProfileModalOpen(true)}
                  className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-100 rounded-xl transition-colors cursor-pointer"
                  title="Tùy chọn khác"
                >
                  <MoreVertical className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Chat Messages Stream */}
            <div className="flex-1 p-4 overflow-y-auto space-y-3.5 bg-slate-50/30 text-xs">
              {/* Date separator */}
              <div className="text-center my-2">
                <span className="px-3 py-1 bg-slate-100 rounded-full text-[10px] font-bold text-slate-500">
                  Hôm nay, {new Date().toLocaleDateString('vi-VN')}
                </span>
              </div>

              {isLoading ? (
                <div className="py-12 text-center text-slate-400 text-xs">
                  Đang tải tin nhắn...
                </div>
              ) : (
                messages.map((msg) => {
                  const isParent = msg.senderRole === 'parent';

                  return (
                    <div
                      key={msg.id}
                      className={`flex items-start gap-2.5 ${isParent ? 'justify-end' : 'justify-start'}`}
                    >
                      {/* Teacher avatar if teacher message */}
                      {!isParent && (
                        <img
                          src={currentTeacher.avatarUrl}
                          alt={msg.teacherName}
                          className="w-7 h-7 rounded-full object-cover shrink-0 mt-1 border border-slate-200"
                        />
                      )}

                      <div className={`max-w-[78%] flex flex-col ${isParent ? 'items-end' : 'items-start'}`}>
                        {/* Bubble */}
                        <div
                          className={`p-3 rounded-2xl text-xs leading-relaxed ${
                            isParent
                              ? 'bg-blue-50/90 text-blue-950 border border-blue-200 rounded-tr-xs shadow-2xs'
                              : 'bg-white text-slate-800 border border-slate-200/90 rounded-tl-xs shadow-2xs'
                          }`}
                        >
                          <p>{msg.message}</p>

                          {/* Attachment (if present in message) */}
                          {msg.attachmentName && (
                            <div className="mt-2.5 p-2 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                              <div className="flex items-center gap-2 min-w-0">
                                <div className="w-6 h-6 rounded-md bg-rose-500 text-white font-black text-[8px] flex items-center justify-center shrink-0">
                                  PDF
                                </div>
                                <div className="min-w-0">
                                  <div className="font-bold text-slate-900 truncate text-[11px]" title={msg.attachmentName}>
                                    {msg.attachmentName}
                                  </div>
                                  <div className="text-[9px] text-slate-400">{msg.attachmentSize || '2.3 MB'}</div>
                                </div>
                              </div>
                              <a
                                href={msg.attachmentUrl || `/api/parent/messages/attachments/${encodeURIComponent(msg.attachmentName)}`}
                                download={msg.attachmentName}
                                onClick={() => showToast(`Đang tải tệp ${msg.attachmentName}...`)}
                                className="p-1 hover:bg-slate-200 rounded-md text-slate-600 cursor-pointer"
                                title="Tải tài liệu"
                              >
                                <Download className="w-3.5 h-3.5" />
                              </a>
                            </div>
                          )}
                        </div>

                        {/* Timestamp & read receipts */}
                        <div className="flex items-center gap-1 mt-1 text-[10px] text-slate-400 px-1">
                          <span>{msg.timestamp}</span>
                          {isParent && (
                            <CheckCheck className="w-3.5 h-3.5 text-blue-500" />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
              <div ref={messagesEndRef} />
            </div>

            {/* Pending Attachment Preview & Quick Emoji Picker */}
            {pendingAttachment && (
              <div className="px-3 pt-2 bg-white border-t border-slate-100 flex items-center justify-between text-xs">
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 font-semibold">
                  <Paperclip className="w-3.5 h-3.5" />
                  <span className="truncate max-w-[220px]">{pendingAttachment.attachmentName}</span>
                  <span className="text-[10px] text-blue-600">({pendingAttachment.attachmentSize})</span>
                </div>
                <button
                  type="button"
                  onClick={() => setPendingAttachment(null)}
                  className="text-slate-400 hover:text-rose-600 p-1 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            {isEmojiPickerOpen && (
              <div className="px-3 py-2 bg-white border-t border-slate-100 flex items-center gap-1.5 flex-wrap">
                {['😊', '👍', '🙏', '❤️', '👏', '📚', '✅', '🌟'].map((em) => (
                  <button
                    key={em}
                    type="button"
                    onClick={() => {
                      setInputText(prev => prev + em);
                      setIsEmojiPickerOpen(false);
                    }}
                    className="w-8 h-8 rounded-lg hover:bg-slate-100 text-base flex items-center justify-center cursor-pointer"
                  >
                    {em}
                  </button>
                ))}
              </div>
            )}

            {/* Chat Input Bar */}
            <form onSubmit={handleSendMessage} className="p-3 border-t border-slate-100 bg-white flex items-center gap-2 shrink-0">
              <input
                ref={fileInputRef}
                type="file"
                accept=".pdf,.jpg,.jpeg,.png,.docx,.doc,.xlsx,.xls,.txt"
                onChange={handleUploadMessageFile}
                className="hidden"
              />
              <button
                type="button"
                disabled={isUploadingAttachment}
                onClick={() => fileInputRef.current?.click()}
                className="p-2 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-colors cursor-pointer disabled:opacity-50"
                title="Đính kèm tệp (tối đa 5MB)"
              >
                <Paperclip className="w-4 h-4" />
              </button>

              <input
                type="text"
                value={inputText}
                onChange={(e) => setInputText(e.target.value)}
                placeholder={isUploadingAttachment ? 'Đang tải tệp lên...' : 'Nhập tin nhắn...'}
                className="flex-1 px-3 py-2 bg-slate-50 hover:bg-slate-100/70 focus:bg-white border border-slate-200 rounded-xl text-xs focus:outline-none focus:border-blue-500 transition-colors"
              />

              <button
                type="button"
                onClick={() => setIsEmojiPickerOpen(v => !v)}
                className={`p-2 rounded-xl transition-colors cursor-pointer ${
                  isEmojiPickerOpen ? 'text-amber-600 bg-amber-50' : 'text-slate-400 hover:text-amber-500 hover:bg-amber-50'
                }`}
                title="Chèn biểu cảm"
              >
                <Smile className="w-4 h-4" />
              </button>

              <button
                type="submit"
                disabled={(!inputText.trim() && !pendingAttachment) || isSending || isUploadingAttachment}
                className="w-9 h-9 rounded-full bg-[#1877F2] hover:bg-blue-600 disabled:opacity-50 text-white flex items-center justify-center shadow-xs transition-colors cursor-pointer shrink-0"
                title="Gửi tin nhắn"
              >
                <Send className="w-4 h-4" />
              </button>
            </form>
          </div>
        </div>

        {/* ================= COLUMN 3: THÔNG TIN & NỘI DUNG NHANH (3 COLS) ================= */}
        <div className={`lg:col-span-3 min-w-0 space-y-3.5 ${mobileTab === 'teachers' ? 'hidden lg:block' : 'block'}`}>
          {/* Card 1: Thông tin trao đổi */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <div className="w-5 h-5 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <Info className="w-3.5 h-3.5" />
              </div>
              <h3 className="font-bold text-xs text-slate-900">
                Thông tin trao đổi
              </h3>
            </div>

            {/* Teacher miniature card */}
            <div className="mt-3 flex items-center gap-3">
              <div className="relative shrink-0">
                <img
                  src={currentTeacher.avatarUrl}
                  alt={currentTeacher.teacherName}
                  className="w-11 h-11 rounded-full object-cover border border-slate-200"
                />
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 border-2 border-white absolute bottom-0 right-0" />
              </div>
              <div className="min-w-0">
                <h4 className="font-bold text-xs text-slate-900 truncate">
                  {currentTeacher.teacherName.replace(/\s*\(.*\)/, '')}
                </h4>
                <p className="text-[11px] text-slate-500 truncate mt-0.5">
                  {currentTeacher.role}
                </p>
              </div>
            </div>

            {/* 3 Quick Action Buttons */}
            <div className="mt-3.5 grid grid-cols-3 gap-1.5 text-[11px] font-bold">
              <button
                onClick={() => {
                  setCallType('voice');
                  setIsCallModalOpen(true);
                }}
                className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 text-slate-700 rounded-xl border border-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <Phone className="w-3 h-3 text-emerald-600" />
                <span>Liên hệ</span>
              </button>

              <button
                onClick={() => setIsAppointmentModalOpen(true)}
                className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 text-slate-700 rounded-xl border border-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <CalendarIcon className="w-3 h-3 text-blue-600" />
                <span>Đặt lịch hẹn</span>
              </button>

              <button
                onClick={() => setIsProfileModalOpen(true)}
                className="py-1.5 px-2 bg-slate-50 hover:bg-blue-50 hover:text-blue-600 text-slate-700 rounded-xl border border-slate-200 transition-colors flex items-center justify-center gap-1 cursor-pointer"
              >
                <UserCheck className="w-3 h-3 text-purple-600" />
                <span>Xem hồ sơ GV</span>
              </button>
            </div>
          </div>

          {/* Card 2: Nội dung trao đổi nhanh (Quick templates) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs">
            <div className="flex items-center gap-2 pb-3 border-b border-slate-100">
              <div className="w-5 h-5 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                <span className="font-bold text-xs text-blue-600">⚡</span>
              </div>
              <h3 className="font-bold text-xs text-slate-900">
                Nội dung trao đổi nhanh
              </h3>
            </div>

            {/* Prompt list items */}
            <div className="mt-2.5 space-y-1.5 text-xs">
              <button
                onClick={() => handleSelectQuickPrompt('Thưa cô/thầy, em xin phép được trao đổi thêm về kết quả học tập tuần qua của con ạ.')}
                className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 text-slate-700 hover:text-blue-900 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <GraduationCap className="w-4 h-4 text-blue-500" />
                  <span className="font-semibold text-[11px]">Tình hình học tập</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() => handleSelectQuickPrompt('Kính gửi cô/thầy, hôm nay con em có việc gia đình đột xuất xin phép vào lớp muộn 15 phút ạ.')}
                className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 text-slate-700 hover:text-blue-900 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <CalendarCheck className="w-4 h-4 text-emerald-500" />
                  <span className="font-semibold text-[11px]">Chuyên cần – Đi học</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() => handleSelectQuickPrompt('Thưa cô/thầy, nhờ cô/thầy quan sát và uốn nắn thêm về thái độ tập trung trong giờ học của cháu ạ.')}
                className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 text-slate-700 hover:text-blue-900 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <Users className="w-4 h-4 text-purple-500" />
                  <span className="font-semibold text-[11px]">Rèn luyện, thái độ</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() => handleSelectQuickPrompt('Dạ thưa cô/thầy, kỳ thi giữa kỳ sắp tới con cần lưu ý trọng tâm phần kiến thức nào nhất ạ?')}
                className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 text-slate-700 hover:text-blue-900 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <CheckSquare className="w-4 h-4 text-amber-500" />
                  <span className="font-semibold text-[11px]">Chuẩn bị kiểm tra</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>

              <button
                onClick={() => handleSelectQuickPrompt('Kính chào thầy/cô, gia đình xin phép được trao đổi một số thông tin cần hỗ trợ ạ.')}
                className="w-full p-2 rounded-xl border border-slate-100 hover:border-blue-200 hover:bg-blue-50/40 text-slate-700 hover:text-blue-900 transition-all cursor-pointer flex items-center justify-between"
              >
                <div className="flex items-center gap-2">
                  <MoreHorizontal className="w-4 h-4 text-slate-400" />
                  <span className="font-semibold text-[11px]">Khác</span>
                </div>
                <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
              </button>
            </div>
          </div>

          {/* Card 3: Lưu ý */}
          <div className="bg-slate-50/80 p-4 rounded-2xl border border-slate-200 text-xs text-slate-600 space-y-2">
            <div className="flex items-center gap-1.5 font-bold text-slate-900">
              <Info className="w-4 h-4 text-blue-600" />
              <span>Lưu ý</span>
            </div>
            <ul className="space-y-1.5 text-[11px] text-slate-500 leading-relaxed">
              <li>• Trao đổi với giáo viên trong giờ hành chính.</li>
              <li>• Sử dụng ngôn ngữ lịch sự, tôn trọng.</li>
              <li>• Đối với vấn đề cần xử lý gấp, vui lòng liên hệ trực tiếp theo số điện thoại của nhà trường.</li>
            </ul>
          </div>
        </div>
      </div>

      {/* ================= MODAL: ĐẶT LỊCH HẸN ================= */}
      {isAppointmentModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <CalendarIcon className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Đặt lịch hẹn với giáo viên</h3>
              </div>
              <button
                onClick={() => setIsAppointmentModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {aptSuccess ? (
              <div className="py-8 text-center space-y-3">
                <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                  <Check className="w-6 h-6" />
                </div>
                <h4 className="font-bold text-slate-900 text-base">Đã gửi lịch hẹn thành công!</h4>
                <p className="text-xs text-slate-500">
                  {currentTeacher.teacherName} sẽ xác nhận và phản hồi tới phụ huynh sớm nhất.
                </p>
              </div>
            ) : (
              <form onSubmit={handleCreateAppointment} className="mt-4 space-y-3.5 text-xs">
                <div className="p-3 bg-blue-50/70 border border-blue-100 rounded-xl text-blue-900 text-[11px]">
                  Học sinh: <strong>{selectedChild?.fullName}</strong> – Lớp {selectedChild?.className}
                  <br />
                  Giáo viên hẹn gặp: <strong>{currentTeacher.teacherName}</strong>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Ngày hẹn *</label>
                    <input
                      type="date"
                      required
                      value={aptDate}
                      onChange={(e) => setAptDate(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Khung giờ *</label>
                    <select
                      value={aptTime}
                      onChange={(e) => setAptTime(e.target.value)}
                      className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white"
                    >
                      <option value="16:30 – 17:00">16:30 – 17:00</option>
                      <option value="17:00 – 17:30">17:00 – 17:30</option>
                      <option value="11:30 – 12:00">11:30 – 12:00</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Hình thức gặp mặt</label>
                  <select
                    value={aptFormat}
                    onChange={(e) => setAptFormat(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 bg-white"
                  >
                    <option value="Trực tiếp tại trường (Phòng A201)">Trực tiếp tại trường (Phòng A201)</option>
                    <option value="Trực tuyến qua Google Meet">Trực tuyến qua Google Meet</option>
                    <option value="Điện thoại trao đổi">Điện thoại trao đổi</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Nội dung cần trao đổi *</label>
                  <textarea
                    rows={3}
                    required
                    value={aptContent}
                    onChange={(e) => setAptContent(e.target.value)}
                    placeholder="Mô tả tóm tắt nội dung phụ huynh mong muốn trao đổi..."
                    className="w-full px-3 py-2 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 resize-none text-xs"
                  />
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => setIsAppointmentModalOpen(false)}
                    className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
                  >
                    Hủy bỏ
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 bg-[#1877F2] hover:bg-blue-600 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer shadow-xs"
                  >
                    Xác nhận đặt lịch
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL: HỒ SƠ GIÁO VIÊN ================= */}
      {isProfileModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserCheck className="w-4 h-4" />
                </div>
                <h3 className="font-bold text-slate-900 text-base">Hồ sơ giáo viên</h3>
              </div>
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4 text-xs">
              <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                <img
                  src={currentTeacher.avatarUrl}
                  alt={currentTeacher.teacherName}
                  className="w-14 h-14 rounded-full object-cover border border-slate-200"
                />
                <div>
                  <h4 className="font-bold text-sm text-slate-900">{currentTeacher.teacherName}</h4>
                  <p className="text-xs text-blue-600 font-semibold">{currentTeacher.role}</p>
                  <p className="text-[11px] text-slate-500">Môn phụ trách: {currentTeacher.subject}</p>
                </div>
              </div>

              <div className="space-y-2 p-3 bg-slate-50 rounded-xl">
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Điện thoại:</span>
                  <span className="font-bold text-slate-900">{currentTeacher.phoneNumber || '0987 654 321'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Email:</span>
                  <span className="font-bold text-slate-900">{currentTeacher.email || 'Chưa cập nhật email'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Phòng làm việc:</span>
                  <span className="font-bold text-slate-900">{currentTeacher.officeRoom || 'Phòng A201'}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-500">Giờ tiếp phụ huynh:</span>
                  <span className="font-bold text-slate-900">16:30 – 17:30 (Thứ 2 – Thứ 6)</span>
                </div>
              </div>
            </div>

            <div className="mt-5 pt-3 border-t border-slate-100 flex justify-end">
              <button
                onClick={() => setIsProfileModalOpen(false)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL: CUỘC GỌI LIÊN HỆ ================= */}
      {isCallModalOpen && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95 duration-150 text-center">
            <div className="w-16 h-16 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center mx-auto mb-3">
              {callType === 'voice' ? <Phone className="w-8 h-8 text-blue-600" /> : <Video className="w-8 h-8 text-blue-600" />}
            </div>

            <h3 className="font-bold text-slate-900 text-base">
              {callType === 'voice' ? 'Cuộc gọi thoại' : 'Gọi video trực tuyến'}
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Đang kết nối tới {currentTeacher.teacherName}...
            </p>

            <div className="my-4 p-3 bg-slate-50 rounded-xl text-xs space-y-1">
              <div className="text-slate-500 font-medium">Số điện thoại liên hệ:</div>
              <div className="text-base font-black text-slate-900">{currentTeacher.phoneNumber || '0987 654 321'}</div>
              <div className="text-[10px] text-slate-400">Khuyến nghị gọi trong giờ hành chính</div>
            </div>

            <div className="flex items-center justify-center gap-2 mt-4">
              <a
                href={`tel:${(currentTeacher.phoneNumber || '0987654321').replace(/\s+/g, '')}`}
                className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white font-bold rounded-xl text-xs transition-colors inline-flex items-center gap-1.5"
              >
                <Phone className="w-3.5 h-3.5" />
                <span>Gọi ngay</span>
              </a>
              <button
                onClick={() => setIsCallModalOpen(false)}
                className="px-5 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold animate-in slide-in-from-bottom duration-200 flex items-center gap-2">
          <Check className="w-4 h-4 text-emerald-400" />
          <span>{toastMessage}</span>
        </div>
      )}
    </div>
  );
};
