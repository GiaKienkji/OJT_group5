import { useEffect, useState } from 'react';
import { AlertTriangle, BookOpen, CalendarDays, CalendarRange, ChartNoAxesColumnIncreasing, ChevronRight,
  Clock3, ListChecks, School as SchoolIcon, UsersRound, Zap } from 'lucide-react';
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
const number = new Intl.NumberFormat('vi-VN');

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
  const hasProgressRange = summary && summary.progressFrom && summary.progressTo && summary.progressFrom <= summary.progressTo;

  function openDashboardPage(path: string, extra?: Record<string, string>) {
    const params = new URLSearchParams(school ? workflowScope : undefined);
    for (const [key, value] of Object.entries(extra ?? {})) params.set(key, value);
    setCurrentDashboard(params.size ? `${path}?${params}` : path);
  }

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

  return <section className="academic-dashboard" aria-label="Tổng quan Giáo vụ">
    <div className="academic-dashboard-panel academic-quick-actions">
      <h2><Zap size={16} aria-hidden="true" />Thao tác nhanh</h2>
      {([
        ['Học sinh', UsersRound, '/academic/students', 'students.manage', 'blue'],
        ['Lớp học', SchoolIcon, '/academic/classes', 'classes.manage', 'green'],
        ['Thời khóa biểu', CalendarDays, '/academic/timetables', 'timetables.draft', 'violet'],
        ['Dạy thay và đổi tiết', CalendarRange, '/academic/adjustments', 'scheduling.manage', 'amber'],
        ['Lịch kiểm tra', BookOpen, '/academic/exams', 'exams.manage', 'purple'],
        ['Báo cáo Giáo vụ', ChartNoAxesColumnIncreasing, '/academic/reports', 'academic.manage', 'blue'],
      ] as const).filter(([, , , permission]) => hasPermission(permission)).map(([label, Icon, path, , tone]) =>
        <button key={path} type="button" className="academic-quick-action" data-tone={tone}
          aria-label={`Mở nhanh ${label}`} onClick={() => openDashboardPage(path)}>
          <Icon size={15} aria-hidden="true" />{label}
        </button>)}
    </div>
    {(schools.length > 0 || filters) && <div className="academic-dashboard-panel academic-filters">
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
    </div>}
    {pending && <p role="status">Đang tải số liệu Giáo vụ.</p>}
    {error && <p role="alert">{error} <button className="underline" onClick={() => setRetry(value => value + 1)}>Thử lại</button></p>}
    {summary && <>
      <dl className="academic-dashboard-metrics" aria-label="Quy mô và lịch học">
      {([
        ['Học sinh đang học', summary.students, UsersRound, '/academic/students', 'students.manage', 'blue'],
        ['Lớp đang hoạt động', summary.classes, SchoolIcon, '/academic/classes', 'classes.manage', 'green'],
        ['Lịch nháp', summary.drafts, CalendarDays, '/academic/timetables', 'timetables.draft', 'amber'],
        ['Ca cần dạy thay', summary.needsSubstitute, CalendarRange, '/academic/adjustments', 'scheduling.manage', 'purple'],
      ] as const).map(([label, value, Icon, path, permission, tone]) => <div key={label} className="academic-metric">
          <span className="academic-metric-icon" data-tone={tone}><Icon size={20} aria-hidden="true" /></span>
          <div>
            <dt>{label}</dt><dd>{number.format(value)}</dd>
          </div>
          {hasPermission(permission) && <button type="button" className="academic-metric-link"
            aria-label={`Xem ${label.toLowerCase()}`} onClick={() => openDashboardPage(path, path === '/academic/adjustments' ? { issue: 'substitutions' } : undefined)}>
            <ChevronRight size={17} aria-hidden="true" />
          </button>}
      </div>)}
      </dl>
      <section className="academic-dashboard-panel academic-work-list">
        <h2><Clock3 size={17} aria-hidden="true" />Việc cần xử lý</h2>
        <ul>
        {([
          ['Môn còn thiếu tiết phân công', summary.unmetAssignments, BookOpen, '/academic/classes', 'classes.manage', 'missing-assignments', 'amber'],
          ['Bản nháp có xung đột', summary.conflictedDrafts, AlertTriangle, '/academic/timetables', 'timetables.draft', 'conflicts', 'blue'],
          ['Ca cần dạy thay trong 7 ngày', summary.needsSubstitute, CalendarRange, '/academic/adjustments', 'scheduling.manage', 'substitutions', 'purple'],
        ] as const).map(([label, count, Icon, path, permission, issue, tone]) => <li key={label} data-tone={tone}>
          <Icon size={16} aria-hidden="true" />
          <span>{label}</span><strong>{number.format(count)}</strong>
          {hasPermission(permission) && <button type="button" onClick={() => openDashboardPage(path, { issue })}>
            Xem danh sách<ChevronRight size={13} aria-hidden="true" />
          </button>}
        </li>)}
        </ul>
      </section>
      <section className="academic-dashboard-panel academic-progress-panel">
        <div className="academic-list-heading">
          <h2><ListChecks size={17} aria-hidden="true" />Tiến độ điểm danh và nhập điểm</h2>
          {hasProgressRange && <button type="button" className="academic-metric-link" onClick={() =>
            openDashboardPage('/academic/reports', { from: summary.progressFrom, to: summary.progressTo })}>Xem báo cáo tiến độ</button>}
        </div>
        {hasProgressRange && <p>{summary.progressFrom} – {summary.progressTo}</p>}
        <dl>
          <DashboardProgress label="Ca đã chốt điểm danh" value={progress?.attendance.reduce((total, item) => total + item.completed, 0) ?? 0}
            expected={progress?.attendance.reduce((total, item) => total + item.expected, 0) ?? 0}
            empty={pending ? 'Đang tải' : error ? 'Chưa tải được số liệu' : 'Chưa có ca cần chốt'} tone="blue" />
          <DashboardProgress label="Lượt điểm đã nhập" value={progress?.grades.reduce((total, item) => total + item.entered, 0) ?? 0}
            expected={progress?.grades.reduce((total, item) => total + item.expected, 0) ?? 0}
            empty={pending ? 'Đang tải' : error ? 'Chưa tải được số liệu' : 'Chưa có dữ liệu nhập điểm'} tone="green" />
        </dl>
      </section>
    </>}
    <AcademicStudentRequestsPanel />
    <AcademicSupportTicketsPanel />
  </section>;
}

function DashboardProgress({ label, value, expected, empty, tone }: {
  label: string; value: number; expected: number; empty: string; tone: string;
}) {
  return <div data-tone={tone}>
    <dt>{label}</dt>
    <dd>{expected > 0 ? `${number.format(value)} / ${number.format(expected)}` : empty}
      {expected > 0 && <progress aria-label={label} value={value} max={expected} />}
    </dd>
  </div>;
}
