import { Activity, ShieldCheck, Users, Monitor, Settings, History } from 'lucide-react';
import { Metric, Panel, time, useData, Empty } from '../../tv1/api';
import { Bar, Dashboard, More } from '../../tv1/Dashboard';
import { healthPath, type Health, type Role, type Page, type Audit } from '../services/adminApi';

const actions: Record<string, string> = {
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

export function AdminDashboardPage({
  onNavigateTab: go,
}: {
  onNavigateTab: (tab: string, id?: string) => void;
}) {
  const health = useData<Health>(healthPath);
  const roles = useData<Role[]>('admin/roles');
  const logs = useData<Page<Audit>>('admin/audit/logs?pageSize=5');
  const ranked = roles.data
    ?.slice()
    .sort((a, b) => b.userCount - a.userCount || a.nameVi.localeCompare(b.nameVi, 'vi'));
  const largest = ranked?.[0]?.userCount ?? 0;
  return (
    <Dashboard
      loading={[health, roles, logs].some((q) => q.loading)}
      reload={() => {
        health.reload();
        roles.reload();
        logs.reload();
      }}
      actions={
        <>
          <button className="tv-btn primary" onClick={() => go('users')}>
            <Users size={16} />
            Quản lý tài khoản
          </button>
          <button className="tv-btn" onClick={() => go('settings')}>
            <Settings size={16} />
            Cấu hình trường
          </button>
        </>
      }
    >
      {health.status}
      <div className="tv-metrics">
        {health.data && (
          <>
            <Metric icon={<Users />} label="Tài khoản" value={health.data.totalUsersCount} />
            <Metric icon={<Monitor />} label="Phiên hoạt động" value={health.data.activeUsersCount} />
          </>
        )}
        {roles.data && <Metric icon={<ShieldCheck />} label="Vai trò" value={roles.data.length} />}
        {logs.data && <Metric icon={<Activity />} label="Bản ghi nhật ký" value={logs.data.totalCount} />}
      </div>
      <div className="tv-grid">
        <Panel title="Tài khoản theo vai trò" action={<More onClick={() => go('roles')}>Phân quyền</More>}>
          {roles.status}
          {ranked?.length === 0 && <Empty />}
          {ranked?.map((role) => (
            <button key={role.code} className="tv-rank" onClick={() => go('roles', role.code)}>
              <span>{role.nameVi}</span>
              <Bar value={role.userCount} max={largest} />
              <b>{role.userCount}</b>
            </button>
          ))}
          {ranked?.length ? <small className="tv-note">Một tài khoản có thể giữ nhiều vai trò.</small> : null}
        </Panel>
        <Panel title="Hoạt động gần đây" action={<More onClick={() => go('audit-logs')} />}>
          {logs.status}
          {logs.data?.items.length === 0 && <Empty />}
          {logs.data?.items.map((log) => (
            <div className="tv-event" key={log.id}>
              <History size={17} />
              <div>
                <strong>{actions[log.action] || log.action.replace(/_/g, ' ')}</strong>
                <small>{[log.userFullName, time(log.createdAt)].filter(Boolean).join(' · ')}</small>
                {log.details && (
                  <span className="tv-detail" title={log.details}>
                    {log.details}
                  </span>
                )}
              </div>
            </div>
          ))}
        </Panel>
      </div>
    </Dashboard>
  );
}
