import { useEffect, useState } from 'react';
import { academicRequest } from '../services/classApi';

type Notice = { id: string; onDate: string; kind: string; publishedAt: string };
const noticeLabels: Record<string, string> = {
  swap: 'Đổi tiết', substitution: 'Dạy thay', substitution_revoked: 'Hủy dạy thay',
};

export function ScheduleNotices({ schoolId }: { schoolId?: string }) {
  const [items, setItems] = useState<Notice[]>([]);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    setItems([]); setError('');
    academicRequest<Notice[]>(`schedule/notices${schoolId ? '?schoolId=' + schoolId : ''}`, { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setItems(data); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [schoolId, retry]);
  if (!items.length && !error) return null;
  return <section className="space-y-2 rounded-lg border p-3">
    <h2 className="font-semibold">Thông báo thay đổi lịch</h2>
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>}
    <ul>{items.map(item => <li key={item.id}>{noticeLabels[item.kind] ?? 'Điều chỉnh lịch'} ngày {item.onDate}
      {' · '}Cập nhật {new Date(item.publishedAt).toLocaleString('vi-VN')}</li>)}</ul>
  </section>;
}
