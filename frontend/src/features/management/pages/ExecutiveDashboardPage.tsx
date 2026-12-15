import {
  GraduationCap,
  Users,
  Building2,
  BriefcaseBusiness,
  ClipboardCheck,
  ChartColumn,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { date, time, Panel, Metric, useData, Empty } from '../../tv1/api';
import { Dashboard, Bar, More } from '../../tv1/Dashboard';
import { overdue, priorities, type Summary, type Announcement } from '../services/managementApi';

export function ExecutiveDashboardPage({
  onNavigateTab: go,
}: {
  onNavigateTab: (tab: string, id?: string) => void;
}) {
  const { user } = useAuth();
  const query = '?schoolId=' + user?.schoolId;
  const summary = useData<Summary>('management/dashboard/summary' + query);
  const posts = useData<Announcement[]>('management/announcements' + query);
  const { data, status } = summary;
  const k = data?.kpis;
  return (
    <Dashboard
      loading={summary.loading || posts.loading}
      reload={() => {
        summary.reload();
        posts.reload();
      }}
      actions={
        <>
          <button className="tv-btn primary" onClick={() => go('approvals')}>
            <ClipboardCheck size={16} />
            Phê duyệt
          </button>
          <button className="tv-btn" onClick={() => go('reports')}>
            <ChartColumn size={16} />
            Xem báo cáo
          </button>
        </>
      }
    >
      {status}
      {k && data && (
        <>
          <div className="tv-metrics">
            <Metric icon={<GraduationCap />} label="Học sinh" value={k.totalStudents} />
            <Metric icon={<Users />} label="Giáo viên" value={k.totalTeachers} />
            <Metric icon={<BriefcaseBusiness />} label="Nhân viên" value={k.totalStaff} />
            <Metric icon={<Building2 />} label="Lớp học" value={k.totalClasses} />
          </div>
          <div className="tv-grid">
            <Panel
              title="Hồ sơ chờ duyệt"
              action={<More onClick={() => go('approvals')}>Tất cả ({k.pendingApprovalsCount})</More>}
            >
              {!data.pendingApprovals.length && <Empty>Không có hồ sơ chờ duyệt.</Empty>}
              {data.pendingApprovals.map((item) => (
                <button key={item.id} className="tv-work" onClick={() => go('approvals', item.id)}>
                  <span>
                    <strong>{item.title}</strong>
                    <small>{[item.requesterName, date(item.createdAt)].filter(Boolean).join(' · ')}</small>
                  </span>
                  <span className={'tv-tag ' + (['high', 'urgent'].includes(item.priority) ? 'bad' : '')}>
                    {priorities[item.priority] || item.priority}
                  </span>
                </button>
              ))}
            </Panel>
            <Panel
              title="Nhiệm vụ đang mở"
              action={<More onClick={() => go('tasks')}>Tất cả ({k.activeTasksCount})</More>}
            >
              {k.overdueTasksCount > 0 && (
                <button className="tv-tag bad" onClick={() => go('tasks')}>
                  {k.overdueTasksCount} nhiệm vụ quá hạn
                </button>
              )}
              {!data.activeTasks.length && <Empty>Không có nhiệm vụ đang mở.</Empty>}
              {data.activeTasks.map((item) => {
                const person = item.assignments[0],
                  progress = person?.progressPercent;
                return (
                  <button key={item.id} className="tv-work" onClick={() => go('tasks', item.id)}>
                    <span>
                      <strong>{item.title}</strong>
                      <small>
                        {person?.assigneeName || 'Chưa phân công'} ·{' '}
                        {item.dueDate
                          ? (overdue(item) ? 'Quá hạn ' : 'Hạn ') + date(item.dueDate)
                          : 'Chưa có hạn'}
                      </small>
                    </span>
                    {progress != null && (
                      <span className="tv-ratio">
                        {progress}%<Bar value={progress} max={100} />
                      </span>
                    )}
                  </button>
                );
              })}
            </Panel>
          </div>
        </>
      )}
      <Panel title="Thông báo gần đây" action={<More onClick={() => go('announcements')} />}>
        {posts.status}
        {posts.data?.length === 0 && <Empty>Chưa có thông báo.</Empty>}
        {posts.data?.slice(0, 4).map((n) => (
          <button className="tv-work" key={n.id} onClick={() => go('announcements', n.id)}>
            <span>
              <strong>{n.title}</strong>
              <small>
                {n.senderName} · {time(n.createdAt)}
              </small>
            </span>
            <span className="tv-ratio">
              {n.totalTargetCount > 0 ? (
                <>
                  {n.readCount}/{n.totalTargetCount} đã đọc ·{' '}
                  {Math.round((n.readCount * 100) / n.totalTargetCount)}%
                  <Bar value={n.readCount} max={n.totalTargetCount} />
                </>
              ) : (
                'Chưa có người nhận'
              )}
            </span>
          </button>
        ))}
      </Panel>
    </Dashboard>
  );
}
