import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, CalendarDays, CalendarRange, School as SchoolIcon, UsersRound } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { academicRequest, AcademicYear, School } from '../services/classApi';
import { AcademicStudentRequestsPanel } from './AcademicStudentRequestsPanel';
import { AcademicSupportTicketsPanel } from './AcademicSupportTicketsPanel';

type Semester = { id: string; name: string; academicYearId: string };
type ClassOption = { id: string; code: string; academicYearId: string };
type Progress = { attendance: { completed: number; expected: number }[]; grades: { entered: number; expected: number }[] };
type DashboardFilters = { years: AcademicYear[]; semesters: Semester[]; classes: ClassOption[] };
type Counts = { progressFrom: string; progressTo: string; students: number; classes: number; unmetAssignments: number; drafts: number; conflictedDrafts: number; needsSubstitute: number };
const field = 'rounded-lg border border-slate-300 bg-white px-3 py-2';

export function AcademicDashboardSummary() {
  const { hasPermission, setCurrentDashboard } = useAuth();
  const [schools, setSchools] = useState<School[]>([]);
  const [school, setSchool] = useState('');
  const [year, setYear] = useState<string | null>(null);
  const [semester, setSemester] = useState('');
  const [classId, setClassId] = useState('');
  const [filters, setFilters] = useState<DashboardFilters | null>(null);
  const [summary, setSummary] = useState<Counts | null>(null);
  const [progress, setProgress] = useState<Progress | null>(null);
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [retry, setRetry] = useState(0);
  const workflowScope = new URLSearchParams({ schoolId: school });
  if (year) workflowScope.set('academicYearId', year);
  if (semester) workflowScope.set('semesterId', semester);
  if (classId) workflowScope.set('classId', classId);
  const classYear = filters?.semesters.find(term => term.id === semester)?.academicYearId ?? year;

  useEffect(() => {
    const abort = new AbortController();
    setError(''); setPending(true);
    academicRequest<School[]>('context', { signal: abort.signal }).then(data => {
      if (abort.signal.aborted) return;
      setSchools(data);
      setSchool(current => data.some(item => item.id === current) ? current : data.length === 1 ? data[0].id : '');
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setPending(false); });
    return () => abort.abort();
  }, [retry]);

  useEffect(() => {
    if (!school) return;
    const abort = new AbortController();
    academicRequest<DashboardFilters>(`dashboard/filters?schoolId=${school}`, { signal: abort.signal })
      .then(data => {
        if (abort.signal.aborted) return;
        setFilters(data);
        setYear(current => current ?? data.years.find(item => item.status === 'active')?.id ?? '');
      })
      .catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, [school, retry]);

  useEffect(() => {
    if (!school || year == null) return;
    const abort = new AbortController();
    const query = new URLSearchParams({ schoolId: school });
    if (year) query.set('academicYearId', year);
    if (semester) query.set('semesterId', semester);
    if (classId) query.set('classId', classId);
    setPending(true); setSummary(null); setProgress(null);
    academicRequest<Counts>(`dashboard?${query}`, { signal: abort.signal })
      .then(async data => {
        if (abort.signal.aborted) return;
        setSummary(data);
        if (!data.progressFrom || !data.progressTo || data.progressFrom > data.progressTo) return;
        query.set('from', data.progressFrom);
        query.set('to', data.progressTo);
        const details = await academicRequest<Progress>(`reports/progress?${query}`, { signal: abort.signal });
        if (!abort.signal.aborted) setProgress(details);
      })
      .catch(err => { if (!abort.signal.aborted) setError(err.message); })
      .finally(() => { if (!abort.signal.aborted) setPending(false); });
    return () => abort.abort();
  }, [school, year, semester, classId, retry]);

  return <section className="space-y-4" aria-label="Tổng quan Giáo vụ">
    <div className="academic-surface flex flex-wrap items-end gap-3">
      {schools.length > 0 && <label className="grid gap-1">Trường
        <select className={field} value={school} disabled={schools.length === 1} onChange={event => {
          setSchool(event.target.value); setFilters(null); setYear(null); setSemester(''); setClassId(''); setSummary(null); setError('');
        }}><option value="">Chọn trường</option>
          {schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </label>}
      {filters && <>
        <label className="grid gap-1">Năm học<select className={field} value={year ?? ''}
          onChange={event => { setYear(event.target.value); setSemester(''); setClassId(''); setError(''); }}>
          <option value="">Tất cả năm</option>{filters.years.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label className="grid gap-1">Học kỳ<select className={field} value={semester}
          onChange={event => { setSemester(event.target.value); setClassId(''); setError(''); }}>
          <option value="">Tất cả học kỳ</option>
          {filters.semesters.filter(item => !year || item.academicYearId === year)
            .map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label className="grid gap-1">Lớp<select className={field} value={classId}
          onChange={event => { setClassId(event.target.value); setError(''); }}>
          <option value="">Tất cả lớp</option>
          {(filters.classes ?? []).filter(item => !classYear || item.academicYearId === classYear)
            .map(item => <option key={item.id} value={item.id}>{item.code}</option>)}
        </select></label>
      </>}
    </div>
    {pending && <p role="status">Đang tải số liệu Giáo vụ.</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>}
    {summary && <>
      <h2 className="text-base font-bold">Quy mô và lịch học</h2>
      <dl className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
      {([
        ['Học sinh đang học', summary.students, UsersRound, '/academic/students', 'students.manage', false],
        ['Lớp đang hoạt động', summary.classes, SchoolIcon, '/academic/classes', 'classes.manage', false],
        ['Lịch nháp', summary.drafts, CalendarDays, '/academic/timetables', 'timetables.draft', false],
      ] as const).map(([label, value, Icon, path, permission, attention]) => <div key={label} className="academic-metric" data-attention={attention && value > 0}>
        <div className="flex items-center justify-between gap-2">
          <span className="academic-metric-icon"><Icon size={18} aria-hidden="true" /></span>
          {hasPermission(permission) && <button type="button" className="academic-metric-link"
            aria-label={`Xem ${label.toLowerCase()}`} onClick={() => setCurrentDashboard(`${path}?${workflowScope}`)}>Xem chi tiết</button>}
        </div>
        <dt className="mt-3 text-sm font-medium text-slate-600">{label}</dt>
        <dd className="mt-1 text-3xl font-extrabold text-slate-900">{value}</dd>
      </div>)}
      </dl>
      <h2 className="text-base font-bold">Tiến độ điểm danh và nhập điểm</h2>
      <div className="academic-surface space-y-2">
        {summary.progressFrom <= summary.progressTo && <p>{summary.progressFrom} – {summary.progressTo}</p>}
        <dl>
          <dt>Ca đã chốt điểm danh</dt>
          <dd>{progress?.attendance.length
            ? `${progress.attendance.reduce((total, item) => total + item.completed, 0)} / ${progress.attendance.reduce((total, item) => total + item.expected, 0)}`
            : pending ? 'Đang tải' : error ? 'Chưa tải được số liệu' : 'Chưa có ca cần chốt'}</dd>
          <dt>Lượt điểm đã nhập</dt>
          <dd>{progress?.grades.length
            ? `${progress.grades.reduce((total, item) => total + item.entered, 0)} / ${progress.grades.reduce((total, item) => total + item.expected, 0)}`
            : pending ? 'Đang tải' : error ? 'Chưa tải được số liệu' : 'Chưa có dữ liệu nhập điểm'}</dd>
        </dl>
        {summary.progressFrom <= summary.progressTo && <button type="button" className="academic-metric-link" onClick={() => {
          workflowScope.set('from', summary.progressFrom);
          workflowScope.set('to', summary.progressTo);
          setCurrentDashboard(`/academic/reports?${workflowScope}`);
        }}>Xem báo cáo tiến độ</button>}
      </div>
      <h2 className="text-base font-bold">Việc cần xử lý</h2>
      <ul className="academic-surface divide-y">
        {([
          ['Môn còn thiếu tiết phân công', summary.unmetAssignments, BookOpen, '/academic/classes', 'classes.manage', 'missing-assignments'],
          ['Bản nháp có xung đột', summary.conflictedDrafts, AlertTriangle, '/academic/timetables', 'timetables.draft', 'conflicts'],
          ['Ca cần dạy thay trong 7 ngày', summary.needsSubstitute, CalendarRange, '/academic/adjustments', 'scheduling.manage', 'substitutions'],
        ] as const).map(([label, count, Icon, path, permission, issue]) => <li key={label} className="flex flex-wrap items-center gap-3 py-3">
          <span className="academic-metric-icon"><Icon size={17} aria-hidden="true" /></span>
          <span className="flex-1 text-sm font-semibold">{label}</span><strong>{count}</strong>
          {hasPermission(permission) && <button className="academic-metric-link" onClick={() => {
            const params = new URLSearchParams(workflowScope);
            if (issue) params.set('issue', issue);
            setCurrentDashboard(`${path}?${params}`);
          }}>Xem danh sách</button>}
        </li>)}
      </ul>
    </>}
    <AcademicStudentRequestsPanel />
    <AcademicSupportTicketsPanel />
  </section>;
}
