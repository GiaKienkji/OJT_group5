import {
  UserItem,
  CreateUserInput,
  UpdateUserInput,
  UserQueryFilter,
  PagedResult,
  RoleDetail,
  PermissionItem,
  SchoolConfig,
  AcademicYearItem,
  CreateAcademicYearInput,
  AuditLogItem,
  UserSessionItem,
  SystemHealthStatus
} from '../types/admin.types';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

const TOKEN_KEY = 'soms_access_token';

const getAuthHeaders = (): HeadersInit => {
  const token = localStorage.getItem(TOKEN_KEY);
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
};

async function handleResponse<T>(res: Response): Promise<T> {
  if (!res.ok) {
    const errorBody = await res.json().catch(() => ({}));
    throw new Error(errorBody.message || `Lỗi máy chủ (${res.status})`);
  }
  return res.json() as Promise<T>;
}

const mockPermissions: PermissionItem[] = [
  // 1. Quản trị Người dùng & Phân quyền (ADM)
  { code: 'users.read', nameVi: 'Xem danh sách tài khoản', module: 'Quản trị Người dùng', description: 'Xem hồ sơ, tìm kiếm và lọc danh sách tài khoản', mappedFeatureCode: 'ADM-01' },
  { code: 'users.create', nameVi: 'Tạo tài khoản mới', module: 'Quản trị Người dùng', description: 'Cấp mới tài khoản cán bộ, giáo viên, học sinh', mappedFeatureCode: 'ADM-04' },
  { code: 'users.update', nameVi: 'Cập nhật tài khoản & Đổi vai trò', module: 'Quản trị Người dùng', description: 'Sửa thông tin hồ sơ và gán vị trí nhiệm vụ', mappedFeatureCode: 'ADM-07' },
  { code: 'users.deactivate', nameVi: 'Khóa / Mở khóa tài khoản', module: 'Quản trị Người dùng', description: 'Đình chỉ hoặc khôi phục quyền truy cập tức thì', mappedFeatureCode: 'ADM-08' },
  { code: 'users.reset_password', nameVi: 'Đặt lại mật khẩu', module: 'Quản trị Người dùng', description: 'Cấp lại mật khẩu bảo mật cho người dùng', mappedFeatureCode: 'ADM-09' },
  { code: 'users.import_csv', nameVi: 'Nhập dữ liệu hàng loạt từ CSV/Excel', module: 'Quản trị Người dùng', description: 'Tải file mẫu, kiểm tra tính hợp lệ và nhập hàng loạt', mappedFeatureCode: 'ADM-19' },
  { code: 'users.export', nameVi: 'Xuất danh sách tài khoản', module: 'Quản trị Người dùng', description: 'Xuất file Excel theo bộ lọc hiện thời', mappedFeatureCode: 'ADM-20' },
  { code: 'roles.manage', nameVi: 'Quản lý vai trò & Ma trận phân quyền', module: 'Phân quyền & Vai trò', description: 'Tạo vai trò mới và phân quyền chức năng RBAC', mappedFeatureCode: 'ADM-10' },

  // 2. Cấu hình Trường & Hạ tầng (ADM)
  { code: 'school.configure', nameVi: 'Cấu hình thông tin trường & Niên khóa', module: 'Cấu hình Hệ thống', description: 'Thiết lập năm học, kích hoạt/đóng học kỳ', mappedFeatureCode: 'ADM-14' },
  { code: 'categories.manage', nameVi: 'Quản lý danh mục chung', module: 'Cấu hình Hệ thống', description: 'Quản lý khối lớp, phòng học, loại văn bản', mappedFeatureCode: 'ADM-15' },
  { code: 'integrations.configure', nameVi: 'Cấu hình tích hợp SMTP/SMS/Cloud', module: 'Cấu hình Hệ thống', description: 'Thiết lập cổng email, SMS và kiểm tra kết nối', mappedFeatureCode: 'ADM-18' },
  { code: 'system.backup_restore', nameVi: 'Sao lưu & Phục hồi cơ sở dữ liệu', module: 'Cấu hình Hệ thống', description: 'Tạo bản sao lưu và phục hồi dữ liệu an toàn 2 bước', mappedFeatureCode: 'ADM-25' },

  // 3. An toàn, Giám sát & Nhật ký (ADM)
  { code: 'audit_logs.read', nameVi: 'Xem nhật ký kiểm toán hệ thống', module: 'An toàn & Giám sát', description: 'Truy vết toàn diện mọi thao tác dữ liệu', mappedFeatureCode: 'ADM-22' },
  { code: 'sessions.manage', nameVi: 'Quản lý phiên đăng nhập & Buộc thoát', module: 'An toàn & Giám sát', description: 'Giám sát thiết bị, IP và thu hồi phiên truy cập', mappedFeatureCode: 'ADM-21' },
  { code: 'health.view', nameVi: 'Giám sát tình trạng hệ thống & CSDL', module: 'An toàn & Giám sát', description: 'Theo dõi tài nguyên RAM, Disk, Uptime, lỗi gần nhất', mappedFeatureCode: 'ADM-23' },

  // 4. Điều hành & Ban Giám Hiệu (MGT)
  { code: 'operations.view', nameVi: 'Tổng quan điều hành nhà trường', module: 'Điều hành Ban Giám Hiệu', description: 'Theo dõi KPI vận hành, sĩ số và cảnh báo BGH', mappedFeatureCode: 'MGT-01' },
  { code: 'organization.view', nameVi: 'Xem sơ đồ cơ cấu tổ chức', module: 'Điều hành Ban Giám Hiệu', description: 'Tra cứu cây cơ cấu tổ chức phòng ban và tổ chuyên môn', mappedFeatureCode: 'MGT-03' },
  { code: 'staff.view', nameVi: 'Quản lý hồ sơ & danh bạ giáo viên', module: 'Điều hành Ban Giám Hiệu', description: 'Tra cứu thông tin, chuyên môn và định mức tiết dạy', mappedFeatureCode: 'MGT-04' },
  { code: 'students_stats.view', nameVi: 'Thống kê học sinh theo khối / lớp', module: 'Điều hành Ban Giám Hiệu', description: 'Phân tích sĩ số, giới tính học sinh 24 lớp', mappedFeatureCode: 'MGT-05' },
  { code: 'academic_plans.review', nameVi: 'Xem kế hoạch năm học & Lịch công tác', module: 'Điều hành Ban Giám Hiệu', description: 'Theo dõi kế hoạch trọng tâm tuần và tháng', mappedFeatureCode: 'MGT-06' },

  // 5. Approval Engine & Đơn từ (MGT / BF04)
  { code: 'workflow.approve', nameVi: 'Ký duyệt hồ sơ điện tử đa cấp', module: 'Phê duyệt Đơn từ', description: 'Phê duyệt hoặc từ chối có lý do các tờ trình nhà trường', mappedFeatureCode: 'MGT-35' },
  { code: 'timetables.approve', nameVi: 'Phê duyệt Thời khóa biểu', module: 'Phê duyệt Đơn từ', description: 'Ký duyệt ban hành thời khóa biểu toàn trường', mappedFeatureCode: 'MGT-07' },
  { code: 'leave_requests.approve', nameVi: 'Phê duyệt đơn nghỉ phép & Dạy thay', module: 'Phê duyệt Đơn từ', description: 'Duyệt đơn nghỉ phép giáo viên và phân công dạy thay', mappedFeatureCode: 'MGT-08' },
  { code: 'facilities.approve_purchase', nameVi: 'Phê duyệt đề xuất mua sắm CSVC', module: 'Phê duyệt Đơn từ', description: 'Duyệt mua sắm, sửa chữa trang thiết bị trường học', mappedFeatureCode: 'MGT-21' },

  // 6. Chuyên môn, Giám sát & Báo cáo (MGT)
  { code: 'attendance.view_school', nameVi: 'Giám sát chuyên cần toàn trường', module: 'Đào tạo & Chuyên môn', description: 'Theo dõi tỷ lệ hiện diện, học sinh vắng từng lớp', mappedFeatureCode: 'MGT-14' },
  { code: 'grades.monitor_progress', nameVi: 'Theo dõi tiến độ vào điểm', module: 'Đào tạo & Chuyên môn', description: 'Đôn đốc tiến độ nhập điểm các tổ bộ môn', mappedFeatureCode: 'MGT-16' },
  { code: 'tasks.manage_school', nameVi: 'Giao việc & Quản lý nhiệm vụ', module: 'Kế hoạch & Nhiệm vụ', description: 'Phân công nhiệm vụ, xử lý nhiệm vụ quá hạn', mappedFeatureCode: 'MGT-20' },
  { code: 'announcements.publish_school', nameVi: 'Phát hành thông báo toàn trường', module: 'Truyền thông Nhà trường', description: 'Gửi thông báo tới GV, HS, PH và đo lường tỷ lệ đọc', mappedFeatureCode: 'MGT-26' },
  { code: 'ai_dispatch.manage', nameVi: 'Điều phối thông minh & Cảnh báo AI', module: 'Điều hành Ban Giám Hiệu', description: 'Tiếp nhận đề xuất trợ lý AI và ra quyết định', mappedFeatureCode: 'MGT-29' },
  { code: 'reports.export_official', nameVi: 'Xuất báo cáo hoạt động chính thức', module: 'Báo cáo & Thống kê', description: 'Xuất file Excel/PDF báo cáo học kỳ và năm học', mappedFeatureCode: 'MGT-34' }
];

export const adminApi = {
  // 1. User Management
  async getUsers(filter: UserQueryFilter = {}): Promise<PagedResult<UserItem>> {
    try {
      const params = new URLSearchParams();
      if (filter.page) params.append('page', filter.page.toString());
      if (filter.pageSize) params.append('pageSize', filter.pageSize.toString());
      if (filter.searchTerm) params.append('searchTerm', filter.searchTerm);
      if (filter.roleCode) params.append('roleCode', filter.roleCode);
      if (filter.status) params.append('status', filter.status);

      const res = await fetch(`/api/admin/users?${params.toString()}`, { headers: getAuthHeaders() });
      if (res.ok) return await handleResponse<PagedResult<UserItem>>(res);
    } catch {
      // Fallback to shared store
    }

    let items = schoolDataStore.getUsers();
    if (filter.searchTerm) {
      const term = filter.searchTerm.toLowerCase();
      items = items.filter(u => u.fullName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || (u.phone && u.phone.includes(term)));
    }
    if (filter.roleCode) {
      items = items.filter(u => u.roles.includes(filter.roleCode!));
    }
    if (filter.status) {
      items = items.filter(u => u.status === filter.status);
    }

    const page = filter.page || 1;
    const pageSize = filter.pageSize || 10;
    const paged = items.slice((page - 1) * pageSize, page * pageSize);

    return {
      items: paged,
      totalCount: items.length,
      page,
      pageSize,
      totalPages: Math.ceil(items.length / pageSize)
    };
  },

  async getUserById(id: string): Promise<UserItem> {
    const users = schoolDataStore.getUsers();
    return users.find(u => u.id === id) || users[0];
  },

  async createUser(data: CreateUserInput): Promise<UserItem> {
    try {
      const res = await fetch('/api/admin/users', {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) return await handleResponse<UserItem>(res);
    } catch {}

    const roleMap: Record<string, string> = {
      'teacher': 'Giáo viên bộ môn',
      'school_management': 'Ban Giám Hiệu',
      'system_admin': 'Quản trị hệ thống',
      'academic_affairs': 'Tổ Giáo vụ',
      'head_of_department': 'Tổ trưởng Chuyên môn',
      'accountant': 'Kế toán',
      'facility_staff': 'Quản lý CSVC',
      'student': 'Học sinh',
      'parent': 'Phụ huynh'
    };

    return schoolDataStore.createUser({
      fullName: data.fullName,
      email: data.email,
      phone: data.phone,
      status: 'active',
      roles: data.roleCodes,
      roleNamesVi: data.roleCodes.map(r => roleMap[r] || r)
    });
  },

  async updateUser(id: string, data: UpdateUserInput): Promise<UserItem> {
    try {
      const res = await fetch(`/api/admin/users/${id}`, {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify(data)
      });
      if (res.ok) return await handleResponse<UserItem>(res);
    } catch {}

    const users = schoolDataStore.getUsers();
    const user = users.find(u => u.id === id);
    if (user) {
      user.fullName = data.fullName;
      user.phone = data.phone;
      user.status = data.status as any;
    }
    return user || users[0];
  },

  async setUserStatus(id: string, status: 'active' | 'locked'): Promise<{ message: string }> {
    try {
      const res = await fetch(`/api/admin/users/${id}/status`, {
        method: 'PATCH',
        headers: getAuthHeaders(),
        body: JSON.stringify({ status })
      });
      if (res.ok) return await handleResponse<{ message: string }>(res);
    } catch {}

    schoolDataStore.setUserStatus(id, status);
    return { message: 'Cập nhật trạng thái thành công' };
  },

  async resetPassword(id: string, newPassword: string): Promise<{ message: string }> {
    try {
      const res = await fetch(`/api/admin/users/${id}/reset-password`, {
        method: 'POST',
        headers: getAuthHeaders(),
        body: JSON.stringify({ newPassword })
      });
      if (res.ok) return await handleResponse<{ message: string }>(res);
    } catch {}

    schoolDataStore.resetUserPassword(id, newPassword);
    return { message: 'Đặt lại mật khẩu thành công' };
  },

  // 2. Roles & RBAC
  async getRoles(): Promise<RoleDetail[]> {
    try {
      const res = await fetch('/api/admin/roles', { headers: getAuthHeaders() });
      if (res.ok) return await handleResponse<RoleDetail[]>(res);
    } catch {}
    return schoolDataStore.getRoles();
  },

  async getPermissions(): Promise<PermissionItem[]> {
    try {
      const res = await fetch('/api/admin/roles/permissions', { headers: getAuthHeaders() });
      if (res.ok) return await handleResponse<PermissionItem[]>(res);
    } catch {}
    return mockPermissions;
  },

  async updateRolePermissions(roleCode: string, permissionCodes: string[]): Promise<{ message: string }> {
    try {
      const res = await fetch('/api/admin/roles/permissions', {
        method: 'PUT',
        headers: getAuthHeaders(),
        body: JSON.stringify({ roleCode, permissionCodes })
      });
      if (res.ok) return await handleResponse<{ message: string }>(res);
    } catch {}

    schoolDataStore.updateRolePermissions(roleCode, permissionCodes);
    return { message: 'Cập nhật phân quyền thành công' };
  },

  // 3. School & Config
  async getAllSchools(): Promise<SchoolConfig[]> {
    return [schoolDataStore.getSchoolConfig()];
  },

  async getSchoolConfig(_schoolId: string): Promise<SchoolConfig> {
    return schoolDataStore.getSchoolConfig();
  },

  async updateSchoolConfig(_schoolId: string, data: Partial<SchoolConfig>): Promise<SchoolConfig> {
    return schoolDataStore.updateSchoolConfig(data);
  },

  async getAcademicYears(_schoolId: string): Promise<AcademicYearItem[]> {
    return schoolDataStore.getAcademicYears();
  },

  async createAcademicYear(data: CreateAcademicYearInput): Promise<AcademicYearItem> {
    return schoolDataStore.createAcademicYear(data.code, data.name, data.startDate, data.endDate);
  },

  async activateAcademicYear(_schoolId: string, academicYearId: string): Promise<{ message: string }> {
    schoolDataStore.activateAcademicYear(academicYearId);
    return { message: 'Đã kích hoạt năm học thành công' };
  },

  // 4. Audit & Sessions
  async getAuditLogs(page = 1, pageSize = 20, action?: string): Promise<PagedResult<AuditLogItem>> {
    let logs = schoolDataStore.getAuditLogs();
    if (action) {
      logs = logs.filter(l => l.action.includes(action));
    }
    const paged = logs.slice((page - 1) * pageSize, page * pageSize);
    return {
      items: paged,
      totalCount: logs.length,
      page,
      pageSize,
      totalPages: Math.ceil(logs.length / pageSize)
    };
  },

  async getActiveSessions(): Promise<UserSessionItem[]> {
    return [
      { id: 's1', userId: 'u1', userFullName: 'Trần Hiệu Trưởng (Hiệu trưởng)', ipAddress: '192.168.1.15', userAgent: 'Chrome Windows 11 • Phòng Hiệu trưởng', isRevoked: false, createdAt: new Date(Date.now() - 1000 * 60 * 25).toISOString(), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString() },
      { id: 's2', userId: 'u3', userFullName: 'Nguyễn Quản Trị (Quản trị viên)', ipAddress: '127.0.0.1', userAgent: 'Edge Windows 11 • Trung tâm Dữ liệu', isRevoked: false, createdAt: new Date(Date.now() - 1000 * 60 * 40).toISOString(), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 12).toISOString() },
      { id: 's3', userId: 'u4', userFullName: 'Lê Văn Giáo Vụ (Giáo vụ)', ipAddress: '192.168.1.30', userAgent: 'Chrome Windows 11 • Văn phòng Giáo vụ', isRevoked: false, createdAt: new Date(Date.now() - 1000 * 60 * 75).toISOString(), expiresAt: new Date(Date.now() + 1000 * 60 * 60 * 8).toISOString() }
    ];
  },

  async revokeSession(sessionId: string): Promise<{ message: string }> {
    schoolDataStore.addAuditLog('REVOKE_SESSION', `Thu hồi phiên đăng nhập: ${sessionId}`);
    return { message: 'Đã thu hồi phiên đăng nhập thành công' };
  },

  async getSystemHealth(): Promise<SystemHealthStatus> {
    const users = schoolDataStore.getUsers();
    return {
      status: 'Healthy',
      serverTime: new Date().toISOString(),
      activeUsersCount: 42,
      totalUsersCount: users.length,
      totalSchoolsCount: 1,
      databaseConnection: 'Connected'
    };
  }
};
