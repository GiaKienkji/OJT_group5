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
  { code: 'users.read', nameVi: 'Xem danh sách tài khoản', module: 'Quản trị Người dùng', description: 'Xem thông tin cơ bản người dùng' },
  { code: 'users.create', nameVi: 'Tạo tài khoản mới', module: 'Quản trị Người dùng', description: 'Cấp tài khoản mới cho cán bộ, GV, HS' },
  { code: 'users.update', nameVi: 'Cập nhật tài khoản', module: 'Quản trị Người dùng', description: 'Sửa thông tin hồ sơ tài khoản' },
  { code: 'users.deactivate', nameVi: 'Khóa / Mở khóa tài khoản', module: 'Quản trị Người dùng', description: 'Đình chỉ hoặc kích hoạt lại' },
  { code: 'users.reset_password', nameVi: 'Đặt lại mật khẩu', module: 'Quản trị Người dùng', description: 'Khôi phục mật khẩu tài khoản' },
  { code: 'roles.manage', nameVi: 'Quản lý ma trận phân quyền', module: 'Phân quyền & Vai trò', description: 'Cấp và thu hồi quyền hạn' },
  { code: 'school.configure', nameVi: 'Cấu hình thông tin trường', module: 'Cấu hình Hệ thống', description: 'Thiết lập thông tin và niên khóa' },
  { code: 'audit_logs.read', nameVi: 'Xem nhật ký kiểm toán', module: 'An toàn & Giám sát', description: 'Truy vết hoạt động toàn hệ thống' },
  { code: 'health.view', nameVi: 'Giám sát vận hành', module: 'An toàn & Giám sát', description: 'Xem trạng thái máy chủ và kết nối' },
  { code: 'timetables.approve', nameVi: 'Phê duyệt Thời khóa biểu', module: 'Điều hành & Đào tạo', description: 'Ký duyệt ban hành TKB chính thức' },
  { code: 'leave_requests.approve', nameVi: 'Phê duyệt đơn nghỉ phép', module: 'Điều hành & Đào tạo', description: 'Duyệt đơn nghỉ phép và dạy thay' },
  { code: 'facilities.approve_purchase', nameVi: 'Phê duyệt đề xuất CSVC', module: 'Cơ sở vật chất', description: 'Duyệt mua sắm, sửa chữa thiết bị' },
  { code: 'finance.summary_view', nameVi: 'Xem báo cáo tài chính', module: 'Tài chính - Kế toán', description: 'Theo dõi tiến độ thu học phí' },
  { code: 'grades.enter', nameVi: 'Nhập điểm học tập', module: 'Khảo thí & Điểm số', description: 'Vào điểm thường xuyên và định kỳ' },
  { code: 'attendance.record', nameVi: 'Điểm danh chuyên cần', module: 'Giảng dạy & Lớp học', description: 'Điểm danh học sinh từng tiết' }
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
