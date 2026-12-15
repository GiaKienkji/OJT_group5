import { 
  UserItem, 
  RoleDetail, 
  SchoolConfig, 
  AcademicYearItem, 
  AuditLogItem,
  GeneralCategoryItem,
  NotificationTemplate,
  CommunicationSettings,
  BackupRecord,
  UserSessionItem
} from '../../features/admin/types/admin.types';
import { 
  ApprovalRequestItem, 
  SchoolTaskItem, 
  ExecutiveDashboardSummary,
  AiOperationalAlert,
  SchoolAnnouncement,
  ApprovalDelegationItem,
  SchoolEducationPlan,
  TeacherAssignmentItem,
  ClassRoomItem,
  DepartmentPlanItem
} from '../../features/management/types/management.types';

export interface SystemNotification {
  id: string;
  title: string;
  message: string;
  category: 'approval' | 'task' | 'system' | 'academic';
  targetTab?: string;
  targetId?: string;
  createdAt: string;
  read: boolean;
}

// Dynamic relative date helpers (auto computed relative to today)
export const getRelativeDateISO = (daysOffset: number, hours = 8, minutes = 0): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  d.setHours(hours, minutes, 0, 0);
  return d.toISOString();
};

export const getRelativeDateYMD = (daysOffset: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
};

export const getRelativeDateVN = (daysOffset: number): string => {
  const d = new Date();
  d.setDate(d.getDate() + daysOffset);
  const dd = String(d.getDate()).padStart(2, '0');
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const yyyy = d.getFullYear();
  return `${dd}/${mm}/${yyyy}`;
};

const STORAGE_KEY_PREFIX = 'soms_v5_';

const initialUsers: UserItem[] = [
  { id: 'u1', fullName: 'Trần Hiệu Trưởng', email: 'bgh@soms.edu.vn', phone: '0988333444', status: 'active', roles: ['school_management'], roleNamesVi: ['Ban Giám Hiệu'], createdAt: '2025-08-10T08:00:00Z' },
  { id: 'u2', fullName: 'Lê Phó Hiệu Trưởng', email: 'phohieutruong@soms.edu.vn', phone: '0988333555', status: 'active', roles: ['school_management'], roleNamesVi: ['Ban Giám Hiệu'], createdAt: '2025-08-11T08:00:00Z' },
  { id: 'u3', fullName: 'Nguyễn Quản Trị', email: 'admin@soms.edu.vn', phone: '0988111222', avatarPath: 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face', status: 'active', roles: ['system_admin'], roleNamesVi: ['Quản trị hệ thống'], createdAt: '2025-08-12T08:00:00Z' },
  { id: 'u4', fullName: 'Lê Văn Giáo Vụ', email: 'giaovu@soms.edu.vn', phone: '0988555666', status: 'active', roles: ['academic_affairs'], roleNamesVi: ['Giáo vụ'], createdAt: '2025-08-15T08:00:00Z' },
  { id: 'u5', fullName: 'Phạm Tổ Trưởng', email: 'totruong@soms.edu.vn', phone: '0988777888', status: 'active', roles: ['head_of_department'], roleNamesVi: ['Tổ trưởng chuyên môn'], createdAt: '2025-08-16T08:00:00Z' },
  { id: 'u6', fullName: 'Nguyễn Thị Mai', email: 'giaovien@soms.edu.vn', phone: '0988999000', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên (gồm GVCN)'], createdAt: '2025-08-17T08:00:00Z' },
  { id: 'u7', fullName: 'Vũ Tuấn Anh', email: 'tuananh.gv@soms.edu.vn', phone: '0988999111', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên (gồm GVCN)'], createdAt: '2025-08-18T08:00:00Z' },
  { id: 'u8', fullName: 'Hoàng Thu Hà', email: 'thuha.gvcn@soms.edu.vn', phone: '0988999222', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên (gồm GVCN)'], createdAt: '2025-08-19T08:00:00Z' },
  { id: 'u9', fullName: 'Vũ Kế Toán', email: 'ketoan@soms.edu.vn', phone: '0912111222', status: 'active', roles: ['accountant'], roleNamesVi: ['Kế toán'], createdAt: '2025-08-20T08:00:00Z' },
  { id: 'u10', fullName: 'Đặng Cơ Sở Vật Chất', email: 'csvc@soms.edu.vn', phone: '0912333444', status: 'active', roles: ['facility_staff'], roleNamesVi: ['Nhân viên CSVC'], createdAt: '2025-08-21T08:00:00Z' },
  { id: 'u11', fullName: 'Nguyễn Văn An', email: 'hocsinh@soms.edu.vn', phone: '0912555666', status: 'active', roles: ['student'], roleNamesVi: ['Học sinh'], createdAt: '2025-09-01T08:00:00Z' },
  { id: 'u12', fullName: 'Nguyễn Văn Ba', email: 'phuhuynh@soms.edu.vn', phone: '0912777888', status: 'active', roles: ['parent'], roleNamesVi: ['Phụ huynh'], createdAt: '2025-09-01T08:00:00Z' }
];

const initialRoles: RoleDetail[] = [
  { 
    code: 'system_admin', 
    nameVi: 'Quản trị hệ thống', 
    description: 'Quản trị kỹ thuật, tài khoản người dùng, phân quyền RBAC, cấu hình niên khóa và an toàn hệ thống', 
    userCount: 1, 
    permissionCodes: [
      'users.read', 'users.create', 'users.update', 'users.deactivate', 'users.reset_password', 
      'users.import_csv', 'users.export', 'roles.manage', 'school.configure', 'categories.manage', 
      'integrations.configure', 'system.backup_restore', 'audit_logs.read', 'sessions.manage', 'health.view'
    ] 
  },
  { 
    code: 'school_management', 
    nameVi: 'Ban Giám Hiệu', 
    description: 'Chỉ đạo điều hành toàn diện nhà trường, phê duyệt tờ trình điện tử, quản lý kế hoạch và báo cáo', 
    userCount: 2, 
    permissionCodes: [
      'operations.view', 'organization.view', 'staff.view', 'students_stats.view', 'academic_plans.review', 
      'workflow.approve', 'timetables.approve', 'leave_requests.approve', 'facilities.approve_purchase', 
      'attendance.view_school', 'grades.monitor_progress', 'tasks.manage_school', 'announcements.publish_school', 
      'ai_dispatch.manage', 'reports.export_official'
    ] 
  },
  { 
    code: 'academic_affairs', 
    nameVi: 'Giáo vụ', 
    description: 'Quản lý hồ sơ học sinh, phân công lớp học, xây dựng dự thảo TKB và lịch kiểm tra', 
    userCount: 1, 
    permissionCodes: ['students.manage', 'classes.manage', 'subjects.manage', 'teaching_assignments.manage', 'timetables.draft', 'timetables.publish', 'exams.manage'] 
  },
  { 
    code: 'head_of_department', 
    nameVi: 'Tổ trưởng chuyên môn', 
    description: 'Quản lý sinh hoạt tổ, duyệt giáo án, thẩm định đề thi và điều phối dạy thay', 
    userCount: 1, 
    permissionCodes: ['dept_teachers.view', 'dept_assignments.view', 'dept_timetables.view', 'dept_tasks.manage'] 
  },
  { 
    code: 'teacher', 
    nameVi: 'Giáo viên (gồm GVCN)', 
    description: 'Điểm danh hằng ngày, nhập sổ điểm điện tử, nhận xét học bạ và quản lý lớp chủ nhiệm', 
    userCount: 3, 
    permissionCodes: ['teaching_schedule.view', 'assigned_classes.view', 'attendance.record', 'grades.enter', 'leave_requests.create', 'homeroom.class_view'] 
  },
  { 
    code: 'accountant', 
    nameVi: 'Kế toán', 
    description: 'Quản lý danh mục thu, phát hành thông báo học phí và đối soát thanh toán', 
    userCount: 1, 
    permissionCodes: ['fee_categories.manage', 'fee_campaigns.manage', 'payments.record', 'payments.reconcile', 'debts.track'] 
  },
  { 
    code: 'facility_staff', 
    nameVi: 'Nhân viên CSVC', 
    description: 'Quản lý thiết bị phòng học, phòng thí nghiệm, theo dõi bảo trì và kiểm định an toàn', 
    userCount: 1, 
    permissionCodes: ['rooms.manage', 'assets.manage', 'repairs.manage'] 
  },
  { 
    code: 'student', 
    nameVi: 'Học sinh', 
    description: 'Xem thời khóa biểu, tra cứu điểm số, theo dõi điểm danh và lịch thi cá nhân', 
    userCount: 1, 
    permissionCodes: ['student_profile.view', 'student_timetable.view', 'student_grades.view', 'student_attendance.view'] 
  },
  { 
    code: 'parent', 
    nameVi: 'Phụ huynh', 
    description: 'Theo dõi quá trình rèn luyện, kết quả học tập của con, nộp đơn xin nghỉ và đóng học phí', 
    userCount: 1, 
    permissionCodes: ['parent_children.view', 'parent_academics.view', 'parent_leave.submit'] 
  }
];

const initialApprovals: ApprovalRequestItem[] = [
  {
    id: 'app-01',
    requestCode: 'PT-2026-081',
    requestType: 'teacher_leave',
    requestTypeNameVi: 'Đơn xin nghỉ phép & Dạy thay (MGT-21)',
    requesterId: 'u6',
    requesterName: 'Nguyễn Thị Mai',
    requesterRole: 'Giáo viên môn Toán',
    title: 'Đơn xin nghỉ phép ốm & đề xuất GV dạy thay môn Toán lớp 11A1',
    description: 'Kính gửi Ban Giám hiệu nhà trường,\nTôi xin phép nghỉ 2 ngày do bị sốt phát ban cần điều trị theo chỉ định của bác sĩ.\nĐể không ảnh hưởng đến tiến độ chương trình, Tổ chuyên môn Toán - Tin đã thống nhất cử Thầy Vũ Tuấn Anh dạy thay 04 tiết tại lớp 11A1 và 11A2.',
    status: 'pending',
    priority: 'high',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Chờ Ban Giám Hiệu phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Giay_xac_nhan_y_te_bv_da_khoa.pdf', size: '1.2 MB', type: 'pdf' }
    ],
    createdAt: getRelativeDateISO(-1, 7, 30),
    histories: [
      { id: 'h1', action: 'KHỞI_TẠO', actorName: 'Cô Nguyễn Thị Mai', actorRole: 'Giáo viên môn Toán', stepNumber: 1, note: 'Gửi đơn kèm giấy xác nhận của cơ sở y tế', createdAt: getRelativeDateISO(-1, 7, 30) },
      { id: 'h2', action: 'TỔ_CHUYÊN_MÔN_DUYỆT', actorName: 'Thầy Phạm Tổ Trưởng', actorRole: 'Tổ trưởng Toán - Tin', stepNumber: 1, note: 'Tổ Toán - Tin đã phân công thầy Vũ Tuấn Anh dạy thay đủ 4 tiết', createdAt: getRelativeDateISO(-1, 8, 0) }
    ]
  },
  {
    id: 'app-02',
    requestCode: 'PT-2026-082',
    requestType: 'room_change',
    requestTypeNameVi: 'Điều chỉnh phòng học & TKB',
    requesterId: 'u4',
    requesterName: 'Lê Văn Giáo Vụ',
    requesterRole: 'Tổ Giáo vụ',
    title: 'Tờ trình mượn Phòng Thí nghiệm Hóa học 12A1 cho tiết dạy thực hành',
    description: 'Kính gửi Ban Giám hiệu,\nPhòng Giáo vụ đề xuất chuyển tiết 3 sáng thứ Năm của lớp 12A1 từ Phòng học lý thuyết 302 sang Phòng Thí nghiệm Hóa học để giáo viên tổ chức bài thực hành pha chế dung dịch chuẩn bị kiểm tra giữa kỳ.\nBộ phận CSVC đã kiểm tra và xác nhận phòng thực hành trống và đầy đủ hóa chất an toàn.',
    status: 'pending',
    priority: 'medium',
    currentStep: 1,
    totalSteps: 2,
    stepNameVi: 'Chờ Ban Giám Hiệu xem xét',
    approverRoleRequired: 'school_management',
    createdAt: getRelativeDateISO(-1, 15, 20),
    histories: [
      { id: 'h3', action: 'KHỞI_TẠO', actorName: 'Lê Văn Giáo Vụ', actorRole: 'Giáo vụ', stepNumber: 1, note: 'Đã rà soát lịch phòng thí nghiệm trên phần mềm', createdAt: getRelativeDateISO(-1, 15, 20) }
    ]
  },
  {
    id: 'app-03',
    requestCode: 'PT-2026-083',
    requestType: 'facility_purchase',
    requestTypeNameVi: 'Bảo trì & Mua sắm CSVC (MGT-12)',
    requesterId: 'u10',
    requesterName: 'Đặng Cơ Sở Vật Chất',
    requesterRole: 'Quản trị thiết bị & CSVC',
    title: 'Phiếu đề xuất sửa chữa thay thế máy chiếu và đèn LED phòng Tin học 02',
    description: 'Kính gửi Ban Giám hiệu,\nQua kiểm tra định kỳ trước tuần hội giảng, máy chiếu tại Phòng Tin học 02 bị mờ bóng hình và 02 bóng đèn LED hành lang tầng 2 khu B bị chập điện.\nBộ phận CSVC đề xuất mua thay thế 01 bóng đèn máy chiếu Epson và 02 máng đèn LED.\nDự toán kinh phí: 1.850.000 VNĐ (trích từ quỹ bảo trì thiết bị thường xuyên học kỳ I).',
    status: 'pending',
    priority: 'medium',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Chờ Phó Hiệu trưởng (Ủy quyền) phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Bang_bao_gia_thiet_bi_tin_hoc.xlsx', size: '420 KB', type: 'excel' },
      { name: 'Bien_ban_kiem_tra_hien_trang.pdf', size: '890 KB', type: 'pdf' }
    ],
    createdAt: getRelativeDateISO(0, 10, 15),
    histories: [
      { id: 'h4', action: 'KHỞI_TẠO', actorName: 'Đặng Cơ Sở Vật Chất', actorRole: 'Nhân viên CSVC', stepNumber: 1, note: 'Đã đính kèm bảng báo giá chi tiết của nhà cung cấp', createdAt: getRelativeDateISO(0, 10, 15) }
    ]
  },
  {
    id: 'app-04',
    requestCode: 'PT-2026-084',
    requestType: 'student_leave',
    requestTypeNameVi: 'Học sinh xin nghỉ phép dài ngày (MGT-22)',
    requesterId: 'u12',
    requesterName: 'Nguyễn Văn Ba',
    requesterRole: 'Phụ huynh học sinh',
    title: 'Đơn xin phép cho học sinh Nguyễn Văn An (10A1) nghỉ điều trị bệnh 5 ngày',
    description: 'Kính gửi Ban Giám hiệu và Giáo viên chủ nhiệm lớp 10A1,\nTôi là phụ huynh của học sinh Nguyễn Văn An. Xin phép nhà trường cho cháu được nghỉ học 05 ngày để điều trị và phẫu thuật chỉnh hình mắt tại Bệnh viện Mắt.\nGia đình xin cam kết phối hợp giáo viên bộ môn hướng dẫn cháu tự học và nộp bài kiểm tra bù theo quy định.',
    status: 'approved',
    priority: 'low',
    currentStep: 3,
    totalSteps: 3,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    createdAt: getRelativeDateISO(-2, 18, 0),
    finalDecisionAt: getRelativeDateISO(-2, 19, 30),
    attachments: [
      { name: 'Giay_nhap_vien_bv_mat.jpg', size: '2.1 MB', type: 'image' }
    ],
    histories: [
      { id: 'h5', action: 'KHỞI_TẠO', actorName: 'Nguyễn Văn Ba', actorRole: 'Phụ huynh', stepNumber: 1, note: 'Phụ huynh gửi đơn xin nghỉ qua cổng thông tin', createdAt: getRelativeDateISO(-2, 18, 0) },
      { id: 'h6', action: 'GVCN_XÁC_NHẬN', actorName: 'Cô Hoàng Thu Hà (GVCN)', actorRole: 'GVCN 10A1', stepNumber: 2, note: 'GVCN đã liên hệ xác minh phụ huynh và đồng ý đề xuất BGH', createdAt: getRelativeDateISO(-2, 18, 45) },
      { id: 'h7', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'Thầy Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 3, note: 'Đồng ý cho học sinh nghỉ có phép, giao GVCN theo dõi hỗ trợ học tập', createdAt: getRelativeDateISO(-2, 19, 30) }
    ]
  },
  {
    id: 'app-05',
    requestCode: 'PT-2026-085',
    requestType: 'department_plan',
    requestTypeNameVi: 'Kế hoạch Tổ Chuyên môn (MGT-08)',
    requesterId: 'u5',
    requesterName: 'Phạm Tổ Trưởng',
    requesterRole: 'Tổ trưởng Chuyên môn',
    title: 'Kế hoạch tổ chức Hội nghị chuyên đề phương pháp dạy học STEM cấp trường',
    description: 'Kính gửi Ban Giám hiệu,\nTổ Toán - Tin kính trình kế hoạch tổ chức Hội nghị chuyên đề đổi mới phương pháp giảng dạy tích hợp STEM cho giáo viên khối 10 và khối 11.\nĐịa điểm: Hội trường đa năng nhà A.',
    status: 'approved',
    priority: 'medium',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    createdAt: getRelativeDateISO(-3, 9, 0),
    finalDecisionAt: getRelativeDateISO(-3, 14, 0),
    histories: [
      { id: 'h8', action: 'KHỞI_TẠO', actorName: 'Phạm Tổ Trưởng', actorRole: 'Tổ trưởng Toán - Tin', stepNumber: 1, note: 'Nộp kế hoạch chi tiết', createdAt: getRelativeDateISO(-3, 9, 0) },
      { id: 'h9', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'Thầy Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Phê duyệt, giao Đoàn trường phối hợp hỗ trợ kỹ thuật', createdAt: getRelativeDateISO(-3, 14, 0) }
    ]
  },
  {
    id: 'app-06',
    requestCode: 'PT-2026-086',
    requestType: 'academic_year_plan',
    requestTypeNameVi: 'Kế hoạch Năm học & Học kỳ (MGT-07)',
    requesterId: 'u4',
    requesterName: 'Lê Văn Giáo Vụ',
    requesterRole: 'Tổ Giáo vụ & Khảo thí',
    title: 'Kế hoạch Giáo dục Nhà trường & Khung thời gian Năm học 2025 - 2026 (Điều chỉnh)',
    description: 'Kính gửi Hiệu trưởng nhà trường,\nCăn cứ Công văn hướng dẫn mới nhất của Sở GD&ĐT về khung kế hoạch thời gian năm học, Phòng Giáo vụ kính trình Hiệu trưởng phê duyệt điều chỉnh lịch thi học kỳ I lùi 01 tuần để đảm bảo giáo viên dạy đủ số tiết ôn tập cho học sinh khối 12.',
    status: 'approved',
    priority: 'urgent',
    currentStep: 3,
    totalSteps: 3,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Du_thao_ke_hoach_nam_hoc_dieu_chinh.docx', size: '1.8 MB', type: 'word' },
      { name: 'Bang_so_sanh_tien_do_cac_to.xlsx', size: '512 KB', type: 'excel' }
    ],
    createdAt: getRelativeDateISO(-4, 8, 0),
    finalDecisionAt: getRelativeDateISO(-3, 16, 0),
    histories: [
      { id: 'h10', action: 'KHỞI_TẠO', actorName: 'Lê Văn Giáo Vụ', actorRole: 'Giáo vụ', stepNumber: 1, note: 'Dự thảo kế hoạch theo chỉ đạo của Phó Hiệu trưởng', createdAt: getRelativeDateISO(-4, 8, 0) },
      { id: 'h11', action: 'PHÓ_HIỆU_TRƯỞNG_THẨM_ĐỊNH', actorName: 'Thầy Lê Phó Hiệu Trưởng', actorRole: 'Phó Hiệu trưởng Đào tạo', stepNumber: 2, note: 'Đã rà soát với các Tổ trưởng, kính chuyển Hiệu trưởng phê duyệt', createdAt: getRelativeDateISO(-4, 9, 30) },
      { id: 'h11_b', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'TS. Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 3, note: 'Phê duyệt điều chỉnh khung thời gian học kỳ I theo đề xuất của Sở GD&ĐT', createdAt: getRelativeDateISO(-3, 16, 0) }
    ]
  },
  {
    id: 'app-07',
    requestCode: 'PT-2026-087',
    requestType: 'teaching_assignment',
    requestTypeNameVi: 'Phân công Chuyên môn Giáo viên (MGT-09)',
    requesterId: 'u5',
    requesterName: 'Phạm Tổ Trưởng',
    requesterRole: 'Tổ trưởng Chuyên môn',
    title: 'Tờ trình Phương án Phân công Chuyên môn & Định mức Giảng dạy Học kỳ II',
    description: 'Kính gửi Ban Giám hiệu,\nTổ Toán - Tin kính trình bảng dự kiến phân công chuyên môn giáo viên học kỳ II. Do có 01 giáo viên nghỉ thai sản từ tháng 01/2026, tổ đề xuất hợp đồng thỉnh giảng thêm 01 giáo viên Toán và điều chỉnh tăng 02 tiết/tuần đối với Thầy Vũ Tuấn Anh.',
    status: 'approved',
    priority: 'high',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Bang_phan_cong_chuyen_mon_HK2_To_Toan.xlsx', size: '640 KB', type: 'excel' }
    ],
    createdAt: getRelativeDateISO(-5, 10, 0),
    finalDecisionAt: getRelativeDateISO(-4, 15, 30),
    histories: [
      { id: 'h12', action: 'KHỞI_TẠO', actorName: 'Phạm Tổ Trưởng', actorRole: 'Tổ trưởng Toán - Tin', stepNumber: 1, note: 'Tổ bộ môn đã họp biểu quyết nhất trí 100%', createdAt: getRelativeDateISO(-5, 10, 0) },
      { id: 'h12_b', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'TS. Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Nhất trí phương án phân công chuyên môn HK2, giao Phòng Giáo vụ hoàn tất hợp đồng thỉnh giảng', createdAt: getRelativeDateISO(-4, 15, 30) }
    ]
  },
  {
    id: 'app-08',
    requestCode: 'PT-2026-088',
    requestType: 'timetable_approval',
    requestTypeNameVi: 'Phê duyệt Thời khóa biểu (MGT-10)',
    requesterId: 'u4',
    requesterName: 'Lê Văn Giáo Vụ',
    requesterRole: 'Tổ Giáo vụ',
    title: 'Phương án Điều chỉnh Thời khóa biểu Khối 12 đợt Tăng tiết Ôn thi Tốt nghiệp',
    description: 'Kính gửi Ban Giám hiệu,\nPhòng Giáo vụ đã hoàn thiện Thời khóa biểu áp dụng cho toàn trường, trong đó bổ sung các tiết ôn thi tự chọn buổi chiều cho 08 lớp khối 12.\nThời khóa biểu đã kiểm tra tự động bằng phần mềm không bị trùng tiết, trùng giáo viên và trùng phòng học chuyên đề.',
    status: 'approved',
    priority: 'high',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Thoi_khoa_bieu_toan_truong_v4.xlsx', size: '1.4 MB', type: 'excel' }
    ],
    createdAt: getRelativeDateISO(-5, 8, 30),
    finalDecisionAt: getRelativeDateISO(-4, 17, 0),
    histories: [
      { id: 'h13', action: 'KHỞI_TẠO', actorName: 'Lê Văn Giáo Vụ', actorRole: 'Giáo vụ', stepNumber: 1, note: 'Đã chạy mô phỏng xếp lịch TKB thành công', createdAt: getRelativeDateISO(-5, 8, 30) },
      { id: 'h13_b', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'TS. Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Ký duyệt ban hành Thời khóa biểu mới áp dụng toàn trường', createdAt: getRelativeDateISO(-4, 17, 0) }
    ]
  },
  {
    id: 'app-09',
    requestCode: 'PT-2026-089',
    requestType: 'extracurricular_plan',
    requestTypeNameVi: 'Kế hoạch Hoạt động Ngoại khóa (MGT-11)',
    requesterId: 'u8',
    requesterName: 'Hoàng Thu Hà',
    requesterRole: 'Bí thư Đoàn trường & GVCN',
    title: 'Kế hoạch Tổ chức Hoạt động Trải nghiệm Thực tế Di sản Văn hóa tại Hội An cho Khối 10',
    description: 'Kính gửi Ban Giám hiệu nhà trường,\nĐoàn trường phối hợp Tổ Lịch sử - Địa lý kính trình kế hoạch tổ chức 01 ngày trải nghiệm thực tế di sản cho toàn bộ học sinh khối 10 tại Đô thị cổ Hội An.\nKế hoạch đã xây dựng phương án y tế, bảo hiểm du lịch, hợp đồng xe chất lượng cao và phân công giáo viên chủ nhiệm quản lý từng xe.',
    status: 'approved',
    priority: 'medium',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Ke_hoach_trai_nghiem_Hoi_An_k10.pdf', size: '3.2 MB', type: 'pdf' },
      { name: 'Du_toan_kinh_phi_va_hop_dong_xe.docx', size: '920 KB', type: 'word' }
    ],
    createdAt: getRelativeDateISO(-6, 14, 0),
    finalDecisionAt: getRelativeDateISO(-5, 11, 0),
    histories: [
      { id: 'h14', action: 'KHỞI_TẠO', actorName: 'Cô Hoàng Thu Hà', actorRole: 'Bí thư Đoàn', stepNumber: 1, note: 'Đã lấy ý kiến Ban đại diện cha mẹ học sinh', createdAt: getRelativeDateISO(-6, 14, 0) },
      { id: 'h14_b', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'TS. Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Phê duyệt kế hoạch ngoại khóa Hội An cho Khối 10, yêu cầu chú trọng an toàn', createdAt: getRelativeDateISO(-5, 11, 0) }
    ]
  },
  {
    id: 'app-10',
    requestCode: 'PT-2026-090',
    requestType: 'finance_budget',
    requestTypeNameVi: 'Dự toán Thu chi & Tài chính (MGT-13)',
    requesterId: 'u9',
    requesterName: 'Vũ Kế Toán',
    requesterRole: 'Kế toán trưởng',
    title: 'Dự toán Kinh phí Quỹ Khen thưởng Học sinh Giỏi cấp Tỉnh & Hoạt động Thể thao',
    description: 'Kính gửi Hiệu trưởng nhà trường,\nBộ phận Kế toán kính trình bảng tổng hợp dự toán kinh phí trao thưởng cho 18 học sinh đạt giải kỳ thi Chọn học sinh giỏi cấp Thành phố và khen thưởng đội tuyển bóng rổ trường đoạt Huy chương Vàng cấp Sở.\nTổng dự toán: 15.600.000 VNĐ (nguồn từ Quỹ khuyến học và ngân sách chi thường xuyên trường học).',
    status: 'approved',
    priority: 'high',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'Đã hoàn tất phê duyệt',
    approverRoleRequired: 'school_management',
    attachments: [
      { name: 'Bang_ke_khen_thuong_hsg_tinh.xlsx', size: '780 KB', type: 'excel' }
    ],
    createdAt: getRelativeDateISO(-7, 9, 15),
    finalDecisionAt: getRelativeDateISO(-6, 10, 30),
    histories: [
      { id: 'h15', action: 'KHỞI_TẠO', actorName: 'Vũ Kế Toán', actorRole: 'Kế toán trưởng', stepNumber: 1, note: 'Đã kiểm tra cân đối nguồn ngân sách đảm bảo chi trả', createdAt: getRelativeDateISO(-7, 9, 15) },
      { id: 'h15_b', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'TS. Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Duyệt xuất kinh phí khen thưởng 15.600.000 VNĐ từ Quỹ khuyến học', createdAt: getRelativeDateISO(-6, 10, 30) }
    ]
  },
  {
    id: 'app-11',
    requestCode: 'PT-2026-091',
    requestType: 'grade_change',
    requestTypeNameVi: 'Đề xuất Sửa đổi Điểm số',
    requesterId: 'u7',
    requesterName: 'Vũ Tuấn Anh',
    requesterRole: 'Giáo viên bộ môn',
    title: 'Đề xuất đính chính điểm kiểm tra 1 tiết môn Vật lý lớp 10A2 do cộng sót điểm tự luận',
    description: 'Kính gửi Ban Giám hiệu và Tổ trưởng chuyên môn,\nTôi xin đề xuất điều chỉnh điểm kiểm tra định kỳ lần 1 môn Vật lý của học sinh Trần Bảo Nam (10A2) từ 6.5 lên 8.0 do sơ suất cộng thiếu 1.5 điểm ở câu 4 tự luận.\nKèm theo bài thi gốc có chữ ký xác nhận của học sinh và biên bản chấm phúc khảo của Tổ bộ môn.',
    status: 'rejected',
    priority: 'medium',
    currentStep: 2,
    totalSteps: 2,
    stepNameVi: 'BGH đã từ chối',
    createdAt: getRelativeDateISO(-8, 10, 0),
    finalDecisionAt: getRelativeDateISO(-8, 16, 0),
    attachments: [
      { name: 'Anh_chup_bai_thi_goc_cau_4.jpg', size: '3.5 MB', type: 'image' }
    ],
    histories: [
      { id: 'h16', action: 'KHỞI_TẠO', actorName: 'Thầy Vũ Tuấn Anh', actorRole: 'Giáo viên Vật lý', stepNumber: 1, note: 'Nộp phiếu xin đính chính điểm số', createdAt: getRelativeDateISO(-8, 10, 0) },
      { id: 'h17', action: 'HIỆU_TRƯỞNG_TỪ_CHỐI', actorName: 'Thầy Trần Hiệu Trưởng', actorRole: 'Hiệu trưởng', stepNumber: 2, note: 'Hồ sơ chưa có biên bản phúc khảo kèm chữ ký thẩm định của Tổ trưởng bộ môn theo đúng Quy chế khảo thí số 08/QC-SOMS.', createdAt: getRelativeDateISO(-8, 16, 0) }
    ]
  }
];

const initialDelegations: ApprovalDelegationItem[] = [
  {
    id: 'del-01',
    principalId: 'u1',
    principalName: 'Trần Hiệu Trưởng',
    delegateeId: 'u2',
    delegateeName: 'Lê Phó Hiệu Trưởng (Chuyên môn & Đào tạo)',
    delegateeRole: 'Phó Hiệu trưởng',
    requestTypes: ['teacher_leave', 'room_change', 'timetable_approval', 'student_leave'],
    requestTypeNamesVi: ['Đơn xin nghỉ phép & Dạy thay (MGT-21)', 'Điều chỉnh phòng học & TKB', 'Phê duyệt TKB (MGT-10)', 'Học sinh nghỉ dài ngày (MGT-22)'],
    startDate: '2026-09-01',
    endDate: '2027-05-31',
    isActive: true,
    reason: 'Ủy quyền thường trực xử lý công tác đào tạo, quản lý giờ dạy và nghỉ phép đột xuất của giáo viên'
  },
  {
    id: 'del-02',
    principalId: 'u1',
    principalName: 'Trần Hiệu Trưởng',
    delegateeId: 'u2',
    delegateeName: 'Lê Phó Hiệu Trưởng (CSVC & Ngoại khóa)',
    delegateeRole: 'Phó Hiệu trưởng',
    requestTypes: ['facility_purchase', 'extracurricular_plan'],
    requestTypeNamesVi: ['Bảo trì & Mua sắm CSVC (MGT-12)', 'Kế hoạch Ngoại khóa (MGT-11)'],
    startDate: '2026-11-01',
    endDate: '2026-12-31',
    isActive: true,
    reason: 'Ủy quyền phê duyệt sửa chữa thiết bị cấp bách dưới 5 triệu đồng và kế hoạch phong trào học sinh'
  }
];

const initialTasks: SchoolTaskItem[] = [
  {
    id: 'tsk-01',
    title: 'Tổng hợp ma trận đề kiểm tra giữa học kỳ I các tổ chuyên môn',
    description: 'Tổ trưởng các tổ bộ môn (Toán, Văn, Anh, KHTN, KHXH) hoàn thiện ngân hàng câu hỏi, ma trận và bản đặc tả đề thi nộp về Ban Giám hiệu kiểm duyệt bảo mật.',
    category: 'academic',
    categoryNameVi: 'Chuyên môn & Khảo thí',
    createdBy: 'u1',
    creatorName: 'Trần Hiệu Trưởng',
    priority: 'high',
    status: 'in_progress',
    dueDate: getRelativeDateYMD(4),
    createdAt: getRelativeDateISO(-4, 8, 0),
    assignments: [
      { id: 'as-1', assigneeId: 'u5', assigneeName: 'Thầy Phạm Tổ Trưởng (Tổ Toán - Tin)', roleInTask: 'Chủ trì tổng hợp', progressPercent: 70, assignedAt: getRelativeDateISO(-4, 8, 0) }
    ]
  },
  {
    id: 'tsk-02',
    title: 'Kiểm định định kỳ hệ thống an toàn điện và thiết bị PCCC khu nhà B',
    description: 'Rà soát bình bọt chữa cháy, vòi phun nước hành lang, tủ điện tổng tầng 1-3 khu phòng học thực hành chuẩn bị đợt kiểm tra liên ngành của Sở.',
    category: 'facility',
    categoryNameVi: 'Cơ sở vật chất & An toàn',
    createdBy: 'u1',
    creatorName: 'Trần Hiệu Trưởng',
    priority: 'urgent',
    status: 'in_progress',
    dueDate: getRelativeDateYMD(-1), // Overdue for demo
    createdAt: getRelativeDateISO(-8, 8, 30),
    assignments: [
      { id: 'as-2', assigneeId: 'u10', assigneeName: 'Đặng Cơ Sở Vật Chất', roleInTask: 'Chịu trách nhiệm chính', progressPercent: 85, assignedAt: getRelativeDateISO(-8, 8, 30) }
    ]
  },
  {
    id: 'tsk-03',
    title: 'Xây dựng kế hoạch và kịch bản Lễ kỷ niệm Ngày Nhà giáo Việt Nam 20/11',
    description: 'Lên chương trình chi tiết lễ kỷ niệm, hội thi cắm hoa học sinh, phát động phong trào giờ dạy tốt và danh sách khen thưởng giáo viên tiêu biểu.',
    category: 'event',
    categoryNameVi: 'Phong trào & Sự kiện',
    createdBy: 'u1',
    creatorName: 'Trần Hiệu Trưởng',
    priority: 'medium',
    status: 'in_progress',
    dueDate: getRelativeDateYMD(2),
    createdAt: getRelativeDateISO(-2, 9, 0),
    assignments: [
      { id: 'as-3', assigneeId: 'u8', assigneeName: 'Cô Hoàng Thu Hà (Bí thư Đoàn)', roleInTask: 'Trưởng ban tổ chức', progressPercent: 40, assignedAt: getRelativeDateISO(-2, 9, 0) }
    ]
  },
  {
    id: 'tsk-04',
    title: 'Khóa sổ điểm định kỳ tháng 10 và gửi báo cáo chuyên cần về BGH',
    description: 'Đối soát các cột điểm kiểm tra thường xuyên, tổng hợp danh sách học sinh nghỉ học quá 3 buổi/tháng để gửi thư thông báo phụ huynh.',
    category: 'academic',
    categoryNameVi: 'Giáo vụ & Học bạ',
    createdBy: 'u1',
    creatorName: 'Trần Hiệu Trưởng',
    priority: 'medium',
    status: 'completed',
    dueDate: getRelativeDateYMD(-5),
    completedAt: getRelativeDateISO(-5, 16, 0),
    createdAt: getRelativeDateISO(-15, 8, 0),
    assignments: [
      { id: 'as-4', assigneeId: 'u4', assigneeName: 'Lê Văn Giáo Vụ', roleInTask: 'Thực hiện', progressPercent: 100, assignedAt: getRelativeDateISO(-15, 8, 0) }
    ]
  }
];

const initialAiAlerts: AiOperationalAlert[] = [
  {
    id: 'ai-01',
    type: 'substitute_suggestion',
    title: 'Gợi ý AI: Điều phối giáo viên dạy thay môn Toán',
    description: 'Cô Nguyễn Thị Mai xin nghỉ ốm 2 ngày. AI phân tích lịch giảng dạy và phát hiện Thầy Vũ Tuấn Anh (cùng tổ Toán - Tin) hoàn toàn trống tiết 3, 4 sáng thứ Ba tại cùng dãy nhà A.',
    severity: 'warning',
    suggestedAction: {
      label: 'Áp dụng phân công Thầy Vũ Tuấn Anh',
      teacherName: 'Vũ Tuấn Anh',
      subject: 'Toán học',
      classRoom: '11A1',
      period: 'Tiết 3, 4 thứ Ba',
      actionType: 'apply_substitute',
      payload: { requestId: 'app-01', substituteTeacherId: 'u7' }
    },
    detectedAt: getRelativeDateISO(0, 7, 45)
  },
  {
    id: 'ai-02',
    type: 'schedule_conflict',
    title: 'Cảnh báo: Trùng lịch sử dụng Phòng Thí nghiệm Hóa học',
    description: 'Tiết 3 sáng thứ Năm có 2 lớp cùng đăng ký thực hành tại Lab Hóa (12A1 và 11B2). AI khuyến nghị chuyển lớp 11B2 sang Lab Sinh học liền kề.',
    severity: 'danger',
    suggestedAction: {
      label: 'Điều phối chuyển sang Lab Sinh học',
      actionType: 'resolve_conflict'
    },
    detectedAt: getRelativeDateISO(-1, 16, 0)
  },
  {
    id: 'ai-03',
    type: 'overdue_workflow',
    title: 'Nhiệm vụ kiểm định PCCC khu nhà B đã quá hạn chót',
    description: 'Hạn hoàn thành là ngày hôm qua. Tiến độ hiện tại đạt 85% nhưng chưa nộp biên bản nghiệm thu cuối cùng.',
    severity: 'warning',
    suggestedAction: {
      label: 'Gửi nhắc nhở khẩn cấp qua SMS/Zalo',
      actionType: 'send_warning'
    },
    detectedAt: getRelativeDateISO(0, 8, 0)
  },
  {
    id: 'ai-04',
    type: 'high_absence',
    title: 'Cảnh báo chuyên cần: 12 học sinh vắng quá 3 buổi trong tháng',
    description: 'Khối 10 ghi nhận tỷ lệ nghỉ học đột biến vào các ngày đầu tuần. Đề xuất GVCN các lớp 10A1, 10A3 liên hệ trực tiếp với phụ huynh.',
    severity: 'info',
    detectedAt: getRelativeDateISO(0, 9, 30)
  }
];

const initialAnnouncements: SchoolAnnouncement[] = [
  {
    id: 'ann-01',
    title: 'Kế hoạch tổ chức Lễ mít tinh kỷ niệm 44 năm Ngày Nhà giáo Việt Nam 20/11',
    content: 'Ban Giám Hiệu thông báo kế hoạch tổ chức ngày lễ triân các thầy cô giáo vào sáng thứ Sáu. Toàn thể cán bộ, giáo viên và học sinh mặc lễ phục truyền thống, có mặt tại sân trường trước 07h15.',
    priority: 'important',
    targetAudience: 'all',
    targetAudienceNameVi: 'Toàn trường (CB, GV, HS, PH)',
    senderName: 'TS. Trần Hiệu Trưởng',
    senderRole: 'Hiệu trưởng',
    createdAt: getRelativeDateISO(-1, 8, 0),
    readCount: 780,
    totalTargetCount: 924,
    status: 'published'
  },
  {
    id: 'ann-02',
    title: 'Hướng dẫn nộp đề kiểm tra và duyệt ma trận giữa học kỳ I năm học 2025 - 2026',
    content: 'Yêu cầu các Tổ trưởng chuyên môn khẩn trương rà soát ngân hàng câu hỏi, duyệt ma trận và nộp bản đặc tả đề thi về Ban Khảo thí trước 17h00 ngày 25/11.',
    priority: 'urgent',
    targetAudience: 'teachers',
    targetAudienceNameVi: 'Đội ngũ Giáo viên & Tổ chuyên môn',
    senderName: 'ThS. Lê Phó Hiệu Trưởng',
    senderRole: 'Phó Hiệu trưởng phụ trách Chuyên môn',
    createdAt: getRelativeDateISO(-2, 9, 30),
    readCount: 54,
    totalTargetCount: 58,
    status: 'published'
  },
  {
    id: 'ann-03',
    title: 'Thông báo lịch họp phụ huynh định kỳ giữa học kỳ I',
    content: 'Kính gửi quý phụ huynh, buổi họp phụ huynh trao đổi tình hình học tập và rèn luyện của học sinh sẽ diễn ra vào 08h00 sáng Chủ nhật tại phòng học các lớp.',
    priority: 'normal',
    targetAudience: 'parents',
    targetAudienceNameVi: 'Phụ huynh học sinh toàn trường',
    senderName: 'Văn phòng Ban Giám Hiệu',
    senderRole: 'Bộ phận Hành chính',
    createdAt: getRelativeDateISO(-4, 14, 0),
    readCount: 650,
    totalTargetCount: 780,
    status: 'published'
  }
];

// MGT-03: Kế hoạch Giáo dục Nhà trường ban hành
const initialEducationPlan: SchoolEducationPlan = {
  id: 'plan-2026',
  academicYear: '2026 - 2027',
  totalWeeks: 35,
  semester1Weeks: 18,
  semester2Weeks: 17,
  status: 'published',
  approvedBy: 'TS. Trần Hiệu Trưởng',
  approvedAt: '2026-08-25T08:00:00Z',
  qualityTargets: {
    graduationRatePercent: 100,
    universityAdmissionPercent: 88.5,
    goodConductPercent: 96.0,
    excellentStudentsPercent: 42.5
  },
  subjectCurriculums: [
    { subjectName: 'Toán học', grade10Periods: 4, grade11Periods: 4, grade12Periods: 4, departmentName: 'Tổ Toán - Tin' },
    { subjectName: 'Ngữ văn', grade10Periods: 4, grade11Periods: 4, grade12Periods: 4, departmentName: 'Tổ Ngữ văn' },
    { subjectName: 'Tiếng Anh', grade10Periods: 3, grade11Periods: 3, grade12Periods: 3, departmentName: 'Tổ Ngoại ngữ' },
    { subjectName: 'Vật lý (Tự chọn KHTN)', grade10Periods: 2.5, grade11Periods: 2.5, grade12Periods: 2.5, departmentName: 'Tổ KHTN' },
    { subjectName: 'Hóa học (Tự chọn KHTN)', grade10Periods: 2.5, grade11Periods: 2.5, grade12Periods: 2.5, departmentName: 'Tổ KHTN' },
    { subjectName: 'Sinh học (Tự chọn KHTN)', grade10Periods: 2, grade11Periods: 2, grade12Periods: 2, departmentName: 'Tổ KHTN' },
    { subjectName: 'Lịch sử', grade10Periods: 2, grade11Periods: 2, grade12Periods: 2, departmentName: 'Tổ KHXH' },
    { subjectName: 'Địa lý', grade10Periods: 2, grade11Periods: 2, grade12Periods: 2, departmentName: 'Tổ KHXH' },
    { subjectName: 'Tin học & STEM', grade10Periods: 1.5, grade11Periods: 1.5, grade12Periods: 1.5, departmentName: 'Tổ Toán - Tin' },
    { subjectName: 'GDQP - An ninh', grade10Periods: 1, grade11Periods: 1, grade12Periods: 1, departmentName: 'Tổ Thể chất - GDQP' },
    { subjectName: 'Hoạt động Trải nghiệm, Hướng nghiệp', grade10Periods: 3, grade11Periods: 3, grade12Periods: 3, departmentName: 'Đoàn trường & BGH' }
  ]
};

// MGT-04: Bảng phân công chuyên môn giáo viên
const initialTeachingAssignments: TeacherAssignmentItem[] = [
  {
    id: 'asg-01',
    teacherId: 'u7',
    teacherName: 'Vũ Tuấn Anh',
    subjectName: 'Toán học',
    departmentName: 'Tổ Toán - Tin',
    isHomeroom: false,
    isHeadOfDept: false,
    standardQuota: 17,
    assignedClasses: ['10A1', '10A2', '11A1'],
    assignedPeriods: 12,
    reductionPeriods: 0,
    totalPeriods: 12,
    balance: -5,
    status: 'under_quota'
  },
  {
    id: 'asg-02',
    teacherId: 'u6',
    teacherName: 'Nguyễn Thị Mai',
    subjectName: 'Toán học',
    departmentName: 'Tổ Toán - Tin',
    isHomeroom: true,
    homeroomClass: '11A1',
    isHeadOfDept: false,
    standardQuota: 13, // 17 - 4 (GVCN)
    assignedClasses: ['11A1', '11A2', '11A3'],
    assignedPeriods: 12,
    reductionPeriods: 4,
    totalPeriods: 16,
    balance: 3,
    status: 'over_quota'
  },
  {
    id: 'asg-03',
    teacherId: 'u8',
    teacherName: 'Hoàng Thu Hà',
    subjectName: 'Ngữ văn',
    departmentName: 'Tổ Ngữ văn',
    isHomeroom: true,
    homeroomClass: '10A1',
    isHeadOfDept: false,
    standardQuota: 13,
    assignedClasses: ['10A1', '10A2', '10A3'],
    assignedPeriods: 12,
    reductionPeriods: 4,
    totalPeriods: 16,
    balance: 3,
    status: 'over_quota'
  },
  {
    id: 'asg-04',
    teacherId: 'u5',
    teacherName: 'Phạm Tổ Trưởng',
    subjectName: 'Toán & Tin học',
    departmentName: 'Tổ Toán - Tin',
    isHomeroom: false,
    isHeadOfDept: true,
    standardQuota: 14, // 17 - 3 (Tổ trưởng)
    assignedClasses: ['12A1', '12A2'],
    assignedPeriods: 8,
    reductionPeriods: 3,
    totalPeriods: 11,
    balance: -3,
    status: 'under_quota'
  },
  {
    id: 'asg-05',
    teacherId: 'u4',
    teacherName: 'Lê Văn Giáo Vụ',
    subjectName: 'Vật lý',
    departmentName: 'Tổ KHTN',
    isHomeroom: false,
    isHeadOfDept: false,
    standardQuota: 17,
    assignedClasses: ['10A3', '10A4'],
    assignedPeriods: 5,
    reductionPeriods: 12, // Kiêm nhiệm giáo vụ
    totalPeriods: 17,
    balance: 0,
    status: 'balanced'
  }
];

// MGT-06: Danh mục lớp học & Phân công GVCN (Chuẩn hóa đúng 24 lớp & 850 học sinh)
const initialClassRooms: ClassRoomItem[] = [
  // Khối 10 (8 lớp, Tổng: 282 học sinh)
  { id: 'cls-10a1', code: '10A1', name: 'Lớp 10A1 (Định hướng STEM & KHTN)', gradeLevel: 10, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 201 - Nhà B', studentCount: 36, classMonitorName: 'Nguyễn Văn An', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a2', code: '10A2', name: 'Lớp 10A2 (Định hướng Ngoại ngữ & KHXH)', gradeLevel: 10, homeroomTeacherId: 'u7', homeroomTeacherName: 'Vũ Tuấn Anh', roomLocation: 'Phòng 202 - Nhà B', studentCount: 35, classMonitorName: 'Trần Bảo Ngọc', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a3', code: '10A3', name: 'Lớp 10A3 (Định hướng Tự nhiên Tổng hợp)', gradeLevel: 10, homeroomTeacherId: 'u4', homeroomTeacherName: 'Lê Văn Giáo Vụ', roomLocation: 'Phòng 203 - Nhà B', studentCount: 35, classMonitorName: 'Lê Hoàng Long', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a4', code: '10A4', name: 'Lớp 10A4 (Định hướng Nghệ thuật & Xã hội)', gradeLevel: 10, homeroomTeacherId: 'u5', homeroomTeacherName: 'Phạm Tổ Trưởng', roomLocation: 'Phòng 204 - Nhà B', studentCount: 35, classMonitorName: 'Phạm Quỳnh Anh', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a5', code: '10A5', name: 'Lớp 10A5 (Định hướng Tin học & Công nghệ)', gradeLevel: 10, homeroomTeacherId: 'u7', homeroomTeacherName: 'Vũ Tuấn Anh', roomLocation: 'Phòng 205 - Nhà B', studentCount: 36, classMonitorName: 'Trần Thùy Linh', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a6', code: '10A6', name: 'Lớp 10A6 (Khoa học Tự nhiên Cơ bản)', gradeLevel: 10, homeroomTeacherId: 'u6', homeroomTeacherName: 'Nguyễn Thị Mai', roomLocation: 'Phòng 206 - Nhà B', studentCount: 35, classMonitorName: 'Nguyễn Văn Hùng', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a7', code: '10A7', name: 'Lớp 10A7 (Khoa học Xã hội Cơ bản)', gradeLevel: 10, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 207 - Nhà B', studentCount: 35, classMonitorName: 'Đặng Minh Tú', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-10a8', code: '10A8', name: 'Lớp 10A8 (Song ngữ Quốc tế)', gradeLevel: 10, homeroomTeacherId: 'u4', homeroomTeacherName: 'Lê Văn Giáo Vụ', roomLocation: 'Phòng 208 - Nhà B', studentCount: 35, classMonitorName: 'Bùi Lan Hương', academicYear: '2025 - 2026', status: 'active' },

  // Khối 11 (8 lớp, Tổng: 284 học sinh)
  { id: 'cls-11a1', code: '11A1', name: 'Lớp 11A1 (Chuyên sâu Toán - Tin)', gradeLevel: 11, homeroomTeacherId: 'u6', homeroomTeacherName: 'Nguyễn Thị Mai', roomLocation: 'Phòng 301 - Nhà B', studentCount: 36, classMonitorName: 'Vũ Minh Trí', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a2', code: '11A2', name: 'Lớp 11A2 (Chuyên sâu Tiếng Anh)', gradeLevel: 11, homeroomTeacherId: 'u7', homeroomTeacherName: 'Vũ Tuấn Anh', roomLocation: 'Phòng 302 - Nhà B', studentCount: 36, classMonitorName: 'Đặng Thảo Vy', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a3', code: '11A3', name: 'Lớp 11A3 (Tự nhiên Ứng dụng)', gradeLevel: 11, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 303 - Nhà B', studentCount: 35, classMonitorName: 'Hoàng Quốc Bảo', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a4', code: '11A4', name: 'Lớp 11A4 (Xã hội & Pháp luật)', gradeLevel: 11, homeroomTeacherId: 'u5', homeroomTeacherName: 'Phạm Tổ Trưởng', roomLocation: 'Phòng 304 - Nhà B', studentCount: 35, classMonitorName: 'Lê Thị Thúy', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a5', code: '11A5', name: 'Lớp 11A5 (Toán - Lý - Hóa)', gradeLevel: 11, homeroomTeacherId: 'u7', homeroomTeacherName: 'Vũ Tuấn Anh', roomLocation: 'Phòng 305 - Nhà B', studentCount: 35, classMonitorName: 'Đỗ Văn Nam', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a6', code: '11A6', name: 'Lớp 11A6 (Văn - Sử - Địa)', gradeLevel: 11, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 306 - Nhà B', studentCount: 35, classMonitorName: 'Phan Quỳnh Trang', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a7', code: '11A7', name: 'Lớp 11A7 (KHTN Tăng cường)', gradeLevel: 11, homeroomTeacherId: 'u6', homeroomTeacherName: 'Nguyễn Thị Mai', roomLocation: 'Phòng 307 - Nhà B', studentCount: 36, classMonitorName: 'Hồ Thanh Tùng', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-11a8', code: '11A8', name: 'Lớp 11A8 (KHXH & Nghệ thuật)', gradeLevel: 11, homeroomTeacherId: 'u4', homeroomTeacherName: 'Lê Văn Giáo Vụ', roomLocation: 'Phòng 308 - Nhà B', studentCount: 36, classMonitorName: 'Trương Thị Mai', academicYear: '2025 - 2026', status: 'active' },

  // Khối 12 (8 lớp, Tổng: 284 học sinh)
  { id: 'cls-12a1', code: '12A1', name: 'Lớp 12A1 (Ôn luyện Tốt nghiệp Khối A)', gradeLevel: 12, homeroomTeacherId: 'u5', homeroomTeacherName: 'Phạm Tổ Trưởng', roomLocation: 'Phòng 401 - Nhà A', studentCount: 36, classMonitorName: 'Bùi Đức Thắng', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a2', code: '12A2', name: 'Lớp 12A2 (Ôn luyện Tốt nghiệp Khối D)', gradeLevel: 12, homeroomTeacherId: 'u6', homeroomTeacherName: 'Nguyễn Thị Mai', roomLocation: 'Phòng 402 - Nhà A', studentCount: 36, classMonitorName: 'Nguyễn Mai Chi', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a3', code: '12A3', name: 'Lớp 12A3 (Ôn luyện Tốt nghiệp Khối B)', gradeLevel: 12, homeroomTeacherId: 'u4', homeroomTeacherName: 'Lê Văn Giáo Vụ', roomLocation: 'Phòng 403 - Nhà A', studentCount: 36, classMonitorName: 'Ngô Đình Long', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a4', code: '12A4', name: 'Lớp 12A4 (Ôn luyện Tốt nghiệp Khối C)', gradeLevel: 12, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 404 - Nhà A', studentCount: 35, classMonitorName: 'Vũ Ngọc Hân', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a5', code: '12A5', name: 'Lớp 12A5 (Chuyên sâu Tự nhiên A1)', gradeLevel: 12, homeroomTeacherId: 'u7', homeroomTeacherName: 'Vũ Tuấn Anh', roomLocation: 'Phòng 405 - Nhà A', studentCount: 35, classMonitorName: 'Nguyễn Hóa Học', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a6', code: '12A6', name: 'Lớp 12A6 (Tiếng Anh IELTS & Du học)', gradeLevel: 12, homeroomTeacherId: 'u8', homeroomTeacherName: 'Hoàng Thu Hà', roomLocation: 'Phòng 406 - Nhà A', studentCount: 36, classMonitorName: 'Mai Văn Đức', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a7', code: '12A7', name: 'Lớp 12A7 (Tổng hợp Khoa học Xã hội)', gradeLevel: 12, homeroomTeacherId: 'u5', homeroomTeacherName: 'Phạm Tổ Trưởng', roomLocation: 'Phòng 407 - Nhà A', studentCount: 35, classMonitorName: 'Đinh Thị Ngọc', academicYear: '2025 - 2026', status: 'active' },
  { id: 'cls-12a8', code: '12A8', name: 'Lớp 12A8 (Toán & Tin Công nghệ cao)', gradeLevel: 12, homeroomTeacherId: 'u6', homeroomTeacherName: 'Nguyễn Thị Mai', roomLocation: 'Phòng 408 - Nhà A', studentCount: 35, classMonitorName: 'Tạ Quang Huy', academicYear: '2025 - 2026', status: 'active' }
];

// MGT-05: Kế hoạch Tổ Chuyên môn
const initialDepartmentPlans: DepartmentPlanItem[] = [
  {
    id: 'dp-01',
    departmentName: 'Tổ Toán - Tin',
    title: 'Kế hoạch triển khai Chuyên đề STEM & Luyện thi Học sinh giỏi cấp Tỉnh',
    headName: 'Thầy Phạm Tổ Trưởng',
    semester: 'Học kỳ I',
    academicYear: '2026 - 2027',
    submittedAt: '2026-09-10T08:00:00Z',
    status: 'approved',
    reviewedBy: 'TS. Trần Hiệu Trưởng',
    reviewedAt: '2026-09-12T14:00:00Z',
    feedback: 'Đồng ý thông qua kế hoạch, giao Phòng CSVC tạo điều kiện phòng Lab.',
    attachedPlansCount: 3
  },
  {
    id: 'dp-02',
    departmentName: 'Tổ Ngữ văn',
    title: 'Kế hoạch Đổi mới Kiểm tra Đánh giá theo ngữ liệu mở và Sân khấu hóa Văn học',
    headName: 'Cô Hoàng Thu Hà',
    semester: 'Học kỳ I',
    academicYear: '2026 - 2027',
    submittedAt: '2026-09-15T09:00:00Z',
    status: 'pending',
    attachedPlansCount: 2
  },
  {
    id: 'dp-03',
    departmentName: 'Tổ Ngoại ngữ (Tiếng Anh)',
    title: 'Kế hoạch Tổ chức Ngày hội Anh ngữ Toàn trường & Câu lạc bộ Tranh biện tiếng Anh',
    headName: 'Cô Vũ Thị Thu',
    semester: 'Học kỳ I',
    academicYear: '2026 - 2027',
    submittedAt: '2026-09-18T10:00:00Z',
    status: 'approved',
    reviewedBy: 'ThS. Lê Phó Hiệu Trưởng',
    reviewedAt: '2026-09-20T11:00:00Z',
    feedback: 'Kế hoạch chi tiết, phối hợp với Đoàn trường triển khai trong tháng 11.',
    attachedPlansCount: 4
  },
  {
    id: 'dp-04',
    departmentName: 'Tổ Khoa học Tự nhiên',
    title: 'Quy trình Vận hành An toàn Phòng Thí nghiệm Hóa - Sinh và Giáo án Thực hành',
    headName: 'Thầy Nguyễn Hóa Học',
    semester: 'Học kỳ I',
    academicYear: '2026 - 2027',
    submittedAt: '2026-09-22T14:30:00Z',
    status: 'revision_requested',
    reviewedBy: 'TS. Trần Hiệu Trưởng',
    reviewedAt: '2026-09-24T16:00:00Z',
    feedback: 'Cần bổ sung phương án bảo hộ lao động và biện pháp xử lý sự cố tràn đổ hóa chất.',
    attachedPlansCount: 2
  }
];

const initialCategories: GeneralCategoryItem[] = [
  { id: 'cat-1', type: 'grade_level', code: 'K10', name: 'Khối lớp 10', description: 'Chương trình GDPT 2018 định hướng nghề nghiệp', isActive: true, order: 1 },
  { id: 'cat-2', type: 'grade_level', code: 'K11', name: 'Khối lớp 11', description: 'Chương trình GDPT 2018 chuyên sâu tự chọn', isActive: true, order: 2 },
  { id: 'cat-3', type: 'grade_level', code: 'K12', name: 'Khối lớp 12', description: 'Chương trình chuẩn bị thi Tốt nghiệp THPT & ĐH', isActive: true, order: 3 },
  { id: 'cat-4', type: 'semester', code: 'HK1', name: 'Học kỳ I', description: 'Từ tháng 09/2025 đến tháng 01/2026 (18 tuần thực học)', isActive: true, order: 1 },
  { id: 'cat-5', type: 'semester', code: 'HK2', name: 'Học kỳ II', description: 'Từ tháng 01/2026 đến tháng 05/2026 (17 tuần thực học)', isActive: true, order: 2 },
  { id: 'cat-6', type: 'semester', code: 'HK_HE', name: 'Học kỳ Hè & Ôn tập', description: 'Từ tháng 06 đến tháng 07', isActive: false, order: 3 },
  { id: 'cat-7', type: 'request_type', code: 'teacher_leave', name: 'Đơn xin nghỉ phép & Dạy thay', description: 'Giáo viên xin nghỉ ốm, việc riêng và bàn giao tiết dạy', isActive: true, order: 1 },
  { id: 'cat-8', type: 'request_type', code: 'room_change', name: 'Mượn phòng học & Đổi TKB', description: 'Mượn phòng lab, hội trường, phòng chức năng', isActive: true, order: 2 },
  { id: 'cat-9', type: 'request_type', code: 'facility_purchase', name: 'Đề xuất Mua sắm & Bảo trì CSVC', description: 'Sửa chữa điện thoại, máy chiếu, thay thế thiết bị phòng học', isActive: true, order: 3 },
  { id: 'cat-10', type: 'request_type', code: 'student_leave', name: 'Học sinh xin nghỉ phép', description: 'Phụ huynh gửi đơn xin phép nghỉ có lý do chính đáng', isActive: true, order: 4 }
];

const initialTemplates: NotificationTemplate[] = [
  {
    id: 'tpl-1',
    code: 'APPROVAL_NOTIFY',
    channel: 'email',
    title: 'Thông báo kết quả phê duyệt hồ sơ',
    subject: '[SOMS] Hồ sơ {{request_code}} của thầy/cô đã được phê duyệt',
    content: 'Kính gửi {{requester_name}},\n\nHồ sơ số {{request_code}} với tiêu đề "{{request_title}}" đã được {{approver_name}} phê duyệt vào lúc {{approved_at}}.\nGhi chú phê duyệt: {{approver_note}}\n\nTrân trọng,\nBan Giám Hiệu Trường THPT Chuyên Thực Nghiệm SOMS',
    variables: ['{{request_code}}', '{{requester_name}}', '{{request_title}}', '{{approver_name}}', '{{approved_at}}', '{{approver_note}}'],
    isActive: true
  },
  {
    id: 'tpl-2',
    code: 'SUBSTITUTE_DISPATCH',
    channel: 'sms',
    title: 'Tin nhắn SMS thông báo phân công dạy thay',
    content: '[THPT SOMS] Thầy/cô {{teacher_name}} được phân công dạy thay lớp {{class_name}}, {{period}} ngày {{date}}. Vui lòng vào SOMS xác nhận.',
    variables: ['{{teacher_name}}', '{{class_name}}', '{{period}}', '{{date}}'],
    isActive: true
  },
  {
    id: 'tpl-3',
    code: 'TASK_ASSIGNED',
    channel: 'in_app',
    title: 'Giao nhiệm vụ trọng tâm mới',
    subject: 'Nhiệm vụ mới từ Ban Giám Hiệu',
    content: 'Thầy/cô vừa được BGH giao nhiệm vụ: {{task_title}}. Hạn chót hoàn thành: {{due_date}}.',
    variables: ['{{task_title}}', '{{due_date}}'],
    isActive: true
  }
];

const initialCommSettings: CommunicationSettings = {
  smtpHost: 'smtp.gmail.com',
  smtpPort: 587,
  smtpUser: 'notifications@soms.edu.vn',
  smtpSecure: true,
  senderEmail: 'notifications@soms.edu.vn',
  senderName: 'Trường THPT Chuyên Thực Nghiệm SOMS',
  smsBrandname: 'THPT_SOMS',
  smsApiKey: 'sms_live_98a7sd8f7a6sd5f4a',
  smsActive: true
};

const initialBackups: BackupRecord[] = [
  { id: 'bk-1', fileName: 'soms_backup_full_latest.sql.gz', sizeFormatted: '48.5 MB', type: 'full', status: 'completed', createdAt: getRelativeDateISO(-1, 2, 0), checksum: 'sha256:7e8a9f0b1c2d3e4f' },
  { id: 'bk-2', fileName: 'soms_backup_inc_recent.sql.gz', sizeFormatted: '5.2 MB', type: 'incremental', status: 'completed', createdAt: getRelativeDateISO(-2, 2, 0), checksum: 'sha256:9a8b7c6d5e4f3a2b' },
  { id: 'bk-3', fileName: 'soms_backup_full_weekly.sql.gz', sizeFormatted: '47.8 MB', type: 'full', status: 'completed', createdAt: getRelativeDateISO(-7, 2, 0), checksum: 'sha256:1a2b3c4d5e6f7a8b' }
];

const initialNotifications: SystemNotification[] = [
  {
    id: 'notif-1',
    title: 'Hồ sơ xin nghỉ phép mới',
    message: 'Cô Nguyễn Thị Mai vừa nộp đơn xin nghỉ ốm và phân công thầy Vũ Tuấn Anh dạy thay 4 tiết.',
    category: 'approval',
    targetTab: 'approvals',
    targetId: 'app-01',
    createdAt: getRelativeDateISO(0, 7, 35),
    read: false
  },
  {
    id: 'notif-2',
    title: 'Nhiệm vụ PCCC sắp đến hạn',
    message: 'Nhiệm vụ kiểm định thiết bị PCCC khu nhà B cần hoàn thành trước ngày mai.',
    category: 'task',
    targetTab: 'tasks',
    targetId: 'tsk-02',
    createdAt: getRelativeDateISO(0, 8, 0),
    read: false
  },
  {
    id: 'notif-3',
    title: 'Đề xuất đổi phòng thực hành',
    message: 'Phòng Giáo vụ đề xuất mượn Phòng Lab Hóa học 12A1 cho tiết 3 sáng thứ Năm.',
    category: 'approval',
    targetTab: 'approvals',
    targetId: 'app-02',
    createdAt: getRelativeDateISO(-1, 15, 25),
    read: true
  }
];

const initialAuditLogs: AuditLogItem[] = [
  { id: 'log-1', action: 'LOGIN_SUCCESS', actorName: 'Trần Hiệu Trưởng (BGH)', roleName: 'Ban Giám Hiệu', details: 'Đăng nhập phiên điều hành BGH', ipAddress: '113.161.72.88 (Đà Nẵng)', createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString() },
  { id: 'log-2', action: 'SUBMIT_REQUEST', actorName: 'Nguyễn Thị Mai', roleName: 'Giáo viên', details: 'Nộp đơn xin nghỉ ốm và bàn giao tiết dạy môn Toán lớp 11A1', ipAddress: '192.168.1.42', createdAt: getRelativeDateISO(0, 14, 30) },
  { id: 'log-3', action: 'APPROVE_REQUEST', actorName: 'Trần Hiệu Trưởng', roleName: 'Ban Giám Hiệu', details: 'Phê duyệt đơn xin phép nghỉ học cho học sinh Nguyễn Văn An (10A1)', ipAddress: '113.161.72.88 (Đà Nẵng)', createdAt: getRelativeDateISO(-1, 19, 30) },
  { id: 'log-4', action: 'TASK_UPDATE', actorName: 'Đặng Cơ Sở Vật Chất', roleName: 'Nhân viên CSVC', details: 'Cập nhật tiến độ kiểm định PCCC khu nhà B lên 85%', ipAddress: '192.168.1.55', createdAt: getRelativeDateISO(-1, 16, 20) },
  { id: 'log-5', action: 'USER_CREATED', actorName: 'Nguyễn Quản Trị', roleName: 'Quản trị viên', details: 'Thêm mới tài khoản giáo viên Vũ Tuấn Anh vào hệ thống', ipAddress: '127.0.0.1', createdAt: getRelativeDateISO(-3, 14, 0) }
];

const initialSchool: SchoolConfig = {
  id: 'a0000000-0000-0000-0000-000000000001',
  code: 'THPT-SOMS-DN',
  name: 'Trường Trung học Phổ thông Chuyên Thực Nghiệm SOMS',
  level: 'THPT',
  status: 'active',
  address: 'Số 158 Đường Lê Duẩn, Quận Hải Châu, TP. Đà Nẵng',
  phone: '0236 3822 555',
  email: 'vanphong@soms.edu.vn',
  website: 'https://thpt-soms.edu.vn',
  principalName: 'TS. Trần Hiệu Trưởng',
  vicePrincipalName: 'ThS. Lê Phó Hiệu Trưởng',
  totalClasses: 24,
  totalStudents: 850,
  totalTeachers: 58
};

const initialAcademicYears: AcademicYearItem[] = [
  {
    id: 'ay-2025',
    schoolId: 'a0000000-0000-0000-0000-000000000001',
    code: '2025-2026',
    name: 'Năm học 2025 - 2026',
    startDate: '2025-09-05',
    endDate: '2026-05-31',
    isActive: true,
    semesters: [
      { id: 'sem-1', academicYearId: 'ay-2025', code: 'HK1', name: 'Học kỳ I', termNumber: 1, startDate: '2025-09-05', endDate: '2026-01-16', isCurrent: true },
      { id: 'sem-2', academicYearId: 'ay-2025', code: 'HK2', name: 'Học kỳ II', termNumber: 2, startDate: '2026-01-17', endDate: '2026-05-31', isCurrent: false }
    ]
  },
  {
    id: 'ay-2026',
    schoolId: 'a0000000-0000-0000-0000-000000000001',
    code: '2026-2027',
    name: 'Năm học 2026 - 2027',
    startDate: '2026-09-05',
    endDate: '2027-05-31',
    isActive: false,
    semesters: [
      { id: 'sem-3', academicYearId: 'ay-2026', code: 'HK1', name: 'Học kỳ I', termNumber: 1, startDate: '2026-09-05', endDate: '2027-01-15', isCurrent: false },
      { id: 'sem-4', academicYearId: 'ay-2026', code: 'HK2', name: 'Học kỳ II', termNumber: 2, startDate: '2027-01-16', endDate: '2027-05-31', isCurrent: false }
    ]
  }
];

const initialSessions: UserSessionItem[] = [
  { id: 'sess_1', userId: 'u3', userFullName: 'Nguyễn Quản Trị (Admin)', ipAddress: '113.161.72.88 (Đà Nẵng, VN)', userAgent: 'Chrome 131.0 on Windows 11 Pro', isRevoked: false, createdAt: new Date(Date.now() - 5 * 60 * 1000).toISOString(), expiresAt: new Date(Date.now() + 86400 * 1000).toISOString() },
  { id: 'sess_2', userId: 'u1', userFullName: 'Trần Hiệu Trưởng (BGH)', ipAddress: '14.241.120.45', userAgent: 'Safari 18.1 on macOS Sonoma', isRevoked: false, createdAt: new Date(Date.now() - 2 * 3600 * 1000).toISOString(), expiresAt: new Date(Date.now() + 86400 * 1000).toISOString() },
  { id: 'sess_3', userId: 'u6', userFullName: 'Nguyễn Thị Mai (GV Toán)', ipAddress: '42.116.89.201', userAgent: 'Mobile Safari on iPhone 15 Pro', isRevoked: false, createdAt: new Date(Date.now() - 4 * 3600 * 1000).toISOString(), expiresAt: new Date(Date.now() + 86400 * 1000).toISOString() },
  { id: 'sess_4', userId: 'u4', userFullName: 'Lê Văn Giáo Vụ (Giáo vụ)', ipAddress: '113.190.234.12', userAgent: 'Edge 131.0 on Windows 10', isRevoked: false, createdAt: new Date(Date.now() - 6 * 3600 * 1000).toISOString(), expiresAt: new Date(Date.now() + 86400 * 1000).toISOString() }
];

function getStored<T>(key: string, defaultValue: T): T {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_PREFIX + key);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(defaultValue));
      return defaultValue;
    }
    return JSON.parse(raw);
  } catch {
    return defaultValue;
  }
}

function setStored<T>(key: string, value: T): void {
  try {
    localStorage.setItem(STORAGE_KEY_PREFIX + key, JSON.stringify(value));
  } catch (err) {
    console.error('Failed to store', key, err);
  }
}

type Listener = () => void;

class SchoolDataStore {
  private listeners: Set<Listener> = new Set();

  public subscribe(listener: Listener): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private notify() {
    this.listeners.forEach(fn => {
      try { fn(); } catch (e) { console.error(e); }
    });
  }

  // --- Users ---
  public getUsers(): UserItem[] {
    return getStored<UserItem[]>('users', initialUsers);
  }

  public createUser(user: Omit<UserItem, 'id' | 'createdAt'>): UserItem {
    const users = this.getUsers();
    const tempId = 'u_' + Date.now();
    const newUser: UserItem = {
      ...user,
      id: tempId,
      createdAt: new Date().toISOString()
    };
    users.unshift(newUser);
    setStored('users', users);
    
    this.updateRoleUserCounts();
    this.addAuditLog('USER_CREATED', `Thêm tài khoản mới: ${newUser.fullName} (${newUser.email})`);
    if (this.isRealJwt()) {
      const schoolId = this.getSchoolConfig().id;
      fetch('/api/admin/users', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          schoolId,
          fullName: user.fullName,
          email: user.email,
          phone: user.phone || null,
          roleCode: user.roles?.[0] || 'teacher'
        })
      })
        .then(r => r.ok ? r.json() : null)
        .then(created => {
          if (created?.id) {
            const cur = this.getUsers().map(u => (u.id === tempId ? { ...u, id: created.id } : u));
            setStored('users', cur);
            this.notify();
          }
        })
        .catch(() => {});
    }
    this.notify();
    return newUser;
  }

  public updateUser(id: string, updates: Partial<UserItem>): UserItem | null {
    const users = this.getUsers();
    const index = users.findIndex(u => u.id === id);
    if (index === -1) return null;

    users[index] = { ...users[index], ...updates };
    setStored('users', users);
    this.updateRoleUserCounts();
    this.addAuditLog('USER_UPDATED', `Cập nhật thông tin tài khoản: ${users[index].fullName}`);
    if (this.isGuid(id)) {
      this.persistToApi(`/api/admin/users/${id}`, 'PUT', {
        fullName: users[index].fullName,
        phone: users[index].phone || null,
        status: users[index].status
      });
    }
    this.notify();
    return users[index];
  }

  public importUsers(newUsersList: Array<Omit<UserItem, 'id' | 'createdAt'>>): number {
    const users = this.getUsers();
    let importedCount = 0;

    newUsersList.forEach(item => {
      // Avoid duplicate email
      const existing = users.find(u => u.email.toLowerCase() === item.email.toLowerCase());
      if (!existing) {
        users.unshift({
          ...item,
          id: 'u_imp_' + Date.now() + '_' + Math.random().toString(36).substring(2, 6),
          createdAt: new Date().toISOString()
        });
        importedCount++;
      }
    });

    if (importedCount > 0) {
      setStored('users', users);
      this.updateRoleUserCounts();
      this.addAuditLog('USER_IMPORT', `Nhập khẩu thành công ${importedCount} tài khoản từ file danh sách`);
      if (this.isRealJwt()) {
        const schoolId = this.getSchoolConfig().id;
        this.persistToApi('/api/admin/users/import', 'POST', {
          schoolId,
          users: newUsersList.map(u => ({
            fullName: u.fullName,
            email: u.email,
            phone: u.phone || null,
            roleCode: u.roles?.[0] || 'teacher'
          }))
        });
      }
      this.notify();
    }
    return importedCount;
  }

  public setUserStatus(id: string, status: 'active' | 'locked' | 'inactive'): void {
    const users = this.getUsers();
    const target = users.find(u => u.id === id);
    if (target) {
      target.status = status;
      setStored('users', users);
      this.addAuditLog(status === 'locked' ? 'USER_LOCKED' : 'USER_UNLOCKED', `${status === 'locked' ? 'Khóa' : 'Mở khóa'} tài khoản: ${target.fullName}`);
      if (this.isGuid(id)) {
        this.persistToApi(`/api/admin/users/${id}/status`, 'PATCH', { status });
      }
      this.notify();
    }
  }

  public resetUserPassword(id: string, newPass?: string): void {
    const users = this.getUsers();
    const target = users.find(u => u.id === id);
    if (target) {
      this.addAuditLog('PASSWORD_RESET', `Đặt lại mật khẩu cho tài khoản: ${target.fullName} (${newPass ? 'Mật khẩu mới đã gửi qua email' : 'Đã thiết lập lại mặc định'})`);
      if (this.isGuid(id)) {
        this.persistToApi(`/api/admin/users/${id}/reset-password`, 'POST', {
          newPassword: newPass && newPass.length >= 6 ? newPass : 'Soms@2026'
        });
      }
      this.notify();
    }
  }

  // --- Roles & Permissions ---
  public getRoles(): RoleDetail[] {
    const roles = getStored<RoleDetail[]>('roles', initialRoles);
    // Dynamically calculate user counts
    const users = this.getUsers();
    roles.forEach(r => {
      r.userCount = users.filter(u => u.roles.includes(r.code)).length;
    });
    return roles;
  }

  public createRole(role: RoleDetail): RoleDetail {
    const roles = this.getRoles();
    const existing = roles.find(r => r.code === role.code);
    if (existing) {
      throw new Error(`Mã vai trò "${role.code}" đã tồn tại!`);
    }
    roles.push(role);
    setStored('roles', roles);
    this.addAuditLog('CREATE_ROLE', `Tạo vai trò mới: ${role.nameVi} [${role.code}]`);
    this.notify();
    return role;
  }

  public updateRolePermissions(roleCode: string, perms: string[]): void {
    const roles = this.getRoles();
    const target = roles.find(r => r.code === roleCode);
    if (target) {
      target.permissionCodes = perms;
      setStored('roles', roles);
      this.addAuditLog('UPDATE_PERMISSIONS', `Cập nhật phân quyền cho vai trò: ${target.nameVi} (${perms.length} quyền)`);
      this.persistToApi('/api/admin/roles/permissions', 'PUT', { roleCode, permissionCodes: perms });
      this.notify();
    }
  }

  private updateRoleUserCounts(): void {
    const users = this.getUsers();
    const roles = getStored<RoleDetail[]>('roles', initialRoles);
    roles.forEach(r => {
      r.userCount = users.filter(u => u.roles.includes(r.code)).length;
    });
    setStored('roles', roles);
  }

  // --- Approvals (BF04) ---
  public getApprovals(filter: { status?: string; requestType?: string } = {}): ApprovalRequestItem[] {
    let items = getStored<ApprovalRequestItem[]>('approvals', initialApprovals);
    if (filter.status) {
      items = items.filter(a => a.status === filter.status);
    }
    if (filter.requestType) {
      items = items.filter(a => a.requestType === filter.requestType);
    }
    return items;
  }

  public processApprovalDecision(
    id: string, 
    decision: 'approved' | 'rejected', 
    note?: string, 
    actorName = 'Trần Hiệu Trưởng',
    actorRole = 'Hiệu trưởng',
    isDelegated = false
  ): void {
    const approvals = getStored<ApprovalRequestItem[]>('approvals', initialApprovals);
    const target = approvals.find(a => a.id === id);
    if (target) {
      target.status = decision;
      target.finalDecisionAt = new Date().toISOString();
      if (decision === 'approved') {
        target.currentStep = target.totalSteps || 2;
        target.stepNameVi = 'Đã hoàn tất phê duyệt';
      } else {
        target.stepNameVi = 'Ban Giám Hiệu đã từ chối';
      }

      target.histories.push({
        id: 'h_' + Date.now(),
        action: isDelegated 
          ? (decision === 'approved' ? 'ỦY_QUYỀN_PHÊ_DUYỆT' : 'ỦY_QUYỀN_TỪ_CHỐI')
          : (decision === 'approved' ? 'HIỆU_TRƯỞNG_PHÊ_DUYỆT' : 'HIỆU_TRƯỞNG_TỪ_CHỐI'),
        actorName,
        actorRole,
        stepNumber: target.totalSteps || 2,
        note: note || (decision === 'approved' ? 'Ban Giám hiệu đồng ý phê duyệt' : 'Ban Giám hiệu không phê duyệt'),
        createdAt: new Date().toISOString()
      });
      setStored('approvals', approvals);

      this.addNotification({
        title: decision === 'approved' ? 'Hồ sơ đã được phê duyệt' : 'Hồ sơ bị từ chối',
        message: `${actorName} đã ${decision === 'approved' ? 'phê duyệt' : 'từ chối'} hồ sơ "${target.title}"`,
        category: 'approval',
        targetTab: 'approvals',
        targetId: target.id
      });

      this.addAuditLog(
        decision === 'approved' ? 'APPROVE_REQUEST' : 'REJECT_REQUEST', 
        `Xử lý hồ sơ [${target.requestCode}]: ${decision === 'approved' ? 'Phê duyệt' : 'Từ chối'}. Người duyệt: ${actorName} (${actorRole}). Ghi chú: ${note || 'Không'}`
      );
      if (this.isGuid(id)) {
        this.persistToApi(`/api/approvals/${id}/decision`, 'POST', { decision, note });
      }
      this.notify();
    }
  }

  // --- Approval Delegations (MGT-Delegation) ---
  public getDelegations(): ApprovalDelegationItem[] {
    return getStored<ApprovalDelegationItem[]>('delegations', initialDelegations);
  }

  public toggleDelegation(id: string): void {
    const list = this.getDelegations();
    const item = list.find(d => d.id === id);
    if (item) {
      item.isActive = !item.isActive;
      setStored('delegations', list);
      this.addAuditLog(
        'DELEGATION_TOGGLED', 
        `Cập nhật trạng thái ủy quyền [${item.delegateeName}]: ${item.isActive ? 'Đang kích hoạt' : 'Tạm dừng'}`
      );
      this.notify();
    }
  }

  public addDelegation(data: Omit<ApprovalDelegationItem, 'id'>): ApprovalDelegationItem {
    const list = this.getDelegations();
    const newDel: ApprovalDelegationItem = {
      ...data,
      id: 'del_' + Date.now()
    };
    list.unshift(newDel);
    setStored('delegations', list);
    this.addAuditLog('DELEGATION_CREATED', `Thiết lập văn bản ủy quyền mới cho: ${newDel.delegateeName}`);
    this.notify();
    return newDel;
  }

  // --- Tasks (BF08) ---
  public getTasks(status?: string, category?: string): SchoolTaskItem[] {
    let tasks = getStored<SchoolTaskItem[]>('tasks', initialTasks);
    const today = new Date().toISOString().split('T')[0];

    // Compute automatic overdue status
    tasks = tasks.map(t => {
      if (t.status !== 'completed' && t.dueDate && t.dueDate < today) {
        return { ...t, status: 'overdue' as const };
      }
      return t;
    });

    if (status) {
      tasks = tasks.filter(t => t.status === status);
    }
    if (category) {
      tasks = tasks.filter(t => t.category === category);
    }
    return tasks;
  }

  public updateTaskProgress(id: string, progress: number): void {
    const tasks = getStored<SchoolTaskItem[]>('tasks', initialTasks);
    const target = tasks.find(t => t.id === id);
    if (target) {
      const validProgress = Math.min(100, Math.max(0, progress));
      if (target.assignments.length > 0) {
        target.assignments[0].progressPercent = validProgress;
      }
      if (validProgress === 100) {
        target.status = 'completed';
        target.completedAt = new Date().toISOString();
      } else if (validProgress > 0) {
        target.status = 'in_progress';
      }
      setStored('tasks', tasks);
      this.addAuditLog('TASK_PROGRESS', `Cập nhật tiến độ nhiệm vụ "${target.title}": ${validProgress}%`);
      if (this.isGuid(id)) {
        this.persistToApi(`/api/management/tasks/${id}/progress`, 'PUT', { progressPercent: validProgress });
        if (validProgress === 100) {
          this.persistToApi(`/api/management/tasks/${id}/complete`, 'POST');
        }
      }
      this.notify();
    }
  }

  public completeTask(id: string): void {
    this.updateTaskProgress(id, 100);
  }

  public createTask(task: { title: string; description?: string; category?: string; priority?: string; dueDate?: string; assigneeName?: string }): SchoolTaskItem {
    const tasks = getStored<SchoolTaskItem[]>('tasks', initialTasks);
    const newTask: SchoolTaskItem = {
      id: 'tsk_' + Date.now(),
      title: task.title,
      description: task.description,
      category: task.category || 'academic',
      categoryNameVi: task.category === 'facility' ? 'Cơ sở vật chất & An toàn' : task.category === 'event' ? 'Phong trào & Sự kiện' : 'Chuyên môn & Khảo thí',
      createdBy: 'u1',
      creatorName: 'Trần Hiệu Trưởng',
      priority: (task.priority as any) || 'medium',
      status: 'in_progress',
      dueDate: task.dueDate,
      createdAt: new Date().toISOString(),
      assignments: [
        {
          id: 'as_' + Date.now(),
          assigneeId: 'u5',
          assigneeName: task.assigneeName || 'Thầy Phạm Tổ Trưởng',
          roleInTask: 'Chịu trách nhiệm',
          progressPercent: 0,
          assignedAt: new Date().toISOString()
        }
      ]
    };
    tasks.unshift(newTask);
    setStored('tasks', tasks);
    this.addNotification({
      title: 'Nhiệm vụ mới được giao',
      message: `BGH giao nhiệm vụ mới: "${task.title}"`,
      category: 'task',
      targetTab: 'tasks',
      targetId: newTask.id
    });
    this.addAuditLog('CREATE_TASK', `BGH giao nhiệm vụ: "${task.title}"`);
    if (this.isRealJwt()) {
      const schoolId = this.getSchoolConfig().id;
      fetch('/api/management/tasks', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          schoolId,
          title: task.title,
          description: task.description || null,
          category: task.category || 'academic',
          priority: task.priority || 'medium',
          dueDate: task.dueDate ? new Date(task.dueDate).toISOString() : null
        })
      })
        .then(r => r.ok ? r.json() : null)
        .then(created => {
          if (created?.id) {
            const cur = getStored<SchoolTaskItem[]>('tasks', initialTasks).map(t =>
              t.id === newTask.id ? { ...t, id: created.id } : t
            );
            setStored('tasks', cur);
            this.notify();
          }
        })
        .catch(() => {});
    }
    this.notify();
    return newTask;
  }

  // --- AI Operational Alerts (MGT-29 -> MGT-32) ---
  public getAiOperationalAlerts(): AiOperationalAlert[] {
    return getStored<AiOperationalAlert[]>('aiAlerts', initialAiAlerts);
  }

  public dismissAiAlert(id: string): void {
    let alerts = this.getAiOperationalAlerts();
    alerts = alerts.filter(a => a.id !== id);
    setStored('aiAlerts', alerts);
    this.notify();
  }

  public applyAiSuggestion(id: string): string {
    const alerts = this.getAiOperationalAlerts();
    const alert = alerts.find(a => a.id === id);
    if (!alert) return 'Không tìm thấy cảnh báo';

    let successMessage = 'Đã áp dụng đề xuất từ AI';

    if (alert.suggestedAction?.actionType === 'apply_substitute') {
      // Auto approve or update approval PT-2026-081
      const payload = alert.suggestedAction.payload;
      if (payload?.requestId) {
        this.processApprovalDecision(
          payload.requestId, 
          'approved', 
          'Ban Giám Hiệu phê duyệt theo đề xuất phân công dạy thay từ AI: Thầy Vũ Tuấn Anh dạy thay 4 tiết Toán 11A1.'
        );
        successMessage = 'Đã duyệt đề xuất và phân công Thầy Vũ Tuấn Anh dạy thay môn Toán lớp 11A1 thành công!';
      }
    } else if (alert.suggestedAction?.actionType === 'resolve_conflict') {
      successMessage = 'Đã điều phối và cập nhật lịch thực hành: Chuyển lớp 11B2 sang Phòng Thí nghiệm Sinh học.';
    } else if (alert.suggestedAction?.actionType === 'send_warning') {
      this.addAuditLog('SMS_ALERT_SENT', 'Gửi tin nhắn cảnh báo tiến độ PCCC tới Đặng Cơ Sở Vật Chất');
      successMessage = 'Đã gửi tin nhắn đôn đốc khẩn cấp tới phụ trách CSVC!';
    }

    // Remove or resolve this alert
    this.dismissAiAlert(id);
    return successMessage;
  }

  // --- Announcements (MGT-26 -> MGT-28) ---
  public getAnnouncements(): SchoolAnnouncement[] {
    return getStored<SchoolAnnouncement[]>('announcements', initialAnnouncements);
  }

  public createAnnouncement(item: Omit<SchoolAnnouncement, 'id' | 'createdAt' | 'readCount' | 'totalTargetCount' | 'status' | 'targetAudienceNameVi'>): SchoolAnnouncement {
    const list = this.getAnnouncements();
    let totalTarget = 924;
    let targetNameVi = 'Toàn trường (CB, GV, HS, PH)';

    if (item.targetAudience === 'teachers') {
      totalTarget = 58;
      targetNameVi = 'Đội ngũ Giáo viên & Cán bộ';
    } else if (item.targetAudience === 'students') {
      totalTarget = 850;
      targetNameVi = 'Học sinh toàn trường';
    } else if (item.targetAudience === 'parents') {
      totalTarget = 780;
      targetNameVi = 'Phụ huynh học sinh';
    }

    const newAnnouncement: SchoolAnnouncement = {
      ...item,
      id: 'ann_' + Date.now(),
      targetAudienceNameVi: targetNameVi,
      totalTargetCount: totalTarget,
      readCount: 0,
      status: 'published',
      createdAt: new Date().toISOString()
    };

    list.unshift(newAnnouncement);
    setStored('announcements', list);
    this.addAuditLog('CREATE_ANNOUNCEMENT', `Ban Giám Hiệu phát hành thông báo: "${item.title}"`);
    if (this.isRealJwt()) {
      const schoolId = this.getSchoolConfig().id;
      fetch('/api/management/announcements', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({
          schoolId,
          title: item.title,
          content: item.content,
          priority: item.priority,
          targetAudience: item.targetAudience,
          senderName: item.senderName,
          senderRole: item.senderRole
        })
      })
        .then(r => r.ok ? r.json() : null)
        .then(created => {
          if (created?.id) {
            const cur = this.getAnnouncements().map(a =>
              a.id === newAnnouncement.id ? { ...a, ...created } : a
            );
            setStored('announcements', cur);
            this.notify();
          }
        })
        .catch(() => {});
    }
    this.notify();
    return newAnnouncement;
  }

  public deleteAnnouncement(id: string): void {
    let list = this.getAnnouncements();
    list = list.filter(a => a.id !== id);
    setStored('announcements', list);
    this.addAuditLog('DELETE_ANNOUNCEMENT', `Xóa thông báo ID: ${id}`);
    if (this.isGuid(id)) {
      this.persistToApi(`/api/management/announcements/${id}`, 'DELETE');
    }
    this.notify();
  }

  public async remindUnreadAnnouncement(id: string): Promise<number> {
    if (!this.isRealJwt() || !this.isGuid(id)) return 0;
    try {
      const res = await fetch(`/api/management/announcements/${id}/remind`, {
        method: 'POST',
        headers: this.getAuthHeaders()
      });
      if (!res.ok) return 0;
      const data = await res.json();
      return typeof data?.remindedCount === 'number' ? data.remindedCount : 0;
    } catch {
      return 0;
    }
  }

  // --- Academic Plans & Teaching Assignments (MGT-03 -> MGT-06) ---
  public getEducationPlan(): SchoolEducationPlan {
    return getStored<SchoolEducationPlan>('educationPlan', initialEducationPlan);
  }

  public updateEducationPlan(updates: Partial<SchoolEducationPlan>): void {
    const plan = this.getEducationPlan();
    const updated = { ...plan, ...updates };
    setStored('educationPlan', updated);
    this.addAuditLog('UPDATE_EDUCATION_PLAN', `Cập nhật Kế hoạch Giáo dục Nhà trường năm học ${updated.academicYear}`);
    this.notify();
  }

  public getTeachingAssignments(): TeacherAssignmentItem[] {
    return getStored<TeacherAssignmentItem[]>('teachingAssignments', initialTeachingAssignments);
  }

  public updateTeachingAssignment(id: string, updates: Partial<TeacherAssignmentItem>): void {
    const list = this.getTeachingAssignments();
    const idx = list.findIndex(a => a.id === id);
    if (idx !== -1) {
      const item = { ...list[idx], ...updates };
      item.totalPeriods = item.assignedPeriods + item.reductionPeriods;
      item.balance = item.totalPeriods - item.standardQuota;
      item.status = item.balance === 0 ? 'balanced' : item.balance > 0 ? 'over_quota' : 'under_quota';
      list[idx] = item;
      setStored('teachingAssignments', list);
      this.addAuditLog('UPDATE_TEACHING_ASSIGNMENT', `Điều chỉnh phân công chuyên môn: ${item.teacherName} (${item.totalPeriods} tiết/tuần)`);
      this.notify();
    }
  }

  public getClassRooms(): ClassRoomItem[] {
    return getStored<ClassRoomItem[]>('classRooms', initialClassRooms);
  }

  public updateClassHomeroom(classId: string, teacherId: string, teacherName: string): void {
    const list = this.getClassRooms();
    const target = list.find(c => c.id === classId);
    if (target) {
      const oldTeacher = target.homeroomTeacherName;
      target.homeroomTeacherId = teacherId;
      target.homeroomTeacherName = teacherName;
      setStored('classRooms', list);

      // Also sync teacher assignment reduction periods
      const assignments = this.getTeachingAssignments();
      const asg = assignments.find(a => a.teacherId === teacherId);
      if (asg && !asg.isHomeroom) {
        asg.isHomeroom = true;
        asg.homeroomClass = target.code;
        asg.standardQuota = 13;
        asg.reductionPeriods = 4;
        asg.totalPeriods = asg.assignedPeriods + asg.reductionPeriods;
        asg.balance = asg.totalPeriods - asg.standardQuota;
        asg.status = asg.balance === 0 ? 'balanced' : asg.balance > 0 ? 'over_quota' : 'under_quota';
        setStored('teachingAssignments', assignments);
      }

      this.addAuditLog('ASSIGN_HOMEROOM', `Phân công GVCN lớp ${target.code}: ${teacherName} (thay thế ${oldTeacher})`);
      this.notify();
    }
  }

  public getDepartmentPlans(): DepartmentPlanItem[] {
    return getStored<DepartmentPlanItem[]>('deptPlans', initialDepartmentPlans);
  }

  public updateDepartmentPlanStatus(id: string, status: 'approved' | 'revision_requested', feedback?: string): void {
    const list = this.getDepartmentPlans();
    const target = list.find(p => p.id === id);
    if (target) {
      target.status = status;
      target.reviewedBy = 'TS. Trần Hiệu Trưởng';
      target.reviewedAt = new Date().toISOString();
      if (feedback) target.feedback = feedback;
      setStored('deptPlans', list);

      this.addNotification({
        title: status === 'approved' ? 'Kế hoạch Tổ chuyên môn đã duyệt' : 'Yêu cầu sửa đổi Kế hoạch',
        message: `BGH đã ${status === 'approved' ? 'phê duyệt' : 'yêu cầu chỉnh sửa'} kế hoạch của ${target.departmentName}`,
        category: 'academic',
        targetTab: 'academic-plans'
      });

      this.addAuditLog(
        status === 'approved' ? 'APPROVE_DEPT_PLAN' : 'REVISE_DEPT_PLAN',
        `Ban Giám Hiệu ${status === 'approved' ? 'phê duyệt' : 'yêu cầu điều chỉnh'} kế hoạch ${target.departmentName}`
      );
      this.notify();
    }
  }

  // --- Executive Dashboard Summary (BF09) ---
  public getExecutiveSummary(): ExecutiveDashboardSummary {
    const approvals = this.getApprovals();
    const tasks = this.getTasks();
    const pendingApprovals = approvals.filter(a => a.status === 'pending');
    const activeTasks = tasks.filter(t => t.status === 'in_progress');
    const overdueTasks = tasks.filter(t => t.status === 'overdue');
    const aiAlerts = this.getAiOperationalAlerts();
    const synced = getStored<Partial<ExecutiveDashboardSummary> | null>('executiveSummary', null);

    return {
      kpis: {
        totalStudents: synced?.kpis?.totalStudents ?? 850,
        totalTeachers: synced?.kpis?.totalTeachers ?? 58,
        totalStaff: synced?.kpis?.totalStaff ?? 12,
        totalClasses: synced?.kpis?.totalClasses ?? 24,
        pendingApprovalsCount: pendingApprovals.length,
        activeTasksCount: activeTasks.length,
        overdueTasksCount: overdueTasks.length
      },
      attendanceToday: {
        presentRatePercent: 98.4,
        totalAbsentToday: 14,
        excusedAbsent: 8,
        unexcusedAbsent: 2
      },
      finance: {
        totalExpectedRevenue: 3200000000,
        totalCollectedRevenue: 2851200000,
        outstandingDebt: 348800000,
        collectionRatePercent: 89.1
      },
      academicProgress: {
        teachingScheduleCompletedPercent: 94.5,
        gradesEnteredPercent: 88.0,
        upcomingExamsCount: 2
      },
      urgentAlerts: [
        {
          id: 'alt-1',
          type: 'warning',
          title: 'Đề xuất phân công dạy thay môn Toán lớp 11A1',
          message: 'Cô Nguyễn Thị Mai xin nghỉ ốm 2 ngày. Tổ Toán đề xuất thầy Vũ Tuấn Anh dạy thay 4 tiết.',
          timestamp: 'Hôm nay, 07:30',
          actionUrl: '/management/approvals?id=app-01'
        },
        {
          id: 'alt-2',
          type: 'info',
          title: 'Đề xuất mượn phòng thí nghiệm Hóa học 12A1',
          message: 'Giáo vụ xin chuyển tiết 3 sáng thứ Năm sang Lab Hóa học. Phòng học đã được thẩm định trống.',
          timestamp: 'Hôm qua, 15:20',
          actionUrl: '/management/approvals?id=app-02'
        },
        {
          id: 'alt-3',
          type: 'danger',
          title: 'Hạn chót kiểm định thiết bị PCCC khu nhà B',
          message: 'Nhiệm vụ kiểm định an toàn điện và thiết bị PCCC đợt 1 cần nộp biên bản trước ngày mai.',
          timestamp: getRelativeDateVN(-1),
          actionUrl: '/management/tasks?id=tsk-02'
        }
      ],
      pendingApprovals,
      activeTasks,
      aiOperationalAlerts: aiAlerts
    };
  }

  // --- Notifications ---
  public getNotifications(): SystemNotification[] {
    return getStored<SystemNotification[]>('notifications', initialNotifications);
  }

  public markNotificationAsRead(id: string): void {
    const list = this.getNotifications();
    const item = list.find(n => n.id === id);
    if (item) {
      item.read = true;
      setStored('notifications', list);
      this.notify();
    }
  }

  public markAllNotificationsAsRead(): void {
    const list = this.getNotifications();
    list.forEach(n => n.read = true);
    setStored('notifications', list);
    this.notify();
  }

  public addNotification(n: Omit<SystemNotification, 'id' | 'createdAt' | 'read'>): void {
    const list = this.getNotifications();
    list.unshift({
      ...n,
      id: 'notif_' + Date.now(),
      createdAt: new Date().toISOString(),
      read: false
    });
    setStored('notifications', list);
  }

  // --- Audit Logs ---
  public getAuditLogs(): AuditLogItem[] {
    return getStored<AuditLogItem[]>('auditLogs', initialAuditLogs);
  }

  public addAuditLog(action: string, details: string, actorName = 'Trần Hiệu Trưởng'): void {
    const logs = this.getAuditLogs();
    logs.unshift({
      id: 'log_' + Date.now(),
      action,
      actorName,
      roleName: 'Ban Giám Hiệu',
      details,
      ipAddress: '192.168.1.15',
      createdAt: new Date().toISOString()
    });
    setStored('auditLogs', logs.slice(0, 50));
  }

  // --- School Config & Academic Years ---
  public getSchoolConfig(): SchoolConfig {
    return getStored<SchoolConfig>('schoolConfig', initialSchool);
  }

  public setSchoolNameCache(name: string): void {
    if (!name) return;
    const current = this.getSchoolConfig();
    if (current.name === name) return;
    setStored('schoolConfig', { ...current, name });
    this.notify();
  }

  public updateSchoolConfig(config: Partial<SchoolConfig>): SchoolConfig {
    const current = this.getSchoolConfig();
    const updated = { ...current, ...config };
    setStored('schoolConfig', updated);
    this.addAuditLog('SCHOOL_CONFIG_UPDATE', `Cập nhật thông tin trường: ${updated.name}`);
    if (this.isGuid(updated.id)) {
      this.persistToApi(`/api/admin/config/schools/${updated.id}`, 'PUT', {
        name: updated.name,
        level: updated.level === 'THPT' ? 'high' : updated.level,
        email: updated.email,
        phone: updated.phone,
        address: updated.address
      });
    }
    this.notify();
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('soms:school-updated', { detail: { name: updated.name } }));
    }
    return updated;
  }

  public getAcademicYears(): AcademicYearItem[] {
    return getStored<AcademicYearItem[]>('academicYears', initialAcademicYears);
  }

  public createAcademicYear(code: string, name: string, startDate: string, endDate: string): AcademicYearItem {
    const years = this.getAcademicYears();
    const newYear: AcademicYearItem = {
      id: 'ay_' + Date.now(),
      schoolId: 'a0000000-0000-0000-0000-000000000001',
      code,
      name,
      startDate,
      endDate,
      isActive: false,
      semesters: [
        { id: 'sem_' + Date.now() + '_1', academicYearId: 'new', code: 'HK1', name: 'Học kỳ I', termNumber: 1, startDate, endDate: '2027-01-15', isCurrent: false },
        { id: 'sem_' + Date.now() + '_2', academicYearId: 'new', code: 'HK2', name: 'Học kỳ II', termNumber: 2, startDate: '2027-01-16', endDate, isCurrent: false }
      ]
    };
    years.push(newYear);
    setStored('academicYears', years);
    this.addAuditLog('CREATE_ACADEMIC_YEAR', `Tạo năm học mới: ${name}`);
    if (this.isRealJwt()) {
      const schoolId = this.getSchoolConfig().id;
      fetch('/api/admin/config/academic-years', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ schoolId, code, name, startDate, endDate })
      })
        .then(r => r.ok ? r.json() : null)
        .then(created => {
          if (created?.id) {
            const cur = this.getAcademicYears().map(y => (y.id === newYear.id ? created : y));
            setStored('academicYears', cur);
            this.notify();
          }
        })
        .catch(() => {});
    }
    this.notify();
    return newYear;
  }

  public activateAcademicYear(id: string): void {
    const years = this.getAcademicYears();
    years.forEach(y => y.isActive = (y.id === id));
    setStored('academicYears', years);
    const active = years.find(y => y.id === id);
    this.addAuditLog('ACTIVATE_ACADEMIC_YEAR', `Kích hoạt năm học chính thức: ${active?.name || id}`);
    if (this.isGuid(id)) {
      this.persistToApi(`/api/admin/config/academic-years/${id}/activate`, 'POST');
    }
    this.notify();
  }

  public closeAcademicYear(id: string): void {
    const years = this.getAcademicYears();
    const target = years.find(y => y.id === id);
    if (target) {
      target.isActive = false;
      setStored('academicYears', years);
      this.addAuditLog('CLOSE_ACADEMIC_YEAR', `Đóng/khóa niên khóa: ${target.name}`);
      this.notify();
    }
  }

  public activateSemester(yearId: string, semesterId: string): void {
    const years = this.getAcademicYears();
    const year = years.find(y => y.id === yearId);
    if (year) {
      year.semesters.forEach(s => s.isCurrent = (s.id === semesterId));
      setStored('academicYears', years);
      const sem = year.semesters.find(s => s.id === semesterId);
      this.addAuditLog('ACTIVATE_SEMESTER', `Kích hoạt học kỳ hiện tại: ${sem?.name} (${year.name})`);
      this.notify();
    }
  }

  // --- ADM-21/24: User Sessions ---
  public getUserSessions(): UserSessionItem[] {
    return getStored<UserSessionItem[]>('user_sessions', initialSessions);
  }

  public revokeSession(sessionId: string): void {
    let sessions = this.getUserSessions();
    const target = sessions.find(s => s.id === sessionId);
    sessions = sessions.filter(s => s.id !== sessionId);
    setStored('user_sessions', sessions);
    if (target) {
      this.addAuditLog('SESSION_REVOKED', `Buộc đăng xuất phiên truy cập của ${target.userFullName} (IP: ${target.ipAddress})`);
    }
    if (this.isGuid(sessionId)) {
      this.persistToApi(`/api/admin/audit/sessions/${sessionId}/revoke`, 'POST');
    }
    this.notify();
  }

  public revokeAllOtherSessions(currentUserId?: string): void {
    let sessions = this.getUserSessions();
    sessions = sessions.filter(s => s.userId === currentUserId);
    setStored('user_sessions', sessions);
    this.addAuditLog('ALL_SESSIONS_REVOKED', 'Quản trị viên thu hồi toàn bộ các phiên đăng nhập khác trong hệ thống');
    this.notify();
  }

  // --- ADM-15: General Categories ---
  public getCategories(): GeneralCategoryItem[] {
    return getStored<GeneralCategoryItem[]>('categories', initialCategories);
  }

  public addCategory(cat: Omit<GeneralCategoryItem, 'id'>): GeneralCategoryItem {
    const list = this.getCategories();
    const newCat: GeneralCategoryItem = {
      ...cat,
      id: 'cat_' + Date.now()
    };
    list.push(newCat);
    setStored('categories', list);
    this.addAuditLog('CREATE_CATEGORY', `Thêm danh mục mới: ${cat.name} (${cat.type})`);
    this.notify();
    return newCat;
  }

  public toggleCategory(id: string): void {
    const list = this.getCategories();
    const item = list.find(c => c.id === id);
    if (item) {
      item.isActive = !item.isActive;
      setStored('categories', list);
      this.addAuditLog('TOGGLE_CATEGORY', `${item.isActive ? 'Kích hoạt' : 'Vô hiệu hóa'} danh mục: ${item.name}`);
      this.notify();
    }
  }

  // --- ADM-16, ADM-17: Communication & Notification Templates ---
  public getCommunicationSettings(): CommunicationSettings {
    return getStored<CommunicationSettings>('commSettings', initialCommSettings);
  }

  public updateCommunicationSettings(settings: Partial<CommunicationSettings>): CommunicationSettings {
    const current = this.getCommunicationSettings();
    const updated = { ...current, ...settings };
    setStored('commSettings', updated);
    this.addAuditLog('COMM_SETTINGS_UPDATE', 'Cập nhật cấu hình SMTP & SMS Gateway');
    this.notify();
    return updated;
  }

  public getNotificationTemplates(): NotificationTemplate[] {
    return getStored<NotificationTemplate[]>('templates', initialTemplates);
  }

  public updateNotificationTemplate(id: string, updates: Partial<NotificationTemplate>): void {
    const list = this.getNotificationTemplates();
    const index = list.findIndex(t => t.id === id);
    if (index !== -1) {
      list[index] = { ...list[index], ...updates };
      setStored('templates', list);
      this.addAuditLog('TEMPLATE_UPDATE', `Cập nhật mẫu thông báo: ${list[index].title}`);
      this.notify();
    }
  }

  // --- ADM-25: Backups & Restore ---
  public getBackups(): BackupRecord[] {
    return getStored<BackupRecord[]>('backups', initialBackups);
  }

  public createBackup(type: 'full' | 'incremental' = 'full'): BackupRecord {
    const list = this.getBackups();
    const now = new Date();
    const timestampStr = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
    const newBackup: BackupRecord = {
      id: 'bk_' + Date.now(),
      fileName: `soms_backup_${type}_${timestampStr}.sql.gz`,
      sizeFormatted: type === 'full' ? '49.1 MB' : '4.6 MB',
      type,
      status: 'completed',
      createdAt: now.toISOString(),
      checksum: 'sha256:' + Math.random().toString(36).substring(2, 14)
    };
    list.unshift(newBackup);
    setStored('backups', list);
    this.addAuditLog('DATABASE_BACKUP', `Tạo thành công bản sao lưu CSDL: ${newBackup.fileName}`);
    this.notify();
    return newBackup;
  }

  public restoreBackup(id: string): boolean {
    const list = this.getBackups();
    const target = list.find(b => b.id === id);
    if (target) {
      this.addAuditLog('DATABASE_RESTORE', `Khôi phục CSDL từ bản sao lưu: ${target.fileName}`);
      this.notify();
      return true;
    }
    return false;
  }

  // --- Real Supabase Backend Synchronization ---
  private isRealJwt(): boolean {
    const token = localStorage.getItem('soms_access_token');
    return !!token && !token.startsWith('mock_jwt_token_for_demo_');
  }

  private getAuthHeaders(): HeadersInit {
    const token = localStorage.getItem('soms_access_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {})
    };
  }

  private isGuid(val?: string): boolean {
    return !!val && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
  }

  public async syncFromBackend(schoolId?: string, roles: string[] = []): Promise<void> {
    if (!this.isRealJwt()) return;

    const headers = this.getAuthHeaders();
    const sid = this.isGuid(schoolId) ? schoolId! : '11111111-1111-1111-1111-111111111111';
    const roleSet = new Set(roles.map(r => r.toLowerCase()));

    try {
      if (roleSet.has('system_admin')) {
        const [usersRes, rolesRes, schoolsRes, yearsRes, logsRes, sessionsRes] = await Promise.allSettled([
          fetch('/api/admin/users?page=1&pageSize=100', { headers }),
          fetch('/api/admin/roles', { headers }),
          fetch('/api/admin/config/schools', { headers }),
          fetch(`/api/admin/config/academic-years/${sid}`, { headers }),
          fetch('/api/admin/audit/logs?page=1&pageSize=50', { headers }),
          fetch(`/api/admin/audit/sessions?schoolId=${sid}`, { headers })
        ]);

        if (usersRes.status === 'fulfilled' && usersRes.value.ok) {
          const data = await usersRes.value.json();
          if (Array.isArray(data?.items) && data.items.length > 0) {
            setStored('users', data.items);
          }
        }
        if (rolesRes.status === 'fulfilled' && rolesRes.value.ok) {
          const data = await rolesRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('roles', data);
          }
        }
        if (schoolsRes.status === 'fulfilled' && schoolsRes.value.ok) {
          const data = await schoolsRes.value.json();
          const match = Array.isArray(data) ? (data.find((s: any) => s.id === sid) || data[0]) : null;
          if (match) {
            const current = this.getSchoolConfig();
            setStored('schoolConfig', {
              ...current,
              id: match.id,
              code: match.code || current.code,
              name: match.name || current.name,
              level: match.level === 'high' ? 'THPT' : (match.level || current.level),
              email: match.email || current.email,
              phone: match.phone || current.phone,
              address: match.address || current.address,
              status: match.status || current.status
            });
          }
        }
        if (yearsRes.status === 'fulfilled' && yearsRes.value.ok) {
          const data = await yearsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('academicYears', data);
          }
        }
        if (logsRes.status === 'fulfilled' && logsRes.value.ok) {
          const data = await logsRes.value.json();
          if (Array.isArray(data?.items) && data.items.length > 0) {
            setStored('auditLogs', data.items);
          }
        }
        if (sessionsRes.status === 'fulfilled' && sessionsRes.value.ok) {
          const data = await sessionsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('user_sessions', data);
          }
        }
      }

      if (roleSet.has('school_management')) {
        const [approvalsRes, tasksRes, summaryRes, announcementsRes, schoolsRes, yearsRes] = await Promise.allSettled([
          fetch(`/api/approvals?schoolId=${sid}`, { headers }),
          fetch(`/api/management/tasks?schoolId=${sid}`, { headers }),
          fetch(`/api/management/dashboard/summary?schoolId=${sid}`, { headers }),
          fetch(`/api/management/announcements?schoolId=${sid}`, { headers }),
          fetch('/api/admin/config/schools', { headers }),
          fetch(`/api/admin/config/academic-years/${sid}`, { headers })
        ]);

        if (approvalsRes.status === 'fulfilled' && approvalsRes.value.ok) {
          const data = await approvalsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('approvals', data);
          }
        }
        if (tasksRes.status === 'fulfilled' && tasksRes.value.ok) {
          const data = await tasksRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('tasks', data);
          }
        }
        if (summaryRes.status === 'fulfilled' && summaryRes.value.ok) {
          const summaryData = await summaryRes.value.json();
          if (summaryData?.kpis) {
            setStored('executiveSummary', summaryData);
          }
        }
        if (announcementsRes.status === 'fulfilled' && announcementsRes.value.ok) {
          const annData = await announcementsRes.value.json();
          if (Array.isArray(annData)) {
            setStored('announcements', annData);
          }
        }
        if (schoolsRes.status === 'fulfilled' && schoolsRes.value.ok) {
          const data = await schoolsRes.value.json();
          const match = Array.isArray(data) ? (data.find((s: any) => s.id === sid) || data[0]) : null;
          if (match) {
            const current = this.getSchoolConfig();
            setStored('schoolConfig', {
              ...current,
              id: match.id,
              code: match.code || current.code,
              name: match.name || current.name,
              level: match.level === 'high' ? 'THPT' : (match.level || current.level),
              email: match.email || current.email,
              phone: match.phone || current.phone,
              address: match.address || current.address,
              status: match.status || current.status
            });
          }
        }
        if (yearsRes.status === 'fulfilled' && yearsRes.value.ok) {
          const data = await yearsRes.value.json();
          if (Array.isArray(data) && data.length > 0) {
            setStored('academicYears', data);
          }
        }
      }

      this.notify();
    } catch {
      // Keep local cache cleanly if backend is unreachable
    }
  }

  public persistToApi(url: string, method: 'POST' | 'PUT' | 'PATCH' | 'DELETE', body?: unknown): void {
    if (!this.isRealJwt()) return;
    fetch(url, {
      method,
      headers: this.getAuthHeaders(),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {})
    }).catch(() => {});
  }

  public async updateMyProfile(updates: { fullName?: string; phone?: string; avatarPath?: string }): Promise<boolean> {
    if (!this.isRealJwt()) return true;
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PUT',
        headers: this.getAuthHeaders(),
        body: JSON.stringify(updates)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  public async changeMyPassword(currentPassword: string, newPassword: string): Promise<{ ok: boolean; message?: string }> {
    if (!this.isRealJwt()) return { ok: true };
    try {
      const res = await fetch('/api/auth/change-password', {
        method: 'POST',
        headers: this.getAuthHeaders(),
        body: JSON.stringify({ currentPassword, newPassword })
      });
      const data = await res.json().catch(() => ({}));
      return { ok: res.ok, message: data.message };
    } catch {
      return { ok: false, message: 'Không thể kết nối máy chủ để đổi mật khẩu.' };
    }
  }
}

export const schoolDataStore = new SchoolDataStore();
