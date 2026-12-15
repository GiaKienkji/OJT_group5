export type Task = {
  id: string;
  title: string;
  description?: string;
  status: string;
  creatorName: string;
  dueDate?: string;
  priority: string;
  categoryNameVi: string;
  category: string;
  assignments: { assigneeName: string; progressPercent: number | null }[];
};
export type Approval = {
  id: string;
  requestType: string;
  requestTypeNameVi: string;
  title: string;
  description?: string;
  status: string;
  requesterName: string;
  requesterId: string;
  priority: string;
  createdAt: string;
  canDecide: boolean;
  histories: { id: string; actorName: string; note?: string; action: string; createdAt: string }[];
};
export type Announcement = {
  id: string;
  title: string;
  content: string;
  targetAudienceNameVi: string;
  senderName: string;
  priority: string;
  canManage: boolean;
  totalTargetCount: number;
  readCount: number;
  createdAt: string;
  recentReaders: { fullName: string; readAt: string }[];
};
export type Summary = {
  kpis: {
    totalStudents: number;
    totalTeachers: number;
    totalStaff: number;
    totalClasses: number;
    pendingApprovalsCount: number;
    activeTasksCount: number;
    overdueTasksCount: number;
  };
  pendingApprovals: Approval[];
  activeTasks: Task[];
};
export const priorities: Record<string, string> = {
  low: 'Thấp',
  medium: 'Vừa',
  high: 'Cao',
  urgent: 'Khẩn',
  normal: 'Thông thường',
  important: 'Quan trọng',
};
export const states: Record<string, string> = {
  open: 'Chưa bắt đầu',
  todo: 'Chưa bắt đầu',
  in_progress: 'Đang làm',
  blocked: 'Tạm dừng',
  done: 'Hoàn thành',
  completed: 'Hoàn thành',
  cancelled: 'Đã hủy',
  pending: 'Chờ duyệt',
  submitted: 'Đã trình',
  in_review: 'Đang duyệt',
  approved: 'Đã duyệt',
  rejected: 'Từ chối',
  draft: 'Bản nháp',
};
export const closed = (task: Task) => ['done', 'completed', 'cancelled'].includes(task.status);
export const overdue = (task: Task) => !closed(task) && task.dueDate && new Date(task.dueDate) < new Date();
