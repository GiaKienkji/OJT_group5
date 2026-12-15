import {
  GraduationCap,
  Users,
  School,
  BriefcaseBusiness,
  ClipboardCheck,
  Megaphone,
  ChartColumn,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { date, time, useData, Empty } from '../../tv1/api';
import { Card, Trend, Stat, More, Reload, type Daily, type Navigate } from '../../tv1/Dashboard';
import { overdue, priorities, type Summary, type Announcement } from '../services/managementApi';

function Rings({ total, late }: { total: number; late: number }) {
  const rows = [
    ['Chưa quá hạn', total - late, 76],
    ['Quá hạn', late, 58],
  ] as const;
  return (
    <div className="ds-rings">
      <div>
        <svg viewBox="0 0 180 180" aria-hidden="true">
          {rows.map(([name, count, r]) => (
            <g key={name} fill="none" strokeWidth={13} transform="rotate(-90 90 90)">
              <circle cx={90} cy={90} r={r} stroke="currentColor" opacity=".09" />
              {count > 0 && (
                <circle
                  cx={90}
                  cy={90}
                  r={r}
                  pathLength="100"
                  stroke="currentColor"
                  strokeLinecap="round"
                  strokeDasharray={(100 * count) / total + ' 100'}
                />
              )}
            </g>
          ))}
        </svg>
        <span>
          Tổng cộng<b>{total}</b>
        </span>
      </div>
      <div className="ds-key">
        {rows.map(([name, count]) => (
          <span key={name}>
            {name} <b>{count}</b>
          </span>
        ))}
      </div>
    </div>
  );
}

export function ExecutiveDashboardPage({ onNavigateTab: go }: { onNavigateTab: Navigate }) {
  const { user } = useAuth();
  const query = '?schoolId=' + user?.schoolId;
  const summary = useData<Summary>('management/dashboard/summary' + query);
  const posts = useData<Announcement[]>('management/announcements' + query);
  const trend = useData<Daily[]>('tv1/operations');
  const all = [summary, posts, trend];
  const { data, status } = summary;
  const k = data?.kpis;
  return (
    <div className="ds">
      <section className="ds-card">
        <div className="ds-head">
          <h1>Tổng quan Ban Giám hiệu</h1>
          <div className="ds-tools">
            <More onClick={() => go('reports')}>
              <ChartColumn size={16} />
              Báo cáo
            </More>
            <Reload loading={all.some((q) => q.loading)} onClick={() => all.forEach((q) => q.reload())} />
          </div>
        </div>
        {status}
        {k && (
          <div className="ds-stats">
            <Stat icon={GraduationCap} label="Học sinh" value={k.totalStudents} />
            <Stat icon={Users} label="Giáo viên" value={k.totalTeachers} />
            <Stat icon={BriefcaseBusiness} label="Nhân viên" value={k.totalStaff} />
            <Stat icon={School} label="Lớp học" value={k.totalClasses} />
          </div>
        )}
      </section>
      <div className="ds-columns">
        <Trend manager data={trend.data} status={trend.status} />
        <Card title="Nhiệm vụ đang mở" action={<More onClick={() => go('tasks')}>Chi tiết</More>}>
          {k ? <Rings total={k.activeTasksCount} late={k.overdueTasksCount} /> : status}
        </Card>
      </div>
      {data && k && (
        <div className="ds-columns">
          <Card
            title="Hồ sơ chờ duyệt"
            action={<More onClick={() => go('approvals')}>Tất cả ({k.pendingApprovalsCount})</More>}
          >
            {!data.pendingApprovals.length ? (
              <Empty>Không có hồ sơ chờ duyệt.</Empty>
            ) : (
              <div className="ds-requests">
                <div>
                  <span>Hồ sơ</span>
                  <span>Người gửi</span>
                  <span>Ngày gửi</span>
                  <span>Ưu tiên</span>
                </div>
                {data.pendingApprovals.map((r) => (
                  <button key={r.id} onClick={() => go('approvals', r.id)}>
                    <span>
                      <ClipboardCheck size={17} />
                      {r.title}
                    </span>
                    <span>{r.requesterName}</span>
                    <span>{date(r.createdAt)}</span>
                    <span>
                      <em className={['high', 'urgent'].includes(r.priority) ? 'ds-late' : ''}>
                        {priorities[r.priority] || r.priority}
                      </em>
                    </span>
                  </button>
                ))}
              </div>
            )}
          </Card>
          <Card title="Tiến độ nhiệm vụ" action={<More onClick={() => go('tasks')} />}>
            {!data.activeTasks.length && <Empty>Không có nhiệm vụ đang mở.</Empty>}
            {data.activeTasks.map((t) => {
              const lead = t.assignments[0],
                pct = lead?.progressPercent;
              return (
                <button key={t.id} className="ds-item" title={t.title} onClick={() => go('tasks', t.id)}>
                  <i>
                    <ClipboardCheck size={18} />
                  </i>
                  <span>
                    <strong>{t.title}</strong>
                    <small>
                      {lead?.assigneeName || 'Chưa phân công'} ·{' '}
                      <span className={overdue(t) ? 'ds-late' : ''}>
                        {t.dueDate ? (overdue(t) ? 'Quá hạn ' : 'Hạn ') + date(t.dueDate) : 'Chưa có hạn'}
                      </span>
                    </small>
                  </span>
                  {pct != null && <b>{pct}%</b>}
                </button>
              );
            })}
          </Card>
        </div>
      )}
      <Card title="Thông báo gần đây" action={<More onClick={() => go('announcements')} />}>
        {posts.status}
        {posts.data?.length === 0 && <Empty />}
        {posts.data?.slice(0, 4).map((p) => (
          <button className="ds-item" key={p.id} onClick={() => go('announcements', p.id)}>
            <i>
              <Megaphone size={17} />
            </i>
            <span>
              <strong>{p.title}</strong>
              <small>
                {p.senderName} · {time(p.createdAt)}
              </small>
            </span>
            <b>
              {p.totalTargetCount
                ? p.readCount +
                  '/' +
                  p.totalTargetCount +
                  ' đã đọc · ' +
                  Math.round((100 * p.readCount) / p.totalTargetCount) +
                  '%'
                : 'Chưa có người nhận'}
            </b>
          </button>
        ))}
      </Card>
    </div>
  );
}
