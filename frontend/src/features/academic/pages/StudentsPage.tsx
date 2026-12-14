import { FormEvent, useEffect, useRef, useState } from 'react';
import { academicRequest, School } from '../services/classApi';
import { StudentProfileLink } from './StudentProfileLink';
import { StudentImport } from './AcademicDataTools';

type StudentInput = {
  studentCode: string;
  fullName: string;
  dateOfBirth: string | null;
  admittedOn: string | null;
  revision?: number;
};
type Student = StudentInput & { id: string; status: string; userId: string | null };
type Page = { items: Student[]; total: number; pageSize: number };
type StatusContext = { currentClass: string | null; history: {
  previousStatus: string; status: string; effectiveOn: string; reason: string; actorName: string | null;
}[] };

const empty: StudentInput = { studentCode: '', fullName: '', dateOfBirth: null, admittedOn: null };
const inputClass = 'rounded-lg border border-slate-300 bg-white px-3 py-2';
const statusLabels: Record<string, string> = {
  enrolled: 'Đang học', transferred: 'Chuyển trường', graduated: 'Tốt nghiệp', withdrawn: 'Thôi học',
};

export function StudentsPage() {
  const [schools, setSchools] = useState<School[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [importOpen, setImportOpen] = useState(false);

  const [status, setStatus] = useState('');
  const [detail, setDetail] = useState<Student | null>(null);
  const [query, setQuery] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<Page | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loadingSchools, setLoadingSchools] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [error, setError] = useState('');
  const [saveError, setSaveError] = useState('');
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const [editor, setEditor] = useState<{ student?: Student; input: StudentInput } | null>(null);
  const editorSection = useRef<HTMLElement>(null);
  const editingStudentId = editor?.student?.id;

  useEffect(() => {
    if (editingStudentId) editorSection.current?.scrollIntoView({ block: 'nearest' });
  }, [editingStudentId]);

  useEffect(() => {
    const abort = new AbortController();
    setLoadingSchools(true);
    setError('');
    academicRequest<School[]>('students/context', { signal: abort.signal }).then(data => {
      if (abort.signal.aborted) return;
      setSchools(data);
      setSchoolId(current => data.some(school => school.id === current) ? current : data.length === 1 ? data[0].id : '');
    }).catch(err => {
      if (!abort.signal.aborted) setError(err.message);
    }).finally(() => {
      if (!abort.signal.aborted) setLoadingSchools(false);
    });
    return () => abort.abort();
  }, [refresh]);

  useEffect(() => {
    if (!schoolId || loadingSchools) return;
    const abort = new AbortController();
    setLoadingRows(true);
    const params = new URLSearchParams({ schoolId, search, page: String(page) });
    if (status) params.set('status', status);
    academicRequest<Page>(`students?${params}`, { signal: abort.signal }).then(data => {
      if (abort.signal.aborted) return;
      setResult(data);
    }).catch(err => {
      if (!abort.signal.aborted) setError(err.message);
    }).finally(() => {
      if (!abort.signal.aborted) setLoadingRows(false);
    });
    return () => abort.abort();
  }, [schoolId, search, status, page, loadingSchools]);

  function open(student?: Student) {
    setSaved('');
    setSaveError('');
    setEditor(student ? { student, input: {
      studentCode: student.studentCode, fullName: student.fullName,
      dateOfBirth: student.dateOfBirth, admittedOn: student.admittedOn, revision: student.revision,
    } } : { input: empty });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!editor || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const path = editor.student ? `students/${editor.student.id}` : 'students';
      await academicRequest<Student>(`${path}?schoolId=${schoolId}`, {
        method: editor.student ? 'PUT' : 'POST', body: JSON.stringify(editor.input),
      });
      setSaved(editor.student ? 'Đã cập nhật hồ sơ.' : 'Đã tạo hồ sơ.');
      setEditor(null);
      setPage(1);
      setQuery('');
      setSearch('');
      setRefresh(value => value + 1);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Không lưu được hồ sơ.');
    } finally {
      setSaving(false);
    }
  }

  async function showDetail(id: string) {
    setSaving(true);
    setSaveError('');
    try {
      setDetail(await academicRequest<Student>(`students/${id}?schoolId=${schoolId}`));
      setEditor(null);
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function refreshEditor(student: Student) {
    setEditor(current => current?.student?.id === student.id ? {
      student, input: { ...current.input, revision: student.revision },
    } : current);
    setRefresh(value => value + 1);
  }

  if (detail) return <section className="academic-surface space-y-3" aria-label="Chi tiết hồ sơ">
      <h2 className="font-semibold">{detail.fullName} · {detail.studentCode}</h2>
      <p>Ngày sinh {detail.dateOfBirth ?? 'chưa cập nhật'}</p>
      <p>Ngày nhập học {detail.admittedOn ?? 'chưa cập nhật'}</p>
      <p>{detail.userId ? 'Đã liên kết tài khoản học sinh.' : 'Chưa liên kết tài khoản học sinh.'}</p>
      <StudentStatus student={detail} schoolId={schoolId} />
      <button className="academic-secondary" onClick={() => setDetail(null)}>Quay lại danh sách</button>
    </section>;

  const loading = loadingSchools || loadingRows;
  return <section className="academic-surface space-y-4">
    <div className="academic-list-heading">
      <h2>Danh sách học sinh</h2>
      {schoolId && <div className="academic-list-actions">
        <button className="academic-secondary" type="button" aria-expanded={importOpen}
          onClick={() => { setEditor(null); setImportOpen(value => !value); }}>Nhập danh sách học sinh</button>
        <button className="academic-primary" type="button" disabled={saving}
          onClick={() => { setImportOpen(false); open(); }}>Thêm học sinh</button>
      </div>}
    </div>
    {schools.length > 0 && <label className="grid max-w-sm gap-1">Trường
      <select className={inputClass} value={schoolId} disabled={saving || schools.length === 1} onChange={event => {
        setSchoolId(event.target.value); setPage(1); setResult(null); setLoadingRows(false);
        setEditor(null); setDetail(null); setError(''); setSaved(''); setSaveError(''); setQuery(''); setSearch(''); setStatus('');
      }}>
        <option value="">Chọn trường</option>
        {schools.map(school => <option key={school.id} value={school.id}>{school.name}</option>)}
      </select>
    </label>}
    {schoolId && importOpen && <StudentImport key={schoolId} schoolId={schoolId} onImported={() => setRefresh(value => value + 1)} />}
    {schoolId && <div className="academic-filters">
      <form className="academic-search" onSubmit={event => {
        event.preventDefault(); setError(''); setSearch(query.trim()); setPage(1);
      }}>
        <label className="grid gap-1">Tìm theo mã hoặc họ tên
          <input className={inputClass} placeholder="Ví dụ: Nguyễn Minh An" value={query} maxLength={200} onChange={event => setQuery(event.target.value)} />
        </label>
        <button className="academic-secondary">Tìm</button>
      </form>
      <label className="grid gap-1">Trạng thái
        <select className={inputClass} value={status} onChange={event => { setStatus(event.target.value); setPage(1); setError(''); }}>
          <option value="">Tất cả</option>
          <option value="enrolled">Đang học</option>
          <option value="transferred">Chuyển trường</option>
          <option value="graduated">Tốt nghiệp</option>
          <option value="withdrawn">Thôi học</option>
        </select>
      </label>

    </div>}
    {loading && <p role="status">Đang tải dữ liệu.</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRefresh(value => value + 1)}>Thử lại</button></p>}
    {saved && <p role="status">{saved}</p>}
    {editor && <section ref={editorSection} className="academic-editor space-y-4" aria-labelledby="student-editor-title">
      <h2 id="student-editor-title" className="font-semibold">{editor.student ? 'Sửa hồ sơ' : 'Thêm học sinh'}</h2>
      <form className="space-y-3" onSubmit={save}>
        <fieldset className="grid gap-3 md:grid-cols-2" disabled={saving}>
          <label className="grid gap-1">Mã học sinh<input className={inputClass} required maxLength={50} value={editor.input.studentCode}
            onChange={event => setEditor({ ...editor, input: { ...editor.input, studentCode: event.target.value } })} /></label>
          <label className="grid gap-1">Họ tên<input className={inputClass} required maxLength={200} value={editor.input.fullName}
            onChange={event => setEditor({ ...editor, input: { ...editor.input, fullName: event.target.value } })} /></label>
          <label className="grid gap-1">Ngày sinh<input className={inputClass} type="date" value={editor.input.dateOfBirth ?? ''}
            onChange={event => setEditor({ ...editor, input: { ...editor.input, dateOfBirth: event.target.value || null } })} /></label>
          <label className="grid gap-1">Ngày nhập học<input className={inputClass} type="date" value={editor.input.admittedOn ?? ''}
            onChange={event => setEditor({ ...editor, input: { ...editor.input, admittedOn: event.target.value || null } })} /></label>
        </fieldset>
        {saveError && <p role="alert" className="text-red-800">{saveError}</p>}
        <div className="academic-list-actions">
          <button className="academic-primary" disabled={saving}>{saving ? 'Đang lưu' : 'Lưu hồ sơ'}</button>
          <button className="academic-secondary" type="button" disabled={saving} onClick={() => setEditor(null)}>Hủy</button>
        </div>
      </form>
      {editor.student && <div key={editor.student.id} className="space-y-4 border-t border-slate-200 pt-4">
        <StudentStatus student={editor.student} schoolId={schoolId} onSaved={refreshEditor} />
        <StudentProfileLink student={editor.student} schoolId={schoolId} onSaved={refreshEditor} />
      </div>}
    </section>}
    {schoolId && !loading && !error && result && <>
      {result.items.length === 0 ? <p className="academic-empty">Không tìm thấy học sinh.</p> : <div className="overflow-x-auto">
        <table className="academic-directory-table w-full text-left text-sm">
          <thead><tr>{['Mã học sinh', 'Họ tên', 'Ngày sinh', 'Ngày nhập học', 'Trạng thái', 'Thao tác'].map(label =>
            <th key={label} scope="col" className="p-2">{label}</th>)}</tr></thead>
          <tbody>{result.items.map(student => <tr key={student.id} className="border-t">
            <th scope="row" className="p-2">{student.studentCode}</th><td className="p-2">{student.fullName}</td>
            <td className="p-2">{student.dateOfBirth ?? '—'}</td><td className="p-2">{student.admittedOn ?? '—'}</td>
            <td className="p-2"><span className="academic-status" data-active={student.status === 'enrolled'}>
              {statusLabels[student.status] ?? student.status}
            </span></td>
            <td className="space-x-3 p-2">
              <button className="underline" disabled={saving} onClick={() => void showDetail(student.id)}>Chi tiết</button>
              <button className="underline" disabled={saving} onClick={() => open(student)}>Sửa</button>
            </td>
          </tr>)}</tbody>
        </table>
      </div>}
      <div className="academic-pagination">
        <button className="academic-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
        <span>Trang {page} · {result.total} học sinh</span>
        <button className="academic-secondary" disabled={page * result.pageSize >= result.total} onClick={() => setPage(page + 1)}>Trang sau</button>
      </div>
    </>}
    {saveError && !editor && <p role="alert" className="text-red-800">{saveError}</p>}

  </section>;
}

function StudentStatus({ student, schoolId, onSaved }: {
  student: Student; schoolId: string; onSaved?: (student: Student) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [context, setContext] = useState<StatusContext>();
  const [status, setStatus] = useState('');
  const [reason, setReason] = useState('');
  const [error, setError] = useState('');
  const [writeError, setWriteError] = useState('');
  const [busy, setBusy] = useState(false);
  const [retry, setRetry] = useState(0);
  const path = `students/${student.id}/status?schoolId=${schoolId}`;
  const canEdit = Boolean(onSaved) && student.status === 'enrolled';

  useEffect(() => {
    const abort = new AbortController();
    setContext(undefined);
    setError('');
    academicRequest<StatusContext>(path, { signal: abort.signal }).then(data => {
      if (!abort.signal.aborted) setContext(data);
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, [path, student.revision, retry]);

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!onSaved || busy || !status || !reason.trim()) return;
    setBusy(true);
    setWriteError('');
    try {
      const updated = await academicRequest<Student>(path, { method: 'POST',
        body: JSON.stringify({ status, reason: reason.trim(), revision: student.revision }) });
      dialog.current?.close();
      onSaved(updated);
    } catch (err) { setWriteError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <section className="space-y-2" aria-label="Trạng thái học sinh">
    <p>Trạng thái: <strong>{statusLabels[student.status] ?? student.status}</strong></p>
    {context && <p>Lớp hiện tại: {context.currentClass ?? 'Chưa ghi danh'}</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Tải lại</button></p>}
    {!context && !error && <p role="status">Đang tải trạng thái học sinh.</p>}
    {canEdit && <button type="button" className="academic-secondary" disabled={!context}
      onClick={() => { setStatus(''); setReason(''); setWriteError(''); dialog.current?.showModal(); }}>Cập nhật trạng thái</button>}
    {canEdit && <dialog ref={dialog} aria-labelledby="student-status-title"
      className="m-auto w-[min(28rem,calc(100%-2rem))] rounded-xl p-5 backdrop:bg-slate-900/50"
      onCancel={event => { if (busy) event.preventDefault(); }}>
      <form className="grid gap-3" onSubmit={save}>
        <h3 id="student-status-title" className="font-semibold">Cập nhật trạng thái · {student.fullName}</h3>
        <p>Lớp hiện tại: {context?.currentClass ?? 'Chưa ghi danh'}</p>
        <p className="text-sm">Thay đổi có hiệu lực hôm nay theo ngày của trường.</p>
        <label className="grid gap-1">Trạng thái mới
          <select className={inputClass} required value={status} disabled={busy} onChange={e => setStatus(e.target.value)}>
            <option value="">Chọn trạng thái</option>
            {['transferred', 'graduated', 'withdrawn'].map(value => <option key={value} value={value}>{statusLabels[value]}</option>)}
          </select>
        </label>
        <label className="grid gap-1">Lý do
          <textarea className={inputClass} required maxLength={1000} value={reason} disabled={busy} onChange={e => setReason(e.target.value)} />
        </label>
        {writeError && <p role="alert" className="text-red-800">{writeError}</p>}
        <div className="flex gap-2">
          <button className="academic-primary" disabled={busy || !status || !reason.trim()}>Xác nhận cập nhật</button>
          <button className="academic-secondary" type="button" disabled={busy} onClick={() => dialog.current?.close()}>Hủy</button>
        </div>
      </form>
    </dialog>}
    {context && <section className="space-y-2" aria-label="Lịch sử trạng thái">
      <h3 className="font-semibold">Lịch sử trạng thái</h3>
      {context.history.length === 0 ? <p>Chưa có thay đổi trạng thái được ghi nhận.</p> :
        <ul className="space-y-2">{context.history.map((item, index) => <li className="rounded border p-3" key={index}>
          <p>{item.effectiveOn} · {statusLabels[item.previousStatus]} → {statusLabels[item.status]}</p>
          <p>{item.reason} · {item.actorName ?? 'Không rõ người thao tác'}</p>
        </li>)}</ul>}
    </section>}
  </section>;
}
