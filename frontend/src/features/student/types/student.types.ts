export interface StudentGuardian {
  relationship: string; // Cha, Mẹ, Người giám hộ
  fullName: string;
  phone: string;
  email?: string;
  address?: string;
  occupation?: string;
  isPrimaryContact: boolean;
}

export interface AcademicHistoryItem {
  academicYear: string;
  className: string;
  schoolName: string;
  status: string; // Hoàn thành, Đang học
  gpa?: number;
  academicRank?: string;
  conductRank?: string;
  notes?: string;
}

export interface ProfileUpdateRequest {
  orderNo: number;
  requestContent: string;
  submittedAt: string;
  status: 'approved' | 'pending' | 'rejected';
  statusTextVi: string;
  reviewedBy?: string;
  note?: string;
}

export interface StudentAward {
  title: string;
  academicYear: string;
  issuer: string;
  type: 'award' | 'commendation';
  dateAchieved: string;
}

export interface StudentDocument {
  documentName: string;
  documentType: string;
  verifiedDate: string;
  status: 'verified' | 'pending';
  fileSize: string;
  fileUrl: string;
}

export interface StudentAccountSecurity {
  username: string;
  loginEmail: string;
  googleLinked: boolean;
  googleEmail: string;
  isVerified: boolean;
  lastLogin: string;
  currentDevice: string;
}

export interface StudentProfile {
  id: string;
  userId: string;
  studentCode: string;
  fullName: string;
  dateOfBirth?: string;
  gender: string;
  status: string;
  className: string;
  gradeLevel: string;
  academicYear: string;
  homeroomTeacher: string;
  email?: string;
  phone?: string;
  address?: string;
  schoolName: string;
  avatarUrl?: string;

  // Detailed identity & personal
  birthPlace?: string;
  nationalId?: string;
  nationalIdIssueDate?: string;
  nationalIdIssuePlace?: string;
  ministryId?: string;
  permanentAddress?: string;
  contactAddress?: string;
  studentEmail?: string;
  ethnicity?: string;
  religion?: string;
  nationality?: string;
  unionMember?: string;
  bloodType?: string;
  healthInsuranceNo?: string;
  healthStatus?: string;
  policyCategory?: string;
  scholarshipStatus?: string;
  clubsAndTalents?: string;
  emergencyContactName?: string;
  emergencyContactPhone?: string;
  previousSchool?: string;
  admissionScore?: string;

  // Academic specifics
  admissionDate?: string;
  classRoom?: string;
  combination?: string;
  studentRole?: string;

  // Sub-sections
  guardians?: StudentGuardian[];
  academicHistory?: AcademicHistoryItem[];
  updateRequests?: ProfileUpdateRequest[];
  awards?: StudentAward[];
  documents?: StudentDocument[];
  accountSecurity?: StudentAccountSecurity;
}

export interface CreateProfileUpdateRequestPayload {
  requestCategory: string;
  requestContent: string;
  reason: string;
}

export interface ChangePasswordPayload {
  currentPassword: string;
  newPassword: string;
}

export interface UpdateStudentContactPayload {
  phone?: string;
  contactAddress?: string;
  studentEmail?: string;
}

export type TimetableLessonType = 'standard' | 'test' | 'makeup' | 'extracurricular' | 'club' | 'event';

export interface TimetableTestInfo {
  testType: 'test_15m' | 'test_45m' | 'midterm' | 'final';
  testName: string; // e.g. "Kiểm tra 15 phút Đại số", "Kiểm tra 1 tiết (45p) Hình học"
  durationMinutes: number; // 15, 45, 90
  format: 'trac_nghiem' | 'tu_luan' | 'hon_hop'; // Trắc nghiệm, Tự luận, Trắc nghiệm kết hợp tự luận
  scope: string; // Phạm vi kiến thức
  materialsNeeded?: string; // Dụng cụ cần mang: máy tính Casio, thước kẻ...
}

export interface SchoolHolidayEvent {
  id: string;
  dateStr: string; // "YYYY-MM-DD"
  title: string;
  type: 'holiday' | 'festival' | 'event' | 'competition';
  badgeText: string;
  isDayOff: boolean;
  description: string;
}

export interface TimetableMaterial {
  id: string;
  title: string;
  fileType: string; // 'pdf' | 'docx' | 'pptx' | 'link' | 'video'
  fileUrl: string;
  fileSize?: string;
  uploadDate?: string;
}

export interface TimetableHomework {
  id: string;
  title: string;
  deadline: string;
  dueTime?: string;
  description?: string;
  submissionType: 'online' | 'in_class';
  submissionMethod?: 'file' | 'text' | 'link' | 'all';
  isSubmitted: boolean;
  submittedAt?: string;
  submissionText?: string;
  submissionFileName?: string;
  submissionFileSize?: string;
  submissionFileUrl?: string;
  submissionLinkUrl?: string;
  studentNote?: string;
  grade?: number;
  teacherFeedback?: string;
  notes?: string;
}

export interface SubmitHomeworkPayload {
  homeworkId: string;
  submissionType: 'file' | 'text' | 'link';
  textContent?: string;
  fileName?: string;
  fileSize?: string;
  fileUrl?: string;
  linkUrl?: string;
  studentNote?: string;
}

export interface StudentLeaveRequest {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  reason: string;
  reasonCategory: 'medical' | 'family' | 'official' | 'other';
  date: string;
  periodRange?: string;
  subjectName?: string;
  teacherName?: string;
  parentPhone?: string;
  note?: string;
  status: 'pending' | 'approved' | 'rejected';
  statusTextVi: string;
  createdAt: string;
}

export interface CreateStudentLeaveRequestInput {
  reason: string;
  reasonCategory?: 'medical' | 'family' | 'official' | 'other';
  date: string;
  periodRange?: string;
  subjectName?: string;
  teacherName?: string;
  parentPhone?: string;
  note?: string;
}

export interface StudentAttendanceDispute {
  id: string;
  studentId: string;
  attendanceDate: string;
  periodRange: string;
  subjectList?: string;
  recordedStatus: string;
  disputeType: string;
  reason: string;
  contactPhone: string;
  status: 'pending' | 'approved' | 'rejected';
  statusTextVi: string;
  resolutionNote?: string;
  createdAt: string;
}

export interface CreateAttendanceDisputeInput {
  attendanceDate: string;
  periodRange: string;
  subjectList?: string;
  recordedStatus: string;
  disputeType: string;
  reason: string;
  contactPhone: string;
}

export interface TimetableItem {
  periodNo: number;
  periodName: string;
  startTime: string;
  endTime: string;
  subjectName: string;
  subjectCode?: string;
  teacherName: string;
  teacherPhone?: string;
  teacherEmail?: string;
  roomName: string;
  isRoomChanged?: boolean; // true nếu đổi sang phòng chức năng / sân tập
  defaultRoomName?: string; // Phòng học cố định: "Phòng 302 - Nhà A"
  weekday: number; // 2 = Thứ Hai, ..., 7 = Thứ Bảy, 8 = Chủ Nhật
  isSubstitute?: boolean;
  substituteTeacherName?: string;
  note?: string;
  teacherInstructions?: string; // Dặn dò của giáo viên
  session?: 'morning' | 'afternoon';
  lessonType?: TimetableLessonType;
  testInfo?: TimetableTestInfo;
  isHolidayOrEvent?: boolean;
  eventTitle?: string;
  materials?: TimetableMaterial[];
  homeworkList?: TimetableHomework[];
}

export interface TimetableChangeNotification {
  id: string;
  title: string;
  type: 'substitute' | 'room_change';
  badgeText: string;
  description: string;
  detail: string;
  effectiveDate: string;
}

export interface AttendanceRecordItem {
  id: string;
  date: string;
  sessionName: string;
  subjectName: string;
  status: 'present' | 'excused' | 'unexcused' | 'late';
  statusTextVi: string;
  note?: string;
}

export interface AttendanceDailyDetail {
  dateFormatted: string;
  dayOfWeek: string;
  periodRange: string;
  subjectList: string;
  status: 'present' | 'late' | 'excused' | 'unexcused';
  statusTextVi: string;
  note?: string;
}

export interface AttendanceMonthlyTrend {
  monthName: string;
  presentRate: number;
  lateRate: number;
  absentRate: number;
}

export interface AttendanceWeeklyBreakdown {
  weekName: string;
  totalSessions: number;
  presentCount: number;
  lateCount: number;
  absentCount: number;
  rate: number;
}

export interface TermSummary {
  totalSessions: number;
  presentCount: number;
  presentRate: number;
  lateCount: number;
  lateRate: number;
  absentCount: number;
  absentRate: number;
}

export interface AttendanceSummary {
  totalSessions: number;
  presentCount: number;
  excusedAbsenceCount: number;
  unexcusedAbsenceCount: number;
  lateCount: number;
  attendanceRate: number;
  rateDelta?: string;
  month?: string;
  academicYear?: string;
  lastUpdated?: string;
  history: AttendanceRecordItem[];
  dailyDetails?: AttendanceDailyDetail[];
  monthlyTrends?: AttendanceMonthlyTrend[];
  weeklyBreakdowns?: AttendanceWeeklyBreakdown[];
  semesterSummary?: TermSummary;
}

export interface SubjectGrade {
  stt?: number;
  subjectName: string;
  subjectCode: string;
  ddgTx1?: string;
  ddgTx2?: string;
  ddgTx3?: string;
  ddgGk?: string;
  ddgCk?: string;
  diemTb?: string;
  scoreNumeric?: number | null;
  scoreTbFormatted?: string;
  isEvaluationOnly?: boolean;
  evaluation: string;
  evaluationBadge?: 'gioi' | 'xuat_sac' | 'dat' | 'chua_dat';
  oralScores?: number[];
  quizScores?: number[];
  midtermScores?: number[];
  finalScores?: number[];
  averageScore?: number | null;
  teacherFeedback?: string;
}

export interface GpaHistoryItem {
  termName: string;
  gpa: number;
}

export interface YearSubjectGrade {
  stt: number;
  subjectName: string;
  subjectCode: string;
  semester1Gpa: string;
  semester2Gpa: string;
  yearGpa: string;
  semester1Numeric?: number | null;
  semester2Numeric?: number | null;
  yearNumeric?: number | null;
  trend: 'up' | 'down' | 'stable';
  trendDiff: string;
  evaluation: string;
  evaluationBadge: 'gioi' | 'xuat_sac' | 'dat' | 'chua_dat';
}

export interface YearAcademicSummary {
  academicYear: string;
  className?: string;
  gradeLevel?: string;
  homeroomTeacher?: string;
  overallYearGpa: number;
  semester1Gpa: number;
  semester2Gpa: number;
  classRank: string;
  gradeRank: string;
  academicRank: string;
  conductRank: string;
  titleAward: string;
  promotionStatus: string;
  totalSubjects: number;
  passRate: string;
  teacherFeedback: string;
  subjects: YearSubjectGrade[];
}

export interface ProgressionRecord {
  academicYear: string;
  grade: string;
  className: string;
  schoolName: string;
  semester1Gpa?: number | null;
  semester2Gpa?: number | null;
  yearGpa: number;
  academicRank: string;
  conductRank: string;
  classRank: string;
  awardTitle: string;
  homeroomTeacher: string;
  teacherComment: string;
  status: 'completed' | 'in_progress';
}

export interface StudentAcademicSummary {
  academicYear: string;
  semester: string;
  className?: string;
  gradeLevel?: string;
  homeroomTeacher?: string;
  overallGpa?: number | null;
  classRank?: string;
  gradeRank?: string;
  totalSubjects?: number;
  passRate?: string;
  academicRank: string;
  conductRank: string;
  isPublished: boolean;
  subjects: SubjectGrade[];
  gpaHistory?: GpaHistoryItem[];
  yearSummary?: YearAcademicSummary;
  progressionHistory?: ProgressionRecord[];
}

export interface CalculateSubjectGradeInput {
  ddgTx1?: string;
  ddgTx2?: string;
  ddgTx3?: string;
  ddgGk?: string;
  ddgCk?: string;
  isEvaluationOnly?: boolean;
}

export interface CalculateSubjectGradeResult {
  averageScore?: number | null;
  formattedScore: string;
  evaluation: string;
  evaluationBadge: string;
}

export interface StudentGradeDispute {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  subjectCode: string;
  subjectName: string;
  academicYear: string;
  semester: string;
  gradeComponent: string;
  currentScore: string;
  expectedScore?: string;
  reason: string;
  attachmentUrl?: string;
  attachmentFileName?: string;
  status: 'pending' | 'in_review' | 'approved' | 'rejected';
  statusTextVi: string;
  resolutionNote?: string;
  newScore?: string;
  createdAt: string;
  resolvedAt?: string;
}

export interface CreateGradeDisputePayload {
  subjectCode: string;
  subjectName: string;
  academicYear: string;
  semester: string;
  gradeComponent: string;
  currentScore: string;
  expectedScore?: string;
  reason: string;
  attachmentUrl?: string;
  attachmentFileName?: string;
}

export interface SimulateGradeItemInput {
  subjectCode: string;
  gradeComponent: string;
  simulatedScore: number;
}

export interface SimulateGradesPayload {
  academicYear?: string;
  semester?: string;
  targetRank?: string; // 'xuat_sac' | 'gioi' | 'kha'
  simulatedScores: SimulateGradeItemInput[];
}

export interface SimulateSubjectResult {
  subjectCode: string;
  subjectName: string;
  currentAverage?: number | null;
  simulatedAverage?: number | null;
  averageDifference: string;
  currentEvaluation: string;
  simulatedEvaluation: string;
}

export interface SimulateGradesResult {
  currentGpa?: number | null;
  simulatedGpa?: number | null;
  gpaDifference: string;
  currentRank: string;
  predictedRank: string;
  targetRank: string;
  isTargetAchieved: boolean;
  subjectResults: SimulateSubjectResult[];
  recommendations: string[];
}

export interface AcademicAlert {
  id: string;
  type: 'warning' | 'info' | 'success' | 'danger';
  title: string;
  message: string;
  subjectCode?: string;
  subjectName?: string;
  currentScore?: number | null;
  actionSuggestion: string;
}

export interface GradeUpdateLog {
  id: string;
  subjectCode: string;
  subjectName: string;
  gradeComponent: string;
  oldScore?: string;
  newScore: string;
  updatedBy: string;
  updatedAtFormatted: string;
  note?: string;
}

export interface ExamItem {
  id: string;
  stt?: number;
  subjectName: string;
  subjectCode?: string;
  examTitle?: string;
  examType?: string; // Giữa kỳ, Cuối kỳ, Đánh giá
  examDateFormatted?: string;
  durationFormatted?: string;
  startsAt: string;
  endsAt: string;
  roomName: string;
  durationMinutes: number;
  examFormat: string;
  status: 'completed' | 'upcoming' | 'pending' | 'in_progress' | 'scheduled' | 'cancelled';
  statusTextVi?: string;
  semester?: string;
  academicYear?: string;
  invigilator?: string;
  invigilator1?: string;
  invigilator2?: string;
  studentIdNumber?: string;
  seatNumber?: number;
  totalSeats?: number;
  roomLocation?: string;
  gateOpenTime?: string;
  startExamTime?: string;
  examShift?: string;
  allowedMaterials?: string;
  allowedMaterialsList?: string[];
  prohibitedMaterialsList?: string[];
  examNotice?: string;
}

export interface ExamChecklistItem {
  id: string;
  title: string;
  description: string;
  isMandatory: boolean;
  category: 'dung_cu' | 'giay_to' | 'thoi_gian';
}

export interface ExamRegulations {
  title: string;
  circularRef: string;
  generalRules: string[];
  approvedCalculators: string[];
  prohibitedItems: string[];
  checklist: ExamChecklistItem[];
}

export interface ExamScheduleSummary {
  semester: string;
  academicYear: string;
  currentExamPeriod: string;
  totalExams: number;
  completedExams: number;
  upcomingExams: number;
  remainingExams: number;
  exams: ExamItem[];
  nextExam?: ExamItem | null;
  upcomingList: ExamItem[];
}

export interface StudentExamPostponement {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  examTitle: string;
  subjectCode: string;
  subjectName: string;
  originalExamDate: string;
  reasonCategory: 'medical' | 'family' | 'accident' | 'other';
  reason: string;
  parentPhone?: string;
  attachmentUrl?: string;
  attachmentFileName?: string;
  status: 'pending' | 'approved' | 'rejected';
  statusTextVi: string;
  makeupExamDate?: string;
  makeupRoomName?: string;
  reviewerNote?: string;
  createdAt: string;
  reviewedAt?: string;
}

export interface CreateExamPostponementPayload {
  subjectCode: string;
  subjectName: string;
  examTitle: string;
  originalExamDate: string;
  reasonCategory: 'medical' | 'family' | 'accident' | 'other';
  reason: string;
  parentPhone?: string;
  attachmentUrl?: string;
  attachmentFileName?: string;
}

export interface ExamTopicStudyItem {
  id: string;
  topicName: string;
  description: string;
  weightPercent: number;
  isCompleted: boolean;
  notes?: string;
}

export interface SubjectExamStudyPlan {
  subjectCode: string;
  subjectName: string;
  examType: string;
  examDateFormatted: string;
  examFormat: string;
  totalTopics: number;
  completedTopics: number;
  readinessPercent: number;
  syllabusDownloadUrl?: string;
  topics: ExamTopicStudyItem[];
}

export interface AnnouncementTableRow {
  col1: string;
  col2: string;
  col3: string;
  col4: string;
}

export interface AnnouncementAttachment {
  fileName: string;
  fileSize: string;
  fileType: string;
  fileUrl?: string;
  contentPreview?: string;
}

export interface AnnouncementRsvpInput {
  activityName: string;
  participationType: 'individual' | 'class_representative';
  contactPhone?: string;
  notes?: string;
}

export interface AnnouncementItem {
  id: string;
  title: string;
  body: string;
  audience: string;
  publishedAt: string;
  publishedDateFormatted?: string;
  publishedTimeFormatted?: string;
  authorName: string;
  isImportant: boolean;
  isRead: boolean;
  isBookmarked?: boolean;
  viewsCount?: number;
  category: string;
  categoryNameVi?: string;
  scope?: 'school' | 'grade' | 'class';
  scopeNameVi?: string;
  urgency?: 'urgent' | 'important' | 'normal';
  senderRole?: 'BGH' | 'GVCN' | 'DOAN_TRUONG' | 'GIAO_VU' | 'Y_TE';
  senderRoleVi?: string;
  requiresAcknowledgement?: boolean;
  isAcknowledged?: boolean;
  acknowledgedAt?: string;
  hasRsvp?: boolean;
  isRsvpSubmitted?: boolean;
  rsvpData?: {
    activityName: string;
    participationType: 'individual' | 'class_representative';
    contactPhone?: string;
    notes?: string;
    submittedAt: string;
  };
  salutation?: string;
  intro?: string;
  tableRows?: AnnouncementTableRow[];
  notes?: string[];
  attachments?: AnnouncementAttachment[];
}

export interface StudentFeeItem {
  id: string;
  title: string;
  category?: 'insurance' | 'service' | 'activity' | 'tuition' | string;
  academicYear?: string;
  semester?: string;
  amount: number;
  discount: number;
  discountReason?: string;
  finalAmount: number;
  paidAmount: number;
  remainingAmount?: number;
  amountFormatted?: string;
  dueDate?: string;
  dueDateFormatted?: string;
  status: 'paid' | 'partially_paid' | 'unpaid' | 'pending' | 'overdue';
  statusTextVi: string;
  receiptCode?: string;
  paidAt?: string;
  paidAtFormatted?: string;
  description?: string;
}

export interface StudentFeeSummary {
  academicYear?: string;
  semester?: string;
  totalPayable: number;
  totalPaid: number;
  remainingBalance: number;
  totalPayableFormatted?: string;
  totalPaidFormatted?: string;
  remainingBalanceFormatted?: string;
  feeItems: StudentFeeItem[];
}

export interface ElectronicReceipt {
  id: string;
  receiptCode: string;
  formNumber: string;
  serialNumber: string;
  studentName: string;
  studentCode: string;
  className: string;
  schoolName: string;
  schoolTaxCode: string;
  feeTitle: string;
  totalAmount: number;
  totalAmountFormatted: string;
  totalAmountInWords: string;
  paymentMethod: string;
  issuedAt: string;
  issuedAtFormatted: string;
  isDigitallySigned: boolean;
  signerName: string;
  verificationQrUrl?: string;
  pdfUrl?: string;
}

export interface CreatePaymentResponse {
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
  qrCardUrl?: string;
  checkoutUrl?: string;
  provider?: string;
  feeTitles: string[];
  createdAt: string;
  expiresAt: string;
}

export interface PaymentStatusResponse {
  transactionId: string;
  transactionCode: string;
  orderCode: number;
  status: 'pending' | 'completed' | 'failed' | 'cancelled';
  statusTextVi: string;
  amount: number;
  receiptCode?: string;
  paidAt?: string;
  paidAtFormatted?: string;
}

export interface StudentFeeExemptionRequest {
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

export interface CreateFeeExemptionInput {
  academicYear?: string;
  semester?: string;
  categoryCode?: string;
  policyType: string;
  policyTypeName?: string;
  discountPercentage?: number;
  reason: string;
  attachmentFileName?: string;
  attachmentUrl?: string;
}

export interface ReviewFeeExemptionInput {
  approve: boolean;
  reviewerName?: string;
  reviewNotes?: string;
  customDiscountAmount?: number;
}

export interface SupportRequestMessage {
  id: string;
  senderRole: 'student' | 'staff' | string;
  senderName: string;
  message: string;
  createdAt: string;
  attachmentFileName?: string;
}

export interface SupportRequestTimelineStep {
  stepKey: string;
  stepName: string;
  description?: string;
  timestamp?: string;
  isCompleted: boolean;
  isCurrent: boolean;
}

export interface SupportRequestRating {
  ratingScore: number;
  tags: string[];
  feedback?: string;
  ratedAt: string;
}

export interface SupportRequest {
  id: string;
  requestCode?: string;
  requestType: string;
  requestTypeTextVi: string;
  subject: string;
  description: string;
  department?: string;
  priority?: 'normal' | 'urgent' | string;
  status: 'pending' | 'processing' | 'resolved' | 'completed' | 'rejected' | string;
  statusTextVi: string;
  createdAt: string;
  decidedAt?: string;
  responseNote?: string;
  attachmentFileName?: string;
  assignedOfficerName?: string;
  messages?: SupportRequestMessage[];
  timeline?: SupportRequestTimelineStep[];
  rating?: SupportRequestRating;
}

export interface AddSupportRequestMessageInput {
  message: string;
  attachmentFileName?: string;
}

export interface CloseSupportRequestInput {
  ratingScore: number;
  tags?: string[];
  feedback?: string;
}

export interface ReopenSupportRequestInput {
  reason: string;
}

export interface StudentAdministrativeService {
  id: string;
  code: string;
  title: string;
  description: string;
  processingDays: number;
  icon: string;
  department: string;
  commonPurposes: string[];
  allowsElectronicDelivery: boolean;
}

export interface StudentDocumentRequest {
  id: string;
  requestCode: string;
  serviceCode: string;
  serviceTitle: string;
  studentName: string;
  studentCode: string;
  className: string;
  purpose: string;
  quantity: number;
  deliveryMethod: 'electronic' | 'in_person' | string;
  appointmentDate?: string;
  appointmentTimeSlot?: string;
  status: 'processing' | 'ready' | 'completed' | string;
  statusTextVi: string;
  documentNumber?: string;
  documentPdfContent?: string;
  rejectionReason?: string;
  createdAt: string;
  completedAt?: string;
}

export interface CreateStudentDocumentRequestInput {
  serviceCode: string;
  purpose: string;
  quantity: number;
  deliveryMethod: 'electronic' | 'in_person' | string;
  appointmentDate?: string;
  appointmentTimeSlot?: string;
  notes?: string;
  attachmentFileName?: string;
}

export interface AdministrativeFormTemplate {
  id: string;
  code: string;
  title: string;
  description: string;
  fileType: string;
  fileSize: string;
  category: string;
  downloadFileName: string;
}

export interface CreateSupportRequestInput {
  requestType: string;
  subject: string;
  description: string;
  department?: string;
  priority?: string;
  attachmentFileName?: string;
}

export interface StudentDashboardData {
  profile: StudentProfile;
  todayLessonsCount: number;
  attendanceRate: number;
  upcomingExamsCount: number;
  unreadAnnouncementsCount: number;
  todayTimetable: TimetableItem[];
  upcomingExams: ExamItem[];
  recentAnnouncements: AnnouncementItem[];
  academicSummary: StudentAcademicSummary;
  attendanceSummary?: AttendanceSummary;
  latestFee?: StudentFeeItem;
  totalUnpaidFeeBalance?: number;
  unpaidFeesCount?: number;
  currentSchoolWeek?: string;
  pendingHomeworkCount?: number;
}

export interface StudentClassInfo {
  classId: string;
  className: string;
  gradeLevel: string;
  academicYear: string;
  homeroomTeacherName: string;
  homeroomTeacherPhone?: string;
  homeroomTeacherEmail?: string;
  totalStudents: number;
  roomName: string;
}

export interface StudentTimetableNoteItem {
  id: string;
  noteId: string;
  content: string;
  isCompleted: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface StudentTimetableNote {
  id: string;
  studentId: string;
  timetableEntryId?: string;
  noteTitle: string;
  content?: string;
  subjectName?: string;
  weekday?: number;
  periodNo?: number;
  session?: 'morning' | 'afternoon';
  lessonDate?: string;
  reminderAt?: string;
  status: 'pending' | 'in_progress' | 'completed';
  createdAt: string;
  updatedAt: string;
  completedItemsCount: number;
  totalItemsCount: number;
  items: StudentTimetableNoteItem[];
}

export interface CreateStudentTimetableNoteInput {
  timetableEntryId?: string;
  noteTitle: string;
  content?: string;
  subjectName?: string;
  weekday?: number;
  periodNo?: number;
  session?: string;
  lessonDate?: string;
  reminderAt?: string;
  status?: 'pending' | 'in_progress' | 'completed';
  items?: string[];
}

export interface UpdateStudentTimetableNoteInput {
  noteTitle?: string;
  content?: string;
  subjectName?: string;
  weekday?: number;
  periodNo?: number;
  session?: string;
  lessonDate?: string;
  reminderAt?: string;
  status?: string;
}

export interface StudentNotificationPreferences {
  inAppPopupEnabled: boolean;
  inAppSoundEnabled: boolean;
  emailNotificationEnabled: boolean;
  emailDigestFrequency: 'instant_urgent' | 'daily' | 'weekly' | 'off';
  smsNotificationEnabled: boolean;
  zaloNotificationEnabled: boolean;
  subscribeExams: boolean;
  subscribeGrades: boolean;
  subscribeAttendance: boolean;
  subscribeFees: boolean;
  subscribeActivities: boolean;
  quietHoursEnabled: boolean;
  quietHoursStart: string;
  quietHoursEnd: string;
  updatedAt?: string;
}

export interface UpdateNotificationPreferencesInput {
  inAppPopupEnabled?: boolean;
  inAppSoundEnabled?: boolean;
  emailNotificationEnabled?: boolean;
  emailDigestFrequency?: string;
  smsNotificationEnabled?: boolean;
  zaloNotificationEnabled?: boolean;
  subscribeExams?: boolean;
  subscribeGrades?: boolean;
  subscribeAttendance?: boolean;
  subscribeFees?: boolean;
  subscribeActivities?: boolean;
  quietHoursEnabled?: boolean;
  quietHoursStart?: string;
  quietHoursEnd?: string;
}

export interface AnnouncementInquiry {
  id: string;
  announcementId: string;
  studentId: string;
  studentName: string;
  className: string;
  isAnonymous: boolean;
  question: string;
  createdAt: string;
  createdAtFormatted: string;
  answer?: string;
  answeredBy?: string;
  answeredAt?: string;
  answeredAtFormatted?: string;
  status: 'pending' | 'answered';
}

export interface CreateAnnouncementInquiryInput {
  question: string;
  isAnonymous: boolean;
}

// ==========================================
// Phase 3: AI Assistant & Knowledge Base
// ==========================================

export interface AiChatHistoryItem {
  role: 'user' | 'model';
  text: string;
}

export interface AiAssistantMessageInput {
  message: string;
  conversationId?: string;
  context?: string;
  history?: AiChatHistoryItem[];
}

export interface AiAssistantResponse {
  conversationId?: string;
  conversationTitle?: string;
  response: string;
  suggestedQuestions: string[];
  actionLink?: string;
  actionText?: string;
  source?: 'gemini' | 'fallback' | string;
  timestamp: string;
}

export interface AiConversationSummary {
  id: string;
  title: string;
  lastMessagePreview: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AiChatMessageDto {
  id: string;
  sender: 'user' | 'ai';
  text: string;
  actionLink?: string;
  actionText?: string;
  suggestedQuestions: string[];
  source?: string;
  timestamp: string;
}

export interface AiConversationDetail {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messages: AiChatMessageDto[];
}

export interface KnowledgeBaseArticle {
  id: string;
  title: string;
  slug: string;
  category: 'regulations' | 'exams' | 'fees' | 'administrative' | 'security' | string;
  categoryVi: string;
  summary: string;
  content: string;
  tags: string[];
  readTimeMinutes: number;
  updatedAt: string;
  helpfulCount: number;
  notHelpfulCount: number;
  userVoted?: 'helpful' | 'not_helpful' | null;
}

export interface RateKnowledgeArticleInput {
  isHelpful: boolean;
}

