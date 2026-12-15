import { StudentFeeExemptionRequest, ReviewFeeExemptionInput } from '../../student/types/student.types';
import {
  AccountantFeeCategory,
  AccountantFeeOverview,
  AccountantFeePlan,
  AccountantStudentFeeRecord,
  CreateFeePlanPayload,
  FeeReminderResult
} from '../types/accountant.types';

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
    const err = await res.json().catch(() => ({ message: res.statusText }));
    throw new Error(err.message || `HTTP Error ${res.status}`);
  }
  return res.json();
}

export const accountantApi = {
  async getOverview(params?: {
    academicYear?: string;
    semester?: string;
    status?: string;
    search?: string;
  }): Promise<AccountantFeeOverview> {
    const qs = new URLSearchParams();
    if (params?.academicYear) qs.set('academicYear', params.academicYear);
    if (params?.semester) qs.set('semester', params.semester);
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const queryStr = qs.toString() ? `?${qs.toString()}` : '';
    const res = await fetch(`/api/accountant/fees/overview${queryStr}`, { headers: getAuthHeaders() });
    return handleResponse<AccountantFeeOverview>(res);
  },

  async getCategories(): Promise<AccountantFeeCategory[]> {
    const res = await fetch('/api/accountant/fees/categories', { headers: getAuthHeaders() });
    return handleResponse<AccountantFeeCategory[]>(res);
  },

  async getFeePlans(): Promise<AccountantFeePlan[]> {
    const res = await fetch('/api/accountant/fees/plans', { headers: getAuthHeaders() });
    return handleResponse<AccountantFeePlan[]>(res);
  },

  async createFeePlan(payload: CreateFeePlanPayload): Promise<AccountantFeePlan> {
    const res = await fetch('/api/accountant/fees/plans', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<AccountantFeePlan>(res);
  },

  async confirmManualPayment(feeRecordId: string, note?: string): Promise<AccountantStudentFeeRecord> {
    const res = await fetch(`/api/accountant/fees/records/${feeRecordId}/manual-pay`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ note })
    });
    return handleResponse<AccountantStudentFeeRecord>(res);
  },

  async getAllExemptions(status?: string): Promise<StudentFeeExemptionRequest[]> {
    const qs = status && status !== 'all' ? `?status=${encodeURIComponent(status)}` : '';
    const res = await fetch(`/api/accountant/fees/exemptions${qs}`, { headers: getAuthHeaders() });
    return handleResponse<StudentFeeExemptionRequest[]>(res);
  },

  async reviewExemption(id: string, payload: ReviewFeeExemptionInput): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/accountant/fees/exemptions/${id}/review`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<{ success: boolean; message: string }>(res);
  },

  async exportCsv(params?: { status?: string; search?: string }): Promise<void> {
    const qs = new URLSearchParams();
    if (params?.status) qs.set('status', params.status);
    if (params?.search) qs.set('search', params.search);
    const queryStr = qs.toString() ? `?${qs.toString()}` : '';
    const response = await fetch('/api/accountant/fees/export' + queryStr, { headers: getAuthHeaders() });
    if (!response.ok) throw new Error("Không xuất được báo cáo.");
    const url = URL.createObjectURL(await response.blob());
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Bao_cao_cong_no_SOMS.csv';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  },

  async sendReminders(): Promise<FeeReminderResult> {
    const res = await fetch('/api/accountant/fees/send-reminders', {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse<FeeReminderResult>(res);
  }
};
