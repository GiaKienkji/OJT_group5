import {
  Activity,
  History,
  Monitor,
  Users,
  Settings,
  ShieldCheck,
  HeartPulse,
  UserRoundCheck,
  UserRound,
  ScrollText,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { time, useData, Empty } from '../../tv1/api';
import { Card, Calendar, Trend, Stat, More, Reload, type Daily, type Navigate } from '../../tv1/Dashboard';
import {
  healthPath,
  type Health,
  type Role,
  type Page,
  type Audit,
  type Account,
} from '../services/adminApi';

const actions: Record<string, string> = {
  RULES_UPDATED: 'Cập nhật quy tắc',
  UPDATED: 'Cập nhật thông tin',
  HANDED_OVER: 'Bàn giao tài sản',
  REQUESTED: 'Gửi yêu cầu',
  APPROVED: 'Phê duyệt yêu cầu',
  REJECTED: 'Từ chối yêu cầu',
  CREATED: 'Tạo mới',
  DELETED: 'Xóa bản ghi',
  CREATE_USER: 'Tạo tài khoản',
  UPDATE_USER: 'Cập nhật tài khoản',
  LOCK_USER: 'Khóa tài khoản',
  UNLOCK_USER: 'Mở khóa tài khoản',
  RESET_PASSWORD: 'Đặt lại mật khẩu',
  UPDATE_SCHOOL_CONFIG: 'Cập nhật thông tin trường',
  CREATE_ACADEMIC_YEAR: 'Tạo năm học',
  ASSIGN_ROLE: 'Gán vai trò',
  REMOVE_ROLE: 'Gỡ vai trò',
  CREATE_TASK: 'Giao nhiệm vụ',
  CREATE_APPROVAL_REQUEST: 'Gửi hồ sơ',
  LOGIN_SUCCESS: 'Đăng nhập',
  LOGOUT: 'Đăng xuất',
  CREATE_ANNOUNCEMENT: 'Phát hành thông báo',
  UPDATE_ROLE_PERMISSIONS: 'Cập nhật phân quyền',
};

const links = [
  ['users', 'Tài khoản', Users],
  ['roles', 'Phân quyền', ShieldCheck],
  ['settings', 'Cấu hình', Settings],
  ['audit-logs', 'Nhật ký', ScrollText],
  ['system-health', 'Hệ thống', HeartPulse],
  ['profile', 'Hồ sơ', UserRound],
] as const;
export function AdminDashboardPage({ onNavigateTab: go }: { onNavigateTab: Navigate }) {
  const { user } = useAuth();
  const health = useData<Health>(healthPath);
  const roles = useData<Role[]>('admin/roles');
  const logs = useData<Page<Audit>>('admin/audit/logs?pageSize=4');
  const active = useData<Page<Account>>('admin/users?status=active&pageSize=1');
  const trend = useData<Daily[]>('tv1/activity');
  const all = [health, roles, logs, active, trend];
  return (
    <div className="ds">
      <div className="ds-head ds-title">
        <div>
          <h1>Tổng quan quản trị</h1>
          <p>
            Xin chào, <strong>{user?.fullName}</strong>
          </p>
        </div>
        <Reload loading={all.some((q) => q.loading)} onClick={() => all.forEach((q) => q.reload())} />
      </div>
      {health.status}
      {roles.status}
      {active.status}
      <div className="ds-stats">
        <Stat
          icon={Users}
          label="Tài khoản"
          value={health.data?.totalUsersCount}
          detail="Toàn trường"
          onClick={() => go('users')}
        />
        <Stat
          icon={UserRoundCheck}
          label="Đang hoạt động"
          value={active.data?.totalCount}
          detail="Tài khoản"
          onClick={() => go('users')}
        />
        <Stat
          icon={Monitor}
          label="Phiên đăng nhập"
          value={health.data?.activeUsersCount}
          detail="Còn hiệu lực"
          onClick={() => go('audit-logs')}
        />
        <Stat
          icon={ShieldCheck}
          label="Vai trò"
          value={roles.data?.length}
          detail="Phân quyền"
          onClick={() => go('roles')}
        />
        <Stat
          icon={History}
          label="Nhật ký"
          value={logs.data?.totalCount}
          detail="Tổng bản ghi"
          onClick={() => go('audit-logs')}
        />
      </div>
      <div className="ds-columns">
        <div className="ds-stack">
          <Trend data={trend.data} status={trend.status} />
          <Card title="Thao tác nhanh">
            <div className="ds-shortcuts">
              {links.map(([id, label, Icon]) => (
                <button key={id} onClick={() => go(id)}>
                  <i>
                    <Icon size={22} />
                  </i>
                  {label}
                </button>
              ))}
            </div>
          </Card>
        </div>
        <div className="ds-stack">
          <Card title="Hoạt động gần đây" action={<More onClick={() => go('audit-logs')} />}>
            {logs.status}
            {logs.data?.items.length === 0 && <Empty />}
            {logs.data?.items.map((log) => (
              <button className="ds-item" key={log.id} onClick={() => go('audit-logs')} title={log.details}>
                <i>
                  <Activity size={17} />
                </i>
                <span>
                  <strong>{actions[log.action.toUpperCase()] || log.action.replace(/_/g, ' ')}</strong>
                  <small>{log.userFullName || log.details}</small>
                </span>
                <time>{time(log.createdAt)}</time>
              </button>
            ))}
          </Card>
          <Calendar data={trend.data} />
        </div>
      </div>
      <Card title="Tài khoản theo vai trò" action={<More onClick={() => go('roles')}>Phân quyền</More>}>
        <div className="ds-roles">
          {roles.data?.map((r) => (
            <button key={r.code} onClick={() => go('roles', r.code)}>
              {r.nameVi}
              <b>{r.userCount}</b>
            </button>
          ))}
        </div>
        {roles.data?.length === 0 && <Empty />}
      </Card>
    </div>
  );
}
