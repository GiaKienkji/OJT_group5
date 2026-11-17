import { UserItem, RoleDetail, SchoolConfig, AcademicYearItem, AuditLogItem } from '../../features/admin/types/admin.types';
import { ApprovalRequestItem, SchoolTaskItem, ExecutiveDashboardSummary } from '../../features/management/types/management.types';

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

const STORAGE_KEY_PREFIX = 'soms_v2_';

const initialUsers: UserItem[] = [
  { id: 'u1', fullName: 'Trần Hiệu Trưởng', email: 'bgh@soms.edu.vn', phone: '0988333444', status: 'active', roles: ['school_management'], roleNamesVi: ['Ban Giám Hiệu'], createdAt: '2025-08-10T08:00:00Z' },
  { id: 'u2', fullName: 'Lê Phó Hiệu Trưởng', email: 'phohieutruong@soms.edu.vn', phone: '0988333555', status: 'active', roles: ['school_management'], roleNamesVi: ['Ban Giám Hiệu'], createdAt: '2025-08-11T08:00:00Z' },
  { id: 'u3', fullName: 'Nguyễn Quản Trị', email: 'admin@soms.edu.vn', phone: '0988111222', status: 'active', roles: ['system_admin'], roleNamesVi: ['Quản trị hệ thống'], createdAt: '2025-08-12T08:00:00Z' },
  { id: 'u4', fullName: 'Lê Văn Giáo Vụ', email: 'giaovu@soms.edu.vn', phone: '0988555666', status: 'active', roles: ['academic_affairs'], roleNamesVi: ['Tổ Giáo vụ'], createdAt: '2025-08-15T08:00:00Z' },
  { id: 'u5', fullName: 'Phạm Tổ Trưởng', email: 'totruong@soms.edu.vn', phone: '0988777888', status: 'active', roles: ['head_of_department'], roleNamesVi: ['Tổ trưởng Chuyên môn'], createdAt: '2025-08-16T08:00:00Z' },
  { id: 'u6', fullName: 'Nguyễn Thị Mai', email: 'giaovien@soms.edu.vn', phone: '0988999000', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên bộ môn'], createdAt: '2025-08-17T08:00:00Z' },
  { id: 'u7', fullName: 'Vũ Tuấn Anh', email: 'tuananh.gv@soms.edu.vn', phone: '0988999111', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên bộ môn'], createdAt: '2025-08-18T08:00:00Z' },
  { id: 'u8', fullName: 'Hoàng Thu Hà', email: 'thuha.gvcn@soms.edu.vn', phone: '0988999222', status: 'active', roles: ['teacher'], roleNamesVi: ['Giáo viên & GVCN 10A1'], createdAt: '2025-08-19T08:00:00Z' },
  { id: 'u9', fullName: 'Vũ Kế Toán', email: 'ketoan@soms.edu.vn', phone: '0912111222', status: 'active', roles: ['accountant'], roleNamesVi: ['Kế toán trưởng'], createdAt: '2025-08-20T08:00:00Z' },
  { id: 'u10', fullName: 'Đặng Cơ Sở Vật Chất', email: 'csvc@soms.edu.vn', phone: '0912333444', status: 'active', roles: ['facility_staff'], roleNamesVi: ['Quản lý thiết bị & CSVC'], createdAt: '2025-08-21T08:00:00Z' },
  { id: 'u11', fullName: 'Nguyễn Văn An', email: 'hocsinh@soms.edu.vn', phone: '0912555666', status: 'active', roles: ['student'], roleNamesVi: ['Học sinh lớp 10A1'], createdAt: '2025-09-01T08:00:00Z' },
  { id: 'u12', fullName: 'Nguyễn Văn Ba', email: 'phuhuynh@soms.edu.vn', phone: '0912777888', status: 'active', roles: ['parent'], roleNamesVi: ['Phụ huynh học sinh'], createdAt: '2025-09-01T08:00:00Z' }
];

const initialRoles: RoleDetail[] = [
  { code: 'school_management', nameVi: 'Ban Giám Hiệu', description: 'Chỉ đạo điều hành toàn diện, phê duyệt các đề xuất và quyết định quản trị', userCount: 4, permissionCodes: ['operations.view', 'analytics.view', 'academic_plans.review', 'timetables.approve', 'leave_requests.approve', 'facilities.approve_purchase', 'finance.summary_view', 'workflow.approve', 'scheduling.approve'] },
  { code: 'system_admin', nameVi: 'Quản trị hệ thống', description: 'Quản trị kỹ thuật, phân quyền người dùng, cấu hình niên khóa và an toàn hệ thống', userCount: 3, permissionCodes: ['users.read', 'users.create', 'users.update', 'users.deactivate', 'users.reset_password', 'roles.manage', 'system.configure', 'audit_logs.read', 'health.view', 'school.configure'] },
  { code: 'academic_affairs', nameVi: 'Giáo vụ nhà trường', description: 'Quản lý hồ sơ học sinh, phân công lớp học, xây dựng dự thảo TKB và lịch kiểm tra', userCount: 4, permissionCodes: ['students.manage', 'classes.manage', 'subjects.manage', 'teaching_assignments.manage', 'timetables.draft', 'timetables.publish', 'exams.manage'] },
  { code: 'head_of_department', nameVi: 'Tổ trưởng chuyên môn', description: 'Quản lý sinh hoạt tổ, duyệt giáo án, thẩm định đề thi và điều phối dạy thay', userCount: 8, permissionCodes: ['dept_teachers.view', 'dept_assignments.view', 'dept_timetables.view', 'dept_tasks.manage'] },
  { code: 'teacher', nameVi: 'Giáo viên bộ môn & GVCN', description: 'Điểm danh hằng ngày, nhập sổ điểm điện tử, nhận xét học bạ và quản lý lớp chủ nhiệm', userCount: 58, permissionCodes: ['teaching_schedule.view', 'assigned_classes.view', 'attendance.record', 'grades.enter', 'leave_requests.create', 'homeroom.class_view'] },
  { code: 'accountant', nameVi: 'Kế toán - Tài vụ', description: 'Quản lý danh mục thu, phát hành thông báo học phí và đối soát thanh toán', userCount: 3, permissionCodes: ['fee_categories.manage', 'fee_campaigns.manage', 'payments.record', 'payments.reconcile', 'debts.track'] },
  { code: 'facility_staff', nameVi: 'Quản trị Cơ sở vật chất', description: 'Quản lý thiết bị phòng học, phòng thí nghiệm, theo dõi bảo trì và kiểm định an toàn', userCount: 4, permissionCodes: ['rooms.manage', 'assets.manage', 'repairs.manage'] },
  { code: 'student', nameVi: 'Học sinh', description: 'Xem thời khóa biểu, tra cứu điểm số, theo dõi điểm danh và lịch thi cá nhân', userCount: 850, permissionCodes: ['student_profile.view', 'student_timetable.view', 'student_grades.view', 'student_attendance.view'] },
  { code: 'parent', nameVi: 'Phụ huynh học sinh', description: 'Theo dõi quá trình rèn luyện, kết quả học tập của con, nộp đơn xin nghỉ và đóng học phí', userCount: 780, permissionCodes: ['parent_children.view', 'parent_academics.view', 'parent_leave.submit'] }
];

const initialApprovals: ApprovalRequestItem[] = [
  {
    id: 'app-01',
    requestCode: 'PT-2026-081',
    requestType: 'teacher_leave',
    requestTypeNameVi: 'Đơn xin nghỉ phép & Dạy thay',
    requesterId: 'u6',
    requesterName: 'Nguyễn Thị Mai',
    requesterRole: 'Giáo viên môn Toán',
    title: 'Đơn xin nghỉ phép ốm & đề xuất GV dạy thay môn Toán lớp 11A1',
    description: 'Kính gửi Ban Giám hiệu nhà trường,\nTôi xin phép nghỉ 2 ngày (thứ Ba 17/11 và thứ Tư 18/11) do bị sốt phát ban cần điều trị theo chỉ định của bác sĩ.\nĐể không ảnh hưởng đến tiến độ chương trình, Tổ chuyên môn Toán - Tin đã thống nhất cử Thầy Vũ Tuấn Anh dạy thay 04 tiết tại lớp 11A1 và 11A2.',
    status: 'pending',
    priority: 'high',
    createdAt: '2026-11-17T07:30:00Z',
    histories: [
      { id: 'h1', action: 'KHỞI_TẠO', actorName: 'Cô Nguyễn Thị Mai', note: 'Gửi đơn kèm giấy xác nhận của cơ sở y tế', createdAt: '2026-11-17T07:30:00Z' },
      { id: 'h2', action: 'TỔ_CHUYÊN_MÔN_DUYỆT', actorName: 'Thầy Phạm Tổ Trưởng', note: 'Tổ Toán - Tin đã phân công thầy Vũ Tuấn Anh dạy thay đủ 4 tiết', createdAt: '2026-11-17T08:00:00Z' }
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
    description: 'Kính gửi Ban Giám hiệu,\nPhòng Giáo vụ đề xuất chuyển tiết 3 sáng thứ Năm (19/11) của lớp 12A1 từ Phòng học lý thuyết 302 sang Phòng Thí nghiệm Hóa học để giáo viên tổ chức bài thực hành pha chế dung dịch chuẩn bị kiểm tra giữa kỳ.\nBộ phận CSVC đã kiểm tra và xác nhận phòng thực hành trống và đầy đủ hóa chất an toàn.',
    status: 'pending',
    priority: 'medium',
    createdAt: '2026-11-16T15:20:00Z',
    histories: [
      { id: 'h3', action: 'KHỞI_TẠO', actorName: 'Lê Văn Giáo Vụ', note: 'Đã rà soát lịch phòng thí nghiệm trên phần mềm', createdAt: '2026-11-16T15:20:00Z' }
    ]
  },
  {
    id: 'app-03',
    requestCode: 'PT-2026-083',
    requestType: 'facility_purchase',
    requestTypeNameVi: 'Bảo trì & Mua sắm CSVC',
    requesterId: 'u10',
    requesterName: 'Đặng Cơ Sở Vật Chất',
    requesterRole: 'Quản trị thiết bị & CSVC',
    title: 'Phiếu đề xuất sửa chữa thay thế máy chiếu và đèn LED phòng Tin học 02',
    description: 'Kính gửi Ban Giám hiệu,\nQua kiểm tra định kỳ trước tuần hội giảng, máy chiếu tại Phòng Tin học 02 bị mờ bóng hình và 02 bóng đèn LED hành lang tầng 2 khu B bị chập điện.\nBộ phận CSVC đề xuất mua thay thế 01 bóng đèn máy chiếu Epson và 02 máng đèn LED.\nDự toán kinh phí: 1.850.000 VNĐ (trích từ quỹ bảo trì thiết bị thường xuyên học kỳ I).',
    status: 'pending',
    priority: 'medium',
    createdAt: '2026-11-16T10:15:00Z',
    histories: [
      { id: 'h4', action: 'KHỞI_TẠO', actorName: 'Đặng Cơ Sở Vật Chất', note: 'Đã đính kèm bảng báo giá chi tiết của nhà cung cấp', createdAt: '2026-11-16T10:15:00Z' }
    ]
  },
  {
    id: 'app-04',
    requestCode: 'PT-2026-084',
    requestType: 'student_leave',
    requestTypeNameVi: 'Học sinh xin nghỉ phép',
    requesterId: 'u12',
    requesterName: 'Nguyễn Văn Ba',
    requesterRole: 'Phụ huynh học sinh',
    title: 'Đơn xin phép cho học sinh Nguyễn Văn An (10A1) nghỉ khám bệnh',
    description: 'Kính gửi Ban Giám hiệu và Giáo viên chủ nhiệm lớp 10A1,\nTôi là phụ huynh của học sinh Nguyễn Văn An. Xin phép nhà trường cho cháu được nghỉ học ngày 16/11/2026 để đi tái khám mắt định kỳ tại Bệnh viện Mắt Trung ương.\nGia đình xin cam kết nhắc nhở cháu chép bài và hoàn thành đầy đủ bài tập sau khi trở lại lớp.',
    status: 'approved',
    priority: 'low',
    createdAt: '2026-11-15T18:00:00Z',
    finalDecisionAt: '2026-11-15T19:30:00Z',
    histories: [
      { id: 'h5', action: 'KHỞI_TẠO', actorName: 'Nguyễn Văn Ba', note: 'Phụ huynh gửi đơn qua cổng thông tin', createdAt: '2026-11-15T18:00:00Z' },
      { id: 'h6', action: 'GVCN_XÁC_NHẬN', actorName: 'Cô Hoàng Thu Hà (GVCN)', note: 'Đã nhận thông tin và đồng ý', createdAt: '2026-11-15T18:45:00Z' },
      { id: 'h7', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'Thầy Trần Hiệu Trưởng', note: 'Đồng ý cho học sinh nghỉ có phép', createdAt: '2026-11-15T19:30:00Z' }
    ]
  },
  {
    id: 'app-05',
    requestCode: 'PT-2026-085',
    requestType: 'academic_plan',
    requestTypeNameVi: 'Kế hoạch Chuyên môn',
    requesterId: 'u5',
    requesterName: 'Phạm Tổ Trưởng',
    requesterRole: 'Tổ trưởng Chuyên môn',
    title: 'Kế hoạch tổ chức Hội nghị chuyên đề phương pháp dạy học STEM cấp trường',
    description: 'Kính gửi Ban Giám hiệu,\nTổ Toán - Tin kính trình kế hoạch tổ chức Hội nghị chuyên đề đổi mới phương pháp giảng dạy tích hợp STEM cho giáo viên khối 10 và khối 11 vào chiều thứ Sáu ngày 27/11/2026.\nĐịa điểm: Hội trường đa năng nhà A.',
    status: 'approved',
    priority: 'medium',
    createdAt: '2026-11-14T09:00:00Z',
    finalDecisionAt: '2026-11-14T14:00:00Z',
    histories: [
      { id: 'h8', action: 'KHỞI_TẠO', actorName: 'Phạm Tổ Trưởng', note: 'Nộp kế hoạch chi tiết', createdAt: '2026-11-14T09:00:00Z' },
      { id: 'h9', action: 'HIỆU_TRƯỞNG_PHÊ_DUYỆT', actorName: 'Thầy Trần Hiệu Trưởng', note: 'Phê duyệt, giao Đoàn trường phối hợp hỗ trợ kỹ thuật', createdAt: '2026-11-14T14:00:00Z' }
    ]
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
    dueDate: '2026-11-20',
    createdAt: '2026-11-10T08:00:00Z',
    assignments: [
      { id: 'as-1', assigneeId: 'u5', assigneeName: 'Thầy Phạm Tổ Trưởng (Tổ Toán - Tin)', roleInTask: 'Chủ trì tổng hợp', progressPercent: 70, assignedAt: '2026-11-10T08:00:00Z' }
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
    dueDate: '2026-11-18',
    createdAt: '2026-11-12T08:30:00Z',
    assignments: [
      { id: 'as-2', assigneeId: 'u10', assigneeName: 'Đặng Cơ Sở Vật Chất', roleInTask: 'Chịu trách nhiệm chính', progressPercent: 85, assignedAt: '2026-11-12T08:30:00Z' }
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
    dueDate: '2026-11-19',
    createdAt: '2026-11-11T09:00:00Z',
    assignments: [
      { id: 'as-3', assigneeId: 'u8', assigneeName: 'Cô Hoàng Thu Hà (Bí thư Đoàn)', roleInTask: 'Trưởng ban tổ chức', progressPercent: 40, assignedAt: '2026-11-11T09:00:00Z' }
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
    dueDate: '2026-11-10',
    completedAt: '2026-11-10T16:00:00Z',
    createdAt: '2026-11-01T08:00:00Z',
    assignments: [
      { id: 'as-4', assigneeId: 'u4', assigneeName: 'Lê Văn Giáo Vụ', roleInTask: 'Thực hiện', progressPercent: 100, assignedAt: '2026-11-01T08:00:00Z' }
    ]
  }
];

const initialNotifications: SystemNotification[] = [
  {
    id: 'notif-1',
    title: 'Hồ sơ xin nghỉ phép mới',
    message: 'Cô Nguyễn Thị Mai vừa nộp đơn xin nghỉ ốm và phân công thầy Vũ Tuấn Anh dạy thay 4 tiết.',
    category: 'approval',
    targetTab: 'approvals',
    targetId: 'app-01',
    createdAt: '2026-11-17T07:35:00Z',
    read: false
  },
  {
    id: 'notif-2',
    title: 'Nhiệm vụ PCCC sắp đến hạn',
    message: 'Nhiệm vụ kiểm định thiết bị PCCC khu nhà B cần hoàn thành trước ngày mai.',
    category: 'task',
    targetTab: 'tasks',
    targetId: 'tsk-02',
    createdAt: '2026-11-17T08:00:00Z',
    read: false
  },
  {
    id: 'notif-3',
    title: 'Đề xuất đổi phòng thực hành',
    message: 'Phòng Giáo vụ đề xuất mượn Phòng Lab Hóa học 12A1 cho tiết 3 sáng thứ Năm.',
    category: 'approval',
    targetTab: 'approvals',
    targetId: 'app-02',
    createdAt: '2026-11-16T15:25:00Z',
    read: true
  }
];

const initialAuditLogs: AuditLogItem[] = [
  { id: 'log-1', action: 'LOGIN_SUCCESS', actorName: 'Trần Hiệu Trưởng (BGH)', roleName: 'Ban Giám Hiệu', details: 'Đăng nhập phiên điều hành BGH', ipAddress: '192.168.1.15', createdAt: new Date(Date.now() - 1000 * 60 * 12).toISOString() },
  { id: 'log-2', action: 'SUBMIT_REQUEST', actorName: 'Nguyễn Thị Mai', roleName: 'Giáo viên', details: 'Nộp đơn xin nghỉ ốm và bàn giao tiết dạy môn Toán lớp 11A1', ipAddress: '192.168.1.42', createdAt: '2026-11-17T07:30:00Z' },
  { id: 'log-3', action: 'APPROVE_REQUEST', actorName: 'Trần Hiệu Trưởng', roleName: 'Ban Giám Hiệu', details: 'Phê duyệt đơn xin phép nghỉ học cho học sinh Nguyễn Văn An (10A1)', ipAddress: '192.168.1.15', createdAt: '2026-11-15T19:30:00Z' },
  { id: 'log-4', action: 'TASK_UPDATE', actorName: 'Đặng Cơ Sở Vật Chất', roleName: 'Nhân viên CSVC', details: 'Cập nhật tiến độ kiểm định PCCC khu nhà B lên 85%', ipAddress: '192.168.1.55', createdAt: '2026-11-16T16:20:00Z' },
  { id: 'log-5', action: 'USER_CREATED', actorName: 'Nguyễn Quản Trị', roleName: 'Quản trị viên', details: 'Thêm mới tài khoản giáo viên Vũ Tuấn Anh vào hệ thống', ipAddress: '127.0.0.1', createdAt: '2026-11-10T14:00:00Z' }
];

const initialSchool: SchoolConfig = {
  id: 'a0000000-0000-0000-0000-000000000001',
  code: 'THPT-SOMS-HN',
  name: 'Trường Trung học Phổ thông Chuyên Thực Nghiệm SOMS',
  level: 'THPT',
  status: 'active',
  address: 'Số 18 Đường Giải Phóng, Quận Hai Bà Trưng, Hà Nội',
  phone: '024 3869 1234',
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

// Helper to load or initialize from localStorage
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
    const newUser: UserItem = {
      ...user,
      id: 'u_' + Date.now(),
      createdAt: new Date().toISOString()
    };
    users.unshift(newUser);
    setStored('users', users);
    
    // Update role counts
    this.updateRoleUserCounts();
    this.addAuditLog('USER_CREATED', `Thêm tài khoản mới: ${newUser.fullName} (${newUser.email})`);
    this.notify();
    return newUser;
  }

  public setUserStatus(id: string, status: 'active' | 'locked'): void {
    const users = this.getUsers();
    const target = users.find(u => u.id === id);
    if (target) {
      target.status = status;
      setStored('users', users);
      this.addAuditLog(status === 'locked' ? 'USER_LOCKED' : 'USER_UNLOCKED', `${status === 'locked' ? 'Khóa' : 'Mở khóa'} tài khoản: ${target.fullName}`);
      this.notify();
    }
  }

  public resetUserPassword(id: string, newPass: string): void {
    const users = this.getUsers();
    const target = users.find(u => u.id === id);
    if (target) {
      this.addAuditLog('PASSWORD_RESET', `Đặt lại mật khẩu cho tài khoản: ${target.fullName} (${newPass ? 'Đã cấp mật khẩu mới' : ''})`);
      this.notify();
    }
  }

  // --- Roles & Permissions ---
  public getRoles(): RoleDetail[] {
    return getStored<RoleDetail[]>('roles', initialRoles);
  }

  public updateRolePermissions(roleCode: string, perms: string[]): void {
    const roles = this.getRoles();
    const target = roles.find(r => r.code === roleCode);
    if (target) {
      target.permissionCodes = perms;
      setStored('roles', roles);
      this.addAuditLog('UPDATE_PERMISSIONS', `Cập nhật phân quyền cho vai trò: ${target.nameVi} (${perms.length} quyền)`);
      this.notify();
    }
  }

  private updateRoleUserCounts(): void {
    const users = this.getUsers();
    const roles = this.getRoles();
    roles.forEach(r => {
      const count = users.filter(u => u.roles.includes(r.code)).length;
      r.userCount = count;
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

  public processApprovalDecision(id: string, decision: 'approved' | 'rejected', note?: string, actorName = 'Trần Hiệu Trưởng'): void {
    const approvals = getStored<ApprovalRequestItem[]>('approvals', initialApprovals);
    const target = approvals.find(a => a.id === id);
    if (target) {
      target.status = decision;
      target.finalDecisionAt = new Date().toISOString();
      target.histories.push({
        id: 'h_' + Date.now(),
        action: decision === 'approved' ? 'HIỆU_TRƯỞNG_PHÊ_DUYỆT' : 'HIỆU_TRƯỞNG_TỪ_CHỐI',
        actorName,
        note: note || (decision === 'approved' ? 'Ban Giám hiệu đồng ý phê duyệt' : 'Ban Giám hiệu không phê duyệt'),
        createdAt: new Date().toISOString()
      });
      setStored('approvals', approvals);

      // Add Notification
      this.addNotification({
        title: decision === 'approved' ? 'Hồ sơ đã được phê duyệt' : 'Hồ sơ bị từ chối',
        message: `${actorName} đã ${decision === 'approved' ? 'phê duyệt' : 'từ chối'} hồ sơ "${target.title}"`,
        category: 'approval',
        targetTab: 'approvals',
        targetId: target.id
      });

      // Add Audit log
      this.addAuditLog(decision === 'approved' ? 'APPROVE_REQUEST' : 'REJECT_REQUEST', `Xử lý hồ sơ [${target.requestCode}]: ${decision === 'approved' ? 'Phê duyệt' : 'Từ chối'}. Ghi chú: ${note || 'Không'}`);
      this.notify();
    }
  }

  // --- Tasks (BF08) ---
  public getTasks(status?: string, category?: string): SchoolTaskItem[] {
    let tasks = getStored<SchoolTaskItem[]>('tasks', initialTasks);
    if (status) tasks = tasks.filter(t => t.status === status);
    if (category) tasks = tasks.filter(t => t.category === category);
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
    this.notify();
    return newTask;
  }

  // --- Executive Dashboard Data (BF09) ---
  public getExecutiveSummary(): ExecutiveDashboardSummary {
    const approvals = this.getApprovals();
    const tasks = this.getTasks();
    const pendingApprovals = approvals.filter(a => a.status === 'pending');
    const activeTasks = tasks.filter(t => t.status === 'in_progress');

    return {
      kpis: {
        totalStudents: 850,
        totalTeachers: 58,
        totalStaff: 12,
        totalClasses: 24,
        pendingApprovalsCount: pendingApprovals.length,
        activeTasksCount: activeTasks.length,
        overdueTasksCount: 1
      },
      attendanceToday: {
        presentRatePercent: 98.4,
        totalAbsentToday: 14,
        excusedAbsent: 12,
        unexcusedAbsent: 2
      },
      finance: {
        totalExpectedRevenue: 3200000000,
        totalCollectedRevenue: 2850000000,
        outstandingDebt: 350000000,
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
          message: 'Cô Nguyễn Thị Mai xin nghỉ ốm 2 ngày (17-18/11). Tổ Toán đề xuất thầy Vũ Tuấn Anh dạy thay 4 tiết.',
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
          timestamp: '12/11/2026',
          actionUrl: '/management/tasks?id=tsk-02'
        }
      ],
      pendingApprovals,
      activeTasks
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

  public updateSchoolConfig(config: Partial<SchoolConfig>): SchoolConfig {
    const current = this.getSchoolConfig();
    const updated = { ...current, ...config };
    setStored('schoolConfig', updated);
    this.addAuditLog('SCHOOL_CONFIG_UPDATE', `Cập nhật thông tin trường: ${updated.name}`);
    this.notify();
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
    this.notify();
    return newYear;
  }

  public activateAcademicYear(id: string): void {
    const years = this.getAcademicYears();
    years.forEach(y => y.isActive = (y.id === id));
    setStored('academicYears', years);
    this.addAuditLog('ACTIVATE_ACADEMIC_YEAR', `Kích hoạt năm học ID: ${id}`);
    this.notify();
  }
}

export const schoolDataStore = new SchoolDataStore();
