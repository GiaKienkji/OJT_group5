
const API_BASE = '/api';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem('soms_access_token');
  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) headers['Authorization'] = `Bearer ${token}`;
  return headers;
};

class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function extractErrorMessage(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return res.statusText || `Lỗi HTTP ${res.status}`;
    try {
      const body = JSON.parse(text) as Record<string, unknown>;
      if (typeof body === 'string') return body;
      if (typeof body.message === 'string' && body.message) return body.message;
      if (body.errors && typeof body.errors === 'object') {
        const parts: string[] = [];
        for (const [key, val] of Object.entries(body.errors as Record<string, unknown>)) {
          if (!Array.isArray(val)) continue;
          for (const msg of val) {
            if (typeof msg !== 'string') continue;
            if (msg.includes('could not be converted')) {
              parts.push(`Giá trị trường "${key.replace(/^\$\./, '')}" không đúng định dạng.`);
            } else {
              parts.push(msg);
            }
          }
        }
        if (parts.length > 0) return parts.join(' ');
      }
      if (typeof body.title === 'string' && body.title) return body.title;
    } catch {
      return text;
    }
  } catch {
    // Fallback to HTTP status below
  }
  return res.statusText || `Lỗi HTTP ${res.status}`;
}

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    throw new ApiError(await extractErrorMessage(res), res.status);
  }
  if (res.status === 204) return undefined as unknown as T;
  const ct = res.headers.get('content-type') || '';
  if (ct.includes('application/json')) return (await res.json()) as T;
  return (await res.text()) as unknown as T;
}

const request = <T>(path: string, init?: RequestInit): Promise<T> =>
  fetch(`${API_BASE}${path}`, {
    ...init,
    headers: { ...getAuthHeaders(), ...(init?.headers || {}) },
  }).then((r) => handleResponse<T>(r));

type Params = Record<string, string | number | boolean | null | undefined>;

const buildQueryString = (params?: Params): string => {
  if (!params) return '';
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== '') {
      search.set(key, String(value));
    }
  }
  const qs = search.toString();
  return qs ? `?${qs}` : '';
};

export interface FinanceMe {
  userId: string;
  fullName: string;
  phone?: string | null;
  avatarPath?: string | null;
}

export interface LookupResult {
  academicYears: { id: string; name: string; code?: string }[];
  semesters: { id: string; name: string; code: string; academicYearId: string }[];
  grades: { id: string; code: string; name: string }[];
  classes: { id: string; code: string; name: string; academicYearId: string; gradeLevelId: string }[];
  students: { id: string; code: string; name: string; classId: string; className: string }[];
}

export interface FinanceDashboard {
  totalCollected: number;
  outstandingDebt: number;
  activeCampaigns: number;
  paymentsToday: number;
  unreconciledTransactions: number;
}

export interface FeeCategory {
  id: string;
  code: string;
  name: string;
  isActive: boolean;
}
export interface FeeCategoryCreate { code: string; name: string; isActive?: boolean; }

export interface FeeCampaign {
  id: string;
  name: string;
  academicYearId: string;
  semesterId?: string | null;
  dueOn?: string | null;
  status: string;
  academicYearName?: string;
}
export interface FeeCampaignCreate {
  name: string;
  academicYearId: string;
  semesterId?: string;
  dueDate?: string;
  status?: string;
}

export interface CampaignRule {
  id: string;
  feeCategoryId: string;
  gradeLevelId?: string | null;
  classId?: string | null;
  amount: number;
  dueDate?: string | null;
}
export interface CampaignRuleSave {
  feeCategoryId: string;
  gradeLevelId?: string;
  classId?: string;
  amount: number;
  dueDate?: string;
}

export interface FeeAssignment {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  feeName: string;
  amount: number;
  discount: number;
  amountDue: number;
  amountPaid: number;
  balance: number;
  status: 'unpaid' | 'partially_paid' | 'paid';
  dueDate?: string | null;
  overdue: boolean;
  campaignId: string;
  campaignName: string;
}
export interface FeeAssignmentFilters extends Params {}

export interface WorkflowHistoryEntry {
  actorId?: string | null;
  action?: string | null;
  eventType?: string | null;
  oldStatus?: string | null;
  status?: string | null;
  newStatus?: string | null;
  note?: string | null;
  at?: string | null;
  createdAt?: string | null;
}

export interface Exemption {
  id: string;
  chargeId: string;
  studentName?: string | null;
  studentCode?: string | null;
  feeName?: string | null;
  amount: number;
  reason: string;
  status: string;
  requesterId?: string;
  createdAt?: string | null;
  decidedAt?: string | null;
  history?: WorkflowHistoryEntry[];
}
export interface ExemptionCreate { amount: number; reason: string; }
export interface ExemptionDecision { decision: 'approved' | 'rejected'; note?: string; }

export interface Notice {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  sentAt?: string | null;
}
export interface NoticeCreate { title: string; message: string; }

export interface Payment {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  className: string;
  amount: number;
  method: 'cash' | 'bank_transfer' | 'gateway';
  externalReference?: string | null;
  status: 'pending' | 'verified' | 'rejected' | 'refunded';
  paidAt?: string | null;
  recordedByName?: string | null;
  verifiedByName?: string | null;
  allocations: { chargeId: string; amount: number }[];
  adjustments: unknown[];
  history?: { actorId: string; action: string; at: string }[];
}
export interface PaymentCreate {
  studentId: string;
  amount: number;
  paymentMethod: 'cash' | 'bank_transfer' | 'gateway';
  externalReference?: string;
  paidAt?: string;
  allocations: { chargeId: string; amount: number }[];
}
export interface PaymentVerify { decision: 'verified' | 'rejected'; note?: string; }

export interface BankTransaction {
  id: string;
  source: string;
  transactionId: string;
  reference: string;
  amount: number;
  transactionAt: string;
  description?: string | null;
  paymentId?: string | null;
  importedAt?: string;
  reconciledAt?: string | null;
}
export interface BankTxImport {
  source: string;
  transactions: {
    transactionId: string;
    reference: string;
    amount: number;
    transactionAt: string;
    description?: string;
  }[];
}
export interface BankImportResult {
  importedCount: number;
  duplicateCount: number;
}
export interface ReconcileMatch { bankTransactionId: string; paymentId: string; }

export interface Adjustment {
  id: string;
  paymentId: string;
  type: 'refund' | 'correction';
  amount: number;
  reason: string;
  status: string;
  history?: WorkflowHistoryEntry[];
}
export interface AdjustmentCreate { paymentId: string; type: 'refund' | 'correction'; amount: number; reason: string; }
export interface AdjustmentDecision { decision: string; note?: string; }

export interface Receipt {
  id: string;
  paymentId: string;
  receiptCode: string;
  studentId: string;
  amount: number;
  issuedAt: string;
  snapshot?: {
    StudentName?: string;
    StudentCode?: string;
    Amount?: number;
    Method?: string;
    PaidAt?: string | null;
  } | null;
}

export type ReportRow = Record<string, unknown>;
export interface FinanceReportResponse {
  rows: ReportRow[];
  totalDue: number;
  totalPaid: number;
  totalDebt: number;
}
export interface ReportExport { reportType: string; format: string; filters: Params; }

export interface Room {
  id: string;
  code: string;
  name?: string | null;
  roomType: string;
  capacity: number;
  status: 'available' | 'maintenance' | 'closed';
}
export interface RoomCreate { code: string; name?: string; roomType: string; capacity: number; status?: string; }

export interface AssetCategory { id: string; name: string; isActive: boolean; assetCount?: number; }

export interface Asset {
  id: string;
  code: string;
  name: string;
  category: string;
  serialNumber?: string | null;
  roomId?: string | null;
  roomName?: string | null;
  status: 'working' | 'damaged' | 'maintenance' | 'retired' | 'lost';
  condition?: string | null;
  notes?: string | null;
}
export interface AssetCreate {
  code: string;
  name: string;
  category: string;
  serialNumber?: string;
  roomId?: string;
  status?: string;
  condition?: string;
  notes?: string;
}
export interface AssetAssign { assetId: string; roomId?: string; note?: string; }
export interface AssetCondition { condition: string; status: string; note?: string; }
export interface AssetHistoryRow {
  actorId?: string | null;
  operation: string;
  afterData?: unknown;
  occurredAt: string;
}

export interface Inventory {
  id: string;
  title: string;
  countedBy?: string;
  countedAt?: string | null;
}
export interface InventoryObservationDetail {
  assetId: string;
  code: string;
  name: string;
  expectedRoomId?: string | null;
  observedRoomId?: string | null;
  condition: string;
  status: string;
  present: boolean;
  discrepancy: boolean;
}
export interface InventoryDetail {
  session: Inventory;
  observations: InventoryObservationDetail[];
}
export interface InventoryResponse {
  assets: Asset[];
  sessions: Inventory[];
}
export interface InventoryCreate {
  title: string;
  observations: { assetId: string; observedRoomId?: string; condition: string; status: string; present: boolean }[];
}

export interface BorrowRequest {
  id: string;
  assetId: string;
  assetCode?: string;
  assetName?: string;
  requesterName?: string;
  purpose: string;
  dueAt?: string | null;
  status: string;
}
export interface BorrowRequestCreate { assetId: string; purpose: string; dueAt?: string; }

export interface Incident {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  reportedBy: string;
  reporterName?: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  description: string;
  status: 'open' | 'assigned' | 'in_progress' | 'resolved' | 'closed';
  reportedAt: string;
  repairId?: string | null;
  repairTitle?: string | null;
  repairStatus?: string | null;
  repairResult?: string | null;
  repairCompletedAt?: string | null;
  handlerName?: string | null;
}
export interface IncidentCreate { assetId: string; description: string; severity: 'low' | 'medium' | 'high' | 'critical'; }

export interface RepairRequest {
  id: string;
  assetId: string;
  assetCode: string;
  assetName: string;
  title: string;
  status: string;
  scheduledFor?: string | null;
  incidentId?: string | null;
  repeatIntervalMonths?: number | null;
  resultCondition?: string | null;
  resultStatus?: string | null;
  resultNotes?: string | null;
  cost?: number;
  completedAt?: string | null;
  completedBy?: string | null;
  handlerName?: string | null;
  history?: AssetHistoryRow[];
}
export interface RepairRequestCreate { incidentId: string; title: string; scheduledFor?: string; }

export interface Handler { id: string; userId: string; code: string; name: string; }
export interface RepairHandler { staffId: string; note?: string; }
export interface RepairProgress { progressNote: string; }
export interface RepairResult { result: string; cost: number; condition: string; status: string; }

export interface Maintenance {
  id: string;
  assetId: string;
  assetCode?: string;
  assetName?: string;
  title: string;
  scheduledFor?: string | null;
  repeatIntervalMonths?: number | null;
  status: string;
  handlerName?: string | null;
}
export interface MaintenanceCreate { assetId: string; title: string; maintenanceDate: string; repeatIntervalMonths?: number; }

export interface Proposal {
  id: string;
  type: string;
  title: string;
  description: string;
  quantity: number;
  estimatedCost?: number | null;
  assetId?: string | null;
  status: string;
  history?: WorkflowHistoryEntry[];
}
export interface ProposalCreate { type: string; title: string; description: string; quantity: number; estimatedCost?: number; assetId?: string; }
export interface ProposalDecision { decision: 'approved' | 'rejected'; note?: string; }

export interface FacilityStats {
  summary: {
    roomCount: number;
    assetCount: number;
    assetsNeedingRepair: number;
    openRepairRequests: number;
    maintenanceDueCount: number;
    pendingProposals: number;
  };
  incidents: { severity: string; status: string; count: number }[];
}

export const financeApi = {
  getMe: (): Promise<FinanceMe> => request<FinanceMe>('/finance/me'),
  updateMe: (body: { fullName: string; phone: string }): Promise<FinanceMe> =>
    request<FinanceMe>('/finance/me', { method: 'PUT', body: JSON.stringify(body) }),

  getLookups: (params?: Params): Promise<LookupResult> =>
    request<LookupResult>(`/finance/lookups${buildQueryString(params)}`),

  getDashboard: (): Promise<FinanceDashboard> => request<FinanceDashboard>('/finance/dashboard'),

  getFeeCategories: (): Promise<FeeCategory[]> => request<FeeCategory[]>('/finance/fee-categories'),
  createFeeCategory: (body: FeeCategoryCreate): Promise<FeeCategory> =>
    request<FeeCategory>('/finance/fee-categories', { method: 'POST', body: JSON.stringify(body) }),
  updateFeeCategory: (id: string, body: FeeCategoryCreate): Promise<FeeCategory> =>
    request<FeeCategory>(`/finance/fee-categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  getFeeCampaigns: (): Promise<FeeCampaign[]> => request<FeeCampaign[]>('/finance/fee-campaigns'),
  createFeeCampaign: (body: FeeCampaignCreate): Promise<FeeCampaign> =>
    request<FeeCampaign>('/finance/fee-campaigns', { method: 'POST', body: JSON.stringify(body) }),
  updateFeeCampaign: (id: string, body: FeeCampaignCreate): Promise<FeeCampaign> =>
    request<FeeCampaign>(`/finance/fee-campaigns/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  getCampaignRules: (campaignId: string): Promise<CampaignRule[]> =>
    request<CampaignRule[]>(`/finance/fee-campaigns/${campaignId}/rules`),
  saveCampaignRules: (campaignId: string, body: CampaignRuleSave[]): Promise<CampaignRule[]> =>
    request<CampaignRule[]>(`/finance/fee-campaigns/${campaignId}/rules`, {
      method: 'PUT',
      body: JSON.stringify(body),
    }),
  createCampaignAssignments: (
    campaignId: string,
    body: { studentIds: string[] },
  ): Promise<{ createdCount: number; duplicateCount: number }> =>
    request(`/finance/fee-campaigns/${campaignId}/assignments`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),

  getFeeAssignments: (filters?: FeeAssignmentFilters): Promise<FeeAssignment[]> =>
    request<FeeAssignment[]>(`/finance/fee-assignments${buildQueryString(filters)}`),
  getDebts: (filters?: FeeAssignmentFilters): Promise<FeeAssignment[]> =>
    request<FeeAssignment[]>(`/finance/debts${buildQueryString(filters)}`),

  getAllExemptions: (chargeId?: string): Promise<Exemption[]> =>
    request<Exemption[]>(`/finance/exemptions${buildQueryString({ chargeId })}`),
  getExemptions: (chargeId: string): Promise<Exemption[]> =>
    request<Exemption[]>(`/finance/fee-assignments/${chargeId}/exemptions`),
  createExemption: (chargeId: string, body: ExemptionCreate): Promise<Exemption[]> =>
    request<Exemption[]>(`/finance/fee-assignments/${chargeId}/exemptions`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  decideExemption: (exemptionId: string, body: ExemptionDecision): Promise<FeeAssignment> =>
    request<FeeAssignment>(`/finance/exemptions/${exemptionId}/decision`, { method: 'POST', body: JSON.stringify(body) }),

  getNotices: (campaignId: string): Promise<Notice[]> =>
    request<Notice[]>(`/finance/fee-campaigns/${campaignId}/notices`),
  createNotice: (campaignId: string, body: NoticeCreate): Promise<Notice[]> =>
    request<Notice[]>(`/finance/fee-campaigns/${campaignId}/notices`, {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  sendNotice: (noticeId: string): Promise<{ recipientCount: number; notificationIds: string[] }> =>
    request(`/finance/notices/${noticeId}/send`, { method: 'POST' }),
  sendReminder: (
    chargeId: string,
    body: { channel?: string; message?: string; requestKey?: string },
  ): Promise<{ recipientCount: number; notificationIds: string[] }> =>
    request(`/finance/debts/${chargeId}/reminder`, { method: 'POST', body: JSON.stringify(body) }),

  getPayments: (params?: { studentId?: string; status?: string }): Promise<Payment[]> =>
    request<Payment[]>(`/finance/payments${buildQueryString(params)}`),
  createPayment: (body: PaymentCreate): Promise<Payment> =>
    request<Payment>('/finance/payments', { method: 'POST', body: JSON.stringify(body) }),
  verifyPayment: (paymentId: string, body: PaymentVerify): Promise<Payment> =>
    request<Payment>(`/finance/payments/${paymentId}/verify`, { method: 'POST', body: JSON.stringify(body) }),

  getBankTransactions: (params?: { status?: string }): Promise<BankTransaction[]> =>
    request<BankTransaction[]>(`/finance/bank-transactions${buildQueryString(params)}`),
  importBankTransactions: (body: BankTxImport): Promise<BankImportResult> =>
    request<BankImportResult>('/finance/bank-transactions/import', { method: 'POST', body: JSON.stringify(body) }),
  reconcile: (matches: ReconcileMatch[]): Promise<{ matchedCount: number }> =>
    request<{ matchedCount: number }>('/finance/payments/reconcile', { method: 'POST', body: JSON.stringify({ matches }) }),

  getAdjustments: (): Promise<Adjustment[]> => request<Adjustment[]>('/finance/adjustments'),
  createAdjustment: (body: AdjustmentCreate): Promise<Adjustment> =>
    request<Adjustment>('/finance/adjustments', { method: 'POST', body: JSON.stringify(body) }),
  decideAdjustment: (id: string, body: AdjustmentDecision): Promise<{ id: string; status: string }> =>
    request(`/finance/adjustments/${id}/decision`, { method: 'POST', body: JSON.stringify(body) }),
  executeAdjustment: (id: string): Promise<unknown> =>
    request(`/finance/adjustments/${id}/execute`, { method: 'POST' }),

  getReceipt: (receiptId: string): Promise<Receipt> => request<Receipt>(`/finance/receipts/${receiptId}`),
  createReceipt: (paymentId: string): Promise<Receipt> =>
    request<Receipt>(`/finance/receipts/${paymentId}`, { method: 'POST' }),
  downloadReceipt: (receiptId: string): Promise<Blob> =>
    fetch(`${API_BASE}/finance/receipts/${receiptId}/download`, { headers: getAuthHeaders() }).then(async (r) => {
      if (!r.ok) throw new ApiError(await extractErrorMessage(r), r.status);
      return r.blob();
    }),

  getPaymentHistory: (params?: { studentId?: string }): Promise<Payment[]> =>
    request<Payment[]>(`/finance/payment-history${buildQueryString(params)}`),

  getReports: (filters?: Params): Promise<FinanceReportResponse> =>
    request<FinanceReportResponse>(`/finance/reports${buildQueryString(filters)}`),
  exportReport: (body: ReportExport): Promise<Blob> =>
    fetch(`${API_BASE}/finance/reports/export`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(async (r) => {
      if (!r.ok) throw new ApiError(await extractErrorMessage(r), r.status);
      return r.blob();
    }),
};

export const facilityApi = {
  getMe: (): Promise<FinanceMe> => request<FinanceMe>('/facility/me'),
  updateMe: (body: { fullName: string; phone: string }): Promise<FinanceMe> =>
    request<FinanceMe>('/facility/me', { method: 'PUT', body: JSON.stringify(body) }),

  getRooms: (): Promise<Room[]> => request<Room[]>('/facility/rooms'),
  createRoom: (body: RoomCreate): Promise<Room> =>
    request<Room>('/facility/rooms', { method: 'POST', body: JSON.stringify(body) }),
  updateRoom: (id: string, body: RoomCreate): Promise<Room> =>
    request<Room>(`/facility/rooms/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  getAssetCategories: (): Promise<AssetCategory[]> => request<AssetCategory[]>('/facility/assets/categories'),
  createAssetCategory: (body: { name: string; isActive?: boolean }): Promise<AssetCategory> =>
    request<AssetCategory>('/facility/assets/categories', { method: 'POST', body: JSON.stringify(body) }),
  updateAssetCategory: (id: string, body: { name: string; isActive?: boolean }): Promise<AssetCategory> =>
    request<AssetCategory>(`/facility/assets/categories/${id}`, { method: 'PUT', body: JSON.stringify(body) }),

  getAssets: (params?: { roomId?: string; category?: string; status?: string }): Promise<Asset[]> =>
    request<Asset[]>(`/facility/assets${buildQueryString(params)}`),
  createAsset: (body: AssetCreate): Promise<Asset> =>
    request<Asset>('/facility/assets', { method: 'POST', body: JSON.stringify(body) }),
  updateAsset: (id: string, body: AssetCreate): Promise<Asset> =>
    request<Asset>(`/facility/assets/${id}`, { method: 'PUT', body: JSON.stringify(body) }),
  assignAsset: (body: AssetAssign): Promise<unknown> =>
    request('/facility/assets/assign', { method: 'POST', body: JSON.stringify(body) }),
  setAssetCondition: (id: string, body: AssetCondition): Promise<Asset> =>
    request<Asset>(`/facility/assets/${id}/condition`, { method: 'POST', body: JSON.stringify(body) }),
  getAssetHistory: (id: string): Promise<AssetHistoryRow[]> =>
    request<AssetHistoryRow[]>(`/facility/assets/${id}/history`),

  getInventory: (params?: { roomId?: string; category?: string; status?: string }): Promise<InventoryResponse> =>
    request<InventoryResponse>(`/facility/inventory${buildQueryString(params)}`),
  createInventory: (body: InventoryCreate): Promise<InventoryDetail> =>
    request<InventoryDetail>('/facility/inventory', { method: 'POST', body: JSON.stringify(body) }),
  getInventoryDetail: (id: string): Promise<InventoryDetail> =>
    request<InventoryDetail>(`/facility/inventory/${id}`),

  getBorrowRequests: (): Promise<BorrowRequest[]> => request<BorrowRequest[]>('/facility/borrow-requests'),
  createBorrowRequest: (body: BorrowRequestCreate): Promise<BorrowRequest> =>
    request<BorrowRequest>('/facility/borrow-requests', { method: 'POST', body: JSON.stringify(body) }),
  handoverBorrow: (id: string, body?: { note?: string }): Promise<unknown> =>
    request(`/facility/borrow-requests/${id}/handover`, { method: 'POST', body: JSON.stringify(body || {}) }),
  returnBorrow: (id: string, body: { condition: string; status: string; note?: string }): Promise<unknown> =>
    request(`/facility/borrow-requests/${id}/return`, { method: 'POST', body: JSON.stringify(body) }),

  getIncidents: (): Promise<Incident[]> => request<Incident[]>('/facility/incidents'),
  createIncident: (body: IncidentCreate): Promise<Incident> =>
    request<Incident>('/facility/incidents', { method: 'POST', body: JSON.stringify(body) }),
  setIncidentSeverity: (
    id: string,
    body: { severity: 'low' | 'medium' | 'high' | 'critical' },
  ): Promise<Incident> =>
    request<Incident>(`/facility/incidents/${id}/severity`, { method: 'POST', body: JSON.stringify(body) }),

  getRepairRequests: (params?: { assetId?: string }): Promise<RepairRequest[]> =>
    request<RepairRequest[]>(`/facility/repair-requests${buildQueryString(params)}`),
  createRepairRequest: (body: RepairRequestCreate): Promise<RepairRequest> =>
    request<RepairRequest>('/facility/repair-requests', { method: 'POST', body: JSON.stringify(body) }),
  assignRepairHandler: (id: string, body: RepairHandler): Promise<Handler> =>
    request<Handler>(`/facility/repair-requests/${id}/handler`, { method: 'POST', body: JSON.stringify(body) }),
  addRepairProgress: (id: string, body: RepairProgress): Promise<unknown> =>
    request(`/facility/repair-requests/${id}/progress`, { method: 'POST', body: JSON.stringify(body) }),
  setRepairResult: (id: string, body: RepairResult): Promise<unknown> =>
    request(`/facility/repair-requests/${id}/result`, { method: 'POST', body: JSON.stringify(body) }),
  completeRepairRequest: (id: string): Promise<unknown> =>
    request(`/facility/repair-requests/${id}/complete`, { method: 'POST' }),

  getMaintenance: (params?: { assetId?: string; status?: string }): Promise<Maintenance[]> =>
    request<Maintenance[]>(`/facility/maintenance${buildQueryString(params)}`),
  createMaintenance: (body: MaintenanceCreate): Promise<Maintenance> =>
    request<Maintenance>('/facility/maintenance', { method: 'POST', body: JSON.stringify(body) }),
  assignMaintenanceHandler: (id: string, body: RepairHandler): Promise<Handler> =>
    request<Handler>(`/facility/maintenance/${id}/handler`, { method: 'POST', body: JSON.stringify(body) }),
  setMaintenanceResult: (id: string, body: RepairResult): Promise<unknown> =>
    request(`/facility/maintenance/${id}/result`, { method: 'POST', body: JSON.stringify(body) }),

  getProposals: (): Promise<Proposal[]> => request<Proposal[]>('/facility/proposals'),
  createProposal: (body: ProposalCreate): Promise<Proposal> =>
    request<Proposal>('/facility/proposals', { method: 'POST', body: JSON.stringify(body) }),
  decideProposal: (id: string, body: ProposalDecision): Promise<{ id: string; status: string }> =>
    request(`/facility/proposals/${id}/decision`, { method: 'POST', body: JSON.stringify(body) }),

  getRepairHistory: (params?: { assetId?: string }): Promise<RepairRequest[]> =>
    request<RepairRequest[]>(`/facility/repair-history${buildQueryString(params)}`),

  getStats: (): Promise<FacilityStats> => request<FacilityStats>('/facility/stats'),
  getHandlers: (): Promise<Handler[]> => request<Handler[]>('/facility/handlers'),

  exportReport: (body: {
    reportType: string;
    format: string;
    roomId?: string;
    category?: string;
    fromDate?: string;
    toDate?: string;
  }): Promise<Blob> =>
    fetch(`${API_BASE}/facility/reports/export`, {
      method: 'POST',
      headers: { ...getAuthHeaders(), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    }).then(async (r) => {
      if (!r.ok) throw new ApiError(await extractErrorMessage(r), r.status);
      return r.blob();
    }),
};

export { ApiError };
