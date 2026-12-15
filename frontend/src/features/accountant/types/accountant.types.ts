export interface AccountantStudentFeeRecord {
  id: string;
  studentId: string;
  studentName: string;
  studentCode?: string;
  title: string;
  category: string;
  academicYear: string;
  semester: string;
  originalAmount: number;
  discountAmount: number;
  discountReason?: string;
  finalAmount: number;
  paidAmount: number;
  remainingAmount: number;
  status: string;
  statusTextVi: string;
  paymentMethod?: string;
  receiptCode?: string;
  dueDateFormatted: string;
  paidAtFormatted?: string;
  isOverdue?: boolean;
  isDueSoon?: boolean;
}

export interface AccountantCategoryBreakdown {
  category: string;
  categoryLabel: string;
  totalExpected: number;
  totalCollected: number;
  totalOutstanding: number;
}

export interface AccountantFeeOverview {
  totalExpected: number;
  totalCollected: number;
  totalOutstanding: number;
  pendingExemptionsCount: number;
  totalRecordsCount: number;
  paidRecordsCount: number;
  overdueRecordsCount: number;
  dueSoonRecordsCount: number;
  categoryBreakdown: AccountantCategoryBreakdown[];
  records: AccountantStudentFeeRecord[];
}

export interface FeeReminderResult {
  remindedCount: number;
  overdueCount: number;
  dueSoonCount: number;
  message: string;
  sentAt: string;
}

export interface AccountantFeeCategory {
  id: string;
  code: string;
  name: string;
  type: string;
  isMandatory: boolean;
  description?: string;
}

export interface AccountantFeePlan {
  id: string;
  title: string;
  categoryName: string;
  academicYear: string;
  semester: string;
  gradeLevel?: string;
  standardAmount: number;
  dueDateFormatted: string;
  isActive: boolean;
}

export interface CreateFeePlanPayload {
  feeCategoryId: string;
  title: string;
  academicYear: string;
  semester: string;
  gradeLevel?: string;
  standardAmount: number;
  dueDate: string;
  description?: string;
}
