import { useEffect, useState } from 'react';
import { AssignmentReviewQueue } from './AssignmentReviewQueue';
import { academicRequest, type School } from '../services/classApi';

type TeacherPage = { items: { id: string; code: string; fullName: string }[]; total: number; pageSize: number };
const field = 'rounded-lg border px-3 py-2';

export function TeachersPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [search, setSearch] = useState('');
  const [typedSearch, setTypedSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<TeacherPage | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    if (schools.length) return;
    const abort = new AbortController();
    setLoading(true); setError('');
    academicRequest<School[]>('teachers/context', { signal: abort.signal }).then(items => {
      if (abort.signal.aborted) return;
      setSchools(items);
      if (items.length === 1) setSchoolId(items[0].id);
      else setLoading(false);
    }).catch(err => {
      if (!abort.signal.aborted) { setError(err.message); setLoading(false); }
    });
    return () => abort.abort();
  }, [retry, schools.length]);

  useEffect(() => {
    if (!schoolId) return;
    const abort = new AbortController();
    const params = new URLSearchParams({ schoolId, search, page: String(page) });
    setLoading(true); setError('');
    academicRequest<TeacherPage>(`teachers/directory?${params}`, { signal: abort.signal })
      .then(data => { if (!abort.signal.aborted) setResult(data); })
      .catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [schoolId, search, page, retry]);

  return <section className="academic-surface space-y-4">
    <AssignmentReviewQueue refresh={retry} />
    <div className="academic-list-heading"><h2>Danh sách giáo viên</h2>
      {!loading && !error && result && <span className="text-sm text-slate-600">{result.total} giáo viên</span>}
    </div>
    {schools.length > 0 && <div className="flex flex-wrap items-end gap-3">
      <label className="grid gap-1">Trường
        <select className={field} value={schoolId} disabled={schools.length === 1} onChange={event => {
          setSchoolId(event.target.value); setPage(1); setSearch(''); setTypedSearch(''); setResult(null); setError('');
          if (!event.target.value) setLoading(false);
        }}>
          <option value="">Chọn trường</option>
          {schools.map(school => <option value={school.id} key={school.id}>{school.name}</option>)}
        </select>
      </label>
      {schoolId && <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
        event.preventDefault(); setSearch(typedSearch.trim()); setPage(1);
      }}>
        <label className="grid gap-1">Mã hoặc họ tên giáo viên
          <input className={field} maxLength={200} value={typedSearch} onChange={event => setTypedSearch(event.target.value)} />
        </label>
        <button type="submit" className="academic-secondary">Tìm</button>
      </form>}
    </div>}
    {loading && <p role="status">Đang tải danh sách giáo viên.</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>}
    {!loading && !error && result && (result.items.length === 0 ? <p>Không tìm thấy giáo viên phù hợp.</p> :
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm" aria-label="Danh sách giáo viên">
          <thead><tr><th scope="col">Mã giáo viên</th><th scope="col">Họ và tên</th></tr></thead>
          <tbody>{result.items.map(teacher => <tr key={teacher.id}>
            <th scope="row">{teacher.code}</th><td>{teacher.fullName}</td>
          </tr>)}</tbody>
        </table>
        {result.total > result.pageSize && <div className="flex flex-wrap items-center gap-3">
          <button className="academic-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
          <span>Trang {page}</span>
          <button className="academic-secondary" disabled={page * result.pageSize >= result.total} onClick={() => setPage(page + 1)}>Trang sau</button>
        </div>}
      </div>)}
  </section>;
}
