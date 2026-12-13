import { useEffect, useState } from 'react';

type School = { id: string; name: string };
type Leave = {
  id: string; subject: string; description?: string; teacherName: string;
  startsOn?: string; endsOn?: string; status: string; decisionNote?: string;
};

const root = '/api/approvals/teacher-leave';
const labels: Record<string, string> = {
  submitted: 'Chờ duyệt', approved: 'Đã duyệt', rejected: 'Từ chối', completed: 'Đã hoàn tất',
};

async function load<T>(path: string, options?: RequestInit): Promise<T> {
  const response = await fetch(path, {
    ...options,
    headers: {
      Authorization: 'Bearer ' + (localStorage.getItem('soms_access_token') ?? ''),
      'Content-Type': 'application/json',
    },
  });
  if (!response.ok) throw new Error('Yêu cầu thất bại (' + response.status + ').');
  return response.status === 204 ? undefined as T : response.json();
}

export function TeacherLeaveApprovals() {
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState('');
  const [rows, setRows] = useState<Leave[]>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    const controller = new AbortController();
    load<School[]>(root + '/schools', { signal: controller.signal }).then(items => {
      setSchools(items);
      if (items.length === 1) setSchool(items[0].id);
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, []);

  useEffect(() => {
    if (!school) return;
    const controller = new AbortController();
    load<Leave[]>(root + '?schoolId=' + school, { signal: controller.signal }).then(setRows)
      .catch(err => { if (!controller.signal.aborted) setError(err.message); });
    return () => controller.abort();
  }, [school, revision]);

  async function decide(id: string, decision: string, note: string) {
    setBusy(true);
    setError('');
    try {
      await load(root + '/' + id + '/decision?schoolId=' + school, {
        method: 'POST', body: JSON.stringify({ decision, note }),
      });
      setRevision(value => value + 1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không lưu được quyết định.');
    } finally {
      setBusy(false);
    }
  }

  return <section aria-label="Phê duyệt đơn nghỉ phép giáo viên" className="space-y-3 rounded-xl border bg-white p-4">
    <h3 className="font-semibold">Phê duyệt đơn nghỉ phép giáo viên</h3>
    {schools.length > 1 && <label>Trường xử lý đơn nghỉ <select value={school} disabled={busy} onChange={event => {
      setRows(undefined);
      setError('');
      setSchool(event.target.value);
    }}>
      <option value="">Chọn trường</option>
      {schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>}
    {error && <p role="alert">{error}</p>}
    {school && !rows && !error && <p role="status">Đang tải…</p>}
    {rows?.length === 0 && <p>Chưa có đơn nghỉ phép giáo viên.</p>}
    {rows?.map(row => <article key={row.id} className="space-y-2 border-t pt-3">
      <h4 className="font-semibold">{row.subject}</h4>
      <p>{row.teacherName} · {row.startsOn} – {row.endsOn} · {labels[row.status] ?? row.status}</p>
      <p className="whitespace-pre-wrap">{row.description}</p>
      {row.decisionNote && <p>{row.decisionNote}</p>}
      {row.status === 'submitted' && <form className="flex flex-wrap items-center gap-2" onSubmit={event => {
        event.preventDefault();
        const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
        if (submitter) void decide(row.id, submitter.value, String(new FormData(event.currentTarget).get('note') ?? ''));
      }}>
        <input className="rounded border p-2" name="note" aria-label="Nhận xét duyệt nghỉ phép" maxLength={2000} />
        <button className="rounded bg-blue-700 px-3 py-2 text-white" value="approved" disabled={busy}>Duyệt đơn nghỉ</button>
        <button className="rounded border px-3 py-2" value="rejected" disabled={busy}>Từ chối đơn nghỉ</button>
      </form>}
    </article>)}
  </section>;
}
