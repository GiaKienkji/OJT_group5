export type Account = {
  id: string;
  fullName: string;
  phone?: string;
  avatarPath?: string;
  status: string;
  email?: string;
  roles: string[];
  roleNamesVi: string[];
};
export type Role = { nameVi: string; code: string; userCount: number; permissionCodes: string[] };
export type Page<T> = { items: T[]; totalCount: number; page: number; pageSize: number };
export type Audit = {
  id: string;
  action: string;
  userFullName?: string;
  createdAt: string;
  details?: string;
};
export type Health = {
  status: string;
  serverTime: string;
  activeUsersCount: number;
  totalUsersCount: number;
  databaseConnection: string;
};
export const healthPath = 'admin/audit/health';
