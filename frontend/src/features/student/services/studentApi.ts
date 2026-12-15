import {
  StudentProfile,
  StudentDashboardData,
  StudentClassInfo,
  TimetableItem,
  TimetableChangeNotification,
  AttendanceSummary,
  StudentAcademicSummary,
  ExamItem,
  ExamScheduleSummary,
  AnnouncementItem,
  AnnouncementRsvpInput,
  StudentFeeSummary,
  ElectronicReceipt,
  CreatePaymentResponse,
  PaymentStatusResponse,
  StudentFeeExemptionRequest,
  CreateFeeExemptionInput,
  ReviewFeeExemptionInput,
  SupportRequest,
  CreateSupportRequestInput,
  StudentTimetableNote,
  StudentTimetableNoteItem,
  CreateStudentTimetableNoteInput,
  UpdateStudentTimetableNoteInput,
  StudentLeaveRequest,
  CreateStudentLeaveRequestInput,
  StudentAttendanceDispute,
  CreateAttendanceDisputeInput,
  TimetableHomework,
  SubmitHomeworkPayload,
  StudentGradeDispute,
  CreateGradeDisputePayload,
  SimulateGradesPayload,
  SimulateGradesResult,
  AcademicAlert,
  GradeUpdateLog,
  ExamRegulations,
  StudentExamPostponement,
  CreateExamPostponementPayload,
  SubjectExamStudyPlan,
  StudentNotificationPreferences,
  UpdateNotificationPreferencesInput,
  AnnouncementInquiry,
  CreateAnnouncementInquiryInput,
  SupportRequestMessage,
  AddSupportRequestMessageInput,
  CloseSupportRequestInput,
  ReopenSupportRequestInput,
  StudentAdministrativeService,
  StudentDocumentRequest,
  CreateStudentDocumentRequestInput,
  AdministrativeFormTemplate,
  AiAssistantMessageInput,
  AiAssistantResponse,
  AiConversationSummary,
  AiConversationDetail,
  KnowledgeBaseArticle,
  RateKnowledgeArticleInput
} from '../types/student.types';

const TOKEN_KEY = 'soms_access_token';
const REFRESH_KEY = 'soms_refresh_token';
const USER_KEY = 'soms_user_profile';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

let pendingRefreshPromise: Promise<boolean> | null = null;

async function tryRefreshAccessToken(): Promise<boolean> {
  if (pendingRefreshPromise) return pendingRefreshPromise;

  const refreshToken = localStorage.getItem(REFRESH_KEY);
  if (!refreshToken) return false;

  pendingRefreshPromise = (async () => {
    try {
      const refreshRes = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refreshToken })
      });
      if (!refreshRes.ok) return false;
      const data = await refreshRes.json();
      if (data?.accessToken) {
        localStorage.setItem(TOKEN_KEY, data.accessToken);
        if (data.refreshToken) localStorage.setItem(REFRESH_KEY, data.refreshToken);
        if (data.user) localStorage.setItem(USER_KEY, JSON.stringify(data.user));
        return true;
      }
      return false;
    } catch {
      return false;
    } finally {
      pendingRefreshPromise = null;
    }
  })();

  return pendingRefreshPromise;
}

async function authFetch(url: string, init: RequestInit = {}): Promise<Response> {
  const res = await fetch(url, { ...init, headers: getAuthHeaders() });
  if (res.status === 401) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      return fetch(url, { ...init, headers: getAuthHeaders() });
    }
  }
  return res;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    if (res.status === 401 && !errorBody.message) {
      throw new Error('Phiên đăng nhập đã hết hạn. Vui lòng tải lại trang hoặc đăng nhập lại.');
    }
    throw new Error(errorBody.message || `Lỗi máy chủ (${res.status})`);
  }
  return res.json() as Promise<T>;
}

export const studentApi = {
  async getProfile(): Promise<StudentProfile> {
    const res = await fetch('/api/student/me', { headers: getAuthHeaders() });
    return handleResponse<StudentProfile>(res);
  },

  async getDashboard(): Promise<StudentDashboardData> {
    const res = await fetch('/api/student/dashboard', { headers: getAuthHeaders() });
    return handleResponse<StudentDashboardData>(res);
  },

  async getClassInfo(): Promise<StudentClassInfo> {
    const res = await fetch('/api/student/class', { headers: getAuthHeaders() });
    return handleResponse<StudentClassInfo>(res);
  },

  async getTimetable(weekday?: number, session?: string, weekNo?: number, semester?: string): Promise<TimetableItem[]> {
    const params = new URLSearchParams();
    if (weekday !== undefined) params.append('weekday', weekday.toString());
    if (session) params.append('session', session);
    if (weekNo !== undefined) params.append('weekNo', weekNo.toString());
    if (semester) params.append('semester', semester);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/student/timetable${qs}`, { headers: getAuthHeaders() });
    return handleResponse<TimetableItem[]>(res);
  },

  async getTimetableChanges(): Promise<TimetableChangeNotification[]> {
    const res = await fetch('/api/student/timetable/changes', { headers: getAuthHeaders() });
    return handleResponse<TimetableChangeNotification[]>(res);
  },

  async getAttendance(semester?: string, month?: string, academicYear?: string): Promise<AttendanceSummary> {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (month) params.append('month', month);
    if (academicYear) params.append('academicYear', academicYear);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/student/attendance${qs}`, { headers: getAuthHeaders() });
    return handleResponse<AttendanceSummary>(res);
  },

  async getGrades(semester?: string, academicYear?: string): Promise<StudentAcademicSummary> {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (academicYear) params.append('academicYear', academicYear);
    const query = params.toString() ? `?${params.toString()}` : '';

    const res = await fetch(`/api/student/grades${query}`, { headers: getAuthHeaders() });
    return handleResponse<StudentAcademicSummary>(res);
  },

  async calculateSubjectGrade(input: {
    ddgTx1?: string;
    ddgTx2?: string;
    ddgTx3?: string;
    ddgGk?: string;
    ddgCk?: string;
    isEvaluationOnly?: boolean;
  }): Promise<{ averageScore?: number | null; formattedScore: string; evaluation: string; evaluationBadge: string }> {
    const res = await fetch('/api/student/grades/calculate-subject', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    return handleResponse<{ averageScore?: number | null; formattedScore: string; evaluation: string; evaluationBadge: string }>(res);
  },

  async getGradeDisputes(): Promise<StudentGradeDispute[]> {
    const res = await fetch('/api/student/grades/disputes', { headers: getAuthHeaders() });
    return handleResponse<StudentGradeDispute[]>(res);
  },

  async createGradeDispute(payload: CreateGradeDisputePayload): Promise<StudentGradeDispute> {
    const res = await fetch('/api/student/grades/disputes', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<StudentGradeDispute>(res);
  },

  async cancelGradeDispute(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/student/grades/disputes/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return handleResponse<{ success: boolean; message: string }>(res);
  },

  async simulateGrades(payload: SimulateGradesPayload): Promise<SimulateGradesResult> {
    const res = await fetch('/api/student/grades/simulate', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<SimulateGradesResult>(res);
  },

  async getAcademicAlerts(semester?: string, academicYear?: string): Promise<AcademicAlert[]> {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (academicYear) params.append('academicYear', academicYear);
    const query = params.toString() ? `?${params.toString()}` : '';

    const res = await fetch(`/api/student/grades/alerts${query}`, { headers: getAuthHeaders() });
    return handleResponse<AcademicAlert[]>(res);
  },

  async getGradeUpdateHistory(): Promise<GradeUpdateLog[]> {
    const res = await fetch('/api/student/grades/history', { headers: getAuthHeaders() });
    return handleResponse<GradeUpdateLog[]>(res);
  },

  async getExams(): Promise<ExamItem[]> {
    const res = await fetch('/api/student/exams', { headers: getAuthHeaders() });
    return handleResponse<ExamItem[]>(res);
  },

  async getExamScheduleSummary(semester?: string, academicYear?: string, examPeriod?: string): Promise<ExamScheduleSummary> {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (academicYear) params.append('academicYear', academicYear);
    if (examPeriod) params.append('examPeriod', examPeriod);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/student/exams/summary${qs}`, { headers: getAuthHeaders() });
    return handleResponse<ExamScheduleSummary>(res);
  },

  async getExamRegulations(): Promise<ExamRegulations> {
    const res = await fetch('/api/student/exams/regulations', { headers: getAuthHeaders() });
    return handleResponse<ExamRegulations>(res);
  },

  async getExamPostponements(): Promise<StudentExamPostponement[]> {
    const res = await fetch('/api/student/exams/postponements', { headers: getAuthHeaders() });
    return handleResponse<StudentExamPostponement[]>(res);
  },

  async createExamPostponement(payload: CreateExamPostponementPayload): Promise<StudentExamPostponement> {
    const res = await fetch('/api/student/exams/postponements', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<StudentExamPostponement>(res);
  },

  async cancelExamPostponement(id: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/student/exams/postponements/${id}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    return handleResponse<{ success: boolean; message: string }>(res);
  },

  async getExamStudyPlans(semester?: string, academicYear?: string): Promise<SubjectExamStudyPlan[]> {
    const params = new URLSearchParams();
    if (semester) params.append('semester', semester);
    if (academicYear) params.append('academicYear', academicYear);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/student/exams/study-plans${qs}`, { headers: getAuthHeaders() });
    return handleResponse<SubjectExamStudyPlan[]>(res);
  },

  async toggleStudyTopic(topicId: string, isCompleted: boolean): Promise<{ success: boolean }> {
    const res = await fetch('/api/student/exams/study-plans/toggle', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ topicId, isCompleted })
    });
    return handleResponse<{ success: boolean }>(res);
  },

  async getAnnouncements(): Promise<AnnouncementItem[]> {
    const res = await fetch('/api/student/announcements', { headers: getAuthHeaders() });
    return handleResponse<AnnouncementItem[]>(res);
  },

  async bookmarkAnnouncement(id: string, enabled: boolean) {
    const result = await fetch('/api/student/announcements/' + id + '/bookmark', {
      method: 'PUT', headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' }, body: JSON.stringify(enabled)
    });
    return result.ok;
  },

  async markAnnouncementAsRead(id: string): Promise<boolean> {
    const res = await fetch(`/api/student/announcements/${id}/read`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return res.ok;
  },

  async acknowledgeAnnouncement(id: string): Promise<boolean> {
    try {
      const res = await fetch(`/api/student/announcements/${id}/acknowledge`, {
        method: 'POST',
        headers: getAuthHeaders()
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async rsvpAnnouncement(id: string, payload: AnnouncementRsvpInput): Promise<boolean> {
    try {
      const res = await fetch(`/api/student/announcements/${id}/rsvp`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });
      return res.ok;
    } catch {
      return false;
    }
  },

  async getNotificationPreferences(): Promise<StudentNotificationPreferences> {
    const res = await fetch('/api/student/announcements/preferences', { headers: getAuthHeaders() });
    return handleResponse<StudentNotificationPreferences>(res);
  },

  async updateNotificationPreferences(payload: UpdateNotificationPreferencesInput): Promise<StudentNotificationPreferences> {
    const res = await fetch('/api/student/announcements/preferences', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<StudentNotificationPreferences>(res);
  },

  async getAnnouncementInquiries(announcementId: string): Promise<AnnouncementInquiry[]> {
    const res = await fetch(`/api/student/announcements/${announcementId}/questions`, { headers: getAuthHeaders() });
    return handleResponse<AnnouncementInquiry[]>(res);
  },

  async sendAnnouncementInquiry(announcementId: string, payload: CreateAnnouncementInquiryInput): Promise<AnnouncementInquiry> {
    const res = await fetch(`/api/student/announcements/${announcementId}/questions`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<AnnouncementInquiry>(res);
  },

  async getFees(academicYear?: string, semester?: string): Promise<StudentFeeSummary> {
    const params = new URLSearchParams();
    if (academicYear) params.append('academicYear', academicYear);
    if (semester) params.append('semester', semester);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/student/fees${qs}`, { headers: getAuthHeaders() });
    return handleResponse<StudentFeeSummary>(res);
  },

  async openReceiptPrint(receiptCode: string): Promise<void> {
    const target = window.open('', '_blank');
    try {
      const url = `/api/student/fees/receipts/${encodeURIComponent(receiptCode)}/print`;
      const response = await fetch(url, { headers: getAuthHeaders() });
      if (!response.ok || !target) throw new Error("Không mở được biên nhận.");
      const preview = URL.createObjectURL(await response.blob());
      target.opener = null;
      target.location.replace(preview);
      setTimeout(() => URL.revokeObjectURL(preview), 60000);
    } catch (error) {
      target?.close();
      throw error;
    }
  },

  async getFeeReceipt(receiptCode: string): Promise<ElectronicReceipt> {
    const res = await fetch(`/api/student/fees/receipts/${encodeURIComponent(receiptCode)}`, { headers: getAuthHeaders() });
    return handleResponse<ElectronicReceipt>(res);
  },

  async createPayment(feeIds?: string[], paymentMethod: string = 'vietqr'): Promise<CreatePaymentResponse> {
    const res = await fetch('/api/student/fees/create-payment', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ feeIds: feeIds || [], paymentMethod })
    });
    return handleResponse<CreatePaymentResponse>(res);
  },

  async getPaymentStatus(transactionId: string): Promise<PaymentStatusResponse> {
    const res = await fetch(`/api/student/fees/payment-status/${transactionId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse<PaymentStatusResponse>(res);
  },

  async simulateConfirmPayment(transactionId: string): Promise<{ success: boolean; orderCode: number }> {
    const res = await fetch(`/api/student/fees/simulate-confirm/${transactionId}`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse<{ success: boolean; orderCode: number }>(res);
  },

  async getFeeExemptions(): Promise<StudentFeeExemptionRequest[]> {
    const res = await fetch('/api/student/fees/exemptions', { headers: getAuthHeaders() });
    return handleResponse<StudentFeeExemptionRequest[]>(res);
  },

  async uploadFeeExemptionAttachment(file: File): Promise<{ attachmentUrl: string; attachmentFileName: string; size: number }> {
    const formData = new FormData();
    formData.append('file', file);
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch('/api/student/fees/exemptions/upload', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return handleResponse<{ attachmentUrl: string; attachmentFileName: string; size: number }>(res);
  },

  async createFeeExemption(payload: CreateFeeExemptionInput): Promise<StudentFeeExemptionRequest> {
    const res = await fetch('/api/student/fees/exemptions', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<StudentFeeExemptionRequest>(res);
  },

  async reviewFeeExemption(id: string, payload: ReviewFeeExemptionInput): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`/api/student/fees/exemptions/${id}/review`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<{ success: boolean; message: string }>(res);
  },

  async getSupportRequests(): Promise<SupportRequest[]> {
    const res = await fetch('/api/student/support-requests', { headers: getAuthHeaders() });
    return handleResponse<SupportRequest[]>(res);
  },

  async getSupportRequestDetail(id: string): Promise<SupportRequest> {
    const res = await fetch(`/api/student/support-requests/${id}`, { headers: getAuthHeaders() });
    return handleResponse<SupportRequest>(res);
  },

  async createSupportRequest(data: CreateSupportRequestInput): Promise<SupportRequest> {
    const res = await fetch('/api/student/support-requests', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<SupportRequest>(res);
  },

  async addSupportRequestMessage(id: string, payload: AddSupportRequestMessageInput): Promise<SupportRequestMessage> {
    const res = await fetch(`/api/student/support-requests/${id}/messages`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<SupportRequestMessage>(res);
  },

  async closeSupportRequest(id: string, payload: CloseSupportRequestInput): Promise<SupportRequest> {
    const res = await fetch(`/api/student/support-requests/${id}/close`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<SupportRequest>(res);
  },

  async reopenSupportRequest(id: string, payload: ReopenSupportRequestInput): Promise<SupportRequest> {
    const res = await fetch(`/api/student/support-requests/${id}/reopen`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<SupportRequest>(res);
  },

  async getAdministrativeServices(): Promise<StudentAdministrativeService[]> {
    const res = await fetch('/api/student/support-requests/services', { headers: getAuthHeaders() });
    return handleResponse<StudentAdministrativeService[]>(res);
  },

  async getDocumentRequests(): Promise<StudentDocumentRequest[]> {
    const res = await fetch('/api/student/support-requests/document-requests', { headers: getAuthHeaders() });
    return handleResponse<StudentDocumentRequest[]>(res);
  },

  async createDocumentRequest(payload: CreateStudentDocumentRequestInput): Promise<StudentDocumentRequest> {
    const res = await fetch('/api/student/support-requests/document-requests', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<StudentDocumentRequest>(res);
  },

  async getFormTemplates(): Promise<AdministrativeFormTemplate[]> {
    const res = await fetch('/api/student/support-requests/templates', { headers: getAuthHeaders() });
    return handleResponse<AdministrativeFormTemplate[]>(res);
  },

  async askAiAssistant(input: AiAssistantMessageInput): Promise<AiAssistantResponse> {
    const res = await fetch('/api/student/support-requests/ai-chat', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    return handleResponse<AiAssistantResponse>(res);
  },

  async getAiConversations(): Promise<AiConversationSummary[]> {
    const res = await fetch('/api/student/support-requests/ai-chat/conversations', {
      headers: getAuthHeaders()
    });
    return handleResponse<AiConversationSummary[]>(res);
  },

  async getAiConversationDetail(conversationId: string): Promise<AiConversationDetail> {
    const res = await fetch(`/api/student/support-requests/ai-chat/conversations/${conversationId}`, {
      headers: getAuthHeaders()
    });
    return handleResponse<AiConversationDetail>(res);
  },

  async deleteAiConversation(conversationId: string): Promise<void> {
    const res = await fetch(`/api/student/support-requests/ai-chat/conversations/${conversationId}`, {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Không thể xóa cuộc trò chuyện');
  },

  async clearAiConversations(): Promise<void> {
    const res = await fetch('/api/student/support-requests/ai-chat/conversations', {
      method: 'DELETE',
      headers: getAuthHeaders()
    });
    if (!res.ok) throw new Error('Không thể xóa lịch sử trò chuyện');
  },

  async getKnowledgeArticles(category?: string, query?: string): Promise<KnowledgeBaseArticle[]> {
    const params = new URLSearchParams();
    if (category && category !== 'all') params.append('category', category);
    if (query) params.append('query', query);
    const queryString = params.toString() ? `?${params.toString()}` : '';

    const res = await fetch(`/api/student/support-requests/knowledge-base${queryString}`, {
      headers: getAuthHeaders()
    });
    return handleResponse<KnowledgeBaseArticle[]>(res);
  },

  async getKnowledgeArticleDetail(idOrSlug: string): Promise<KnowledgeBaseArticle> {
    const res = await fetch(`/api/student/support-requests/knowledge-base/${idOrSlug}`, {
      headers: getAuthHeaders()
    });
    return handleResponse<KnowledgeBaseArticle>(res);
  },

  async rateKnowledgeArticle(articleId: string, input: RateKnowledgeArticleInput): Promise<KnowledgeBaseArticle> {
    const res = await fetch(`/api/student/support-requests/knowledge-base/${articleId}/rate`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    return handleResponse<KnowledgeBaseArticle>(res);
  },

  async submitProfileUpdateRequest(data: any): Promise<any> {
    const res = await fetch('/api/student/profile-update-requests', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<any>(res);
  },

  async updateContact(data: any): Promise<any> {
    const res = await fetch('/api/student/profile', {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<any>(res);
  },

  async uploadAvatar(file: File): Promise<{ avatarUrl: string; message?: string }> {
    const token = localStorage.getItem('soms_access_token') || sessionStorage.getItem('soms_access_token');
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch('/api/student/profile/avatar', {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return handleResponse<{ avatarUrl: string; message?: string }>(res);
  },

  async uploadFile(
    file: File,
    category: 'general' | 'homework' | 'postponements' | 'grade-disputes' | 'support' | 'exemptions' = 'general'
  ): Promise<{ url: string; fileName: string; size: number }> {
    const token = localStorage.getItem('soms_access_token') || sessionStorage.getItem('soms_access_token');
    const formData = new FormData();
    formData.append('file', file);
    const res = await fetch(`/api/student/uploads?category=${encodeURIComponent(category)}`, {
      method: 'POST',
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      body: formData
    });
    return handleResponse<{ url: string; fileName: string; size: number }>(res);
  },

  async changePassword(data: any): Promise<any> {
    const res = await fetch('/api/student/change-password', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(data)
    });
    return handleResponse<any>(res);
  },

  async verifyProfilePassword(password: string): Promise<{ verified: boolean; message: string }> {
    const res = await fetch('/api/student/profile/verify-password', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify({ password })
    });
    return handleResponse<{ verified: boolean; message: string }>(res);
  },

  // ==================== PERSONAL TIMETABLE NOTES APIs ====================
  async getNotes(filters?: { subject?: string; date?: string; weekday?: number; status?: string }): Promise<StudentTimetableNote[]> {
    const params = new URLSearchParams();
    if (filters?.subject) params.append('subject', filters.subject);
    if (filters?.date) params.append('date', filters.date);
    if (filters?.weekday !== undefined) params.append('weekday', filters.weekday.toString());
    if (filters?.status) params.append('status', filters.status);
    const qs = params.toString() ? `?${params.toString()}` : '';
    const res = await authFetch(`/api/student/timetable-notes${qs}`);
    return handleResponse<StudentTimetableNote[]>(res);
  },

  async getNotesByPeriod(weekday: number, periodNo: number, session?: string, date?: string): Promise<StudentTimetableNote[]> {
    const params = new URLSearchParams({
      weekday: weekday.toString(),
      periodNo: periodNo.toString()
    });
    if (session) params.append('session', session);
    if (date) params.append('date', date);
    const res = await authFetch(`/api/student/timetable-notes/by-period?${params.toString()}`);
    return handleResponse<StudentTimetableNote[]>(res);
  },

  async getNoteById(id: string): Promise<StudentTimetableNote> {
    const res = await authFetch(`/api/student/timetable-notes/${id}`);
    return handleResponse<StudentTimetableNote>(res);
  },

  async createNote(input: CreateStudentTimetableNoteInput): Promise<StudentTimetableNote> {
    const res = await authFetch('/api/student/timetable-notes', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    return handleResponse<StudentTimetableNote>(res);
  },

  async updateNote(id: string, input: UpdateStudentTimetableNoteInput): Promise<StudentTimetableNote> {
    const res = await authFetch(`/api/student/timetable-notes/${id}`, {
      method: 'PUT',
      body: JSON.stringify(input)
    });
    return handleResponse<StudentTimetableNote>(res);
  },

  async updateNoteStatus(id: string, status: 'pending' | 'in_progress' | 'completed'): Promise<StudentTimetableNote> {
    const res = await authFetch(`/api/student/timetable-notes/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status })
    });
    return handleResponse<StudentTimetableNote>(res);
  },

  async deleteNote(id: string): Promise<{ success: boolean; message?: string }> {
    const res = await authFetch(`/api/student/timetable-notes/${id}`, {
      method: 'DELETE'
    });
    return handleResponse<{ success: boolean; message?: string }>(res);
  },

  async addChecklistItem(noteId: string, content: string): Promise<StudentTimetableNoteItem> {
    const res = await authFetch(`/api/student/timetable-notes/${noteId}/items`, {
      method: 'POST',
      body: JSON.stringify({ content })
    });
    return handleResponse<StudentTimetableNoteItem>(res);
  },

  async updateChecklistItem(noteId: string, itemId: string, input: { content?: string; isCompleted?: boolean; orderIndex?: number }): Promise<StudentTimetableNoteItem> {
    const res = await authFetch(`/api/student/timetable-notes/${noteId}/items/${itemId}`, {
      method: 'PUT',
      body: JSON.stringify(input)
    });
    return handleResponse<StudentTimetableNoteItem>(res);
  },

  async deleteChecklistItem(noteId: string, itemId: string): Promise<{ success: boolean; message?: string }> {
    const res = await authFetch(`/api/student/timetable-notes/${noteId}/items/${itemId}`, {
      method: 'DELETE'
    });
    return handleResponse<{ success: boolean; message?: string }>(res);
  },

  async getLeaveRequests(): Promise<StudentLeaveRequest[]> {
    const res = await authFetch('/api/student/leave-requests');
    return handleResponse<StudentLeaveRequest[]>(res);
  },

  async createLeaveRequest(input: CreateStudentLeaveRequestInput): Promise<StudentLeaveRequest> {
    const res = await authFetch('/api/student/leave-requests', {
      method: 'POST',
      body: JSON.stringify(input)
    });
    return handleResponse<StudentLeaveRequest>(res);
  },

  async getStudentHomeworkList(): Promise<any[]> {
    const res = await authFetch('/api/homework/student');
    return handleResponse<any[]>(res);
  },

  async submitStudentHomeworkDb(
    assignmentId: string,
    payload: {
      submissionMethod: string;
      submissionFileName?: string;
      submissionFileSize?: string;
      submissionFileUrl?: string;
      submissionText?: string;
      submissionLink?: string;
      studentNote?: string;
    }
  ): Promise<{ success: boolean; submittedAt?: string }> {
    const res = await authFetch(`/api/homework/student/${encodeURIComponent(assignmentId)}/submit`, {
      method: 'POST',
      body: JSON.stringify(payload)
    });
    return handleResponse<{ success: boolean; submittedAt?: string }>(res);
  },

  async unsubmitStudentHomeworkDb(assignmentId: string): Promise<{ success: boolean }> {
    const res = await authFetch(`/api/homework/student/${encodeURIComponent(assignmentId)}/unsubmit`, {
      method: 'POST'
    });
    return handleResponse<{ success: boolean }>(res);
  },

  async submitHomework(payload: SubmitHomeworkPayload): Promise<TimetableHomework> {
    const res = await fetch('/api/student/homework/submit', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(payload)
    });
    return handleResponse<TimetableHomework>(res);
  },

  async unsubmitHomework(homeworkId: string): Promise<TimetableHomework> {
    const res = await fetch(`/api/student/homework/${homeworkId}/unsubmit`, {
      method: 'POST',
      headers: getAuthHeaders()
    });
    return handleResponse<TimetableHomework>(res);
  },

  async getAttendanceDisputes(): Promise<StudentAttendanceDispute[]> {
    const res = await fetch('/api/student/attendance/disputes', { headers: getAuthHeaders() });
    return handleResponse<StudentAttendanceDispute[]>(res);
  },

  async createAttendanceDispute(input: CreateAttendanceDisputeInput): Promise<StudentAttendanceDispute> {
    const res = await fetch('/api/student/attendance/disputes', {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(input)
    });
    return handleResponse<StudentAttendanceDispute>(res);
  },

  async updateLeaveRequestStatus(id: string, approve: boolean, note?: string): Promise<StudentLeaveRequest> {
    const res = await fetch(`/api/student/leave-requests/${id}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ approve, note })
    });
    return handleResponse<StudentLeaveRequest>(res);
  },

  async resolveAttendanceDispute(id: string, approve: boolean, resolutionNote?: string): Promise<StudentAttendanceDispute> {
    const res = await fetch(`/api/student/attendance/disputes/${id}/status`, {
      method: 'PUT',
      headers: getAuthHeaders(),
      body: JSON.stringify({ approve, resolutionNote })
    });
    return handleResponse<StudentAttendanceDispute>(res);
  }
};
