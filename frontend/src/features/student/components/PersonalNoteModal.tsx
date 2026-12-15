import React, { useState, useEffect } from 'react';
import {
  X,
  BookOpen,
  Calendar,
  Clock,
  Bell,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  AlertCircle,
  CheckCircle2,
  ListTodo,
  RefreshCw,
  ChevronDown,
  ChevronUp
} from 'lucide-react';
import {
  TimetableItem,
  StudentTimetableNote,
  CreateStudentTimetableNoteInput,
  UpdateStudentTimetableNoteInput
} from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface PersonalNoteModalProps {
  isOpen: boolean;
  onClose: () => void;
  initialSlot?: TimetableItem | null;
  existingNote?: StudentTimetableNote | null;
  selectedDate?: string;
  onSuccess: () => void;
}

export const PersonalNoteModal: React.FC<PersonalNoteModalProps> = ({
  isOpen,
  onClose,
  initialSlot,
  existingNote,
  selectedDate,
  onSuccess
}) => {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [subjectName, setSubjectName] = useState('');
  const [weekday, setWeekday] = useState<number | undefined>(undefined);
  const [periodNo, setPeriodNo] = useState<number | undefined>(undefined);
  const [session, setSession] = useState<'morning' | 'afternoon'>('morning');
  const [lessonDate, setLessonDate] = useState<string>('');
  const [reminderAt, setReminderAt] = useState<string>('');
  const [status, setStatus] = useState<'pending' | 'in_progress' | 'completed'>('pending');

  // Checklist items
  const [items, setItems] = useState<Array<{ id?: string; content: string; isCompleted: boolean }>>([]);
  const [newItemText, setNewItemText] = useState('');

  // UI state
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const QUICK_TITLE_PRESETS = [
    'Làm bài tập về nhà',
    'Mang dụng cụ học tập',
    'Ôn tập kiểm tra',
    'Đọc trước bài mới'
  ];

  // Sync state on open
  useEffect(() => {
    if (!isOpen) return;

    setErrorMessage(null);
    setNewItemText('');
    setShowAdvanced(false);

    if (existingNote) {
      setTitle(existingNote.noteTitle || '');
      setContent(existingNote.content || '');
      setSubjectName(existingNote.subjectName || '');
      setWeekday(existingNote.weekday);
      setPeriodNo(existingNote.periodNo);
      setSession((existingNote.session as 'morning' | 'afternoon') || 'morning');
      setLessonDate(existingNote.lessonDate ? existingNote.lessonDate.split('T')[0] : '');
      setReminderAt(existingNote.reminderAt ? new Date(existingNote.reminderAt).toISOString().slice(0, 16) : '');
      setStatus(existingNote.status as 'pending' | 'in_progress' | 'completed');
      setItems(existingNote.items ? existingNote.items.map(i => ({
        id: i.id,
        content: i.content,
        isCompleted: i.isCompleted
      })) : []);
    } else {
      // New note creation
      setTitle('');
      setContent('');
      setItems([]);
      setStatus('pending');
      setReminderAt('');

      if (initialSlot) {
        setSubjectName(initialSlot.subjectName || '');
        setWeekday(initialSlot.weekday);
        setPeriodNo(initialSlot.periodNo);
        setSession((initialSlot.session as 'morning' | 'afternoon') || 'morning');
      } else {
        setSubjectName('');
        setWeekday(undefined);
        setPeriodNo(undefined);
        setSession('morning');
      }

      if (selectedDate) {
        setLessonDate(selectedDate);
      } else {
        setLessonDate(new Date().toISOString().split('T')[0]);
      }
    }
  }, [isOpen, existingNote, initialSlot, selectedDate]);

  if (!isOpen) return null;

  // Add checklist item
  const handleAddItem = () => {
    const trimmed = newItemText.trim();
    if (!trimmed) return;
    setItems(prev => [...prev, { content: trimmed, isCompleted: false }]);
    setNewItemText('');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddItem();
    }
  };

  // Toggle item completed
  const handleToggleItem = (index: number) => {
    setItems(prev => {
      const updated = [...prev];
      updated[index] = { ...updated[index], isCompleted: !updated[index].isCompleted };
      return updated;
    });
  };

  // Remove checklist item
  const handleRemoveItem = (index: number) => {
    setItems(prev => prev.filter((_, idx) => idx !== index));
  };

  // Form submit
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setErrorMessage('Vui lòng nhập tiêu đề cho ghi chú.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    // Auto-include pending newItemText if user didn't click "Thêm"
    let currentItems = [...items];
    const pendingText = newItemText.trim();
    if (pendingText) {
      currentItems.push({ content: pendingText, isCompleted: false });
      setNewItemText('');
    }

    try {
      if (existingNote) {
        // Update existing note
        const updateInput: UpdateStudentTimetableNoteInput = {
          noteTitle: title.trim(),
          content: content.trim(),
          subjectName: subjectName.trim(),
          weekday,
          periodNo,
          session,
          lessonDate: lessonDate ? new Date(lessonDate).toISOString() : undefined,
          reminderAt: reminderAt ? new Date(reminderAt).toISOString() : undefined,
          status
        };

        await studentApi.updateNote(existingNote.id, updateInput);

        // Synchronize checklist items
        const existingItemMap = new Map(existingNote.items?.map(i => [i.id, i]) || []);
        
        // Items to delete
        const currentItemIds = new Set(currentItems.filter(i => i.id).map(i => i.id!));
        for (const oldItem of existingNote.items || []) {
          if (!currentItemIds.has(oldItem.id)) {
            await studentApi.deleteChecklistItem(existingNote.id, oldItem.id);
          }
        }

        // Items to update or add
        for (const item of currentItems) {
          if (item.id && existingItemMap.has(item.id)) {
            const old = existingItemMap.get(item.id)!;
            if (old.content !== item.content || old.isCompleted !== item.isCompleted) {
              await studentApi.updateChecklistItem(existingNote.id, item.id, {
                content: item.content,
                isCompleted: item.isCompleted
              });
            }
          } else if (!item.id) {
            await studentApi.addChecklistItem(existingNote.id, item.content);
          }
        }
      } else {
        // Create new note
        const createInput: CreateStudentTimetableNoteInput = {
          noteTitle: title.trim(),
          content: content.trim(),
          subjectName: subjectName.trim() || undefined,
          weekday,
          periodNo,
          session,
          lessonDate: lessonDate ? new Date(lessonDate).toISOString() : undefined,
          reminderAt: reminderAt ? new Date(reminderAt).toISOString() : undefined,
          status,
          items: currentItems.map(i => i.content)
        };

        await studentApi.createNote(createInput);
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setErrorMessage(err.message || 'Không thể lưu ghi chú. Vui lòng kiểm tra lại kết nối mạng.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const completedCount = items.filter(i => i.isCompleted).length;
  const totalCount = items.length;
  const isAttachedToSlot = Boolean(initialSlot || existingNote?.periodNo);

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-150">
      <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 max-h-[90vh] flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 bg-slate-50/60">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
              <ListTodo className="w-5 h-5 text-amber-600" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-black text-slate-800 truncate">
                {existingNote ? 'Chỉnh sửa ghi chú' : 'Thêm ghi chú nhanh'}
              </h3>
              {(subjectName || periodNo || weekday) ? (
                <p className="text-xs text-blue-700 font-semibold truncate flex items-center gap-1.5 mt-0.5">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {subjectName}
                    {periodNo ? ` • Tiết ${periodNo} (${session === 'afternoon' ? 'Chiều' : 'Sáng'})` : ''}
                    {weekday ? ` • ${weekday === 8 ? 'Chủ Nhật' : `Thứ ${weekday}`}` : ''}
                  </span>
                </p>
              ) : (
                <p className="text-xs text-slate-500">Ghi nhớ bài tập, dụng cụ cần mang...</p>
              )}
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0"
            title="Đóng"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <form onSubmit={handleSubmit} className="p-5 overflow-y-auto space-y-4 text-left flex-1">
          {errorMessage && (
            <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{errorMessage}</span>
            </div>
          )}

          {/* Input: Tiêu đề + Gợi ý bấm nhanh */}
          <div className="space-y-2">
            <label className="block text-xs font-bold text-slate-700">
              Bạn cần ghi nhớ gì? <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              autoFocus
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="VD: Mang máy tính Casio, làm bài tập trang 45..."
              maxLength={255}
              className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm font-semibold text-slate-800 placeholder:text-slate-400 bg-white"
              required
            />
            {!existingNote && (
              <div className="flex flex-wrap gap-1.5">
                {QUICK_TITLE_PRESETS.map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTitle(preset)}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors cursor-pointer ${
                      title === preset
                        ? 'bg-blue-50 border-blue-300 text-blue-700'
                        : 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-600'
                    }`}
                  >
                    + {preset}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Chỉ hiện ô Môn học khi tạo ghi chú tự do không gắn tiết */}
          {!isAttachedToSlot && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Môn học liên quan (tùy chọn)
              </label>
              <input
                type="text"
                value={subjectName}
                onChange={e => setSubjectName(e.target.value)}
                placeholder="VD: Toán, Ngữ văn, Tiếng Anh..."
                maxLength={100}
                className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-medium text-slate-800 bg-white"
              />
            </div>
          )}

          {/* Input: Nội dung chi tiết (gọn 2 dòng) */}
          <div>
            <label className="block text-xs font-bold text-slate-700 mb-1.5">
              Ghi chú chi tiết <span className="font-normal text-slate-400">(tùy chọn)</span>
            </label>
            <textarea
              value={content}
              onChange={e => setContent(e.target.value)}
              rows={2}
              placeholder="Thêm dặn dò, số trang SGK, công thức cần nhớ..."
              maxLength={5000}
              className="w-full px-3.5 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 bg-white resize-none"
            />
          </div>

          {/* SECTION: CHECKLIST (gọn nhẹ) */}
          <div className="p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 space-y-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <CheckSquare className="w-4 h-4 text-emerald-600" />
                <span className="text-xs font-bold text-slate-800">
                  Việc cần làm <span className="font-normal text-slate-400">(tùy chọn)</span>
                </span>
              </div>
              {totalCount > 0 && (
                <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                  {completedCount}/{totalCount}
                </span>
              )}
            </div>

            {items.length > 0 && (
              <div className="space-y-1.5 max-h-32 overflow-y-auto pr-1">
                {items.map((item, idx) => (
                  <div
                    key={idx}
                    className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl border transition-all ${
                      item.isCompleted
                        ? 'bg-emerald-50/60 border-emerald-200 text-emerald-800'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => handleToggleItem(idx)}
                      className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                    >
                      {item.isCompleted ? (
                        <CheckSquare className="w-4 h-4 text-emerald-600 shrink-0" />
                      ) : (
                        <Square className="w-4 h-4 text-slate-400 shrink-0" />
                      )}
                      <span className={`text-xs break-words ${item.isCompleted ? 'line-through text-slate-400' : 'font-medium'}`}>
                        {item.content}
                      </span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleRemoveItem(idx)}
                      className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors ml-2 cursor-pointer"
                      title="Xóa"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center gap-2">
              <input
                type="text"
                value={newItemText}
                onChange={e => setNewItemText(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Nhập việc cần làm rồi nhấn Enter..."
                maxLength={500}
                className="flex-1 px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-emerald-500"
              />
              <button
                type="button"
                onClick={handleAddItem}
                className="px-3 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer shadow-xs transition-colors shrink-0"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Thêm</span>
              </button>
            </div>
          </div>

          {/* Trạng thái: hiện thẳng khi chỉnh sửa */}
          {existingNote && (
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1.5">
                Trạng thái
              </label>
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 rounded-xl">
                <button
                  type="button"
                  onClick={() => setStatus('pending')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    status === 'pending'
                      ? 'bg-white text-slate-800 shadow-xs ring-1 ring-slate-200'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Clock className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                  <span>Chưa xong</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('in_progress')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    status === 'in_progress'
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                  <span>Đang làm</span>
                </button>
                <button
                  type="button"
                  onClick={() => setStatus('completed')}
                  className={`py-2 px-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    status === 'completed'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                  <span>Đã xong</span>
                </button>
              </div>
            </div>
          )}

          {/* Tùy chọn nâng cao (thu gọn mặc định) */}
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-xs font-semibold text-slate-500 hover:text-blue-600 flex items-center gap-1 cursor-pointer transition-colors"
            >
              {showAdvanced ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
              <span>Tùy chọn thêm (Ngày áp dụng, Hẹn nhắc nhở)</span>
            </button>

            {showAdvanced && (
              <div className="mt-2.5 p-3.5 rounded-2xl bg-slate-50 border border-slate-200/80 grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span>Ngày áp dụng</span>
                  </label>
                  <input
                    type="date"
                    value={lessonDate}
                    onChange={e => setLessonDate(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-medium text-slate-800 bg-white"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1 flex items-center gap-1">
                    <Bell className="w-3.5 h-3.5 text-amber-600" />
                    <span>Hẹn nhắc nhở</span>
                  </label>
                  <input
                    type="datetime-local"
                    value={reminderAt}
                    onChange={e => setReminderAt(e.target.value)}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-amber-500 text-xs font-medium text-slate-800 bg-white"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Footer buttons */}
          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
            >
              {isSubmitting ? (
                <span>Đang lưu...</span>
              ) : (
                <>
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{existingNote ? 'Cập nhật' : 'Lưu ghi chú'}</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
