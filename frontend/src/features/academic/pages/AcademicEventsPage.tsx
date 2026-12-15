import { FormEvent, useEffect, useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { academicRead, academicRequest, initialAcademicSemester, School } from '../services/classApi';
import { ScheduleAdjustments } from './ScheduleAdjustments';
import { schoolTime } from './PublishedSchedulePage';

type SchoolDay = School & { today: string };
type Substitute = { id: string; slotId: string; teacherName: string; classCode: string; subjectName: string; status: string; revision: number };
type Option = { id: string; code: string; name: string };
type Semester = { id: string; academicYearId: string; name: string; startDate: string; isCurrent: boolean };
type Resources = { classes: Option[]; subjects: Option[]; rooms: Option[]; teachers: Option[]; timezone: string };
type Exam = { id: string; classId: string; classCode: string; subjectId: string; subjectName: string; startsAt: string;
  endsAt: string; roomId: string | null; roomCode: string | null; status: string; revision: number; invigilatorIds: string[] };
type ExamEdit = { id?: string; classId: string; subjectId: string; roomId: string; startsAt: string; endsAt: string; revision?: number; invigilatorIds: string[] };
const emptyExam: ExamEdit = { classId: '', subjectId: '', roomId: '', startsAt: '', endsAt: '', invigilatorIds: [] };
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2 disabled:opacity-50';
const labels: Record<string, string> = {
  accepted: 'Đã xác nhận', confirmed: 'Đã xác nhận', completed: 'Đã hoàn tất', proposed: 'Đề xuất',
  draft: 'Nháp', published: 'Đã công bố', cancelled: 'Đã hủy',
};

function deviceTime(value: string) {
  const instant = new Date(value);
  return new Date(instant.getTime() - instant.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}

function Substitutions({ school, date, changes, onCancelled }: {
  school: SchoolDay; date: string; changes: number; onCancelled: () => void;
}) {
  const [rows, setRows] = useState<Substitute[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const scope = `schoolId=${school.id}`;


  useEffect(() => {
    if (!date) return;
    const abort = new AbortController();
    const params = `schoolId=${school.id}&onDate=${date}`;
    setLoading(true);
    setError('');
    academicRead<Substitute[]>(`substitutions?${params}`, { signal: abort.signal }).then(list => {
      if (!abort.signal.aborted) setRows(list);
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [school.id, date, refresh, changes]);

  async function cancel(item: Substitute) {
    setBusy(true); setError(''); setNotice('');
    try {
      await academicRequest<Substitute>(`substitutions/${item.id}/cancel?${scope}`, {
        method: 'POST', body: JSON.stringify({ revision: item.revision }),
      });
      setNotice('Đã hủy ca dạy thay.');
      onCancelled();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="space-y-3 rounded-xl border p-4" aria-label="Dạy thay">
    <h2 className="academic-section-title text-lg font-semibold">Ca dạy thay đã ghi nhận</h2>
    {loading && <p role="status">Đang tải ca theo ngày.</p>}
    {error && <p role="alert" className="text-red-800">{error} <button className="underline" onClick={() => setRefresh(value => value + 1)}>Tải lại</button></p>}
    {notice && <p role="status">{notice}</p>}
    {!loading && date && rows.length === 0 && <p>Chưa bố trí dạy thay ngày này.</p>}
    <ul className="space-y-2">
      {rows.map(item => <li key={item.id} className="flex flex-wrap gap-3">
        <span>{item.classCode} · {item.subjectName} · {item.teacherName} · {labels[item.status]}</span>
        {item.status === 'confirmed' && <button className="underline" disabled={busy} onClick={() => {
          if (window.confirm('Hủy ca dạy thay và trả lại cho giáo viên gốc?')) void cancel(item);
        }}>Hủy dạy thay</button>}
      </li>)}
    </ul>
  </section>;
}

function Exams({ school }: { school: SchoolDay }) {
  const [classFilter, setClassFilter] = useState(() => new URLSearchParams(window.location.search).get('classId') ?? '');
  const [statusFilter, setStatusFilter] = useState('');
  const [semesters, setSemesters] = useState<Semester[]>([]);
  const [semesterId, setSemesterId] = useState('');
  const [resources, setResources] = useState<Resources | null>(null);
  const [items, setItems] = useState<Exam[]>([]);
  const [edit, setEdit] = useState<ExamEdit | null>(null);
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const visibleExams = items.filter(item => (!classFilter || item.classId === classFilter) && (!statusFilter || item.status === statusFilter));
  const scope = `schoolId=${school.id}`;

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true);
    academicRequest<Semester[]>(`exams/semesters?schoolId=${school.id}`, { signal: abort.signal })
      .then(data => {
        if (abort.signal.aborted) return;
        setSemesters(data);
        setSemesterId(initialAcademicSemester(data, new URLSearchParams(window.location.search)));
      }).catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [school.id]);

  useEffect(() => {
    if (!semesterId) return;
    const abort = new AbortController();
    const query = `schoolId=${school.id}&semesterId=${semesterId}`;
    setLoading(true); setError('');
    Promise.all([
      academicRequest<Resources>(`exams/options?${query}`, { signal: abort.signal }),
      academicRequest<Exam[]>(`exams?${query}`, { signal: abort.signal }),
    ]).then(([options, exams]) => {
      if (!abort.signal.aborted) {
        setResources(options); setItems(exams);
        setClassFilter(current => options.classes.some(item => item.id === current) || exams.some(item => item.classId === current) ? current : '');
      }
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [school.id, semesterId, refresh]);

  async function write(path: string, method: 'POST' | 'PUT', body: object, message: string) {
    setBusy(true); setError(''); setNotice('');
    try {
      await academicRequest<Exam>(`${path}?${scope}`, { method, body: JSON.stringify(body) });
      setNotice(message); setEdit(null); setRefresh(value => value + 1);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!edit) return;
    const { id, ...input } = edit;
    void write(id ? `exams/${id}` : 'exams', id ? 'PUT' : 'POST', {
      ...input, semesterId, roomId: input.roomId || null,
      startsAt: new Date(input.startsAt).toISOString(), endsAt: new Date(input.endsAt).toISOString(),
    }, 'Đã lưu lịch kiểm tra.');
  }

  return <section className="space-y-3" aria-label="Lịch kiểm tra">
    <h2 className="academic-section-title text-lg font-semibold">Danh sách ca kiểm tra</h2>
    <div className="academic-filters flex flex-wrap items-end gap-3">
      <label className="grid gap-1">Học kỳ kiểm tra<select className={field} value={semesterId} disabled={busy} onChange={event => {
        const year = semesters.find(item => item.id === semesterId)?.academicYearId;
        if (event.target.value === semesterId) return;
        const next = semesters.find(item => item.id === event.target.value);
        if (next?.academicYearId !== year) setClassFilter('');
        setSemesterId(event.target.value); setResources(null); setItems([]); setEdit(null); setNotice(''); setStatusFilter('');
      }}><option value="">{semesters.length ? 'Chọn học kỳ' : 'Chưa có học kỳ'}</option>
        {semesters.map(item => <option key={item.id} value={item.id}>{item.name} · {item.startDate}</option>)}
      </select></label>
      {resources && <button className={`${field} academic-primary`} disabled={busy || !resources.classes.length || !resources.subjects.length}
        onClick={() => setEdit({ ...emptyExam, classId: resources.classes.some(item => item.id === classFilter) ? classFilter : '' })}>Thêm ca kiểm tra</button>}
    </div>
    {loading && <p role="status">Đang tải lịch kiểm tra.</p>}
    {error && <p role="alert" className="text-red-800">{error} <button className="underline" onClick={() => setRefresh(value => value + 1)}>Tải lại</button></p>}
    {notice && <p role="status">{notice}</p>}
    {semesterId && <div className="academic-filters flex flex-wrap gap-3">
      <label className="grid gap-1">Lọc theo lớp<select className={field} value={classFilter} onChange={event => setClassFilter(event.target.value)}>
        <option value="">Tất cả lớp</option>{[...new Map([
          ...items.map(item => [item.classId, item.classCode] as const),
          ...(resources?.classes ?? []).map(item => [item.id, item.code] as const),
        ]).entries()]
          .map(([id, code]) => <option key={id} value={id}>{code}</option>)}
      </select></label>
      <label className="grid gap-1">Trạng thái<select className={field} value={statusFilter} onChange={event => setStatusFilter(event.target.value)}>
        <option value="">Tất cả</option><option value="draft">Nháp</option><option value="published">Đã công bố</option><option value="cancelled">Đã hủy</option>
      </select></label>
    </div>}
    {edit && resources && <form className="academic-editor space-y-3 rounded-lg bg-slate-50 p-3" onSubmit={save}>
      <fieldset className="academic-filters flex flex-wrap items-end gap-2" disabled={busy}>
        <label className="grid gap-1">Lớp kiểm tra<select className={field} required value={edit.classId}
          onChange={event => setEdit({ ...edit, classId: event.target.value })}>
          <option value="">Chọn lớp</option>
          {resources.classes.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
        </select></label>
        <label className="grid gap-1">Môn kiểm tra<select className={field} required value={edit.subjectId}
          onChange={event => setEdit({ ...edit, subjectId: event.target.value })}>
          <option value="">Chọn môn</option>
          {resources.subjects.map(item => <option key={item.id} value={item.id}>{item.code} · {item.name}</option>)}
        </select></label>
        <label className="grid gap-1">Phòng kiểm tra<select className={field} value={edit.roomId}
          onChange={event => setEdit({ ...edit, roomId: event.target.value })}>
          <option value="">Chưa chọn phòng</option>
          {resources.rooms.map(item => <option key={item.id} value={item.id}>{item.code}</option>)}
        </select></label>
        <label className="grid gap-1">Bắt đầu theo giờ thiết bị<input type="datetime-local" required className={field}
          value={edit.startsAt} onChange={event => setEdit({ ...edit, startsAt: event.target.value })} /></label>
        <label className="grid gap-1">Kết thúc theo giờ thiết bị<input type="datetime-local" required className={field}
          value={edit.endsAt} onChange={event => setEdit({ ...edit, endsAt: event.target.value })} /></label>
      </fieldset>
      {resources.teachers.length > 0 && <fieldset className="space-y-2">
        <legend className="font-semibold">Giám thị</legend>
        <div className="grid max-h-44 gap-2 overflow-auto sm:grid-cols-2">
          {resources.teachers.map(teacher => <label key={teacher.id} className="flex items-center gap-2">
            <input type="checkbox" checked={edit.invigilatorIds.includes(teacher.id)} onChange={event =>
              setEdit({ ...edit, invigilatorIds: event.target.checked ? [...edit.invigilatorIds, teacher.id]
                : edit.invigilatorIds.filter(id => id !== teacher.id) })} />
            {teacher.code} · {teacher.name}
          </label>)}
        </div>
      </fieldset>}
      {edit.startsAt && edit.endsAt && <p>Giờ trường ({resources.timezone}){' '}
        {schoolTime(edit.startsAt, resources.timezone)}–{schoolTime(edit.endsAt, resources.timezone)}</p>}
      <button className={`${field} academic-primary`} disabled={busy}>Lưu lịch kiểm tra</button>
      <button type="button" className="academic-control ml-3 underline" disabled={busy} onClick={() => setEdit(null)}>Hủy</button>
    </form>}
    {!loading && semesterId && visibleExams.length === 0 && <p className="academic-empty">Không có ca kiểm tra phù hợp.</p>}
    {resources && visibleExams.length > 0 && <div className="overflow-x-auto"><table aria-label="Ca kiểm tra" className="w-full text-left text-sm">
      <thead><tr>{['Lớp', 'Môn', 'Ngày', 'Giờ', 'Phòng', 'Trạng thái', 'Thao tác'].map(label =>
        <th key={label} scope="col">{label}</th>)}</tr></thead>
      <tbody>{visibleExams.map(item => <tr key={item.id}>
        <th scope="row">{item.classCode}</th><td>{item.subjectName}</td>
        <td>{new Date(item.startsAt).toLocaleDateString('vi-VN', { timeZone: resources.timezone })}</td>
        <td className="whitespace-nowrap">{schoolTime(item.startsAt, resources.timezone)}–{schoolTime(item.endsAt, resources.timezone)}</td>
        <td>{item.roomCode ?? '—'}</td>
        <td><span className="academic-status" data-active={item.status === 'published'}>{labels[item.status] ?? item.status}</span></td>
        <td className="space-x-3">
        {item.status === 'draft' && <>
          <button className="underline" disabled={busy} onClick={() => setEdit({ ...item, roomId: item.roomId ?? '',
            startsAt: deviceTime(item.startsAt), endsAt: deviceTime(item.endsAt) })}>Sửa</button>
          <button className="underline" disabled={busy} onClick={() => void write(`exams/${item.id}/publish`, 'POST',
            { revision: item.revision }, 'Đã công bố ca kiểm tra.')}>Công bố</button>
        </>}
        {item.status !== 'cancelled' && <button className="underline" disabled={busy} onClick={() => {
          if (window.confirm('Hủy ca kiểm tra?')) void write(`exams/${item.id}/cancel`, 'POST',
            { revision: item.revision }, 'Đã hủy ca kiểm tra.');
        }}>Hủy ca</button>}
        </td>
      </tr>)}</tbody>
    </table></div>}
  </section>;
}

export function AcademicEventsPage({ mode = 'adjustments' }: { mode?: 'adjustments' | 'exams' } = {}) {
  const { hasPermission } = useAuth();
  const loadContext = mode === 'adjustments' && hasPermission('scheduling.manage') ? academicRead : academicRequest;
  const [schools, setSchools] = useState<SchoolDay[]>([]);
  const [school, setSchool] = useState<SchoolDay | null>(null);
  const [error, setError] = useState('');
  const [refresh, setRefresh] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const abort = new AbortController();
    setLoading(true); setError('');
    loadContext<SchoolDay[]>('events/context', { signal: abort.signal }).then(items => {
      if (abort.signal.aborted) return;
      setSchools(items);
      const requested = new URLSearchParams(window.location.search).get('schoolId');
      setSchool(current => items.find(item => item.id === current?.id) ?? items.find(item => item.id === requested)
        ?? (items.length === 1 ? items[0] : null));
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setLoading(false); });
    return () => abort.abort();
  }, [loadContext, refresh]);

  return <section className="space-y-5 rounded-xl bg-white p-5">
    {loading && <p role="status">Đang tải trường.</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRefresh(value => value + 1)}>Thử lại</button></p>}
    {schools.length > 0 && <label className="grid max-w-sm gap-1">Trường
      <select className={field} value={school?.id ?? ''} disabled={schools.length === 1}
        onChange={event => setSchool(schools.find(item => item.id === event.target.value) ?? null)}>
        <option value="">Chọn trường</option>
        {schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>}
    {mode === 'adjustments' && school && (hasPermission('scheduling.manage') || hasPermission('scheduling.approve')) &&
      <ScheduleAdjustments key={school.id} schoolId={school.id} today={school.today}
        manage={hasPermission('scheduling.manage')} approve={hasPermission('scheduling.approve')}
        applied={(date, changes, onCancelled) => hasPermission('scheduling.manage') && date
          ? <Substitutions key={date} school={school} date={date} changes={changes} onCancelled={onCancelled} /> : null} />}
    {mode === 'exams' && school && hasPermission('exams.manage') && <Exams key={school.id} school={school} />}
  </section>;
}
