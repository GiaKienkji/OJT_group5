import React, { useEffect, useState } from 'react';
import { 
  Plus, 
  Clock, 
  CheckCircle2, 
  User, 
  X
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { SchoolTaskItem } from '../types/management.types';
import { useToast } from '../../../context/ToastContext';

interface TaskManagementPageProps {
  initialTaskId?: string;
}

export const TaskManagementPage: React.FC<TaskManagementPageProps> = ({ initialTaskId }) => {
  const { showToast } = useToast();
  const [tasks, setTasks] = useState<SchoolTaskItem[]>([]);
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [showCreateModal, setShowCreateModal] = useState(false);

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

  const handleComplete = (taskId: string) => {
    schoolDataStore.completeTask(taskId);
    showToast('Đã xác nhận hoàn thành nhiệm vụ!', 'success');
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

  const activeCount = tasks.filter(t => t.status === 'in_progress').length;
  const completedCount = tasks.filter(t => t.status === 'completed').length;

  return (
    <div className="p-8 space-y-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Phân công & Giám sát Kế hoạch Nhà trường</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ban Giám Hiệu giao nhiệm vụ trọng tâm cho các Tổ chuyên môn, Phòng Giáo vụ và Bộ phận Quản trị thiết bị.
          </p>
        </div>

        <button
          onClick={() => setShowCreateModal(true)}
          className="px-4 py-2.5 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
        >
          <Plus className="w-4 h-4" />
          <span>Giao nhiệm vụ mới</span>
        </button>
      </div>

      {/* Filter Tabs & Category Filter */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2">
          {[
            { id: '', label: 'Tất cả nhiệm vụ' },
            { id: 'in_progress', label: 'Đang triển khai', count: activeCount },
            { id: 'completed', label: 'Đã hoàn thành', count: completedCount }
          ].map((tab) => (
            <button
              key={tab.id}
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-semibold transition-all flex items-center gap-1.5 ${
                statusFilter === tab.id
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>{tab.label}</span>
              {tab.count !== undefined && tab.count > 0 && (
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  statusFilter === tab.id ? 'bg-white text-indigo-700' : 'bg-slate-300 text-slate-700'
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
          <div className="col-span-3 py-16 text-center text-slate-400 text-xs bg-white rounded-2xl border border-slate-200">
            Không có nhiệm vụ nào trong danh mục hiện tại.
          </div>
        ) : (
          tasks.map((task) => {
            const isHighlighted = initialTaskId === task.id;
            const progress = task.assignments[0]?.progressPercent || (task.status === 'completed' ? 100 : 0);
            return (
              <div 
                key={task.id} 
                className={`bg-white p-6 rounded-2xl border shadow-xs flex flex-col justify-between space-y-4 transition-all ${
                  isHighlighted ? 'border-indigo-600 ring-2 ring-indigo-500/20' : 'border-slate-200 hover:shadow-md'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-[11px] font-bold px-2 py-0.5 rounded bg-indigo-50 text-indigo-700 border border-indigo-100">
                      {task.categoryNameVi}
                    </span>
                    <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${
                      task.status === 'completed'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-blue-100 text-blue-800'
                    }`}>
                      {task.status === 'completed' ? 'Hoàn tất' : 'Đang làm'}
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
                      <User className="w-3.5 h-3.5 text-indigo-600" />
                      <span>{task.assignments[0]?.assigneeName || 'Tổ chuyên môn'}</span>
                    </span>
                    <span className="flex items-center gap-1 text-[11px] text-slate-400 font-mono">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{task.dueDate ? new Date(task.dueDate).toLocaleDateString('vi-VN') : 'Trong tuần'}</span>
                    </span>
                  </div>

                  {/* Progress Bar & Quick Adjust Buttons */}
                  <div>
                    <div className="flex justify-between text-[11px] font-semibold text-slate-600 mb-1.5">
                      <span>Tiến độ thực hiện:</span>
                      <span className="text-indigo-600 font-bold">{progress}%</span>
                    </div>
                    <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                      <div 
                        className={`h-full rounded-full transition-all duration-300 ${
                          task.status === 'completed' ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                        style={{ width: `${progress}%` }}
                      />
                    </div>

                    {/* Interactive Quick Increment Buttons */}
                    {task.status !== 'completed' && (
                      <div className="flex items-center gap-1.5 mt-2.5">
                        <span className="text-[10px] text-slate-400 font-medium">Cập nhật nhanh:</span>
                        {[25, 50, 75, 100].map((val) => (
                          <button
                            key={val}
                            onClick={() => handleUpdateProgress(task.id, val)}
                            className={`text-[10px] px-2 py-0.5 rounded font-mono transition-colors ${
                              progress === val 
                                ? 'bg-indigo-600 text-white font-bold' 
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
                  {task.status !== 'completed' ? (
                    <button
                      onClick={() => handleComplete(task.id)}
                      className="w-full py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 font-semibold rounded-xl text-xs flex items-center justify-center gap-1.5 transition-all border border-emerald-200"
                    >
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Đánh dấu hoàn thành</span>
                    </button>
                  ) : (
                    <div className="w-full py-1.5 bg-slate-50 text-slate-400 font-medium rounded-xl text-center text-[11px]">
                      Đã nghiệm thu hoàn thành
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Modal: Giao nhiệm vụ mới */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Ban Giám Hiệu Giao Nhiệm Vụ Mới</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateTask} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Nội dung nhiệm vụ / Kế hoạch *</label>
                <input
                  type="text"
                  required
                  value={taskTitle}
                  onChange={(e) => setTaskTitle(e.target.value)}
                  placeholder="Ví dụ: Rà soát danh sách học sinh giỏi dự thi cấp Cụm..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Yêu cầu cụ thể & Chỉ đạo của BGH</label>
                <textarea
                  rows={3}
                  value={taskDescription}
                  onChange={(e) => setTaskDescription(e.target.value)}
                  placeholder="Nêu rõ mục tiêu, sản phẩm đầu ra và tiến độ báo cáo..."
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-indigo-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nhóm công tác</label>
                  <select
                    value={taskCategory}
                    onChange={(e) => setTaskCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="academic">Chuyên môn & Khảo thí</option>
                    <option value="facility">Cơ sở vật chất & An toàn</option>
                    <option value="event">Phong trào & Sự kiện</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Đơn vị / Nhân sự chủ trì</label>
                  <select
                    value={taskAssignee}
                    onChange={(e) => setTaskAssignee(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="Thầy Phạm Tổ Trưởng (Tổ Toán - Tin)">Thầy Phạm Tổ Trưởng (Tổ Toán - Tin)</option>
                    <option value="Đặng Cơ Sở Vật Chất (Quản trị CSVC)">Đặng Cơ Sở Vật Chất (Quản trị CSVC)</option>
                    <option value="Cô Hoàng Thu Hà (Bí thư Đoàn trường)">Cô Hoàng Thu Hà (Bí thư Đoàn trường)</option>
                    <option value="Thầy Lê Văn Giáo Vụ (Tổ Giáo vụ)">Thầy Lê Văn Giáo Vụ (Tổ Giáo vụ)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Mức độ ưu tiên</label>
                  <select
                    value={taskPriority}
                    onChange={(e) => setTaskPriority(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  >
                    <option value="medium">Bình thường</option>
                    <option value="high">Ưu tiên cao</option>
                    <option value="urgent">Khẩn cấp</option>
                  </select>
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Hạn chót hoàn thành</label>
                  <input
                    type="date"
                    value={taskDueDate}
                    onChange={(e) => setTaskDueDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  Phân công nhiệm vụ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
