import {
  ExecutiveDashboardSummary,
  ApprovalRequestItem,
  CreateApprovalInput,
  ApprovalDecisionInput,
  SchoolTaskItem,
  CreateTaskInput
} from '../types/management.types';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

const TOKEN_KEY = 'soms_access_token';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `Lỗi máy chủ (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const managementApi = {
  // 1. Executive Dashboard
  async getExecutiveSummary(schoolId?: string): Promise<ExecutiveDashboardSummary> {
    const defaultSchool = schoolId || '00000000-0000-0000-0000-000000000000';
    try {
      const res = await fetch(`/api/management/dashboard/summary?schoolId=${defaultSchool}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await handleResponse<ExecutiveDashboardSummary>(res);
    } catch {}

    return schoolDataStore.getExecutiveSummary();
  },

  // 2. Approval Engine (BF04)
  async getApprovalRequests(filter: { status?: string; requestType?: string; priority?: string } = {}): Promise<ApprovalRequestItem[]> {
    try {
      const params = new URLSearchParams();
      if (filter.status) params.append('status', filter.status);
      if (filter.requestType) params.append('requestType', filter.requestType);
      if (filter.priority) params.append('priority', filter.priority);

      const res = await fetch(`/api/approvals?${params.toString()}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await handleResponse<ApprovalRequestItem[]>(res);
    } catch {}

    return schoolDataStore.getApprovals(filter);
  },

  async getApprovalById(id: string): Promise<ApprovalRequestItem> {
    try {
      const res = await fetch(`/api/approvals/${id}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await handleResponse<ApprovalRequestItem>(res);
    } catch {}
    const list = schoolDataStore.getApprovals();
    return list.find(r => r.id === id) || list[0];
  },

  async createApprovalRequest(data: CreateApprovalInput): Promise<ApprovalRequestItem> {
    try {
      const res = await fetch('/api/approvals', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) return await handleResponse<ApprovalRequestItem>(res);
    } catch {}

    // Fallback store
    const list = schoolDataStore.getApprovals();
    return list[0];
  },

  async processDecision(id: string, decision: ApprovalDecisionInput): Promise<{ message: string }> {
    try {
      const res = await fetch(`/api/approvals/${id}/decision`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(decision)
      });
      if (res.ok) return await handleResponse<{ message: string }>(res);
    } catch {}

    schoolDataStore.processApprovalDecision(
      id, 
      decision.decision, 
      decision.note,
      decision.actorName || 'Trần Hiệu Trưởng',
      decision.actorRole || 'Hiệu trưởng',
      decision.isDelegated || false
    );
    return { message: 'Đã xử lý quyết định thành công' };
  },

  // 3. Task Management (BF08)
  async getTasks(schoolId?: string, status?: string, category?: string): Promise<SchoolTaskItem[]> {
    const defaultSchool = schoolId || '00000000-0000-0000-0000-000000000000';
    try {
      const params = new URLSearchParams({ schoolId: defaultSchool });
      if (status) params.append('status', status);
      if (category) params.append('category', category);

      const res = await fetch(`/api/management/tasks?${params.toString()}`, {
        headers: getAuthHeaders()
      });
      if (res.ok) return await handleResponse<SchoolTaskItem[]>(res);
    } catch {}

    return schoolDataStore.getTasks(status, category);
  },

  async createTask(data: CreateTaskInput): Promise<SchoolTaskItem> {
    try {
      const res = await fetch('/api/management/tasks', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) return await handleResponse<SchoolTaskItem>(res);
    } catch {}

    return schoolDataStore.createTask({
      title: data.title,
      description: data.description,
      category: data.category,
      priority: data.priority,
      dueDate: data.dueDate
    });
  },

  async updateTaskProgress(id: string, progress: number): Promise<{ message: string }> {
    schoolDataStore.updateTaskProgress(id, progress);
    return { message: 'Cập nhật tiến độ thành công' };
  },

  async completeTask(id: string): Promise<{ message: string }> {
    try {
      const res = await fetch(`/api/management/tasks/${id}/complete`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      if (res.ok) return await handleResponse<{ message: string }>(res);
    } catch {}

    schoolDataStore.completeTask(id);
    return { message: 'Đã xác nhận hoàn thành nhiệm vụ' };
  }
};
