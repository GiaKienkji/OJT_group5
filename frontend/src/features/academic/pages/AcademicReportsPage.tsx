import { useEffect, useState } from 'react';
import { academicDownload, academicRequest, School } from '../services/classApi';
import { schoolTime } from './PublishedSchedulePage';

type SchoolDay = School & { today: string };
type Option = { kind: string; id: string; label: string; academicYearId: string | null; academicYear: string | null };
type PendingAttendance = { id: string; onDate: string; startsAt: string; timezone: string; teacherName: string; roomCode: string };
type Progress = { attendance: { classId: string; classCode: string; subjectId: string; subjectName: string;
    academicYearName: string; expected: number; completed: number; pending: PendingAttendance[] }[];
  grades: { id: string; classCode: string; academicYear: string; subject: string; title: string;
    assessedOn: string | null; entered: number; expected: number }[] };
type Schedule = { total: number; moved: number; substituted: number; rows: { onDate: string; classCode: string;
  subjectName: string; teacherName: string; roomCode: string; startsAt: string; timezone: string }[] };
const field = 'rounded border border-slate-300 px-3 py-2';

export function AcademicReportsPage() {
  const [reportView, setReportView] = useState<'attendance' | 'grades' | 'schedule'>('attendance');
  const [initialScope, setInitialScope] = useState(() => new URLSearchParams(window.location.search));
  const [schools, setSchools] = useState<SchoolDay[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [options, setOptions] = useState<Option[]>([]);
  const [semesterId, setSemesterId] = useState('');
  const [classId, setClassId] = useState('');
  const [today, setToday] = useState('');
  const [report, setReport] = useState<{ progress: Progress; schedule: Schedule; query: string }>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  function chooseSchool(school?: SchoolDay) {
    setSchoolId(school?.id ?? ''); setToday(school?.today ?? ''); setOptions([]); setReport(undefined);
    setSemesterId(''); setClassId('');
    setInitialScope(new URLSearchParams());
  }
  const semesters = options.filter(item => item.kind === 'semester');
  const classes = options.filter(item => item.kind === 'class');
  const selectedYear = semesters.find(item => item.id === semesterId)?.academicYearId;
  const visibleClasses = semesterId ? classes.filter(item => item.academicYearId === selectedYear) : classes;

  function chooseSemester(id: string) {
    setSemesterId(id);
    const year = semesters.find(item => item.id === id)?.academicYearId;
    if (id && !classes.some(item => item.id === classId && item.academicYearId === year)) setClassId('');
  }
  useEffect(() => {
    const abort = new AbortController();
    academicRequest<SchoolDay[]>('schedule/context', { signal: abort.signal }).then(items => {
      if (abort.signal.aborted) return;
      setSchools(items);
      const requested = new URLSearchParams(window.location.search).get('schoolId');
      const school = items.find(item => item.id === requested) ?? (items.length === 1 ? items[0] : undefined);
      if (school) { setSchoolId(school.id); setToday(school.today); }
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, []);
  useEffect(() => {
    if (!schoolId) return;
    const abort = new AbortController();
    academicRequest<Option[]>(`reports/options?schoolId=${schoolId}`, { signal: abort.signal }).then(items => {
      if (abort.signal.aborted) return;
      setOptions(items);
      const year = initialScope.get('academicYearId');
      const semester = items.find(item => item.kind === 'semester' && item.id === initialScope.get('semesterId')
        && (!year || item.academicYearId === year));
      const row = items.find(item => item.kind === 'class' && item.id === initialScope.get('classId')
        && (!year || item.academicYearId === year) && (!semester || item.academicYearId === semester.academicYearId));
      setSemesterId(semester?.id ?? ''); setClassId(row?.id ?? '');
    })
      .catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, [schoolId, initialScope]);

  return <section className="space-y-4">
    <div className="academic-surface space-y-3">
    <label className="grid max-w-sm gap-1">Trường <select className={field} value={schoolId} disabled={busy} onChange={e => chooseSchool(schools.find(item => item.id === e.target.value))}>
      <option value="">Chọn trường</option>{schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
    </select></label>
    {schoolId && <form key={schoolId} className="academic-filters" onSubmit={async e => {
      e.preventDefault();
      const data = new FormData(e.currentTarget);
      setBusy(true); setError(''); setReport(undefined);
      const query = new URLSearchParams({ schoolId });
      for (const [key, value] of data) if (value) query.set(key, String(value));
      const progressQuery = new URLSearchParams(query);
      const year = initialScope.get('academicYearId');
      if (year && !semesterId && !classId) progressQuery.set('academicYearId', year);
      progressQuery.delete('teacherId');
      try {
        const [progress, schedule] = await Promise.all([
          academicRequest<Progress>(`reports/progress?${progressQuery}`), academicRequest<Schedule>(`reports/schedule?${query}`),
        ]);
        setReport({ progress, schedule, query: query.toString() });
      } catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>
      <label className="grid gap-1">Từ ngày <input className={field} required type="date" name="from" defaultValue={initialScope.get('from') ?? today} /></label>
      <label className="grid gap-1">Đến ngày <input className={field} required type="date" name="to" defaultValue={initialScope.get('to') ?? today} /></label>
      <label className="grid min-w-32 gap-1">Học kỳ
        <select className={field} name="semesterId" value={semesterId} onChange={e => chooseSemester(e.target.value)}>
          <option value="">Tất cả</option>{semesters.map(item => <option key={item.id} value={item.id}>{item.label}</option>)}
        </select>
      </label>
      <label className="grid min-w-32 gap-1">Lớp
        <select className={field} name="classId" value={classId} onChange={e => setClassId(e.target.value)}>
          <option value="">Tất cả</option>{visibleClasses.map(item =>
            <option key={item.id} value={item.id}>{!semesterId && item.academicYear ? `${item.label} · ${item.academicYear}` : item.label}</option>)}
        </select>
      </label>
      {([
        ['subjectId', 'subject', 'Môn'], ['teacherId', 'teacher', 'Giáo viên (chỉ lọc lịch giảng dạy)'],
      ] as const).map(([key, kind, label]) => <label className="grid min-w-32 gap-1" key={key}>{label} <select className={field} name={key}>
        <option value="">Tất cả</option>{options.filter(item => item.kind === kind).map(item =>
          <option key={item.id} value={item.id}>{item.label}</option>)}
      </select></label>)}
      <button className="academic-primary" disabled={busy}>Xem báo cáo</button>
    </form>}
    </div>
    {busy && <p role="status">Đang tải báo cáo.</p>}
    {error && <p role="alert">{error}</p>}
    {report && <>
      <div className="academic-view-switch" role="group" aria-label="Nội dung báo cáo">
        {([['attendance', 'Điểm danh'], ['grades', 'Nhập điểm'], ['schedule', 'Lịch giảng dạy']] as const).map(([id, label]) =>
          <button key={id} type="button" aria-pressed={reportView === id} onClick={() => setReportView(id)}>{label}</button>)}
      </div>
        {reportView === 'attendance' && <section className="academic-surface space-y-3">
          <h2 className="academic-section-title">Tiến độ điểm danh</h2>
          {report.progress.attendance.length === 0 ? <p className="text-sm text-slate-600">Chưa có ca đến hạn điểm danh.</p> :
            <ul className="academic-report-list">{report.progress.attendance.map(row => <li key={`${row.classId}:${row.subjectId}`}>
              <details className="w-full">
                <summary className="cursor-pointer">
                  <strong>{row.classCode}</strong> · {row.subjectName} · {row.academicYearName}{' '}
                  <span className="academic-status" data-active={row.completed === row.expected}>{row.completed}/{row.expected} ca đã chốt</span>
                </summary>
                {row.pending.length === 0 ? <p className="mt-2">Đã chốt tất cả ca đến hạn.</p> :
                  <ul className="mt-2 space-y-1" aria-label="Ca chưa chốt điểm danh">
                    {row.pending.map(item => <li key={`${item.id}:${item.onDate}`}>
                      {item.onDate} · {schoolTime(item.startsAt, item.timezone)} · {item.teacherName} · {item.roomCode}
                    </li>)}
                  </ul>}
              </details>
            </li>)}</ul>}
        </section>}
        {reportView === 'grades' && <section className="academic-surface space-y-3">
          <h2 className="academic-section-title">Tiến độ nhập điểm</h2>
          {report.progress.grades.length === 0 ? <p className="text-sm text-slate-600">Chưa có đợt đánh giá đến hạn.</p> :
            <ul className="academic-report-list">{report.progress.grades.map(row => <li key={row.id}>
              <details className="w-full">
                <summary className="cursor-pointer">
                  <strong>{row.classCode}</strong> · {row.subject} · {row.title}{' '}
                  <span className="academic-status" data-active={!!row.assessedOn && row.entered === row.expected}>
                    {row.assessedOn ? `${row.entered}/${row.expected} học sinh đã có điểm` : 'Thiếu ngày đánh giá'}
                  </span>
                </summary>
                <p className="mt-2">Năm học {row.academicYear} · Ngày đánh giá {row.assessedOn ?? 'chưa cập nhật'}</p>
                {row.assessedOn && <p>Đã nhập {row.entered} · Còn thiếu {row.expected - row.entered} học sinh</p>}
              </details>
            </li>)}</ul>}
        </section>}
      {reportView === 'schedule' && <section className="academic-surface space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div><h2 className="academic-section-title">Lịch giảng dạy</h2>
            <p className="mt-1 text-sm text-slate-600">{report.schedule.total} ca · {report.schedule.moved} ca đổi tiết · {report.schedule.substituted} ca dạy thay</p>
          </div>
          <button className="academic-secondary" onClick={() => void academicDownload(`reports/schedule?${report.query}&csv=true`, 'lich-giang-day.csv')
            .catch(err => setError(err.message))}>Xuất lịch CSV</button>
        </div>
        {report.schedule.rows.length > 0 ? <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead><tr>{['Ngày', 'Giờ', 'Lớp', 'Môn', 'Giáo viên', 'Phòng'].map(label =>
              <th scope="col" key={label}>{label}</th>)}</tr></thead>
            <tbody>{report.schedule.rows.map((row, index) => <tr key={index}>
              <td>{row.onDate}</td><td>{schoolTime(row.startsAt, row.timezone)}</td><th scope="row">{row.classCode}</th>
              <td>{row.subjectName}</td><td>{row.teacherName ?? '—'}</td><td>{row.roomCode ?? '—'}</td>
            </tr>)}</tbody>
          </table>
        </div> : <p className="text-sm text-slate-600">Không có ca trong khoảng ngày đã chọn.</p>}
      </section>}
    </>}
  </section>;
}
