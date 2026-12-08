import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Clock, 
  CheckCircle2, 
  User, 
  X,
  AlertTriangle,
  Check,
  Briefcase,
  Download
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { SchoolTaskItem } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { EmptyState } from '../../../components/EmptyState';

interface TaskManagementPageProps {
  initialTaskId?: string;
}

export const TaskManagementPage: React.FC<TaskManagementPageProps> = ({ initialTaskId }) => {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<SchoolTaskItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [confirmCompleteTask, setConfirmCompleteTask] = useState<SchoolTaskItem | null>(null);

  // Form state
  const [taskTitle, setTaskTitle] = useState('');
  const [taskDescription, setTaskDescription] = useState('');
  const [taskCategory, setTaskCategory] = useState('academic');
  const [taskPriority, setTaskPriority] = useState('medium');
  const [taskDueDate, setTaskDueDate] = useState('2026-11-25');
  const [taskAssignee, setTaskAssignee] = useState('Thầy Phạm Tổ Trưởng (Tổ Toán - Tin)');

  const loadTasks = () => {
    const list = schoolDataStore.getTasks(statusFilter || undefined, categoryFilter || undefined);
    setTasks(list);
  };

  useEffect(() => {
    loadTasks();
    return schoolDataStore.subscribe(loadTasks);
  }, [statusFilter, categoryFilter]);

  const handleUpdateProgress = (taskId: string, newProgress: number) => {
    schoolDataStore.updateTaskProgress(taskId, newProgress);
    showToast(`Đã cập nhật tiến độ công việc lên ${newProgress}%`, 'success');
  };

  const handleCompleteConfirm = () => {
    if (!confirmCompleteTask) return;
    schoolDataStore.completeTask(confirmCompleteTask.id);
    showToast(`Đã xác nhận hoàn thành nhiệm vụ "${confirmCompleteTask.title}"!`, 'success');
    setConfirmCompleteTask(null);
  };

  const handleCreateTask = (e: React.FormEvent) => {
    e.preventDefault();
    if (!taskTitle.trim()) return;

    schoolDataStore.createTask({
      title: taskTitle.trim(),
      description: taskDescription.trim(),
      category: taskCategory,
      priority: taskPriority,
      dueDate: taskDueDate,
      assigneeName: taskAssignee
    });

    showToast(`Đã giao nhiệm vụ mới: "${taskTitle}"`, 'success');
    setShowCreateModal(false);
    setTaskTitle('');
    setTaskDescription('');
  };

  const handleExportTasks = () => {
    try {
      const headers = ['Mã NV', 'Tên nhiệm vụ', 'Nhóm công tác', 'Người thực hiện', 'Hạn chót', 'Tiến độ (%)', 'Trạng thái'];
      const rows = tasks.map(t => [
        t.id,
        t.title,
        t.categoryNameVi,
        t.assignments[0]?.assigneeName || 'Tổ chuyên môn',
        t.dueDate || '',
        t.assignments[0]?.progressPercent || 0,
        t.status === 'completed' ? 'Hoàn tất' : t.status === 'overdue' ? 'Quá hạn' : 'Đang triển khai'
      ]);

      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(r => r.map(val => `"${val}"`).join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `Danh_sach_nhiem_vu_BGH_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Xuất danh sách công việc thành công!', 'success');
    } catch {
      showToast('Lỗi khi xuất danh sách công việc', 'error');
    }
  };

  const allTasks = schoolDataStore.getTasks();
  const activeCount = allTasks.filter(t => t.status === 'in_progress').length;
  const overdueCount = allTasks.filter(t => t.status === 'overdue').length;
  const completedCount = allTasks.filter(t => t.status === 'completed').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Phân công & Giám sát Kế hoạch Nhà trường</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ban Giám Hiệu giao nhiệm vụ trọng tâm cho các Tổ chuyên môn, Phòng Giáo vụ và Bộ phận Quản trị thiết bị.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleExportTasks}
            className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Download className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Xuất file CSV</span>
          </button>

          <button
            type="button"
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm cursor-pointer active:scale-[0.98] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Giao nhiệm vụ mới</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Category Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2 flex-wrap" role="tablist" aria-label="Lọc trạng thái nhiệm vụ">
          {[
            { id: '', label: 'Tất cả nhiệm vụ', count: allTasks.length },
            { id: 'in_progress', label: 'Đang triển khai', count: activeCount },
            { id: 'overdue', label: 'Quá hạn', count: overdueCount, isDanger: true },
            { id: 'completed', label: 'Đã hoàn thành', count: completedCount }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={statusFilter === tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500/40 ${
                statusFilter === tab.id
                  ? tab.isDanger 
                    ? 'bg-rose-600 text-white shadow-xs' 
                    : 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold tabular-nums ${
                  statusFilter === tab.id 
                    ? 'bg-white text-slate-900' 
                    : tab.isDanger 
                    ? 'bg-rose-500 text-white' 
                    : 'bg-slate-300 text-slate-700'
                }`}>
                  {tab.count}
                </span>
              )}
            </button>
          ))}
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
        >
          <option value="">-- Tất cả nhóm công tác --</option>
          <option value="academic">Chuyên môn & Khảo thí</option>
          <option value="facility">Cơ sở vật chất & An toàn</option>
          <option value="event">Phong trào & Sự kiện</option>
        </select>
      </div>

      {/* Task Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {tasks.length === 0 ? (
          <div className="col-span-3">
            <EmptyState
              icon={Briefcase}
              title="Không có nhiệm vụ nào"
              description="Hiện không có nhiệm vụ nào phù hợp với bộ lọc được chọn."
              actionButton={{
                label: 'Giao nhiệm vụ mới ngay',
                onClick: () => setShowCreateModal(true)
              }}
            />
          </div>
        ) : (
          tasks.map((task) => {
            const isHighlighted = initialTaskId === task.id;
            const isOverdue = task.status === 'overdue';
            const isCompleted = task.status === 'completed';
            const progress = task.assignments[0]?.progressPercent || (isCompleted ? 100 : 0);

            return (
              <div 
                key={task.id} 
                className={`bg-white p-6 rounded-2xl border shadow-xs flex flex-col justify-between space-y-4 transition-all ${
                  isHighlighted 
                    ? 'border-indigo-600 ring-2 ring-indigo-500/20' 
                    : isOverdue 
                    ? 'border-rose-200 hover:border-rose-300 hover:shadow-md'
                    : 'border-slate-200 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-blue-50 text-blue-700 border border-blue-100">
                      {task.categoryNameVi}
                    </span>

                    {/* DYNAMIC BADGE QUÁ HẠN (MGT-20, MGT-31) */}
                    <span className={`text-[10px] font-bold px-2.5 py-0.5 rounded-full flex items-center gap-1 ${
                      isOverdue
                        ? 'bg-rose-100 text-rose-700 border border-rose-200 animate-pulse'
                        : isCompleted
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {isOverdue && <AlertTriangle className="w-3 h-3 text-rose-600" />}
                      {isOverdue ? 'Quá hạn chót' : isCompleted ? 'Hoàn tất' : 'Đang triển khai'}
                    </span>
                  </div>

                  <h4 className="font-bold text-sm text-slate-900 leading-snug">{task.title}</h4>
                  <p className="text-xs text-slate-500 mt-1.5 leading-relaxed line-clamp-3">
                    {task.description}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3.5 text-xs">
                  <div className="flex items-center justify-between text-slate-500">
                    <span className="flex items-center gap-1.5 font-medium text-slate-700">
                      <User className="w-3.5 h-3.5 text-blue-600" />
                      <span>{task.assignments[0]?.assigneeName || 'Tổ chuyên môn'}</span>
                    </span>
                    <span className={`flex items-center gap-1 text-[11px] font-mono font-semibold ${
                      isOverdue ? 'text-rose-600' : 'text-slate-400'
                    }`}>
                      <Clock className="w-3.5 h-3.5" />
                      <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Trong tuần'}</span>
                    </span>
                  </div>

                  {/* Progress Bar & Quick Adjust Buttons */}
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                      <span>Tiến độ thực hiện:</span>
                      <span className={isCompleted ? 'text-emerald-600 font-bold' : isOverdue ? 'text-rose-600 font-bold' : 'text-blue-600 font-bold'}>
                        {progress}%
                      </span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          isCompleted ? 'bg-emerald-500' : isOverdue ? 'bg-rose-500' : 'bg-blue-600'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    {/* Interactive Quick Increment Buttons */}
                    {!isCompleted && (
                      <div className="flex items-center gap-1.5 mt-2.5">
                        <span className="text-[10px] text-slate-400 font-medium">Cập nhật nhanh:</span>
                        {[25, 50, 75, 100].map((val) => (
                          <button
                            key={val}
                            onClick={() => handleUpdateProgress(task.id, val)}
                            className={`text-[10px] px-2 py-0.5 rounded font-mono transition-colors ${
                              progress === val 
                                ? 'bg-blue-600 text-white font-bold' 
                                : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
                            }`}
                          >
                            {val}%
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  {/* Completion Action */}
                  <div className="pt-2 flex items-center justify-between">
                    <span className="text-[10px] text-slate-400">
                      Giao bởi: {task.creatorName}
                    </span>

                    {!isCompleted ? (
                      <button
                        onClick={() => setConfirmCompleteTask(task)}
                        className="px-3 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 rounded-lg text-xs font-bold flex items-center gap-1 transition-colors"
                      >
                        <Check className="w-3.5 h-3.5" />
                        <span>Hoàn thành</span>
                      </button>
                    ) : (
                      <span className="text-[11px] text-emerald-600 font-bold flex items-center gap-1">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Đã nghiệm thu
                      </span>
                    )}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Confirmation Modal Hoàn thành nhiệm vụ */}
      <ConfirmationModal
        isOpen={!!confirmCompleteTask}
        title="Xác nhận Nghiệm thu Hoàn thành"
        message={`Bạn có chắc chắn muốn xác nhận nhiệm vụ "${confirmCompleteTask?.title}" đã hoàn tất 100% mục tiêu đề ra?`}
        confirmText="Xác nhận hoàn thành"
        confirmVariant="primary"
        onConfirm={handleCompleteConfirm}
        onCancel={() => setConfirmCompleteTask(null)}
      />

      {/* Modal Giao nhiệm vụ mới */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Giao nhiệm vụ trọng tâm mới</h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề nhiệm vụ *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Rà soát ngân hàng câu hỏi đề thi HK1"
                  value={taskTitle}
                  onChange={e => setTaskTitle(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả công việc chi tiết</label>
                <textarea
                  rows={3}
                  placeholder="Nội dung chỉ đạo của Ban Giám Hiệu, yêu cầu kỹ thuật và kết quả cần đạt..."
                  value={taskDescription}
                  onChange={e => setTaskDescription(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Nhóm công tác</label>
                  <select
                    value={taskCategory}
                    onChange={e => setTaskCategory(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                  >
                    <option value="academic">Chuyên môn & Khảo thí</option>
                    <option value="facility">Cơ sở vật chất & An toàn</option>
                    <option value="event">Phong trào & Sự kiện</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mức độ ưu tiên</label>
                  <select
                    value={taskPriority}
                    onChange={e => setTaskPriority(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                  >
                    <option value="medium">Bình thường</option>
                    <option value="high">Ưu tiên cao</option>
                    <option value="urgent">Khẩn cấp</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hạn chót hoàn thành *</label>
                  <input
                    type="date"
                    required
                    value={taskDueDate}
                    onChange={e => setTaskDueDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Người / Bộ phận phụ trách</label>
                  <input
                    type="text"
                    value={taskAssignee}
                    onChange={e => setTaskAssignee(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Giao nhiệm vụ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
