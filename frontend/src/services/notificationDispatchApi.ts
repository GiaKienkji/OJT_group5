export type NotificationChannel = 'in_app' | 'email' | 'sms';
export type NotificationPriority = 'low' | 'normal' | 'high' | 'urgent';
export type NotificationDeliveryStatus = 'sent' | 'failed' | 'skipped_duplicate';

export interface DispatchNotificationRequest {
  sourceModule?: string;
  title?: string;
  content?: string;
  templateCode?: string;
  templateVariables?: Record<string, string>;
  recipientUserIds?: string[];
  recipientRoles?: string[];
  channels?: NotificationChannel[];
  deduplicationKey?: string;
  deduplicationWindowMinutes?: number;
  priority?: NotificationPriority;
}

export interface NotificationDeliveryResult {
  deliveryId: string;
  recipientUserId: string;
  channel: NotificationChannel | string;
  status: NotificationDeliveryStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
  attemptedAt: string;
}

export interface DispatchNotificationResponse {
  batchId: string;
  sourceModule: string;
  resolvedTitle: string;
  resolvedContent: string;
  templateCode?: string | null;
  deduplicationKey?: string | null;
  totalRecipients: number;
  sentCount: number;
  failedCount: number;
  skippedDuplicateCount: number;
  deliveries: NotificationDeliveryResult[];
  createdAt: string;
}

export interface NotificationTemplate {
  code: string;
  name: string;
  subjectTemplate: string;
  bodyTemplate: string;
  supportedChannels: NotificationChannel[];
  requiredVariables: string[];
}

export interface NotificationChannelConfig {
  channel: NotificationChannel | string;
  displayName: string;
  enabled: boolean;
  provider: string;
  hasCredentialsConfigured: boolean;
}

export interface NotificationLogItem {
  deliveryId: string;
  batchId: string;
  sourceModule: string;
  senderUserId: string;
  recipientUserId: string;
  channel: NotificationChannel | string;
  title: string;
  status: NotificationDeliveryStatus;
  errorCode?: string | null;
  errorMessage?: string | null;
  deduplicationKey?: string | null;
  createdAt: string;
}

const TOKEN_KEY = 'soms_access_token';
const BASE_URL = '/api/notifications';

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
    let message = `Yêu cầu dịch vụ thông báo thất bại (${response.status}).`;
    try {
      const payload = (await response.json()) as { message?: string };
      if (payload?.message) {
        message = payload.message;
      }
    } catch {
      // Ignore JSON parse error on non-JSON error body
    }
    throw new Error(message);
  }
  return (await response.json()) as T;
}

export const notificationDispatchApi = {
  async dispatch(request: DispatchNotificationRequest): Promise<DispatchNotificationResponse> {
    const response = await fetch(`${BASE_URL}/dispatch`, {
      method: 'POST',
      headers: getAuthHeaders(),
      body: JSON.stringify(request),
    });
    return handleJsonResponse<DispatchNotificationResponse>(response);
  },

  async getTemplates(): Promise<NotificationTemplate[]> {
    const response = await fetch(`${BASE_URL}/templates`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<NotificationTemplate[]>(response);
  },

  async getChannels(): Promise<NotificationChannelConfig[]> {
    const response = await fetch(`${BASE_URL}/channels`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<NotificationChannelConfig[]>(response);
  },

  async getLogs(params?: {
    sourceModule?: string;
    status?: NotificationDeliveryStatus;
    limit?: number;
  }): Promise<NotificationLogItem[]> {
    const search = new URLSearchParams();
    if (params?.sourceModule) search.set('sourceModule', params.sourceModule);
    if (params?.status) search.set('status', params.status);
    if (params?.limit) search.set('limit', String(params.limit));
    const qs = search.toString();

    const response = await fetch(`${BASE_URL}/logs${qs ? `?${qs}` : ''}`, {
      method: 'GET',
      headers: getAuthHeaders(),
    });
    return handleJsonResponse<NotificationLogItem[]>(response);
  },
};
