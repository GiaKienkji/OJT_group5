import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, Empty, fields, Panel, time, useData, useSave } from '../../tv1/api';
import { priorities, states, closed, overdue, type Task } from '../services/managementApi';

export function TaskManagementPage({ initialTaskId }: { initialTaskId?: string }) {
  const { user, hasPermission } = useAuth();
  const base = 'management/tasks';
  const { data, status, reload } = useData<Task[]>(base + '?schoolId=' + user?.schoolId);
  const staff = useData<{ id: string; name: string; role: string }[]>(base + '/assignees');
  const { run, busy } = useSave(reload);
  const [filter, setFilter] = useState('');
  const [query, setQuery] = useState('');
  const [creating, setCreating] = useState(false);
  const canEdit = hasPermission('workflow.approve');
  const tasks = data?.filter(
    (t) =>
      (!filter || (filter === 'late' ? overdue(t) : t.status === filter)) &&
      [t.title, t.categoryNameVi, t.assignments[0]?.assigneeName]
        .join(' ')
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  return (
    <>
      <div className="tv-between">
        <div className="tv-row">
          <input
            className="rounded-xl border p-2"
            placeholder="Tìm việc hoặc người nhận"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <select
            className="rounded-xl border p-2"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="">Tất cả nhiệm vụ</option>
            {Array.from(new Set(data?.map((t) => t.status))).map((s) => (
              <option key={s} value={s}>
                {states[s] || s}
              </option>
            ))}
            <option value="late">Quá hạn</option>
          </select>
        </div>
        {canEdit && (
          <button className="tv-btn primary" onClick={() => setCreating(!creating)}>
            {creating ? 'Đóng' : 'Giao nhiệm vụ'}
          </button>
        )}
      </div>
      {creating && (
        <Panel title="Nhiệm vụ mới">
          {staff.status}
          <form
            className="tv-form"
            onSubmit={(event) => {
              event.preventDefault();
              const input = fields(event.currentTarget);
              void run(async () => {
                await api(base, 'POST', {
                  ...input,
                  schoolId: user?.schoolId,
                  assigneeIds: [input.assignee],
                  dueDate: new Date(input.dueDate).toISOString(),
                });
                setCreating(false);
              }, 'Đã giao nhiệm vụ.');
            }}
          >
            <label>
              Tiêu đề
              <input name="title" required />
            </label>
            <label>
              Người phụ trách
              <select name="assignee" required>
                <option value="">Chọn người nhận</option>
                {staff.data?.map((s) => (
                  <option key={s.id + s.role} value={s.id}>
                    {s.name} · {s.role}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Hạn xử lý
              <input type="datetime-local" required name="dueDate" />
            </label>
            <label>
              Ưu tiên
              <select name="priority" defaultValue="medium">
                {['low', 'medium', 'high'].map((p) => (
                  <option key={p} value={p}>
                    {priorities[p]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nhóm việc
              <select name="category">
                <option value="academic">Chuyên môn</option>
                <option value="facility">Cơ sở vật chất</option>
                <option value="event">Sự kiện</option>
                <option value="administrative">Hành chính</option>
              </select>
            </label>
            <label className="wide">
              Nội dung
              <textarea name="description" />
            </label>
            <button disabled={busy || !staff.data?.length} className="tv-btn primary">
              Giao việc
            </button>
          </form>
        </Panel>
      )}
      {status}
      {tasks?.length === 0 && <Empty />}
      <div className="tv-grid">
        {tasks
          ?.sort((a, b) => Number(b.id === initialTaskId) - Number(a.id === initialTaskId))
          .map((t) => {
            const assignment = t.assignments[0];
            const pct = assignment?.progressPercent;
            return (
              <Panel
                key={t.id}
                title={t.title}
                action={
                  <span className={'tv-tag ' + (overdue(t) ? 'bad' : '')}>
                    {overdue(t) ? 'Quá hạn' : states[t.status] || t.status}
                  </span>
                }
              >
                <small>
                  {t.categoryNameVi} · Ưu tiên {priorities[t.priority] || t.priority} · {t.creatorName}
                </small>
                <p>{t.description}</p>
                <strong>{assignment?.assigneeName || 'Chưa phân công'}</strong>
                <p>Hạn xử lý {t.dueDate ? time(t.dueDate) : '—'}</p>
                {pct != null ? (
                  <>
                    <small>Tiến độ {pct}%</small>
                    <progress value={pct} max={100} />
                  </>
                ) : (
                  <small>Chưa có số liệu tiến độ</small>
                )}
                {!closed(t) && canEdit && (
                  <form
                    className="tv-row mt-3"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const progressPercent = Number(fields(e.currentTarget).progress);
                      void run(() => api(base + '/' + t.id + '/progress', 'PUT', { progressPercent }));
                    }}
                  >
                    <input
                      type="number"
                      className="w-20"
                      required
                      min={0}
                      max={99}
                      name="progress"
                      defaultValue={pct ?? ''}
                      aria-label="Tiến độ phần trăm"
                    />
                    <button className="tv-btn" disabled={busy}>
                      Cập nhật
                    </button>
                    <button
                      type="button"
                      className="tv-btn primary"
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Xác nhận hoàn thành nhiệm vụ?'))
                          void run(() => api(base + '/' + t.id + '/complete', 'POST'));
                      }}
                    >
                      Hoàn thành
                    </button>
                  </form>
                )}
              </Panel>
            );
          })}
      </div>
    </>
  );
}
