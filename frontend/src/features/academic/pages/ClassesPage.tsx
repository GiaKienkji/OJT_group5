import { FormEvent, useEffect, useState } from 'react';
import { Download, Plus } from 'lucide-react';
import { academicDownload, academicRead, academicRequest, AcademicYear, ClassInput, ClassPage, ClassRow, Grade, School } from '../services/classApi';

import { ClassRoster } from './ClassRoster';
import { GradeLevelManager } from './AcademicDataTools';
import { ClassAssignments } from './ClassAssignments';
import { useAuth } from '../../../context/AuthContext';

const emptyForm: ClassInput = { code: '', name: '', academicYearId: '', gradeLevelId: '', capacity: null };
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2';
const button = 'academic-primary';
type ClassSchool = School & { allowedGrades: number[] };
type AssignmentProposal = { id: string; subject: string; teacherName: string; weeklyPeriods: number; reason: string };

function AssignmentProposalInbox({ schoolId }: { schoolId: string }) {
  const [result, setResult] = useState<{ items: AssignmentProposal[] } | { error: string }>();
  useEffect(() => {
    const controller = new AbortController();
    academicRequest<AssignmentProposal[]>(`teaching-assignment-proposals?schoolId=${schoolId}`, { signal: controller.signal })
      .then(items => setResult({ items }))
      .catch(error => {
        if (!controller.signal.aborted) setResult({ error: error.message });
      });
    return () => controller.abort();
  }, [schoolId]);
  return <section aria-label="Đề xuất phân công chờ Giáo vụ" className="academic-surface space-y-2 p-4">
    <h2 className="font-semibold">Đề xuất phân công chờ Giáo vụ</h2>
    {!result ? <p role="status">Đang tải…</p> : 'error' in result ? <p role="alert">{result.error}</p> :
      result.items.length === 0 ? <p>Chưa có đề xuất chờ xử lý.</p> :
        <ul className="divide-y">{result.items.map(item => <li key={item.id} className="space-y-1 py-2">
          <h3 className="font-medium">{item.subject}</h3>
          <p>{item.teacherName} · {item.weeklyPeriods} tiết/tuần</p>
          <p className="whitespace-pre-wrap">{item.reason}</p>
        </li>)}</ul>}
  </section>;
}

export function ClassesPage() {
  const { hasPermission, setCurrentDashboard } = useAuth();
  const [scope] = useState(() => new URLSearchParams(window.location.search));
  const [missingAssignments, setMissingAssignments] = useState(() => scope.get('issue') === 'missing-assignments');
  const [classSemesterId, setClassSemesterId] = useState('');
  const filterSemester = scope.get('semesterId');
  const canAssign = hasPermission('teaching_assignments.manage') || hasPermission('homeroom.assign') || hasPermission('subjects.manage');
  const [schools, setSchools] = useState<ClassSchool[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [years, setYears] = useState<AcademicYear[]>([]);
  const [grades, setGrades] = useState<Grade[]>([]);
  const [yearId, setYearId] = useState<string | null>(null);
  const [searchText, setSearchText] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [result, setResult] = useState<ClassPage | null>(null);
  const [retry, setRetry] = useState(0);
  const [reload, setReload] = useState(0);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [selectedClass, setSelectedClass] = useState<ClassRow | null>(null);
  const [classTab, setClassTab] = useState<'students' | 'teaching' | 'homeroom'>('students');
  const [editing, setEditing] = useState<ClassRow | null>(null);
  const [form, setForm] = useState<ClassInput | null>(null);
  const [saveError, setSaveError] = useState('');
  const [exportError, setExportError] = useState('');
  const [saved, setSaved] = useState('');
  const [saving, setSaving] = useState(false);
  const allowedGrades = schools.find(school => school.id === schoolId)?.allowedGrades ?? [];
  const gradesForSchool = grades.filter(grade => allowedGrades.includes(grade.gradeNumber));

  useEffect(() => {
    const controller = new AbortController();
    setError('');
    setLoading(true);
    academicRead<ClassSchool[]>('classes/context', { signal: controller.signal }).then(data => {
      setSchools(data);
      const requested = new URLSearchParams(window.location.search).get('schoolId');
      setSchoolId(selected => data.some(school => school.id === selected) ? selected
        : data.find(school => school.id === requested)?.id ?? (data.length === 1 ? data[0].id : ''));
      setLoading(false);
    }).catch(err => {
      if (controller.signal.aborted) return;
      setError(err.message);
      setLoading(false);
    });
    return () => controller.abort();
  }, [retry]);

  useEffect(() => {
    if (!schoolId) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    academicRead<AcademicYear[]>(`academic-years?schoolId=${schoolId}`, options).then(async availableYears => {
      controller.signal.throwIfAborted();
      const availableGrades = await academicRead<Grade[]>(`grade-levels?schoolId=${schoolId}`, options);
      if (controller.signal.aborted) return;
      setYears(availableYears);
      setGrades(availableGrades);
      const requested = new URLSearchParams(window.location.search).get('academicYearId');
      setYearId(current => current ?? availableYears.find(year => year.id === requested)?.id
        ?? availableYears.find(year => year.status === 'active')?.id ?? '');
    }).catch(err => {
      if (!controller.signal.aborted) setError(err.message);
    });
    return () => controller.abort();
  }, [schoolId, retry]);

  useEffect(() => {
    if (!schoolId || yearId == null) return;
    const controller = new AbortController();
    const params = new URLSearchParams({ schoolId, page: String(page) });
    if (yearId) params.set('academicYearId', yearId);
    if (search) params.set('search', search);
    if (missingAssignments) {
      params.set('missingAssignments', 'true');
      if (filterSemester && yearId === scope.get('academicYearId') && schoolId === scope.get('schoolId'))
        params.set('semesterId', filterSemester);
    }
    setLoading(true);
    academicRead<ClassPage>(`classes?${params}`, { signal: controller.signal }).then(data => {
      setResult(data);
      setLoading(false);
    }).catch(err => {
      if (controller.signal.aborted) return;
      setError(err.message);
      setLoading(false);
    });
    return () => controller.abort();
  }, [schoolId, yearId, search, page, retry, reload, missingAssignments, filterSemester, scope]);

  function openForm(row: ClassRow | null) {
    setEditing(row);
    setSaveError('');
    setSaved('');
    setForm(row ? {
      code: row.code, name: row.name, academicYearId: row.academicYearId,
      gradeLevelId: row.gradeLevelId, capacity: row.capacity, revision: row.revision,
    } : { ...emptyForm, academicYearId: yearId || years.find(year => year.status === 'active')?.id || '' });
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!form || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const path = editing ? `classes/${editing.id}` : 'classes';
      await academicRequest<ClassRow>(`${path}?schoolId=${schoolId}`, {
        method: editing ? 'PUT' : 'POST',
        body: JSON.stringify(form),
      });
      setForm(null);
      setSelectedClass(null);
      setSaved(editing ? 'Đã cập nhật lớp.' : 'Đã tạo lớp.');
      setYearId(form.academicYearId);
      setSearchText('');
      setSearch('');
      setPage(1);
      setReload(value => value + 1);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : 'Không lưu được lớp.');
    } finally {
      setSaving(false);
    }
  }

  async function archive(row: ClassRow) {
    if (!window.confirm(`Lưu trữ lớp ${row.code}?`)) return;
    setSaving(true);
    setSaveError('');
    setSaved('');
    try {
      await academicRequest<ClassRow>(`classes/${row.id}/archive?schoolId=${schoolId}`, {
        method: 'POST', body: JSON.stringify({ revision: row.revision }),
      });
      setForm(null);
      setSelectedClass(null);
      setSaved('Đã lưu trữ lớp.');
      setReload(value => value + 1);
    } catch (err) {
      setSaveError((err as Error).message);
    } finally {
      setSaving(false);
    }
  }

  function exportClasses() {
    const params = new URLSearchParams({ schoolId });
    if (yearId) params.set('academicYearId', yearId);
    if (search) params.set('search', search);
    setExportError('');
    void academicDownload(`classes/export?${params}`, 'danh-sach-lop.csv').catch(err => setExportError(err.message));
  }

  function openClass(row: ClassRow, tab: typeof classTab) {
    setSelectedClass(row); setClassTab(tab);
    setClassSemesterId(row.academicYearId === scope.get('academicYearId') ? filterSemester ?? '' : '');
    window.scrollTo(0, 0);
  }

  function closeClass() {
    setSelectedClass(null); setReload(value => value + 1);
  }
  function openClassSchedule(path: string, row: ClassRow) {
    const params = new URLSearchParams({ schoolId, classId: row.id, academicYearId: row.academicYearId });
    if (classSemesterId) params.set('semesterId', classSemesterId);
    setCurrentDashboard(`${path}?${params}`);
  }
  if (selectedClass) return <section className="academic-surface space-y-4">
    <div className="academic-list-heading">
      <div><h2>Lớp {selectedClass.code}</h2><p className="text-sm text-slate-600">{selectedClass.academicYear}</p></div>
      <button type="button" className="academic-secondary" onClick={closeClass}>Quay lại danh sách</button>
    </div>
    <div className="flex flex-wrap gap-2">
      {hasPermission('timetables.draft') && <button type="button" className="academic-secondary"
        onClick={() => openClassSchedule('/academic/timetables', selectedClass)}>Xem thời khóa biểu của lớp</button>}
      {hasPermission('academic.manage') && <button type="button" className="academic-secondary"
        onClick={() => openClassSchedule('/academic/reports', selectedClass)}>Tiến độ điểm danh và nhập điểm</button>}
      {hasPermission('exams.manage') && <button type="button" className="academic-secondary"
        onClick={() => openClassSchedule('/academic/exams', selectedClass)}>Xem lịch kiểm tra của lớp</button>}
    </div>
    <div className="academic-view-switch" role="group" aria-label="Nội dung lớp">
      <button type="button" aria-pressed={classTab === 'students'} onClick={() => setClassTab('students')}>Học sinh</button>
      {(hasPermission('subjects.manage') || hasPermission('teaching_assignments.manage')) &&
        <button type="button" aria-pressed={classTab === 'teaching'} onClick={() => setClassTab('teaching')}>Chương trình và phân công</button>}
      {hasPermission('homeroom.assign') &&
        <button type="button" aria-pressed={classTab === 'homeroom'} onClick={() => setClassTab('homeroom')}>Chủ nhiệm</button>}
    </div>
    {classTab === 'students' ? <ClassRoster key={selectedClass.id} row={selectedClass} schoolId={schoolId} />
      : <ClassAssignments key={`${selectedClass.id}:${classTab}`} row={selectedClass} schoolId={schoolId} section={classTab} initialSemesterId={classSemesterId} onSemesterChange={setClassSemesterId} />}
  </section>;

  return <div className="space-y-4">
  <section className="academic-surface space-y-4">
    <div className="academic-list-heading">
      <div>
        <h2>{missingAssignments ? 'Lớp còn thiếu phân công' : 'Danh sách lớp'}</h2>
        {missingAssignments && <button type="button" className="underline" onClick={() => { setMissingAssignments(false); setPage(1); }}>Xem tất cả lớp</button>}
        {!loading && !error && result && <p className="mt-1 text-sm text-slate-600">Số lớp: {result.total}</p>}
      </div>
      {schoolId && <div className="academic-list-actions">
        <button type="button" className="academic-secondary" disabled={loading || yearId == null} onClick={exportClasses}>
          <Download size={16} aria-hidden="true" /> Xuất danh sách lớp CSV
        </button>
        <button type="button" className={button} disabled={!years.length || !gradesForSchool.length || saving} onClick={() => openForm(null)}>
          <Plus size={16} aria-hidden="true" /> Tạo lớp
        </button>
      </div>}
    </div>
    <div className="academic-filters">
      {schools.length > 0 && <label className="grid gap-1">Trường
        <select className={field} disabled={saving || schools.length === 1} value={schoolId} onChange={event => {
          setSchoolId(event.target.value);
          setLoading(false);
          setYearId(null); setPage(1); setYears([]); setGrades([]); setResult(null);
          setSearchText(''); setSearch('');
          setSelectedClass(null); setForm(null); setSaved(''); setError(''); setSaveError(''); setExportError('');
        }}>
          <option value="">Chọn trường</option>
          {schools.map(school => <option key={school.id} value={school.id}>{school.name}</option>)}
        </select>
      </label>}
      {schoolId && <label className="grid gap-1">Năm học
        <select className={field} value={yearId ?? ''} onChange={event => { setYearId(event.target.value); setPage(1); }}>
          <option value="">Tất cả năm học</option>
          {years.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}
        </select>
      </label>}
      {schoolId && <form className="academic-search" onSubmit={event => {
        event.preventDefault();
        setSearch(searchText.trim());
        setPage(1);
      }}>
        <label className="grid gap-1">Tìm theo mã hoặc tên lớp
          <input className={field} placeholder="Ví dụ: 10A1" maxLength={200} value={searchText} onChange={event => setSearchText(event.target.value)} />
        </label>
        <button className="academic-secondary" type="submit">Tìm</button>
      </form>}
    </div>
    {exportError && <p role="alert">{exportError}</p>}
    {error && <div role="alert" className="rounded-lg bg-red-50 p-3 text-red-800">
      {error} <button className="ml-2 font-semibold underline" onClick={() => setRetry(value => value + 1)}>Thử lại</button>
    </div>}
    {loading && <p role="status">Đang tải dữ liệu…</p>}
    {saved && <p role="status" className="text-emerald-800">{saved}</p>}
    {!loading && !error && schoolId && (!years.length || !gradesForSchool.length) &&
      <p className="text-amber-800">Trường chưa có {(!years.length && !gradesForSchool.length) ? 'năm học và khối' : !years.length ? 'năm học' : 'khối'}. Cần bổ sung danh mục trước khi tạo lớp.</p>}
    {form && <form onSubmit={save} className="academic-editor space-y-3">
      <h2 className="font-semibold">{editing ? 'Sửa lớp' : 'Tạo lớp'}</h2>
      <fieldset disabled={saving} className="grid gap-3 md:grid-cols-2">
        <label className="grid gap-1">Mã lớp<input className={field} required maxLength={50} value={form.code} onChange={e => setForm({ ...form, code: e.target.value })} /></label>
        <label className="grid gap-1">Tên lớp<input className={field} required maxLength={200} value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} /></label>
        <label className="grid gap-1">Năm học<select className={field} required value={form.academicYearId} onChange={e => setForm({ ...form, academicYearId: e.target.value })}>
          <option value="">Chọn năm học</option>
          {years.map(year => <option key={year.id} value={year.id}>{year.name}</option>)}
        </select></label>
        <label className="grid gap-1">Khối lớp<select className={field} required value={form.gradeLevelId} onChange={e => setForm({ ...form, gradeLevelId: e.target.value })}>
          <option value="">Chọn khối</option>
          {gradesForSchool.map(grade => <option key={grade.id} value={grade.id}>Khối {grade.gradeNumber}</option>)}
        </select></label>
        <label className="grid gap-1">Sức chứa<input className={field} type="number" min={1} max={2147483647} value={form.capacity ?? ''} onChange={e => setForm({ ...form, capacity: e.target.value ? e.target.valueAsNumber : null })} /></label>
      </fieldset>
      {saveError && <p role="alert" className="text-red-800">{saveError}</p>}
      <div className="academic-list-actions">
        <button className={button} disabled={saving} type="submit">{saving ? 'Đang lưu…' : 'Lưu lớp'}</button>
        <button className="academic-secondary" disabled={saving} type="button" onClick={() => setForm(null)}>Hủy</button>
      </div>
    </form>}
    {schoolId && hasPermission('teaching_assignments.manage') && <AssignmentProposalInbox key={schoolId} schoolId={schoolId} />}
    {schoolId && !loading && !error && result && (result.items.length === 0 ? <p className="academic-empty">Chưa có lớp học.</p> : <>
      <div className="overflow-x-auto">
        <table className="academic-directory-table w-full text-left text-sm">
          <thead className="bg-slate-50"><tr>{['Mã lớp', 'Tên lớp', 'Năm học', 'Khối', 'Sức chứa', 'Trạng thái', 'Thao tác'].map(label =>
            <th key={label} scope="col" className="p-3">{label}</th>)}</tr></thead>
          <tbody>{result.items.map(row => <tr key={row.id} className="border-b border-slate-100">
            <th scope="row" className="p-3">{row.code}</th><td className="p-3">{row.name}</td>
            <td className="p-3">{row.academicYear}</td><td className="p-3">{row.gradeNumber}</td>
            <td className="p-3">{row.capacity ?? '—'}</td>
            <td className="p-3"><span className="academic-status" data-active={row.status === 'active'}>
              {row.status === 'active' ? 'Đang hoạt động' : row.status === 'archived' ? 'Đã lưu trữ' : row.status}
            </span></td>
            <td className="space-x-3 p-3">
              <button className="underline" disabled={saving} onClick={() => openClass(row, 'students')}>Ghi danh</button>
              {canAssign && <button className="underline" disabled={saving} onClick={() => openClass(row,
                hasPermission('subjects.manage') || hasPermission('teaching_assignments.manage') ? 'teaching' : 'homeroom')}>Phân công</button>}
              {row.status === 'active' && <>
                <button className="underline" disabled={saving} onClick={() => openForm(row)} aria-label={`Sửa lớp ${row.code}`}>Sửa</button>
                <button className="underline" disabled={saving} onClick={() => void archive(row)}>Lưu trữ</button>
              </>}
            </td>
          </tr>)}</tbody>
        </table>
      </div>
      <div className="academic-pagination">
        <button className="academic-secondary" disabled={page <= 1} onClick={() => setPage(page - 1)}>Trang trước</button>
        <span>Trang {page}</span>
        <button className="academic-secondary" disabled={page * result.pageSize >= result.total} onClick={() => setPage(page + 1)}>Trang sau</button>
      </div>
    </>)}
    {saveError && !form && <p role="alert" className="text-red-800">{saveError}</p>}
  </section>
  {schoolId && <GradeLevelManager key={schoolId} schoolId={schoolId} grades={gradesForSchool} allowedGrades={allowedGrades}
    refresh={() => setRetry(value => value + 1)} />}
  </div>;
}
