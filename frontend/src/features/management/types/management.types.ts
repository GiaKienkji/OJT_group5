export interface ExecutiveDashboardSummary {
  kpis: SchoolKpis;
  attendanceToday: AttendanceMetric;
  finance: FinanceSummary;
  academicProgress: AcademicProgress;
  urgentAlerts: AlertItem[];
  pendingApprovals: ApprovalRequestItem[];
  activeTasks: SchoolTaskItem[];
  aiOperationalAlerts?: AiOperationalAlert[];
}

export interface SchoolKpis {
  totalStudents: number;
  totalTeachers: number;
  totalStaff: number;
  totalClasses: number;
  pendingApprovalsCount: number;
  activeTasksCount: number;
  overdueTasksCount: number;
}

export interface AttendanceMetric {
  presentRatePercent: number;
  totalAbsentToday: number;
  excusedAbsent: number;
  unexcusedAbsent: number;
}

export interface FinanceSummary {
  totalExpectedRevenue: number;
  totalCollectedRevenue: number;
  outstandingDebt: number;
  collectionRatePercent: number;
}

export interface AcademicProgress {
  teachingScheduleCompletedPercent: number;
  gradesEnteredPercent: number;
  upcomingExamsCount: number;
}

export interface AlertItem {
  id: string;
  type: 'info' | 'warning' | 'danger';
  title: string;
  message: string;
  timestamp: string;
  actionUrl?: string;
}

export interface RequestAttachment {
  name: string;
  size: string;
  type: string;
  url?: string;
}

export interface ApprovalRequestItem {
  id: string;
  requestCode: string;
  requestType: 
    | 'academic_year_plan' // MGT-07: Kế hoạch năm học / học kỳ
    | 'department_plan'    // MGT-08: Kế hoạch chuyên môn tổ bộ môn
    | 'teaching_assignment'// MGT-09: Phân công chuyên môn giáo viên
    | 'timetable_approval' // MGT-10: Phê duyệt thời khóa biểu
    | 'extracurricular_plan'// MGT-11: Kế hoạch hoạt động ngoại khóa
    | 'facility_purchase'  // MGT-12: Đề xuất mua sắm / sửa chữa CSVC
    | 'finance_budget'     // MGT-13: Dự toán thu chi & Tài chính
    | 'teacher_leave'      // MGT-21: Đơn xin nghỉ phép & Dạy thay
    | 'student_leave'      // MGT-22: Đơn xin nghỉ học nhiều ngày của học sinh
    | 'room_change'        // Điều chỉnh phòng học & TKB
    | 'grade_change'       // Đề xuất sửa đổi điểm số
    | string;
  requestTypeNameVi: string;
  requesterId: string;
  requesterName: string;
  requesterRole?: string;
  title: string;
  description?: string;
  payloadJson?: string;
  status: 'pending' | 'approved' | 'rejected' | 'cancelled';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  currentStep?: number;
  totalSteps?: number;
  stepNameVi?: string;
  approverRoleRequired?: string;
  delegatedToName?: string;
  delegationNote?: string;
  attachments?: RequestAttachment[];
  createdAt: string;
  finalDecisionAt?: string;
  histories: ApprovalHistoryItem[];
}

export interface ApprovalHistoryItem {
  id: string;
  action: string;
  actorName: string;
  actorRole?: string;
  stepNumber?: number;
  note?: string;
  createdAt: string;
}

export interface ApprovalDelegationItem {
  id: string;
  principalId: string;
  principalName: string;
  delegateeId: string;
  delegateeName: string;
  delegateeRole: string;
  requestTypes: string[];
  requestTypeNamesVi: string[];
  startDate: string;
  endDate: string;
  isActive: boolean;
  reason: string;
}

export interface CreateApprovalInput {
  schoolId: string;
  requestType: string;
  title: string;
  description?: string;
  payloadJson?: string;
  priority?: string;
  attachments?: RequestAttachment[];
}

export interface ApprovalDecisionInput {
  decision: 'approved' | 'rejected';
  note?: string;
  actorName?: string;
  actorRole?: string;
  isDelegated?: boolean;
}

export interface SchoolTaskItem {
  id: string;
  title: string;
  description?: string;
  category: string;
  categoryNameVi: string;
  createdBy: string;
  creatorName: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'not_started' | 'in_progress' | 'completed' | 'cancelled' | 'overdue';
  dueDate?: string;
  completedAt?: string;
  createdAt: string;
  assignments: TaskAssignmentItem[];
}

export interface TaskAssignmentItem {
  id: string;
  assigneeId: string;
  assigneeName: string;
  roleInTask: string;
  progressPercent: number;
  note?: string;
  assignedAt: string;
}

export interface CreateTaskInput {
  schoolId: string;
  title: string;
  description?: string;
  category?: string;
  priority?: string;
  dueDate?: string;
  assigneeIds: string[];
}

// MGT-29 -> MGT-32: Cảnh báo vận hành & Gợi ý điều phối từ AI
export interface AiOperationalAlert {
  id: string;
  type: 'schedule_conflict' | 'overdue_workflow' | 'high_absence' | 'substitute_suggestion';
  title: string;
  description: string;
  severity: 'warning' | 'danger' | 'info';
  suggestedAction?: {
    label: string;
    teacherName?: string;
    subject?: string;
    classRoom?: string;
    period?: string;
    actionType: 'apply_substitute' | 'resolve_conflict' | 'send_warning';
    payload?: any;
  };
  detectedAt: string;
}

// MGT-26 -> MGT-28: Thông báo toàn trường
export interface SchoolAnnouncement {
  id: string;
  title: string;
  content: string;
  priority: 'normal' | 'important' | 'urgent';
  targetAudience: 'all' | 'teachers' | 'students' | 'parents';
  targetAudienceNameVi: string;
  senderName: string;
  senderRole: string;
  createdAt: string;
  readCount: number;
  totalTargetCount: number;
  status: 'published' | 'draft';
  recentReaders?: Array<{ fullName: string; channel: string; readAt: string }>;
}

// MGT-03: Kế hoạch Giáo dục Nhà trường
export interface SchoolEducationPlan {
  id: string;
  academicYear: string;
  totalWeeks: number;
  semester1Weeks: number;
  semester2Weeks: number;
  status: 'draft' | 'approved' | 'published';
  approvedBy?: string;
  approvedAt?: string;
  qualityTargets: {
    graduationRatePercent: number;
    universityAdmissionPercent: number;
    goodConductPercent: number;
    excellentStudentsPercent: number;
  };
  subjectCurriculums: Array<{
    subjectName: string;
    grade10Periods: number;
    grade11Periods: number;
    grade12Periods: number;
    departmentName: string;
  }>;
}

// MGT-04: Phân công Chuyên môn Giáo viên
export interface TeacherAssignmentItem {
  id: string;
  teacherId: string;
  teacherName: string;
  subjectName: string;
  departmentName: string;
  isHomeroom: boolean;
  homeroomClass?: string;
  isHeadOfDept: boolean;
  standardQuota: number;
  assignedClasses: string[];
  assignedPeriods: number;
  reductionPeriods: number;
  totalPeriods: number;
  balance: number;
  status: 'balanced' | 'under_quota' | 'over_quota';
}

// MGT-06: Danh mục Lớp học & Phân công GVCN
export interface ClassRoomItem {
  id: string;
  code: string;
  name: string;
  gradeLevel: 10 | 11 | 12;
  homeroomTeacherId: string;
  homeroomTeacherName: string;
  roomLocation: string;
  studentCount: number;
  classMonitorName: string;
  academicYear: string;
  status: 'active' | 'graduated';
}

// MGT-05: Kế hoạch Tổ Chuyên môn & Kế hoạch bài dạy
export interface DepartmentPlanItem {
  id: string;
  departmentName: string;
  title: string;
  headName: string;
  semester: string;
  academicYear: string;
  submittedAt: string;
  status: 'pending' | 'approved' | 'revision_requested';
  reviewedBy?: string;
  reviewedAt?: string;
  feedback?: string;
  attachedPlansCount: number;
}
