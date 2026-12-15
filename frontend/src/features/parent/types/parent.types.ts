export interface ParentProfile {
  userId: string;
  fullName: string;
  parentTitle?: string;
  email: string;
  phone?: string | null;
  avatarUrl?: string | null;
  address?: string | null;
  schoolName: string;
  linkedChildrenCount: number;
}

export interface LinkedChild {
  canViewFinance?: boolean;
  studentId: string;
  studentCode: string;
  fullName: string;
  className: string;
  gradeLevel: string;
  academicYear: string;
  homeroomTeacher: string;
  schoolName: string;
  avatarUrl?: string | null;
  relationship: string;
  isPrimaryGuardian: boolean;
  dateOfBirth?: string;
  gender?: string;
  status?: string;
}

export interface ChildGuardian {
  relationship: string;
  fullName: string;
  phone: string;
  email?: string;
  occupation?: string;
  isPrimaryContact: boolean;
}

export interface ChildAcademicHistory {
  academicYear: string;
  className: string;
  schoolName: string;
  status: string;
  gpa: number;
  academicRank: string;
  conductRank: string;
}

export interface ChildProfileDetail extends LinkedChild {
  birthPlace?: string;
  nationalId?: string;
  permanentAddress?: string;
  contactAddress?: string;
  studentEmail?: string;
  ethnicity?: string;
  religion?: string;
  healthInsuranceNo?: string;
  bloodType?: string;
  admissionDate?: string;
  classRoom?: string;
  profileStatus?: string;
  healthNote?: string;
  age?: number;
  guardians: ChildGuardian[];
  academicHistory: ChildAcademicHistory[];
}

export interface ChildTimetableItem {
  weekday: number;
  periodNo: number;
  periodName: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  roomName: string;
  session: 'morning' | 'afternoon';
  isSubstitute?: boolean;
  substituteTeacherName?: string;
  note?: string;
}

export interface ChildSubjectGrade {
  subjectName: string;
  subjectCode: string;
  teacherName: string;
  oralScores: number[];
  quiz15MinScores: number[];
  test45MinScores: number[];
  regularScore?: number | null;
  midtermScore?: number | null;
  finalScore?: number | null;
  averageScore: number;
  evaluation: string;
  teacherComment: string;
}

export interface ChildGradesSummary {
  academicYear: string;
  semester: string;
  overallGpa: number;
  academicRank: string;
  conductRank: string;
  honorTitle?: string;
  classPosition: number;
  totalStudents: number;
  subjects: ChildSubjectGrade[];
}

export interface AttendanceRecordItem {
  date: string;
  session: string;
  status: 'present' | 'excused' | 'unexcused' | 'late' | 'absent';
  statusTextVi: string;
  subject?: string;
  reason?: string;
}

export interface ChildAttendanceSummary {
  academicYear: string;
  semester: string;
  totalSessions: number;
  presentCount: number;
  excusedAbsenceCount: number;
  unexcusedAbsenceCount: number;
  lateArrivalCount: number;
  attendanceRate: number;
  recentRecords: AttendanceRecordItem[];
}

export interface ChildExamItem {
  id: string;
  subjectName: string;
  examName: string;
  examDate: string;
  startTime: string;
  durationMinutes: number;
  roomName: string;
  seatNumber: string;
  status: 'upcoming' | 'completed';
}

export interface ChildFeeItem {
  id: string;
  feeName: string;
  category: string;
  amount: number;
  paidAmount: number;
  remainingAmount?: number;
  dueDate: string;
  status: 'paid' | 'partially_paid' | 'unpaid' | 'overdue';
  statusTextVi: string;
  receiptNumber?: string;
  paidDate?: string;
}

export interface FeePaymentHistoryItem {
  id: string;
  date: string;
  title: string;
  amount: number;
  receiptNumber?: string;
}

export interface FeeReceiptItem {
  id: string;
  receiptNumber: string;
  title: string;
  paidDate: string;
  amount: number;
  payerName?: string;
  studentName?: string;
  className?: string;
  downloadUrl?: string;
}

export interface ChildFeeSummary {
  totalAssigned: number;
  totalPaid: number;
  outstandingBalance: number;
  nearestDueDate?: string;
  feeItems: ChildFeeItem[];
  paymentHistory?: FeePaymentHistoryItem[];
  receipts?: FeeReceiptItem[];
}

export interface ParentCreatePaymentResponse {
  transactionId: string;
  transactionCode: string;
  orderCode: number;
  amount: number;
  amountFormatted: string;
  bankName: string;
  bankBin: string;
  bankAccount: string;
  accountName: string;
  transferContent: string;
  qrCodeUrl: string;
  qrCardUrl: string;
  checkoutUrl?: string;
  provider?: string;
  feeTitles: string[];
  createdAt: string;
  expiresAt: string;
}

export interface ParentPaymentStatusResponse {
  transactionId: string;
  transactionCode: string;
  orderCode: number;
  status: 'pending' | 'completed' | 'expired' | 'failed' | 'cancelled' | string;
  statusTextVi: string;
  amount: number;
  receiptCode?: string;
  paidAt?: string;
  paidAtFormatted?: string;
}

export interface ParentFeeExemptionRequest {
  id: string;
  studentId: string;
  studentName: string;
  studentCode: string;
  className: string;
  academicYear: string;
  semester: string;
  categoryCode: string;
  policyType: string;
  policyTypeName: string;
  discountPercentage: number;
  reason: string;
  attachmentUrl?: string;
  attachmentFileName?: string;
  status: 'pending' | 'approved' | 'rejected' | string;
  statusTextVi: string;
  reviewedBy?: string;
  reviewedAt?: string;
  reviewedAtFormatted?: string;
  reviewNotes?: string;
  approvedDiscountAmount: number;
  approvedDiscountAmountFormatted: string;
  createdAt: string;
  createdAtFormatted: string;
}

export interface FamilyChildFeeSummary {
  studentId: string;
  studentName: string;
  studentCode: string;
  className: string;
  totalAssigned: number;
  totalPaid: number;
  outstandingBalance: number;
  nearestDueDate: string;
  overdueCount: number;
}

export interface FamilyFeeOverview {
  totalAssigned: number;
  totalPaid: number;
  totalOutstanding: number;
  totalOverdueCount: number;
  children: FamilyChildFeeSummary[];
}

export interface ParentPaymentTransaction {
  id: string;
  transactionCode: string;
  orderCode: number;
  amount: number;
  paymentMethod: string;
  paymentMethodTextVi: string;
  status: string;
  statusTextVi: string;
  transferContent: string;
  providerTransactionId?: string;
  createdAtFormatted: string;
  paidAtFormatted?: string;
}

export interface ParentFeeNotification {
  id: string;
  type: 'overdue' | 'due_soon' | 'exemption_approved' | 'exemption_rejected' | 'pending_txn' | string;
  title: string;
  message: string;
  createdAtFormatted: string;
}

export interface ParentProcedureTimelineStep {
  label: string;
  state: 'completed' | 'active' | 'rejected' | 'pending' | string;
  timestamp?: string;
}

export interface ParentUnifiedProcedure {
  id: string;
  procedureKey: string;
  category: 'leave' | 'early_leave' | 'postponement' | 'dispute' | 'document' | 'exemption' | string;
  categoryLabel: string;
  title: string;
  description: string;
  studentId: string;
  studentName: string;
  className: string;
  status: 'pending' | 'approved' | 'rejected' | 'completed' | string;
  statusTextVi: string;
  requiresParentConfirm: boolean;
  isConfirmedByParent: boolean;
  confirmedAt?: string;
  confirmedBy?: string;
  attachmentUrl?: string;
  responseNote?: string;
  createdAtFormatted: string;
  timelineSteps: ParentProcedureTimelineStep[];
}

export interface CreateParentProcedureInput {
  category: 'leave' | 'early_leave' | 'document';
  title?: string;
  startDate?: string;
  endDate?: string;
  periodRange?: string;
  reason: string;
  documentType?: string;
  attachmentUrl?: string;
}

export interface CreateParentFeeExemptionInput {
  academicYear: string;
  semester: string;
  categoryCode: string;
  policyType: string;
  policyTypeName: string;
  discountPercentage: number;
  reason: string;
  attachmentFileName?: string;
  attachmentUrl?: string;
}

export interface AnnouncementAttachment {
  name: string;
  size: string;
  type: string;
  url: string;
}

export interface AnnouncementScheduleItem {
  subject: string;
  time: string;
  room: string;
}

export interface ParentAnnouncement {
  id: string;
  title: string;
  sender: string;
  publishedAt: string;
  summary: string;
  content: string;
  isImportant: boolean;
  isRead: boolean;
  isNew?: boolean;
  isStarred?: boolean;
  isAcknowledged?: boolean;
  acknowledgedAt?: string;
  viewsCount?: number;
  iconType?: string;
  category: string;
  categoryBadge?: string;
  categoryGroup?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachments?: AnnouncementAttachment[];
  scheduleItems?: AnnouncementScheduleItem[];
}

export interface CreateParentAnnouncementInput {
  title: string;
  sender: string;
  summary?: string;
  content: string;
  categoryGroup: string;
  isImportant: boolean;
  studentId?: string;
  academicYear?: string;
  attachments?: AnnouncementAttachment[];
}

export interface AnnouncementParentAck {
  parentName: string;
  isRead: boolean;
  readAt?: string;
  isAcknowledged: boolean;
  acknowledgedAt?: string;
}

export interface AnnouncementReadStats {
  announcementId: string;
  title: string;
  sender: string;
  publishedAt: string;
  isImportant: boolean;
  totalTargets: number;
  readCount: number;
  acknowledgedCount: number;
  readRatePercent: number;
  ackRatePercent: number;
  parentStates: AnnouncementParentAck[];
}

export interface ParentNotificationPreferences {
  receiveFeeAlerts: boolean;
  receiveProcedureAlerts: boolean;
  receiveAcademicAlerts: boolean;
  receiveActivityAlerts: boolean;
  enableWebRealtime: boolean;
  enableEmailDigest: boolean;
  enableZaloSmsUrgent: boolean;
}

export interface ParentLeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  reason: string;
  attachmentUrl?: string;
  status: 'pending' | 'submitted' | 'approved' | 'rejected' | 'cancelled';
  statusTextVi: string;
  createdAt: string;
  decidedAt?: string;
  decidedBy?: string;
  responseNote?: string;
  isConfirmedByParent?: boolean;
  confirmedAt?: string;
}

export interface CreateLeaveRequestInput {
  studentId: string;
  startDate: string;
  endDate: string;
  reason: string;
  attachmentUrl?: string;
}

export interface TeacherConversationItem {
  teacherId: string;
  teacherName: string;
  subject: string;
  role: string;
  avatarUrl: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
  isOnline: boolean;
  phoneNumber?: string;
  email?: string;
  officeRoom?: string;
}

export interface ParentTeacherMessage {
  id: string;
  studentId: string;
  teacherId?: string;
  teacherName: string;
  teacherRole: string;
  senderRole: 'parent' | 'teacher';
  message: string;
  timestamp: string;
  isRead: boolean;
  attachmentName?: string;
  attachmentSize?: string;
  attachmentUrl?: string;
}

export interface TeacherAppointment {
  id: string;
  studentId: string;
  teacherId: string;
  teacherName: string;
  teacherRole: string;
  appointmentDate: string;
  timeSlot: string;
  format: string;
  content: string;
  status: 'pending' | 'confirmed' | 'cancelled' | string;
  statusTextVi: string;
  createdAtFormatted: string;
}

export interface CreateTeacherAppointmentInput {
  studentId: string;
  teacherId: string;
  teacherName?: string;
  teacherRole?: string;
  appointmentDate: string;
  timeSlot: string;
  format: string;
  content: string;
}

export interface SupportProgressStep {
  stepName: string;
  timestamp?: string | null;
  state: 'completed' | 'active' | 'pending';
}

export interface SupportFaq {
  id: string;
  category: string;
  question: string;
  answer: string;
  sortOrder: number;
}

export interface SupportReply {
  id: string;
  requestId: string;
  senderRole: 'parent' | 'school' | string;
  senderName: string;
  content: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentSize?: string;
  createdAt: string;
}

export interface CreateSupportReplyInput {
  content: string;
  senderRole?: 'parent' | 'school';
  senderName?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentSize?: string;
}

export interface ParentSupportRequest {
  id: string;
  studentId?: string;
  studentName?: string;
  requestCode: string;
  requestType: string;
  requestTypeTextVi: string;
  subject: string;
  description: string;
  status: 'processing' | 'responded' | 'closed' | string;
  statusTextVi: string;
  createdAt: string;
  responseNote?: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentSize?: string;
  rating?: number;
  ratingComment?: string;
  progressSteps?: SupportProgressStep[];
  replies?: SupportReply[];
}

export interface CreateSupportRequestInput {
  studentId?: string;
  studentName?: string;
  requestType: string;
  subject: string;
  description: string;
  attachmentName?: string;
  attachmentUrl?: string;
  attachmentSize?: string;
}

export interface TodayPeriod {
  periodNo: number;
  periodLabel: string;
  timeRange: string;
  subjectName: string;
  roomName: string;
}

export interface ImportantEvent {
  id: string;
  dateFormatted: string;
  title: string;
  isPrimary?: boolean;
}

export interface SchoolContact {
  schoolName: string;
  phoneNumber: string;
  workingHours: string;
  email?: string;
  address?: string;
}

export interface ParentDashboardSummary {
  parent: ParentProfile;
  selectedChild: LinkedChild;
  children: LinkedChild[];
  academicPerformance: string;
  attendanceRate: string;
  outstandingFeeFormatted: string;
  outstandingFeeAmount: number;
  upcomingExamsText: string;
  todayDateText: string;
  todayTimetable: TodayPeriod[];
  recentAnnouncements: ParentAnnouncement[];
  importantEvents: ImportantEvent[];
  schoolContact: SchoolContact;
}
