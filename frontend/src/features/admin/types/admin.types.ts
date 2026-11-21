export interface UserItem {
  id: string;
  fullName: string;
  email: string;
  phone?: string;
  avatarPath?: string;
  status: 'active' | 'locked' | 'inactive';
  roles: string[];
  roleNamesVi: string[];
  schoolId?: string;
  schoolName?: string;
  createdAt: string;
  lastLoginAt?: string;
}

export interface CreateUserInput {
  fullName: string;
  email: string;
  phone?: string;
  password?: string;
  roleCodes: string[];
  schoolId?: string;
}

export interface UpdateUserInput {
  fullName: string;
  phone?: string;
  status: 'active' | 'locked' | 'inactive';
  roleCodes: string[];
}

export interface UserQueryFilter {
  page?: number;
  pageSize?: number;
  searchTerm?: string;
  roleCode?: string;
  status?: string;
  schoolId?: string;
}

export interface PagedResult<T> {
  items: T[];
  totalCount: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface RoleDetail {
  code: string;
  nameVi: string;
  description?: string;
  userCount: number;
  permissionCodes: string[];
}

export interface PermissionItem {
  code: string;
  nameVi?: string;
  description?: string;
  module: string;
  mappedFeatureCode?: string; // e.g. 'ADM-01', 'MGT-07'
}

export interface SchoolConfig {
  id: string;
  code: string;
  name: string;
  level: string;
  email?: string;
  phone?: string;
  address?: string;
  status: string;
  principalName?: string;
  vicePrincipalName?: string;
  website?: string;
  totalClasses?: number;
  totalStudents?: number;
  totalTeachers?: number;
}

export interface AcademicYearItem {
  id: string;
  schoolId: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  semesters: SemesterItem[];
}

export interface SemesterItem {
  id: string;
  academicYearId: string;
  code: string;
  name: string;
  termNumber: number;
  startDate: string;
  endDate: string;
  isCurrent: boolean;
}

export interface CreateAcademicYearInput {
  schoolId: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  semesters?: {
    code: string;
    name: string;
    termNumber: number;
    startDate: string;
    endDate: string;
    isCurrent: boolean;
  }[];
}

export interface AuditLogItem {
  id: string;
  action: string;
  entityName?: string;
  entityId?: string;
  details?: string;
  ipAddress?: string;
  userFullName?: string;
  actorName?: string;
  roleName?: string;
  schoolName?: string;
  createdAt: string;
}

export interface UserSessionItem {
  id: string;
  userId: string;
  userFullName: string;
  ipAddress?: string;
  userAgent?: string;
  isRevoked: boolean;
  createdAt: string;
  expiresAt: string;
}

export interface SystemHealthStatus {
  status: string;
  serverTime: string;
  activeUsersCount: number;
  totalUsersCount: number;
  totalSchoolsCount: number;
  databaseConnection: string;
}

// ADM-15: Danh mục chung
export interface GeneralCategoryItem {
  id: string;
  type: 'grade_level' | 'semester' | 'request_type';
  code: string;
  name: string;
  description?: string;
  isActive: boolean;
  order: number;
}

// ADM-16, ADM-17: Mẫu thông báo & Email/SMS
export interface NotificationTemplate {
  id: string;
  code: string;
  channel: 'email' | 'sms' | 'in_app';
  title: string;
  subject?: string;
  content: string;
  variables: string[];
  isActive: boolean;
}

export interface CommunicationSettings {
  smtpHost: string;
  smtpPort: number;
  smtpUser: string;
  smtpPassword?: string;
  smtpSecure: boolean;
  senderEmail: string;
  senderName: string;
  smsBrandname: string;
  smsApiKey: string;
  smsActive: boolean;
}

// ADM-25: Sao lưu & Phục hồi CSDL
export interface BackupRecord {
  id: string;
  fileName: string;
  sizeFormatted: string;
  type: 'full' | 'incremental';
  status: 'completed' | 'in_progress';
  createdAt: string;
  checksum: string;
}
