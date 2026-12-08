import React, { useState, useMemo } from 'react';
import {
  X,
  Plus,
  Search,
  BookOpen,
  Calendar,
  Clock,
  Bell,
  Trash2,
  Edit3,
  CheckSquare,
  Square,
  Filter,
  ListTodo,
  AlertTriangle,
  CheckCircle2,
  Undo2
} from 'lucide-react';
import { StudentTimetableNote } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface PersonalNotesDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  notes: StudentTimetableNote[];
  onRefresh: () => void;
  onOpenCreateModal: () => void;
  onEditNote: (note: StudentTimetableNote) => void;
}

export const PersonalNotesDrawer: React.FC<PersonalNotesDrawerProps> = ({
  isOpen,
  onClose,
  notes,
  onRefresh,
  onOpenCreateModal,
  onEditNote
}) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'pending' | 'in_progress' | 'completed'>('all');
  const [selectedSubject, setSelectedSubject] = useState<string>('all');
  const [deletingNoteId, setDeletingNoteId] = useState<string | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [inlineItemText, setInlineItemText] = useState<{ [noteId: string]: string }>({});
  const [updatingStatusNoteId, setUpdatingStatusNoteId] = useState<string | null>(null);

  // Quick update note status directly from drawer
  const handleQuickUpdateStatus = async (noteId: string, newStatus: 'pending' | 'in_progress' | 'completed') => {
    setUpdatingStatusNoteId(noteId);
    try {
      await studentApi.updateNoteStatus(noteId, newStatus);
      onRefresh();
    } catch (err) {
      console.error('Failed to update note status', err);
    } finally {
      setUpdatingStatusNoteId(null);
    }
  };

  // Quick add checklist item directly from drawer
  const handleAddInlineChecklistItem = async (noteId: string) => {
    const text = (inlineItemText[noteId] || '').trim();
    if (!text) return;
    try {
      await studentApi.addChecklistItem(noteId, text);
      setInlineItemText(prev => ({ ...prev, [noteId]: '' }));
      onRefresh();
    } catch (err) {
      console.error('Failed to add checklist item', err);
    }
  };

  // Quick delete checklist item directly from drawer
  const handleDeleteChecklistItem = async (noteId: string, itemId: string) => {
    try {
      await studentApi.deleteChecklistItem(noteId, itemId);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete checklist item', err);
    }
  };

  // Extract unique subjects
  const availableSubjects = useMemo(() => {
    const set = new Set<string>();
    notes.forEach(n => {
      if (n.subjectName?.trim()) set.add(n.subjectName.trim());
    });
    return Array.from(set).sort();
  }, [notes]);

  // Filter notes
  const filteredNotes = useMemo(() => {
    return notes.filter(n => {
      // Search
      const searchMatch = !searchTerm.trim() ||
        n.noteTitle.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (n.content && n.content.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (n.subjectName && n.subjectName.toLowerCase().includes(searchTerm.toLowerCase()));

      if (!searchMatch) return false;

      // Status
      if (statusFilter === 'pending' && n.status !== 'pending') return false;
      if (statusFilter === 'in_progress' && n.status !== 'in_progress') return false;
      if (statusFilter === 'completed' && n.status !== 'completed') return false;

      // Subject
      if (selectedSubject !== 'all' && n.subjectName !== selectedSubject) return false;

      return true;
    });
  }, [notes, searchTerm, statusFilter, selectedSubject]);

  if (!isOpen) return null;

  // Quick toggle checklist item directly in drawer
  const handleToggleChecklist = async (noteId: string, itemId: string, currentCompleted: boolean) => {
    try {
      await studentApi.updateChecklistItem(noteId, itemId, { isCompleted: !currentCompleted });
      onRefresh();
    } catch (err) {
      console.error('Failed to update checklist item', err);
    }
  };

  // Confirm delete
  const handleDeleteConfirm = async () => {
    if (!deletingNoteId) return;
    setIsDeleting(true);
    try {
      await studentApi.deleteNote(deletingNoteId);
      setDeletingNoteId(null);
      onRefresh();
    } catch (err) {
      console.error('Failed to delete note', err);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <div className="fixed inset-0 z-50 flex justify-end bg-slate-950/50 backdrop-blur-xs animate-in fade-in duration-150">
        <div className="bg-white w-full max-w-xl h-full shadow-2xl border-l border-slate-200 flex flex-col overflow-hidden animate-in slide-in-from-right duration-200">
          {/* Header */}
          <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-slate-50/70">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-amber-100 text-amber-700 flex items-center justify-center font-bold shadow-xs">
                <ListTodo className="w-5 h-5 text-amber-600" />
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-slate-900 flex items-center gap-2">
                  <span>Ghi chú thời khóa biểu</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">
                    {notes.length}
                  </span>
                </h3>
                <p className="text-xs text-slate-500 font-medium">
                  Quản lý tất cả ghi chú, bài tập & checklist tiết học
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={onOpenCreateModal}
                className="px-3 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Thêm ghi chú</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Đóng"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
          </div>

          {/* Filter Bar */}
          <div className="p-4 border-b border-slate-100 bg-white space-y-3">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                placeholder="Tìm ghi chú, bài tập, môn học..."
                className="w-full pl-9 pr-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500 text-xs font-medium text-slate-800"
              />
              {searchTerm && (
                <button
                  type="button"
                  onClick={() => setSearchTerm('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Filter Tabs & Subject Select */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setStatusFilter('all')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    statusFilter === 'all'
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Tất cả ({notes.length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('pending')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    statusFilter === 'pending'
                      ? 'bg-white text-amber-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Chưa xong ({notes.filter(n => n.status === 'pending').length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('in_progress')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    statusFilter === 'in_progress'
                      ? 'bg-white text-blue-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đang làm ({notes.filter(n => n.status === 'in_progress').length})
                </button>
                <button
                  type="button"
                  onClick={() => setStatusFilter('completed')}
                  className={`px-2.5 py-1 rounded-lg transition-colors cursor-pointer ${
                    statusFilter === 'completed'
                      ? 'bg-white text-emerald-700 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  Đã xong ({notes.filter(n => n.status === 'completed').length})
                </button>
              </div>

              {availableSubjects.length > 0 && (
                <div className="flex items-center gap-1.5 text-xs">
                  <Filter className="w-3.5 h-3.5 text-slate-400" />
                  <select
                    value={selectedSubject}
                    onChange={e => setSelectedSubject(e.target.value)}
                    className="px-2.5 py-1 rounded-lg border border-slate-200 bg-white text-xs font-bold text-slate-700 focus:outline-none focus:ring-1 focus:ring-blue-500"
                  >
                    <option value="all">Tất cả môn ({availableSubjects.length})</option>
                    {availableSubjects.map(sub => (
                      <option key={sub} value={sub}>{sub}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </div>

          {/* Notes List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3.5">
            {filteredNotes.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center p-8 text-slate-400 space-y-3">
                <div className="w-16 h-16 rounded-3xl bg-slate-100 flex items-center justify-center text-slate-400">
                  <ListTodo className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="text-sm font-bold text-slate-700">Chưa có ghi chú nào phù hợp</h4>
                  <p className="text-xs text-slate-400 mt-1 max-w-xs">
                    {notes.length === 0
                      ? 'Bạn chưa tạo ghi chú nào cho thời khóa biểu. Hãy nhấn "Thêm ghi chú" để bắt đầu ghi nhớ bài tập!'
                      : 'Không tìm thấy ghi chú theo bộ lọc đã chọn.'}
                  </p>
                </div>
                {notes.length === 0 && (
                  <button
                    type="button"
                    onClick={onOpenCreateModal}
                    className="mt-2 px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer"
                  >
                    + Tạo ghi chú đầu tiên
                  </button>
                )}
              </div>
            ) : (
              filteredNotes.map(note => {
                const isCompleted = note.status === 'completed';
                const isInProgress = note.status === 'in_progress';

                // Check reminder status
                const reminderDate = note.reminderAt ? new Date(note.reminderAt) : null;
                const isOverdue = reminderDate && reminderDate < new Date() && !isCompleted;
                const isDueSoon = reminderDate && !isOverdue && !isCompleted &&
                  (reminderDate.getTime() - new Date().getTime()) < (24 * 60 * 60 * 1000);

                const totalItems = note.items?.length || 0;
                const completedItems = note.items?.filter(i => i.isCompleted).length || 0;
                const percent = totalItems > 0 ? Math.round((completedItems / totalItems) * 100) : 0;

                return (
                  <div
                    key={note.id}
                    className={`p-4 rounded-2xl border transition-all hover:shadow-md text-left space-y-3 ${
                      isCompleted
                        ? 'bg-slate-50/80 border-slate-200/90'
                        : isOverdue
                        ? 'bg-rose-50/50 border-rose-200'
                        : 'bg-white border-slate-200'
                    }`}
                  >
                    {/* Top Row: Subject + Lesson info + Status badge */}
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {note.subjectName && (
                          <span className="px-2.5 py-0.5 rounded-lg bg-blue-100 text-blue-800 text-[11px] font-bold flex items-center gap-1">
                            <BookOpen className="w-3 h-3" />
                            <span>{note.subjectName}</span>
                          </span>
                        )}
                        {(note.periodNo || note.weekday) && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold flex items-center gap-1">
                            <Clock className="w-3 h-3 text-slate-500" />
                            <span>
                              {note.weekday ? (note.weekday === 8 ? 'CN' : `Thứ ${note.weekday}`) : ''}
                              {note.periodNo ? ` • Tiết ${note.periodNo}` : ''}
                              {note.session === 'afternoon' ? ' (Chiều)' : note.session === 'morning' ? ' (Sáng)' : ''}
                            </span>
                          </span>
                        )}
                        {note.lessonDate && (
                          <span className="px-2 py-0.5 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-medium flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-slate-500" />
                            <span>{new Date(note.lessonDate).toLocaleDateString('vi-VN')}</span>
                          </span>
                        )}
                      </div>

                      {/* Status indicator (Interactive click to cycle status) */}
                      <button
                        type="button"
                        onClick={() => {
                          const nextStatus = isCompleted ? 'pending' : isInProgress ? 'completed' : 'in_progress';
                          handleQuickUpdateStatus(note.id, nextStatus);
                        }}
                        disabled={updatingStatusNoteId === note.id}
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shadow-2xs ${
                          isCompleted
                            ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                            : isInProgress
                            ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                            : 'bg-slate-200 text-slate-700 hover:bg-slate-300'
                        }`}
                        title="Bấm để đổi trạng thái ghi chú (Chưa xong -> Đang làm -> Đã xong)"
                      >
                        {isCompleted ? (
                          <>
                            <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                            <span>Đã hoàn thành</span>
                          </>
                        ) : isInProgress ? (
                          <>
                            <Clock className="w-3 h-3 text-blue-700" />
                            <span>Đang thực hiện</span>
                          </>
                        ) : (
                          <>
                            <Square className="w-3 h-3 text-slate-500" />
                            <span>Chưa hoàn thành</span>
                          </>
                        )}
                      </button>
                    </div>

                    {/* Note Title */}
                    <div>
                      <h4 className={`text-sm font-bold text-slate-900 ${isCompleted ? 'line-through text-slate-500' : ''}`}>
                        {note.noteTitle}
                      </h4>
                      {note.content && (
                        <p className="text-xs text-slate-600 mt-1 leading-relaxed whitespace-pre-line line-clamp-3">
                          {note.content}
                        </p>
                      )}
                    </div>

                    {/* Checklist section with interactive checkboxes and quick add */}
                    <div className="p-2.5 rounded-xl bg-slate-50/90 border border-slate-200/60 space-y-2">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-700">
                        <span className="flex items-center gap-1.5">
                          <CheckSquare className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Checklist {totalItems > 0 ? `(${completedItems}/${totalItems})` : ''}</span>
                        </span>
                        {totalItems > 0 && <span className="text-slate-500">{percent}%</span>}
                      </div>

                      {/* Mini progress bar if items exist */}
                      {totalItems > 0 && (
                        <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full transition-all duration-300 ${
                              percent === 100 ? 'bg-emerald-500' : 'bg-blue-600'
                            }`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                      )}

                      {/* Interactive items */}
                      {totalItems > 0 && (
                        <div className="space-y-1 pt-1 max-h-36 overflow-y-auto pr-1">
                          {note.items.map(item => (
                            <div
                              key={item.id}
                              className="flex items-center justify-between group p-1 rounded-lg hover:bg-white text-xs transition-colors"
                            >
                              <button
                                type="button"
                                onClick={() => handleToggleChecklist(note.id, item.id, item.isCompleted)}
                                className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                              >
                                {item.isCompleted ? (
                                  <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                ) : (
                                  <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                                )}
                                <span className={`break-words ${item.isCompleted ? 'line-through text-slate-400' : 'text-slate-700 font-medium'}`}>
                                  {item.content}
                                </span>
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDeleteChecklistItem(note.id, item.id)}
                                className="opacity-0 group-hover:opacity-100 p-1 rounded-md text-slate-300 hover:text-rose-600 hover:bg-rose-50 transition-all cursor-pointer ml-1"
                                title="Xóa mục checklist này"
                              >
                                <Trash2 className="w-3 h-3" />
                              </button>
                            </div>
                          ))}
                        </div>
                      )}

                      {/* Quick inline add input */}
                      <div className="flex items-center gap-1.5 pt-1 border-t border-slate-200/60">
                        <input
                          type="text"
                          value={inlineItemText[note.id] || ''}
                          onChange={(e) => setInlineItemText({ ...inlineItemText, [note.id]: e.target.value })}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              e.preventDefault();
                              handleAddInlineChecklistItem(note.id);
                            }
                          }}
                          placeholder="Thêm việc cần làm (nhấn Enter)..."
                          className="flex-1 px-2.5 py-1 text-xs rounded-lg border border-slate-200 bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 placeholder-slate-400"
                        />
                        <button
                          type="button"
                          onClick={() => handleAddInlineChecklistItem(note.id)}
                          className="px-2.5 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        >
                          <Plus className="w-3 h-3" />
                          <span>Thêm</span>
                        </button>
                      </div>
                    </div>

                    {/* Bottom Row: Reminder alert + Action buttons */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100">
                      {reminderDate ? (
                        <div className={`text-[11px] font-bold flex items-center gap-1.5 ${
                          isOverdue
                            ? 'text-rose-600'
                            : isDueSoon
                            ? 'text-amber-600'
                            : 'text-slate-500'
                        }`}>
                          <Bell className="w-3.5 h-3.5" />
                          <span>
                            {isOverdue ? 'Quá hạn nhắc: ' : 'Nhắc nhở: '}
                            {reminderDate.toLocaleString('vi-VN', {
                              hour: '2-digit',
                              minute: '2-digit',
                              day: '2-digit',
                              month: '2-digit',
                              year: 'numeric'
                            })}
                          </span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400">Không đặt nhắc nhở</span>
                      )}

                      <div className="flex items-center gap-1.5">
                        {isCompleted ? (
                          <button
                            type="button"
                            onClick={() => handleQuickUpdateStatus(note.id, 'pending')}
                            disabled={updatingStatusNoteId === note.id}
                            className="px-2.5 py-1 rounded-lg text-slate-600 hover:text-amber-800 hover:bg-amber-50 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer border border-slate-200"
                            title="Đánh dấu chưa hoàn thành"
                          >
                            <Undo2 className="w-3.5 h-3.5 text-slate-500" />
                            <span>Mở lại</span>
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleQuickUpdateStatus(note.id, 'completed')}
                            disabled={updatingStatusNoteId === note.id}
                            className="px-2.5 py-1 rounded-lg text-emerald-700 hover:bg-emerald-100 bg-emerald-50 border border-emerald-200 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                            title="Đánh dấu đã hoàn thành"
                          >
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                            <span>Hoàn thành</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => onEditNote(note)}
                          className="px-2.5 py-1 rounded-lg text-slate-600 hover:text-blue-600 hover:bg-blue-50 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Chỉnh sửa ghi chú"
                        >
                          <Edit3 className="w-3.5 h-3.5" />
                          <span>Sửa</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDeletingNoteId(note.id)}
                          className="px-2.5 py-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 text-xs font-bold flex items-center gap-1 transition-colors cursor-pointer"
                          title="Xóa ghi chú"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Xóa</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Confirmation Dialog for Delete */}
      {deletingNoteId && (
        <div className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-100">
          <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div>
              <h4 className="text-base font-black text-slate-900">Xác nhận xóa ghi chú?</h4>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed">
                Ghi chú và toàn bộ công việc trong checklist sẽ bị xóa vĩnh viễn và không thể khôi phục.
              </p>
            </div>
            <div className="flex items-center justify-center gap-3 pt-2">
              <button
                type="button"
                onClick={() => setDeletingNoteId(null)}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleDeleteConfirm}
                disabled={isDeleting}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer shadow-xs transition-colors"
              >
                {isDeleting ? 'Đang xóa...' : 'Xác nhận xóa'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
