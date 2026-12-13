import { useEffect, useState } from 'react';
import { academicRequest } from '../services/classApi';

type Request = {
  id: string; schoolId: string; schoolName: string; teacherName: string;
  subject: string; classCode: string | null; subjectName: string | null; weeklyPeriods: string | null;
};

export function AssignmentReviewQueue({ refresh }: { refresh: number }) {
  const [requests, setRequests] = useState<Request[]>();
  const [selected, setSelected] = useState<Request>();
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    academicRequest<Request[]>('teaching-assignments/review-queue', { signal: controller.signal })
      .then(data => { if (!controller.signal.aborted) setRequests(data); })
      .catch(error => { if (!controller.signal.aborted) setError(error.message); });
    return () => controller.abort();
  }, [refresh]);

  async function decide(request: Request, decision: 'approved' | 'rejected') {
    setBusy(true); setError('');
    try {
      await academicRequest(`teaching-assignments/review-queue/${request.id}/decision?schoolId=${request.schoolId}`, {
        method: 'POST', body: JSON.stringify({ decision, reason: reason.trim() || undefined }),
      });
      setRequests(current => current?.filter(item => item.id !== request.id));
      setSelected(undefined); setReason('');
    } catch (error) {
      setError((error as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return <section className="space-y-2 rounded-2xl border border-slate-200 bg-white p-4" aria-label="Phân công giáo viên">
    <h3 className="font-semibold text-slate-900">Phân công giáo viên chờ duyệt</h3>
    {error && <p role="alert">{error}</p>}
    {!error && !requests && <p role="status">Đang tải đề xuất.</p>}
    {requests?.length === 0 && <p>Chưa có phân công cần duyệt.</p>}
    {!!requests?.length && <ul className="divide-y">
      {requests.map(request => <li key={request.id} className="flex flex-wrap items-center justify-between gap-2 py-2">
        <span>{request.teacherName} · {request.schoolName} · {request.classCode ?? request.subject} · {request.subjectName}{request.weeklyPeriods && ` · ${request.weeklyPeriods} tiết/tuần`}</span>
        <button type="button" disabled={busy} className="rounded border border-slate-300 px-3 py-1"
          onClick={() => { setSelected(request); setReason(''); }}>Xử lý phân công</button>
      </li>)}
    </ul>}
    {selected && <div className="flex flex-wrap items-end gap-2">
      <label className="grid gap-1">Ghi chú hoặc lý do từ chối
        <input className="rounded border border-slate-300 px-3 py-1" maxLength={1000} value={reason}
          onChange={event => setReason(event.target.value)} />
      </label>
      <button type="button" disabled={busy} onClick={() => void decide(selected, 'approved')}>Duyệt phân công</button>
      <button type="button" disabled={busy || !reason.trim()} onClick={() => void decide(selected, 'rejected')}>Từ chối phân công</button>
      <button type="button" disabled={busy} onClick={() => setSelected(undefined)}>Hủy</button>
    </div>}
  </section>;
}