export type ParentMeetingMode = 'in_person' | 'online' | 'hybrid';
export type ParentMeetingConfirmationStatus = 'attending' | 'declined' | 'delegated';

export interface CreateParentMeetingRequest {
  classId?: string | null;
  className: string;
  title: string;
  agenda?: string;
  meetingDate: string; // yyyy-MM-dd
  startTime: string;   // HH:mm
  endTime?: string | null;
  location?: string;
  meetingMode?: ParentMeetingMode;
  targetStudentIds?: string[];
}

export interface ConfirmParentMeetingRequest {
  studentId: string;
  status: ParentMeetingConfirmationStatus;
  attendeeName?: string | null;
  note?: string | null;
}

export interface ParentMeetingConfirmation {
  confirmationId: string;
  meetingId: string;
  parentUserId: string;
  studentId: string;
  status: ParentMeetingConfirmationStatus;
  attendeeName?: string | null;
  note?: string | null;
  isUpdated: boolean;
  confirmedAt: string;
  updatedAt: string;
}

export interface ParentMeeting {
  id: string;
  classId?: string | null;
  className: string;
  title: string;
  agenda: string;
  meetingDate: string;
  startTime: string;
  endTime?: string | null;
  location: string;
  meetingMode: ParentMeetingMode | string;
  createdByTeacherUserId: string;
  createdByTeacherName: string;
  targetStudentIds: string[];
  myConfirmation?: ParentMeetingConfirmation | null;
  createdAt: string;
}

export interface ParentMeetingConfirmationSummary {
  meetingId: string;
  title: string;
  className: string;
  totalTargets: number;
  attendingCount: number;
  declinedCount: number;
  delegatedCount: number;
  pendingCount: number;
  confirmations: ParentMeetingConfirmation[];
}

const TOKEN_KEY = 'soms_access_token';
const BASE_URL = '/api/parent-meetings';

const getAuthHeaders = (): Record<string, string> => {
  const token =
    typeof window !== 'undefined'
      ? localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY)
      : null;

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };

  if (token) {
    headers['Authorization'] = `Bearer ${token}`;
  }

  return headers;
};

async function handleJsonResponse<T>(response: Response): Promise<T> {
  if (!response.ok) {
    let message = `Yêu cầu họp phụ huynh thất bại (${response.status}).`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload?.message) {
        message = payload.message;
      }
    } catch {
      // Ignore parse errors on non-JSON error responses
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export const parentMeetingsApi = {
  async createMeeting(request: CreateParentMeetingRequest): Promise<ParentMeeting> {
    const response = await fetch(BASE_URL, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    });
    return handleJsonResponse<ParentMeeting>(response);
  },

  async getTeacherMeetings(): Promise<ParentMeeting[]> {
    const response = await fetch(`${BASE_URL}/my-class`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<ParentMeeting[]>(response);
  },

  async getParentMeetings(): Promise<ParentMeeting[]> {
    const response = await fetch(`${BASE_URL}/parent`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<ParentMeeting[]>(response);
  },

  async confirmAttendance(
    meetingId: string,
    request: ConfirmParentMeetingRequest
  ): Promise<ParentMeetingConfirmation> {
    const response = await fetch(`${BASE_URL}/${meetingId}/confirm`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    });
    return handleJsonResponse<ParentMeetingConfirmation>(response);
  },

  async getConfirmationSummary(meetingId: string): Promise<ParentMeetingConfirmationSummary> {
    const response = await fetch(`${BASE_URL}/${meetingId}/confirmations`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<ParentMeetingConfirmationSummary>(response);
  },
};
