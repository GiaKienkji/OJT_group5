import { useState } from 'react';
import { api, download, Panel, Table, time, useData, useSave, type Session } from '../../tv1/api';
import { useAuth } from '../../../context/AuthContext';
import type { Audit, Page } from '../services/adminApi';

export function AuditLogsPage() {
  const { user, hasPermission } = useAuth();
  const [page, setPage] = useState(1);
  const [action, setAction] = useState('');
  const logs = useData<Page<Audit>>(
    'admin/audit/logs?page=' + page + '&action=' + encodeURIComponent(action),
  );
  const sessions = useData<Session[]>('admin/audit/sessions');
  const { busy, run } = useSave(sessions.reload);
  return (
    <>
      <Panel
        title="Nhật ký theo trường"
        action={
          <form
            className="tv-row"
            onSubmit={(event) => {
              event.preventDefault();
              setPage(1);
              setAction(String(new FormData(event.currentTarget).get('action')).trim());
            }}
          >
            <input name="action" placeholder="Mã thao tác" />
            <button className="tv-btn">Lọc</button>
          </form>
        }
      >
        {logs.status}
        {logs.data && (
          <>
            <Table
              headers={['Thời gian', 'Tài khoản', 'Thao tác', 'Chi tiết']}
              rows={logs.data.items.map((log) => (
                <tr key={log.id}>
                  <td>{time(log.createdAt)}</td>
                  <td>{log.userFullName || '—'}</td>
                  <td>{log.action}</td>
                  <td className="max-w-sm whitespace-normal">{log.details || '—'}</td>
                </tr>
              ))}
            />
            <div className="tv-row mt-4">
              <button className="tv-btn" disabled={page === 1} onClick={() => setPage(page - 1)}>
                Trước
              </button>
              Trang {page} · {logs.data.totalCount} bản ghi
              <button
                className="tv-btn"
                disabled={page * logs.data.pageSize >= logs.data.totalCount}
                onClick={() => setPage(page + 1)}
              >
                Sau
              </button>
              <button
                className="tv-btn"
                onClick={() =>
                  download('nhat-ky', [
                    ['Thời gian', 'Tài khoản', 'Thao tác', 'Chi tiết'],
                    ...logs.data!.items.map((l) => [
                      time(l.createdAt),
                      l.userFullName || '',
                      l.action,
                      l.details || '',
                    ]),
                  ])
                }
              >
                Xuất trang CSV
              </button>
            </div>
          </>
        )}
      </Panel>
      <Panel title="Phiên đang hoạt động">
        {sessions.status}
        {sessions.data && (
          <Table
            headers={['Người dùng', 'Đăng nhập lúc', 'Thiết bị', '']}
            rows={sessions.data.map((s) => (
              <tr key={s.id}>
                <td>{s.userFullName}</td>
                <td>{time(s.createdAt)}</td>
                <td className="whitespace-normal max-w-xs">{s.userAgent}</td>
                <td>
                  {s.userId !== user?.userId && hasPermission('users.deactivate') && (
                    <button
                      disabled={busy}
                      className="tv-btn danger"
                      onClick={() => {
                        if (confirm('Thu hồi phiên này?'))
                          void run(() => api('admin/audit/sessions/' + s.id + '/revoke', 'POST'));
                      }}
                    >
                      Thu hồi
                    </button>
                  )}
                </td>
              </tr>
            ))}
          />
        )}
      </Panel>
    </>
  );
}
