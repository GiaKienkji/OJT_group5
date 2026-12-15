import { useEffect, useRef, useState, type ReactNode } from 'react';
import { AlertCircle, Inbox, RefreshCw } from 'lucide-react';
import { useToast } from '../../context/ToastContext';
import { useAuth } from '../../context/AuthContext';

export async function api<T = unknown>(
  path: string,
  method = 'GET',
  body?: unknown,
  signal?: AbortSignal,
): Promise<T> {
  const token = localStorage.getItem('soms_access_token');
  const response = await fetch('/api/' + path, {
    method,
    signal,
    cache: 'no-store',
    headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  let result;
  try {
    result = text ? JSON.parse(text) : undefined;
  } catch {
    throw new Error('Phản hồi máy chủ không hợp lệ.');
  }
  if (!response.ok) {
    if (response.status === 403) throw new Error('Bạn không có quyền thực hiện thao tác này tại trường.');
    if (response.status === 401) throw new Error('Phiên đã hết hạn. Hãy đăng nhập lại.');
    throw new Error(
      result?.message ||
        (response.status < 500 && result?.title) ||
        'Yêu cầu thất bại (' + response.status + '). Vui lòng thử lại.',
    );
  }
  if (method === 'GET' && result == null) throw new Error('Thiếu dữ liệu phản hồi.');
  return result as T;
}

function explain(error: unknown) {
  return error instanceof Error && !(error instanceof TypeError)
    ? error.message
    : 'Không kết nối được máy chủ. Vui lòng thử lại.';
}

export function useData<T>(path: string) {
  const [version, setVersion] = useState(0);
  const [state, setState] = useState<{ key: string; data?: T; error?: string }>({ key: '' });
  const { user } = useAuth();
  const key = [user?.userId, user?.schoolId, path, version].join('|');
  const reload = () => setVersion((n) => n + 1);
  useEffect(() => {
    const controller = new AbortController();
    api<T>(path, 'GET', undefined, controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setState({ key, data });
      })
      .catch((error) => {
        if (!controller.signal.aborted) setState({ key, error: explain(error) });
      });
    return () => controller.abort();
  }, [path, key]);
  const { data, error } = state.key === key ? state : {};
  const status = error ? (
    <div role="alert" className="tv-error">
      <AlertCircle size={18} />
      {error}
      <button className="tv-btn" onClick={reload}>
        <RefreshCw size={15} />
        Thử lại
      </button>
    </div>
  ) : (
    !data && (
      <div role="status" className="tv-loading">
        Đang tải dữ liệu…
      </div>
    )
  );
  return { data, status, reload, loading: data === undefined && !error };
}

export function useSave(reload?: () => void) {
  const active = useRef(false);
  const [busy, setBusy] = useState(false);
  const { showToast } = useToast();
  const run = async (action: () => Promise<unknown>, message = 'Đã lưu thay đổi.') => {
    if (active.current) return;
    active.current = true;
    setBusy(true);
    try {
      const result = await action();
      if (message) showToast(typeof result === 'string' ? result : message);
      reload?.();
    } catch (error) {
      showToast(explain(error), 'error');
    } finally {
      active.current = false;
      setBusy(false);
    }
  };
  return { busy, run };
}

export function Empty({ children = 'Chưa có dữ liệu.' }: { children?: ReactNode }) {
  return (
    <div className="tv-empty">
      <Inbox size={23} />
      {children}
    </div>
  );
}

export function Panel({
  title,
  action,
  children,
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
}) {
  return (
    <section className="tv-panel">
      <div className="tv-between">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}

export function Table({ headers, rows }: { headers: string[]; rows: ReactNode[] }) {
  return rows.length ? (
    <div className="tv-scroll">
      <table>
        <thead>
          <tr>
            {headers.map((h) => (
              <th key={h}>{h}</th>
            ))}
          </tr>
        </thead>
        <tbody>{rows}</tbody>
      </table>
    </div>
  ) : (
    <Empty />
  );
}

export function Metric({ label, value, icon }: { label: string; value: number; icon: ReactNode }) {
  return (
    <div className="tv-metric">
      <span>{icon}</span>
      <div>
        {label}
        <strong>{value.toLocaleString('vi-VN')}</strong>
      </div>
    </div>
  );
}

export function Avatar({ name, src }: { name: string; src?: string | null }) {
  return src ? (
    <img className="tv-avatar" src={src} alt="" />
  ) : (
    <span className="tv-avatar">
      {name
        .trim()
        .split(/\s+/)
        .slice(-2)
        .map((word) => word[0])
        .join('')
        .toUpperCase()}
    </span>
  );
}

export const date = (value?: string) => (value ? new Date(value).toLocaleDateString('vi-VN') : '—');
export const time = (value: string) => new Date(value).toLocaleString('vi-VN');
export const fields = (form: HTMLFormElement) =>
  Object.fromEntries(new FormData(form)) as Record<string, string>;
export type Setting = { id: string; data: string; updatedAt: string };
export type Session = {
  id: string;
  userFullName: string;
  userAgent?: string;
  createdAt: string;
  current?: boolean;
  userId: string;
};
export function download(title: string, rows: (string | number)[][]) {
  const csv = rows
    .map((row) =>
      row
        .map((item) => {
          const value = String(item)
            .replace(/^[=+@-]/, "'$&")
            .replace(/"/g, '""');
          return '"' + value + '"';
        })
        .join(','),
    )
    .join('\r\n');
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob(['\ufeff' + csv], { type: 'text/csv;charset=utf-8' }));
  link.download = title + '.csv';
  link.click();
  URL.revokeObjectURL(link.href);
}
