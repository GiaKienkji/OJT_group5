import { attendanceDays, slotOption, type Slot } from './attendance';
import { BookOpen, School as SchoolIcon, Users, CalendarDays, ClipboardList, GraduationCap } from 'lucide-react';
import { Metrics } from './TeachingWorkspace';
import { FormEvent, useEffect, useState } from 'react';
import { ScheduleNotices } from '../academic/pages/ScheduleNotices';
import { TeacherHomeworkPanel } from './TeacherHomeworkPanel';
import { TeacherExamAttendancePanel } from './TeacherExamAttendancePanel';
import { TeacherStudentRequestsPanel } from './TeacherStudentRequestsPanel';
import { TeacherStudentMessagesPanel } from './TeacherStudentMessagesPanel';
import { TeacherParentConnectPanel } from './TeacherParentConnectPanel';
import { TeacherMaterialsPanel } from './TeacherMaterialsPanel';
import { useAuth } from '../../context/AuthContext';

const control = 'rounded border border-slate-300 bg-white px-3 py-2';
const button = 'rounded bg-[#0B4F8A] px-3 py-2 text-white disabled:opacity-50';
const teacherInbox = 'teacher/notifications';
const inboxUnavailable = 'Chưa thể mở thông báo nhà trường. Vui lòng liên hệ quản trị viên để kiểm tra liên kết hồ sơ giáo viên và quyền tại trường.';

async function request<T>(path: string, signal?: AbortSignal, method = 'GET', payload?: object): Promise<T> {
  const response = await fetch('/api/' + path, {
    signal, method, headers: {
      Authorization: 'Bearer ' + (localStorage.getItem('soms_access_token') ?? ''),
      ...(payload ? { 'Content-Type': 'application/json' } : {}),
    }, body: payload ? JSON.stringify(payload) : undefined,
  });
  if (!response.ok) {
    if (response.status === 403 && (path === teacherInbox || path.startsWith(teacherInbox + '/'))) {
      throw new Error(inboxUnavailable);
    }
    const raw = await response.text();
    let message = raw;
    try {
      const problem = JSON.parse(raw);
      message = problem.message ?? problem.title ?? raw;
    } catch { /* Plain-text API errors carry the action failure. */ }
    throw new Error(message || ('Yêu cầu thất bại (' + response.status + ')'));
  }
  return response.status === 204 ? undefined as T : response.json();
}

function useData<T>(path: string | undefined, revision = 0) {
  const [result, setResult] = useState<{ key: string; data?: T; error?: string }>();
  const key = path + ':' + revision;
  useEffect(() => {
    if (!path) return;
    const abort = new AbortController();
    request<T>(path, abort.signal).then(data => setResult({ key, data })).catch(error => {
      if (!abort.signal.aborted) setResult({ key, error: error.message });
    });
    return () => abort.abort();
  }, [path, key]);
  return result?.key === key ? result : undefined;
}

function Panel<T>({ result, children }: {
  result?: { data?: T; error?: string };
  children: (data: T) => React.ReactNode;
}) {
  if (result?.error) return <p role="alert" className="text-red-700">{result.error}</p>;
  return result?.data === undefined ? <p role="status">Đang tải…</p> : <>{children(result.data)}</>;
}

function Choose({ label, value, options, onChange }: {
  label: string; value: string; options: { id: string; name: string }[]; onChange: (value: string) => void;
}) {
  return <label className="grid gap-1">{label}
    <select className={control} aria-label={label} value={value} onChange={event => onChange(event.target.value)}>
      <option value="">Chọn {label.toLowerCase()}</option>
      {options.map(option => <option key={option.id} value={option.id}>{option.name}</option>)}
    </select>
  </label>;
}

function useMutation() {
  const [revision, setRevision] = useState(0);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  async function save(path: string, method: 'PUT' | 'POST', payload?: object) {
    if (busy) return;
    setBusy(true);
    try {
      await request(path, undefined, method, payload);
      setMessage('Đã lưu.');
      setRevision(value => value + 1);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : 'Không lưu được dữ liệu.');
    } finally { setBusy(false); }
  }
  return { revision, message, busy, save };
}

type Assignment = { id: string; className: string; subjectName: string; schoolId: string };
type Person = { id: string; name: string };
type HomeroomStudent = Person & { code: string; status: string };
const studentStatuses: Record<string, string> = {
  enrolled: 'Đang học', transferred: 'Đã chuyển trường', graduated: 'Đã tốt nghiệp', withdrawn: 'Đã thôi học',
};
type Assessment = { id: string; name: string; maxScore: number; status: string };
type Gradebook = {
  roster: Person[]; assessments: Assessment[];
  grades: { assessmentId: string; studentId: string; score: number | null }[];
};
type Mark = { sessionId: string; slotId?: string; date: string; sessionStatus: string; studentId?: string; status?: string; note?: string };
type Task = { id: string; title: string; status: string; priority: string; latestFeedback?: string };
type Leave = { id: string; studentName?: string; subject: string; status: string; description?: string;
  startsOn?: string; endsOn?: string; hasAttachment?: boolean };

export function LeaveAttachment({ url }: { url: string }) {
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function download() {
    setBusy(true);
    setError('');
    try {
      const response = await fetch(url, {
        headers: { Authorization: 'Bearer ' + (localStorage.getItem('soms_access_token') ?? '') },
      });
      if (!response.ok) throw new Error('Không tải được tệp minh chứng.');
      const filename = response.headers.get('Content-Disposition')?.match(/filename="?([^";]+)/i)?.[1] ?? 'minh-chung';
      const link = document.createElement('a');
      link.href = URL.createObjectURL(await response.blob());
      link.download = filename;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    } catch {
      setError('Không tải được tệp minh chứng.');
    } finally {
      setBusy(false);
    }
  }
  return <div>
    <button type="button" className={control} disabled={busy} onClick={() => void download()}>Tải tệp minh chứng</button>
    {error && <p role="alert">{error}</p>}
  </div>;
}
type School = { schoolId: string; name: string };
type Swap = { id: string; slotId?: string; reason: string; proposedDate?: string; status: string };
type Notice = { id: string; title: string; message: string; readAt?: string };

export function ParentHomeroomNotices() {
  const mutation = useMutation();
  const path = 'parent/homeroom-notices';
  const notices = useData<Notice[]>(path, mutation.revision);
  return <section aria-label="Thông báo của giáo viên chủ nhiệm" className="space-y-3 rounded-xl border bg-white p-4">
    <h2 className="font-bold">Thông báo của giáo viên chủ nhiệm</h2>
    {mutation.message && <p role="status">{mutation.message}</p>}
    <Panel result={notices}>{rows => rows.length === 0 ? <p>Chưa có thông báo.</p> : rows.map(row =>
      <article key={row.id} className="space-y-2 border-t pt-3">
        <h3 className="font-semibold">{row.title}</h3>
        <p className="whitespace-pre-wrap">{row.message}</p>
        {row.readAt ? <p>Đã đọc</p> :
          <button className={button} disabled={mutation.busy}
            onClick={() => void mutation.save(path + '/' + row.id + '/read', 'PUT')}>Xác nhận đã đọc</button>}
      </article>
    )}</Panel>
  </section>;
}

type Asset = { id: string; code: string; name: string; status: string };
type Loan = { id: string; name: string; status: string; dueAt?: string };
type AssetIncident = { id: string; name: string; description: string; status: string };
type DepartmentRow = { departmentId: string; departmentName: string; staffId: string; teacherName: string; assignmentId?: string; className?: string; subjectName?: string; weeklyPeriods?: number };
type StaffRequest = Pick<Leave, 'id' | 'subject' | 'status' | 'description' | 'startsOn' | 'endsOn'> & {
  teacherName?: string; slotLabel?: string; comments?: string[]; type: string; date?: string; submittedAt?: string;
};

const requestLabels: Record<string, string> = {
  submitted: 'Đã gửi', in_review: 'Đang xem xét', approved: 'Đã duyệt',
  rejected: 'Đã từ chối', cancelled: 'Đã hủy', pending: 'Chờ xử lý', completed: 'Đã hoàn tất', reviewing: 'Đang xem xét',
};
const sentTime = new Intl.DateTimeFormat('vi-VN', {
  timeZone: 'Asia/Ho_Chi_Minh', dateStyle: 'short', timeStyle: 'short',
});

function RequestCard({ item, children }: { item: StaffRequest; children?: React.ReactNode }) {
  const start = item.startsOn ?? item.date;
  const end = item.endsOn;
  const dateLabel = item.type === 'teacher_leave' ? 'Ngày nghỉ' : item.type === 'substitution' ? 'Ngày dạy thay' : 'Ngày đề xuất đổi tiết';
  const day = (value: string) => <time dateTime={value}>{value.split('-').reverse().join('/')}</time>;
  return <article className="tv3-request">
    <div className="flex justify-between">
      <h3>{item.teacherName && item.teacherName + ' · '}{item.subject}</h3>
      <span className="tv3-count">{requestLabels[item.status] ?? item.status}</span>
    </div>
    {item.type !== 'grade_change' && <div className="tv3-request-date">
      <CalendarDays size={18} aria-hidden /> {dateLabel}: {start ? day(start) : 'Chưa có ngày'}
      {start && end && end !== start && <> – {day(end)}</>}
    </div>}
    {item.slotLabel && <p>Tiết gốc: {item.slotLabel}</p>}
    {item.description && item.type !== 'grade_change' && <p>Lý do: {item.description}</p>}
    {!!item.comments?.length && <div><strong>Lịch sử nhận xét</strong>
      {item.comments.map((comment, index) => <p key={index}>{comment}</p>)}
    </div>}
    {item.submittedAt && <small>Gửi lúc <time dateTime={item.submittedAt}>{sentTime.format(new Date(item.submittedAt))}</time></small>}
    {children}
  </article>;
}
type DepartmentSlot = { id: string; originalStaffId: string; label: string };
type DepartmentPlan = { id: string; title: string; description?: string; startsOn: string; endsOn: string; status: string };
type AssignmentProposal = { id: string; subject: string; teacherName: string; status: string };
type GradeProgress = { assignmentId: string; teacherName: string; className: string; subjectName: string; assessments: number; enteredScores: number; meanOutOfTen?: number };
type Meeting = { id: string; title: string; startsAt: string; location?: string; invited: number; accepted: number; declined: number; tentative: number };
type Exam = { id: string; startsAt: string; endsAt: string };
type Substitution = { id: string; date: string; className: string; subjectName: string; period: number; shift: string; status: string; acknowledgedAt?: string };
type HomeroomSummary = {
  semesters: Person[];
  attendance: { studentId: string; name: string; present: number; late: number; excused: number; unexcused: number }[];
  grades: { studentId: string; name: string; subjectName: string; semesterId: string; semesterName: string; meanOutOfTen: number }[];
};
type StudentNote = { id: string; studentName: string; kind: string; body: string };
const noteKinds: Record<string, string> = {
  general: 'Nhận xét', behavior: 'Rèn luyện', support: 'Cần theo dõi', achievement: 'Thành tích',
};

function Meetings({ path, heading }: { path: string; heading: string }) {
  const mutation = useMutation();
  const meetings = useData<Meeting[]>(path, mutation.revision);
  return <section className="grid gap-3 rounded-xl border border-slate-200 p-4">
    <h2 tabIndex={-1} id={path.startsWith('department/') ? 'tv3-meetings' : undefined} className="font-bold">{heading}</h2>
    <form className="flex flex-wrap items-end gap-2" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      const startsAt = new Date(String(form.get('startsAt')));
      const endsAt = new Date(String(form.get('endsAt')));
      if (Number.isNaN(startsAt.getTime()) || Number.isNaN(endsAt.getTime())) return;
      void mutation.save(path, 'POST', {
        title: form.get('title'), startsAt: startsAt.toISOString(),
        endsAt: endsAt.toISOString(), location: form.get('location'),
      });
    }}>
      <input className={control} name="title" aria-label="Tên cuộc họp" placeholder="Tên cuộc họp" required maxLength={150} />
      <label className="grid">Bắt đầu <input className={control} name="startsAt" type="datetime-local" required /></label>
      <label className="grid">Kết thúc <input className={control} name="endsAt" type="datetime-local" required /></label>
      <input className={control} name="location" aria-label="Địa điểm" placeholder="Địa điểm" maxLength={200} />
      <button className={button} disabled={mutation.busy}>Tạo lịch và gửi lời mời</button>
    </form>
    <p role="status">{mutation.message}</p>
    <Panel result={meetings}>{rows => rows.length ? rows.map(row => <article key={row.id}>
      <h3 className="font-semibold">{row.title}</h3>
      <p>{new Date(row.startsAt).toLocaleString('vi-VN')}{row.location && (' · ' + row.location)}</p>
      <p>{row.invited} lời mời · {row.accepted} xác nhận · {row.declined} từ chối · {row.tentative} chưa chắc</p>
    </article>) : <p>Chưa có lịch họp.</p>}</Panel>
  </section>;
}

function SubstituteProposal({ department, teachers }: { department: string; teachers: Person[] }) {
  const [date, setDate] = useState('');
  const [slot, setSlot] = useState('');
  const [staff, setStaff] = useState('');
  const path = 'department/' + department;
  const slots = useData<DepartmentSlot[]>(date ? path + '/substitution-slots?date=' + date : undefined);
  const mutation = useMutation();
  const original = slots?.data?.find(row => row.id === slot)?.originalStaffId;
  return <section className="grid gap-2">
    <h2 tabIndex={-1} id="tv3-replacement">Đề xuất dạy thay</h2>
    <label>Ngày dạy thay <input className={control} type="date" value={date} onChange={event => {
      setDate(event.target.value); setSlot(''); setStaff('');
    }} /></label>
    {date && <Panel result={slots}>{rows => <Choose label="Tiết cần dạy thay" value={slot}
      onChange={value => { setSlot(value); setStaff(''); }}
      options={rows.map(row => ({ id: row.id, name: row.label }))} />}</Panel>}
    {slot && <Choose label="Giáo viên dạy thay" value={staff}
      onChange={setStaff} options={teachers.filter(row => row.id !== original)} />}
    <div><button className={button} disabled={!date || !slot || !staff || mutation.busy}
      onClick={() => void mutation.save(path + '/substitutions', 'POST', { date, slotId: slot, staffId: staff })}>Gửi đề xuất</button></div>
    <p role="status">{mutation.message}</p>
  </section>;
}

function DepartmentPlans({ department }: { department: string }) {
  const path = 'department/' + department + '/plans';
  const mutation = useMutation();
  const plans = useData<DepartmentPlan[]>(path, mutation.revision);
  return <section className="grid gap-2">
    <h2 tabIndex={-1} id="tv3-plans">Kế hoạch hoạt động tổ</h2>
    <Panel result={plans}>{rows => <>
      <form className="flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault();
        void mutation.save(path, 'POST', Object.fromEntries(new FormData(event.currentTarget)));
      }}>
        <input className={control} name="title" aria-label="Tên kế hoạch" placeholder="Tên kế hoạch" required maxLength={150} />
        <label>Bắt đầu <input className={control} name="startsOn" type="date" required /></label>
        <label>Kết thúc <input className={control} name="endsOn" type="date" required /></label>
        <textarea className={control} name="description" aria-label="Nội dung kế hoạch" placeholder="Nội dung" maxLength={2000} />
        <button className={button} disabled={mutation.busy}>Tạo kế hoạch</button>
      </form>
      {rows.map(row => <article key={row.id} className="grid gap-2">
        <p>{row.title} · {row.startsOn} – {row.endsOn} · {row.status}</p>
        {row.description && <p>{row.description}</p>}
        <div className="flex flex-wrap gap-2">
          {row.status === 'draft' && <button className={button} disabled={mutation.busy}
            onClick={() => void mutation.save(path + '/' + row.id + '/status', 'PUT', { status: 'active' })}>Bắt đầu</button>}
          {row.status === 'active' && <button className={button} disabled={mutation.busy}
            onClick={() => void mutation.save(path + '/' + row.id + '/status', 'PUT', { status: 'completed' })}>Hoàn thành</button>}
          {['draft', 'active'].includes(row.status) && <button className={button} disabled={mutation.busy}
            onClick={() => void mutation.save(path + '/' + row.id + '/status', 'PUT', { status: 'cancelled' })}>Hủy kế hoạch</button>}
        </div>
      </article>)}
    </>}</Panel>
    <p role="status">{mutation.message}</p>
  </section>;
}

function AssignmentProposals({ department, assignments, teachers }: {
  department: string; assignments: DepartmentRow[]; teachers: Person[];
}) {
  const path = 'department/' + department + '/assignment-proposals';
  const mutation = useMutation();
  const proposals = useData<AssignmentProposal[]>(path, mutation.revision);
  return <section className="grid gap-2">
    <h2 tabIndex={-1} id="tv3-proposals">Đề xuất điều chỉnh phân công</h2>
    <form className="flex flex-wrap gap-2" onSubmit={event => {
      event.preventDefault();
      const form = new FormData(event.currentTarget);
      void mutation.save(path, 'POST', {
        assignmentId: form.get('assignmentId'), staffId: form.get('staffId'),
        weeklyPeriods: Number(form.get('weeklyPeriods')), reason: form.get('reason'),
      });
    }}>
      <select name="assignmentId" className={control} aria-label="Phân công hiện tại" required>
        <option value="">Chọn phân công hiện tại</option>
        {assignments.filter(row => row.assignmentId).map(row => <option key={row.assignmentId} value={row.assignmentId}>
          {row.teacherName} · {row.className} · {row.subjectName} · {row.weeklyPeriods} tiết/tuần
        </option>)}
      </select>
      <select name="staffId" className={control} aria-label="Giáo viên đề xuất" required>
        <option value="">Chọn giáo viên đề xuất</option>
        {teachers.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
      </select>
      <label>Số tiết/tuần <input className={control} name="weeklyPeriods" type="number" min="1" max="50" required /></label>
      <input className={control} name="reason" aria-label="Lý do điều chỉnh" placeholder="Lý do" maxLength={1500} required />
      <button className={button} disabled={mutation.busy}>Gửi Giáo vụ</button>
    </form>
    <p role="status">{mutation.message}</p>
    <Panel result={proposals}>{rows => rows.map(row => <p key={row.id}>{row.subject} · {row.teacherName} · {row.status}</p>)}</Panel>
  </section>;
}

function TeachingClass({ page, id, schoolId }: { page: string; id: string; schoolId: string }) {
  const base = 'teacher/assignments/' + id;
  const mutation = useMutation();
  const book = useData<Gradebook>(page === 'grades' ? base + '/gradebook' : undefined, mutation.revision);
  const schedule = useData<Slot[]>(page === 'attendance' ? base + '/schedule' : undefined);
  const attendance = useData<Mark[]>(page === 'attendance' ? base + '/attendance' : undefined, mutation.revision);
  const exams = useData<Exam[]>(page === 'exams' ? base + '/exams' : undefined);
  const swaps = useData<Swap[]>(page === 'attendance' ? 'teacher/schools/' + schoolId + '/schedule-changes' : undefined, mutation.revision);
  const [selectedDate, setDate] = useState<string>();
  const [selectedSlot, setSlot] = useState<string>();
  const [swapSlot, setSwapSlot] = useState<string>();
  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date());
  const days = attendanceDays(schedule?.data ?? [], today);
  const date = selectedDate ?? days[0]?.[0];
  const lessons = days.find(([day]) => day === date)?.[1] ?? [];
  const slot = selectedSlot ?? lessons[0]?.id;
  const changeSlot = swapSlot ?? slot ?? schedule?.data?.[0]?.id;
  const [retry, setRetry] = useState(0);
  const roster = useData<Person[]>(date && slot ? base + '/attendance/roster/' + date : undefined, retry);
  function submitAssessment(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    void mutation.save(base + '/assessments', 'POST', {
      name: form.get('name'), kind: form.get('kind'), maxScore: Number(form.get('maxScore')), weight: Number(form.get('weight')),
      assessedOn: form.get('assessedOn') || null,
    });
  }
  return <div className="grid gap-5">
    <p role="status">{mutation.message}</p>
    {page === 'exams' && <section className="grid gap-3 rounded-xl bg-white p-4">
      <h2 tabIndex={-1} id="tv3-exams">Lịch kiểm tra</h2>
      <Panel result={exams}>{rows => rows.length ? rows.map(row => <p key={row.id}>
        {new Date(row.startsAt).toLocaleString('vi-VN')} – {new Date(row.endsAt).toLocaleTimeString('vi-VN')}
      </p>) : <p>Chưa có lịch kiểm tra đã công bố.</p>}</Panel>
    </section>}
    {page === 'grades' && <section className="grid gap-3 rounded-xl bg-white p-4">
      <h2 tabIndex={-1} id="tv3-grades">Sổ điểm</h2>
      <form className="flex flex-wrap gap-2" onSubmit={submitAssessment}>
        <label>Tên cột điểm<input className={control} aria-label="Tên cột điểm" name="name" placeholder="Tên cột điểm" required maxLength={150} /></label>
        <label>Loại kiểm tra<select className={control} aria-label="Loại kiểm tra" name="kind">
          <option value="regular">Thường xuyên</option><option value="midterm">Giữa kỳ</option><option value="final">Cuối kỳ</option><option value="other">Khác</option>
        </select></label>
        <label>Điểm tối đa<input className={control} aria-label="Điểm tối đa" name="maxScore" type="number" step=".01" min=".01" max="999.99" defaultValue="10" required /></label>
        <label>Hệ số<input className={control} aria-label="Hệ số" name="weight" type="number" step=".01" min=".01" max="100" defaultValue="1" required /></label>
        <label>Ngày đánh giá <input className={control} name="assessedOn" type="date" /></label>
        <button className={button} disabled={mutation.busy}>Tạo cột điểm</button>
      </form>
      <Panel result={book}>{data => data.assessments.map(assessment => <details key={assessment.id}>
        <summary>{assessment.name} · Thang {assessment.maxScore}{assessment.status === 'locked' && ' · Đã khóa'}</summary>
        {data.roster.map(student => <form key={student.id} className="mt-2 flex flex-wrap items-center gap-2" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const score = String(form.get('score') ?? '');
          if (assessment.status === 'locked') {
            void mutation.save('teacher/schools/' + schoolId + '/requests/grade-change', 'POST', {
              assessmentId: assessment.id, studentId: student.id, proposedScore: Number(score), reason: form.get('reason'),
            });
            return;
          }
          void mutation.save(base + '/assessments/' + assessment.id + '/grades/' + student.id, 'PUT', { score: score ? Number(score) : null });
        }}>
          <label>{student.name} <input className={control} name="score" type="number" step=".01" min="0" max={assessment.maxScore}
            defaultValue={data.grades.find(grade => grade.assessmentId === assessment.id && grade.studentId === student.id)?.score ?? ''}
            required={assessment.status === 'locked'} disabled={assessment.status === 'locked' && !schoolId} /></label>
          {assessment.status === 'open' && <button className={button} disabled={mutation.busy}>Lưu điểm</button>}
          {assessment.status === 'locked' && schoolId && <>
            <input className={control} name="reason" aria-label="Lý do sửa điểm" placeholder="Lý do sửa điểm" required maxLength={2000} />
            <button className={button} disabled={mutation.busy}>Gửi yêu cầu sửa điểm</button>
          </>}
        </form>)}
      </details>)}</Panel>
    </section>}
    {page === 'attendance' && <section className="grid gap-3 rounded-xl bg-white p-4">
      <h2 tabIndex={-1} id="tv3-attendance">Điểm danh</h2>
      <Panel result={schedule}>{slots => !slots.length ? <p>Chưa có tiết học được công bố cho phân công này.</p>
        : !days.length ? <p>Chưa có ngày học nào trong học kỳ đến hôm nay.</p> : <>
          <Choose label="Ngày điểm danh" value={date ?? ''} onChange={value => {
            setDate(value); setSlot(undefined); setSwapSlot(undefined);
          }} options={days.map(([day]) => ({ id: day, name: day.split('-').reverse().join('/') + (day === today ? ' (Hôm nay)' : '') }))} />
          {date && date !== today && <p>Đang xem ngày {date.split('-').reverse().join('/')} trong lịch đã công bố.</p>}
          {date && <Choose label="Tiết học" value={slot ?? ''} onChange={value => {
            setSlot(value); setSwapSlot(undefined);
          }} options={lessons.map(slotOption)} />}
        </>}</Panel>
      {roster?.error && <div role="alert">Không tải được danh sách học sinh.
        <button type="button" className={button} onClick={() => setRetry(value => value + 1)}>Thử lại</button>
      </div>}
      {slot && date && !roster?.error && <Panel result={attendance}>{marks => <Panel result={roster}>{students => {
        if (!students.length) return <p role="status">Không có học sinh được ghi danh tại lớp vào ngày {date.split('-').reverse().join('/')}. Vui lòng kiểm tra ghi danh với giáo vụ.</p>;
        const saved = marks.filter(mark => mark.date === date && mark.slotId === slot);
        const finalized = saved.some(mark => mark.sessionStatus === 'finalized');
        const byStudent = new Map(saved.map(mark => [mark.studentId, mark]));
        return <form key={slot + date + mutation.revision} className="grid gap-2" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          const draft = students.map(student => ({
            studentId: student.id, status: form.get(student.id), note: byStudent.get(student.id)?.note,
          })).filter(mark => mark.status);
          if (!draft.length) {
            event.currentTarget.reportValidity();
            return;
          }
          void mutation.save(base + '/attendance/' + slot + '/' + date, 'PUT', {
            finalize: submitter?.value === 'finalize',
            marks: draft,
          });
        }}>
          <div className="flex flex-wrap items-center gap-3">Sĩ số: {students.length}
            {!finalized && <button type="button" className={button} disabled={mutation.busy} onClick={event => {
              event.currentTarget.form?.querySelectorAll('select').forEach(select => { select.value = 'present'; });
            }}>Tất cả có mặt</button>}
          </div>
          {students.map(student => <label key={student.id} className="tv3-student">{student.name}
            <select className={control} name={student.id} required disabled={finalized} defaultValue={byStudent.get(student.id)?.status ?? (saved.length ? '' : 'present')}>
              <option value="" disabled={byStudent.has(student.id)}>Chưa điểm danh</option><option value="present">Có mặt</option><option value="late">Đi muộn</option>
              <option value="absent_excused">Vắng có phép</option><option value="absent_unexcused">Vắng không phép</option>
            </select>
          </label>)}
          {finalized ? <p>Buổi điểm danh đã chốt.</p> : <div className="flex gap-2">
            <button className={button} formNoValidate disabled={mutation.busy}>Lưu nháp</button>
            <button className={button} value="finalize" disabled={mutation.busy || !students.length}>Chốt điểm danh</button>
          </div>}
        </form>;
      }}</Panel>}</Panel>}
    </section>}
    {page === 'attendance' && schoolId && !!schedule?.data?.length && <section className="grid gap-3 rounded-xl bg-white p-4">
      <h2 className="font-bold">Đổi tiết đã chọn</h2>
      <Choose label="Tiết cần đổi" value={changeSlot ?? ''} onChange={setSwapSlot} options={schedule.data.map(slotOption)} />
      <form className="flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault();
        const form = new FormData(event.currentTarget);
        void mutation.save('teacher/schools/' + schoolId + '/schedule-changes', 'POST', { slotId: changeSlot, ...Object.fromEntries(form) });
      }}>
        <label>Ngày đề xuất <input className={control} name="proposedDate" type="date" required /></label>
        <input className={control} name="reason" aria-label="Lý do đổi tiết" placeholder="Lý do đổi tiết" required maxLength={2000} />
        <button className={button} disabled={mutation.busy || !changeSlot}>Gửi yêu cầu đổi tiết</button>
      </form>
      <Panel result={swaps}>{rows => rows.filter(row => row.slotId === changeSlot).map(row => <p key={row.id}>{row.proposedDate?.split('-').reverse().join('/')} · {row.reason} · {requestLabels[row.status] ?? row.status}</p>)}</Panel>
    </section>}
  </div>;
}

const taskStatuses: Record<string, string> = {
  todo: 'Chưa thực hiện', in_progress: 'Đang thực hiện',
  blocked: 'Đang vướng mắc', done: 'Đã hoàn thành',
};

function TeacherSchool({ id, page }: { page: string; id: string }) {
  const { setCurrentDashboard } = useAuth();
  const base = 'teacher/schools/' + id;
  const mutation = useMutation();
  const tasks = useData<Task[]>(page === 'tasks' ? base + '/tasks' : undefined, mutation.revision);
  const requests = useData<StaffRequest[]>(page === 'leave' ? base + '/requests' : undefined, mutation.revision);
  const classes = useData<Person[]>(page === 'class' ? base + '/homeroom' : undefined);
  const assets = useData<Asset[]>(page === 'assets' ? base + '/assets' : undefined);
  const substitutions = useData<Substitution[]>(page === 'cover' ? base + '/substitutions' : undefined, mutation.revision);
  const loans = useData<Loan[]>(page === 'assets' ? base + '/asset-loans' : undefined, mutation.revision);
  const incidents = useData<AssetIncident[]>(page === 'assets' ? base + '/asset-incidents' : undefined, mutation.revision);
  const [asset, setAsset] = useState('');
  const [selectedClass, setClassId] = useSelection('homeroom:' + id);
  const classId = classes?.data?.find(row => row.id === selectedClass)?.id ?? '';
  const [semesterId, setSemesterId] = useState('');
  const students = useData<HomeroomStudent[]>(classId ? base + '/homeroom/' + classId + '/students' : undefined);
  const leavePath = base + '/homeroom/' + classId + '/leave-requests';
  const leave = useData<Leave[]>(classId ? leavePath : undefined, mutation.revision);
  const summaryPath = base + '/homeroom/' + classId + '/summary';
  const summary = useData<HomeroomSummary>(classId
    ? summaryPath + (semesterId ? '?semesterId=' + encodeURIComponent(semesterId) : '')
    : undefined, mutation.revision);
  const notesPath = base + '/homeroom/' + classId + '/notes';
  const notes = useData<StudentNote[]>(classId ? notesPath : undefined, mutation.revision);
  return <>
    <p role="status">{mutation.message}</p>
    {page === 'cover' && <section>
      <h2 tabIndex={-1} id="tv3-cover">Phân công dạy thay</h2>
      <Panel result={substitutions}>{rows => rows.length ? rows.map(row => <div key={row.id} className="flex flex-wrap items-center gap-2">
        <span>{row.date} · {row.className} · {row.subjectName} · Tiết {row.period} · {row.shift}</span>
        {row.acknowledgedAt ? <span>Đã xác nhận</span> : row.status === 'confirmed' && <button className={button}
          disabled={mutation.busy} onClick={() => void mutation.save(base + '/substitutions/' + row.id + '/acknowledge', 'PUT')}>
          Xác nhận nhận ca
        </button>}
      </div>) : <p>Chưa có tiết dạy thay.</p>}</Panel>
    </section>}
    {page === 'leave' && <section>
      <h2 tabIndex={-1} id="tv3-leave">Đơn xin nghỉ</h2>
      <form className="flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault(); const form = new FormData(event.currentTarget);
        void mutation.save(base + '/requests/leave', 'POST', Object.fromEntries(form));
      }}>
        <input className={control} name="subject" aria-label="Tiêu đề" placeholder="Tiêu đề" required />
        <label>Từ ngày <input className={control} name="startsOn" type="date" required /></label>
        <label>Đến ngày <input className={control} name="endsOn" type="date" required /></label>
        <textarea className={control} name="reason" aria-label="Lý do" placeholder="Lý do" required />
        <button className={button} disabled={mutation.busy}>Gửi đơn</button>
      </form>
      <Panel result={requests}>{rows => rows.length ? rows.map(row => <RequestCard key={row.id} item={row} />) : <p>Chưa có đơn.</p>}</Panel>
    </section>}
    {page === 'tasks' && <section>
      <h2 tabIndex={-1} id="tv3-tasks">Nhiệm vụ được giao</h2>
      <Panel result={tasks}>{rows => rows.length ? rows.map(task => <div className="flex flex-wrap items-center gap-2" key={task.id}>
        <strong className="w-full">{task.title} · {taskStatuses[task.status] ?? task.status}</strong>
        {/sổ điểm|nhập điểm|cập nhật điểm/i.test(task.title) &&
          <button className={button} onClick={() => setCurrentDashboard('/teacher/grades')}>Mở sổ điểm</button>}
        {/hạnh kiểm|rèn luyện|chủ nhiệm/i.test(task.title) &&
          <button className={button} onClick={() => setCurrentDashboard('/teacher/class')}>Mở lớp chủ nhiệm</button>}
        {['todo', 'in_progress', 'blocked'].includes(task.status) && <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
          if (submitter?.value === 'done' && !window.confirm('Xác nhận đã hoàn thành nhiệm vụ “' + task.title + '”?')) return;
          if (submitter) void mutation.save(base + '/tasks/' + task.id + '/progress', 'PUT', {
            status: submitter.value, note: form.get('note'),
          });
        }}>
          <input className={control} name="note" aria-label={'Phản hồi nhiệm vụ ' + task.title} placeholder="Phản hồi" maxLength={2000} />
          <button className={button} value="in_progress" disabled={mutation.busy}>Đang thực hiện</button>
          <button className={button} value="blocked" disabled={mutation.busy}>Báo vướng mắc</button>
          <button className={button} value="done" disabled={mutation.busy}>Xác nhận hoàn thành</button>
        </form>}
      </div>) : <p>Chưa có nhiệm vụ được giao.</p>}</Panel>
    </section>}
    {page === 'class' && <section>
      <h2 tabIndex={-1} id="tv3-class">Lớp chủ nhiệm</h2>
      <Panel result={classes}>{rows => rows.length ? <Choose label="Lớp chủ nhiệm" value={classId} options={rows} onChange={id => {
        setClassId(id);
        setSemesterId('');
      }} /> : <p>Chưa có lớp chủ nhiệm.</p>}</Panel>
      {classId && <>
        <Panel result={students}>{rows => rows.length ? <table className="w-full text-left text-sm">
          <caption className="text-left font-semibold">Hồ sơ lớp chủ nhiệm</caption>
          <thead><tr><th scope="col">Mã học sinh</th><th scope="col">Họ và tên</th><th scope="col">Trạng thái</th></tr></thead>
          <tbody>{rows.map(row => <tr key={row.id}>
            <td>{row.code}</td><th scope="row" className="font-normal">{row.name}</th>
            <td>{studentStatuses[row.status] ?? row.status}</td>
          </tr>)}</tbody>
        </table> : <p>Lớp chưa có học sinh.</p>}</Panel>
        <Panel result={summary}>{data => <>
          <label>Học kỳ <select className={control} value={semesterId} onChange={event => setSemesterId(event.target.value)}>
            <option value="">Tất cả học kỳ</option>
            {data.semesters.map(term => <option key={term.id} value={term.id}>{term.name}</option>)}
          </select></label>
          <h3 className="font-semibold">Chuyên cần lớp chủ nhiệm</h3>
          <ul>{data.attendance.map(row => <li key={row.studentId}>{row.name} · {row.present} có mặt · {row.late} đi muộn
            · {row.excused} vắng có phép · {row.unexcused} vắng không phép</li>)}</ul>
          <h3 className="font-semibold">Kết quả học tập theo môn</h3>
          <ul>{data.grades.map(row => <li key={row.studentId + row.semesterId + row.subjectName}>
            {row.name} · {row.semesterName} · {row.subjectName} · {row.meanOutOfTen}/10
          </li>)}</ul>
        </>}</Panel>
        <h3 className="font-semibold">Nhận xét và theo dõi học sinh</h3>
        <Panel result={students}>{rows => <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          void mutation.save(notesPath, 'POST', Object.fromEntries(new FormData(event.currentTarget)));
        }}>
          <select name="studentId" className={control} required aria-label="Học sinh nhận xét">
            <option value="">Chọn học sinh</option>{rows.map(row => <option key={row.id} value={row.id}>{row.name}</option>)}
          </select>
          <select name="kind" className={control} aria-label="Loại nhận xét">
            {Object.entries(noteKinds).map(([kind, label]) => <option key={kind} value={kind}>{label}</option>)}
          </select>
          <textarea name="body" className={control} aria-label="Nội dung nhận xét" placeholder="Nội dung nhận xét" required maxLength={2000} />
          <button className={button} disabled={mutation.busy}>Lưu nhận xét nội bộ</button>
        </form>}</Panel>
        <Panel result={notes}>{rows => {
          const support = rows.filter(row => row.kind === 'support');
          return <>
            {support.length > 0 && <section aria-label="Học sinh cần theo dõi" className="rounded-lg border border-amber-300 bg-amber-50 p-3">
              <h4 className="font-semibold">Học sinh cần theo dõi</h4>
              <ul>{support.map(row => <li key={row.id}>{row.studentName} · {row.body}</li>)}</ul>
            </section>}
            {rows.filter(row => row.kind !== 'support')
              .map(row => <p key={row.id}>{row.studentName} · {noteKinds[row.kind]} · {row.body}</p>)}
          </>;
        }}</Panel>
        <h3 className="font-semibold">Đơn xin nghỉ của học sinh</h3>
        <Panel result={leave}>{rows => rows.map(row => <article key={row.id} className="grid gap-2">
          <p>{row.studentName} · {row.subject} · {row.status}</p>
          {row.startsOn && <p>{row.startsOn}{row.endsOn && row.endsOn !== row.startsOn && (' – ' + row.endsOn)}</p>}
          {row.description && <p className="whitespace-pre-wrap">{row.description}</p>}
          {row.hasAttachment && <LeaveAttachment url={'/api/' + leavePath + '/' + row.id + '/attachment'} />}
          {['submitted', 'in_review'].includes(row.status) && <form className="flex flex-wrap gap-2" onSubmit={event => {
            event.preventDefault();
            const form = new FormData(event.currentTarget);
            const submitter = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
            if (submitter) void mutation.save(leavePath + '/' + row.id + '/decision', 'PUT', {
              decision: submitter.value, comment: form.get('comment'),
            });
          }}>
            <input className={control} name="comment" aria-label="Nhận xét về đơn" placeholder="Nhận xét" maxLength={2000} />
            <button className={button} value="approved" disabled={mutation.busy}>Xác nhận</button>
            <button className={button} value="rejected" disabled={mutation.busy}>Từ chối</button>
          </form>}
        </article>)}</Panel>
        <Meetings key={classId} path={base + '/homeroom/' + classId + '/meetings'} heading="Họp phụ huynh" />
        <h3 className="font-semibold">Thông báo cho phụ huynh</h3>
        <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          void mutation.save(base + '/homeroom/' + classId + '/notifications', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
        }}>
          <input className={control} name="title" aria-label="Tiêu đề thông báo phụ huynh" placeholder="Tiêu đề" maxLength={150} required />
          <textarea className={control} name="message" aria-label="Nội dung thông báo phụ huynh" placeholder="Nội dung" maxLength={2000} required />
          <button className={button} disabled={mutation.busy}>Gửi thông báo</button>
        </form>
      </>}
    </section>}
    {page === 'assets' && <section>
      <h2 tabIndex={-1} id="tv3-assets">Thiết bị</h2>
      <Panel result={assets}>{rows => <Choose label="Thiết bị" value={asset} onChange={setAsset}
        options={rows.map(row => ({ id: row.id, name: row.code + ' · ' + row.name }))} />}</Panel>
      {asset && <>
        {assets?.data?.some(row => row.id === asset && row.status === 'working') && <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const dueAt = new Date(String(form.get('dueAt')));
          if (Number.isNaN(dueAt.getTime())) return;
          void mutation.save(base + '/assets/' + asset + '/loans', 'POST', { dueAt: dueAt.toISOString(), notes: form.get('notes') });
        }}>
          <label>Hạn trả <input className={control} name="dueAt" type="datetime-local" required /></label>
          <input className={control} name="notes" aria-label="Ghi chú mượn thiết bị" placeholder="Ghi chú" maxLength={2000} />
          <button className={button} disabled={mutation.busy}>Đăng ký mượn</button>
        </form>}
        <form className="flex flex-wrap gap-2" onSubmit={event => {
          event.preventDefault();
          void mutation.save(base + '/assets/' + asset + '/incidents', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
        }}>
          <select className={control} name="priority" aria-label="Mức độ sự cố" defaultValue="medium">
            <option value="low">Thấp</option><option value="medium">Trung bình</option><option value="high">Cao</option><option value="critical">Khẩn cấp</option>
          </select>
          <input className={control} name="description" aria-label="Mô tả sự cố" placeholder="Mô tả sự cố" required maxLength={2000} />
          <button className={button} disabled={mutation.busy}>Báo hỏng</button>
        </form>
      </>}
      <h3 className="font-semibold">Yêu cầu mượn thiết bị</h3>
      <Panel result={loans}>{rows => rows.map(row => <p key={row.id}>{row.name} · {row.status}</p>)}</Panel>
      <h3 className="font-semibold">Sự cố thiết bị đã báo</h3>
      <Panel result={incidents}>{rows => rows.length
        ? <ul>{rows.map(row => <li key={row.id}>{row.name} · {row.description} · {row.status}</li>)}</ul>
        : <p>Chưa có sự cố thiết bị đã báo.</p>}</Panel>
    </section>}
    </>;
  }

  function TeacherNotifications() {
    const mutation = useMutation();
    const notices = useData<Notice[]>(teacherInbox, mutation.revision);
    return <>
    <p role="status">{mutation.message}</p>
    <Panel result={notices}>{rows => rows.length ? rows.map(row => <article key={row.id} className={row.readAt ? "tv3-read" : "tv3-new"}>
      <h3 className="font-semibold">{row.title}</h3>
      <p>{row.message}</p>
      {!row.readAt && <button className={button} disabled={mutation.busy}
        onClick={() => void mutation.save(teacherInbox + '/' + row.id + '/read', 'PUT')}>Xác nhận đã đọc</button>}
    </article>) : <p>Chưa có thông báo.</p>}</Panel>
  </>;
}

// Keep only filter IDs, scoped to this tab and signed-in account.
function useSelection(name: string) {
  const { user } = useAuth();
  const key = 'tv3:' + user?.userId + ':' + name;
  const [value, setValue] = useState(() => sessionStorage.getItem(key) ?? '');
  function select(id: string) {
    sessionStorage.setItem(key, id);
    setValue(id);
  }
  return [value, select] as const;
}

export function TeacherPortal({ page }: { page: string }) {
  const { hasPermission } = useAuth();
  const overview = page === 'dashboard';
  const teaching = ['grades', 'attendance', 'exams'].includes(page);
  const schoolPage = ['class', 'assets', 'tasks', 'cover', 'leave'].includes(page);
  const assignments = useData<Assignment[]>(teaching || overview ? 'teacher/assignments' : undefined);
  const schools = useData<School[]>(page === 'chat' ? undefined : 'teacher/schools');
  const [assignment, setAssignment] = useSelection('assignment');
  const [selectedSchool, setSchool] = useSelection('school');
  const school = schools?.data?.find(row => row.schoolId === selectedSchool)?.schoolId ??
    (schools?.data?.length === 1 ? schools.data[0].schoolId : '');
  const selected = assignments?.data?.find(row => row.id === assignment);
  return <div className="tv3-stack">
    {overview && <Metrics items={[
      ['Phân công giảng dạy', assignments?.data?.length, BookOpen],
      ['Lớp giảng dạy', assignments?.data && new Set(assignments.data.map(a => a.schoolId + a.className)).size, GraduationCap],
      ['Trường công tác', schools?.data?.length, SchoolIcon],
    ]} />}
    {page !== 'chat' && <div className="tv3-filters">
      {(overview || teaching) && <Panel result={assignments}>{rows => rows.length
        ? <Choose label="Phân công" value={selected?.id ?? ''} onChange={setAssignment}
            options={rows.map(row => ({ id: row.id, name: row.className + ' · ' + row.subjectName }))} />
        : <p>Chưa có phân công giảng dạy.</p>}</Panel>}
      {!teaching && <Panel result={schools}>{rows => rows.length
        ? <Choose label="Trường" value={school} onChange={setSchool}
            options={rows.map(row => ({ id: row.schoolId, name: row.name }))} />
        : <p>Chưa có trường công tác.</p>}</Panel>}
    </div>}
    {teaching && !selected && !!assignments?.data?.length && <p role="status">Chọn phân công để xem dữ liệu của lớp.</p>}
    {schoolPage && !school && !!schools?.data?.length && <p role="status">Chọn trường để tiếp tục.</p>}
    {(overview || page === 'inbox') && school && hasPermission('teaching_schedule.view') && <ScheduleNotices schoolId={school} />}
    {teaching && selected && <TeachingClass key={assignment} page={page} id={assignment} schoolId={selected.schoolId} />}
    {schoolPage && school && <TeacherSchool key={school} page={page} id={school} />}
    {(overview || page === 'grades') && <>
      <TeacherHomeworkPanel />
      <TeacherMaterialsPanel />
    </>}
    {page === 'exams' && <TeacherExamAttendancePanel />}
    {(page === 'class' || page === 'leave') && <TeacherStudentRequestsPanel />}
    {page === 'inbox' && <section>
      <h2 id="tv3-inbox">Thông báo nhà trường</h2>
      <Panel result={schools}>{rows => rows.length
        ? <TeacherNotifications />
        : <p role="status">{inboxUnavailable}</p>}</Panel>
    </section>}
    {page === 'chat' && <>
      <TeacherStudentMessagesPanel />
      <TeacherParentConnectPanel />
      <HomeroomChat mode="teacher" />
    </>}
  </div>;
}

type ChatContact = { studentId: string; studentName: string; teacherId: string; teacherName: string; parentId: string; parentName: string };
type ChatMessage = { id: string; isMine: boolean; body: string; sentAt: string };

export function ParentMeetingInvitations() {
  const mutation = useMutation();
  const path = 'homeroom-chat/parent-meetings';
  const meetings = useData<{ id: string; title: string; location?: string; startsAt: string; response: string }[]>(path, mutation.revision);
  const replies = { pending: 'Chưa phản hồi', yes: 'Tham dự', no: 'Không tham dự', maybe: 'Chưa chắc' };
  return <section className="grid gap-3 rounded-xl bg-white p-4">
    <h2 className="font-bold">Lịch họp phụ huynh</h2>
    <Panel result={meetings}>{rows => rows.length ? rows.map(row => <article key={row.id} className="grid gap-2">
      <h3 className="font-semibold">{row.title}</h3>
      <p>{new Date(row.startsAt).toLocaleString('vi-VN')}{row.location && (' · ' + row.location)}</p>
      <p>{replies[row.response as keyof typeof replies]}</p>
      {new Date(row.startsAt).getTime() > Date.now() && <div className="flex flex-wrap gap-2">
        {(['yes', 'no', 'maybe'] as const).map(response => <button key={response} className={button}
          disabled={mutation.busy || row.response === response}
          onClick={() => void mutation.save(path + '/' + row.id + '/rsvp', 'PUT', { response })}>{replies[response]}</button>)}
      </div>}
    </article>) : <p>Chưa có lời mời họp.</p>}</Panel>
    <p role="status">{mutation.message}</p>
  </section>;
}

export function HomeroomChat({ mode }: { mode: 'teacher' | 'parent' }) {
  const [contact, setContact] = useState('');
  const [refresh, setRefresh] = useState(0);
  const mutation = useMutation();
  const contacts = useData<ChatContact[]>('homeroom-chat/contacts');
  const options = (contacts?.data ?? []).map(row => {
    const otherId = mode === 'teacher' ? row.parentId : row.teacherId;
    const otherName = mode === 'teacher' ? row.parentName : row.teacherName;
    return { id: row.studentId + '/' + otherId, name: row.studentName + ' · ' + otherName, studentId: row.studentId, otherId };
  });
  const selected = options.find(option => option.id === contact);
  const path = selected ? 'homeroom-chat/students/' + selected.studentId + '/contacts/' + selected.otherId + '/messages' : undefined;
  const messages = useData<ChatMessage[]>(path, mutation.revision + refresh);
  return <section className="grid gap-3 rounded-xl bg-white p-4">
    <h2 tabIndex={mode === 'teacher' ? -1 : undefined} id={mode === 'teacher' ? 'tv3-chat' : undefined} className="font-bold">{mode === 'teacher' ? 'Trao đổi với phụ huynh' : 'Trao đổi với giáo viên chủ nhiệm'}</h2>
    <Panel result={contacts}>{() => options.length ?
      <Choose label="Người liên hệ" options={options} value={contact} onChange={setContact} />
      : <p>Chưa có người liên hệ được xác minh.</p>}</Panel>
    {path && <>
      <div><button className={button} onClick={() => setRefresh(value => value + 1)}>Làm mới tin nhắn</button></div>
      <Panel result={messages}>{rows => rows.length ? <ul className="grid gap-2">
        {rows.map(row => <li key={row.id} className={row.isMine ? 'rounded bg-blue-50 p-2' : 'rounded bg-slate-100 p-2'}>
          <div className="text-sm text-slate-600">{row.isMine ? 'Bạn' : 'Người liên hệ'} · {new Date(row.sentAt).toLocaleString('vi-VN')}</div>
          <p className="whitespace-pre-wrap break-words">{row.body}</p>
        </li>)}
      </ul> : <p>Chưa có tin nhắn.</p>}</Panel>
      <form key={path + mutation.revision} className="flex flex-wrap gap-2" onSubmit={event => {
        event.preventDefault();
        void mutation.save(path, 'POST', { body: new FormData(event.currentTarget).get('body') });
      }}>
        <textarea className={control} name="body" aria-label="Tin nhắn" placeholder="Tin nhắn" required maxLength={2000} />
        <button className={button} disabled={mutation.busy}>Gửi tin nhắn</button>
      </form>
      <p role="status">{mutation.message}</p>
    </>}
  </section>;
}

export function DepartmentPortal({ page }: { page: string }) {
  const teaching = useData<DepartmentRow[]>('department/teaching');
  const [selectedDepartment, setDepartment] = useSelection('department');
  const departmentIds = new Set(teaching?.data?.map(row => row.departmentId));
  const department = selectedDepartment && departmentIds.has(selectedDepartment) ? selectedDepartment :
    departmentIds.size === 1 ? teaching?.data?.[0]?.departmentId ?? '' : '';
  const mutation = useMutation();
  const base = 'department/' + department + '/tasks';
  const tasks = useData<Task[]>(page === 'delegate' && department ? base : undefined, mutation.revision);
  const requests = useData<StaffRequest[]>(page === 'requests' && department ? 'department/' + department + '/requests' : undefined, mutation.revision);
  const gradeProgress = useData<GradeProgress[]>(page === 'progress' && department ? 'department/' + department + '/grade-progress' : undefined);
  const [exportError, setExportError] = useState('');
  async function downloadReport() {
    setExportError('');
    try {
      const response = await fetch('/api/department/' + department + '/grade-progress?csv=true', {
        headers: { Authorization: 'Bearer ' + (localStorage.getItem('soms_access_token') ?? '') },
      });
      if (!response.ok) throw new Error('Không tải được báo cáo.');
      const url = URL.createObjectURL(await response.blob());
      const link = document.createElement('a');
      link.href = url;
      link.download = 'tien-do-nhap-diem.csv';
      link.click();
      URL.revokeObjectURL(url);
    } catch {
      setExportError('Không tải được báo cáo.');
    }
  }
  return <div className="tv3-stack">
    <Panel result={teaching}>{rows => {
      const departments = Array.from(new Map(rows.map(row => [row.departmentId, row.departmentName])));
      const filtered = department ? rows.filter(row => row.departmentId === department) : rows;
      const teachers = Array.from(new Map(filtered.map(row => [row.staffId, row.teacherName])));
      return <>
        {page === 'dashboard' && <Metrics items={[
          ['Giáo viên', teachers.length, Users],
          ['Phân công', filtered.filter(row => row.assignmentId).length, ClipboardList],
          ['Tiết mỗi tuần', filtered.reduce((total, row) => total + (row.weeklyPeriods ?? 0), 0), CalendarDays],
        ]} />}
        <div className="tv3-filters"><Choose label="Tổ chuyên môn" value={department} onChange={setDepartment}
          options={departments.map(([id, name]) => ({ id, name }))} />
          {!department && <p>{departments.length ? "Chọn tổ để xem phân công và quản lý công việc." : "Chưa có tổ chuyên môn được giao."}</p>}</div>
        {mutation.message && <p role="status">{mutation.message}</p>}
        {department && <>
          {page === 'assignments' && <section>
            <h2 tabIndex={-1} id="tv3-assignments">Phân công giảng dạy</h2>
            <div className="tv3-table">
              <table aria-label="Phân công giảng dạy">
                <thead><tr>
                  <th scope="col">Giáo viên</th><th scope="col">Lớp</th>
                  <th scope="col">Môn học</th><th scope="col">Tiết/tuần</th>
                </tr></thead>
                <tbody>{filtered.map(row => <tr key={row.staffId + (row.assignmentId ?? '')}>
                  <td><strong>{row.teacherName}</strong></td>
                  {row.assignmentId ? <>
                    <td>{row.className}</td><td>{row.subjectName}</td>
                    <td><span className="tv3-count">{row.weeklyPeriods}</span></td>
                  </> : <td colSpan={3}><span className="tv3-unassigned">Chưa phân công</span></td>}
                </tr>)}</tbody>
              </table>
            </div>
          </section>}
          {page === 'proposals' && <AssignmentProposals key={'proposals-' + department} department={department} assignments={filtered}
            teachers={teachers.map(([id, name]) => ({ id, name }))} />}
          {page === 'plans' && <DepartmentPlans key={'plans-' + department} department={department} />}
          {page === 'meetings' && <Meetings key={department} path={'department/' + department + '/meetings'} heading="Họp tổ chuyên môn" />}
          {page === 'broadcast' && <section>
            <h2 tabIndex={-1} id="tv3-broadcast">Thông báo cho giáo viên trong tổ</h2>
            <form className="flex flex-wrap gap-2" onSubmit={event => {
              event.preventDefault();
              void mutation.save('department/' + department + '/notifications', 'POST', Object.fromEntries(new FormData(event.currentTarget)));
            }}>
              <input className={control} name="title" aria-label="Tiêu đề thông báo tổ" placeholder="Tiêu đề" maxLength={150} required />
              <textarea className={control} name="message" aria-label="Nội dung thông báo tổ" placeholder="Nội dung" maxLength={2000} required />
              <button className={button} disabled={mutation.busy}>Gửi thông báo</button>
            </form>
          </section>}
          {page === 'requests' && <section>
            <h2 tabIndex={-1} id="tv3-requests">Đơn nghỉ và yêu cầu đổi tiết</h2>
            <Panel result={requests}>{items => items.length ? items.map(item => <RequestCard key={item.id} item={item}>
              {item.type === 'teacher_leave' && ['submitted', 'in_review'].includes(item.status) && <form className="flex gap-2" onSubmit={event => {
                event.preventDefault();
                void mutation.save('department/' + department + '/requests/' + item.id + '/comments', 'POST',
                  Object.fromEntries(new FormData(event.currentTarget)));
              }}>
                <input className={control} name="comment" aria-label="Nhận xét đơn nghỉ" placeholder="Nhận xét đơn nghỉ" required maxLength={2000} />
                <button className={button} disabled={mutation.busy}>Gửi nhận xét</button>
              </form>}
            </RequestCard>) : <p>Chưa có yêu cầu.</p>}</Panel>
          </section>}
          {page === 'replacement' && <SubstituteProposal key={department} department={department}
            teachers={teachers.map(([id, name]) => ({ id, name }))} />}
          {page === 'progress' && <section>
            <h2 tabIndex={-1} id="tv3-progress">Tiến độ nhập điểm</h2>
            <div><button className={button} onClick={() => void downloadReport()}>Xuất CSV</button></div>
            {exportError && <p role="alert">{exportError}</p>}
            <Panel result={gradeProgress}>{items => items.map(item => <p key={item.assignmentId}>
              {item.teacherName} · {item.className} · {item.subjectName} · {item.assessments} cột · {item.enteredScores} điểm
              {item.meanOutOfTen != null && (' · Trung bình ' + item.meanOutOfTen + '/10')}
            </p>)}</Panel>
          </section>}
          {page === 'delegate' && <section>
            <h2 tabIndex={-1} id="tv3-delegate">Giao nhiệm vụ</h2>
            <form className="flex flex-wrap gap-2" onSubmit={event => {
              event.preventDefault(); const form = new FormData(event.currentTarget);
              void mutation.save(base, 'POST', Object.fromEntries(form));
            }}>
              <select className={control} name="staffId" aria-label="Giáo viên" required>
                <option value="">Chọn giáo viên</option>{teachers.map(([id, name]) => <option key={id} value={id}>{name}</option>)}
              </select>
              <input className={control} name="title" aria-label="Tên nhiệm vụ" placeholder="Tên nhiệm vụ" required />
              <select className={control} name="priority" aria-label="Mức ưu tiên" defaultValue="medium">
                <option value="low">Thấp</option><option value="medium">Trung bình</option><option value="high">Cao</option>
              </select>
              <button className={button} disabled={mutation.busy}>Giao nhiệm vụ</button>
            </form>

            <Panel result={tasks}>{items => items.map(task => <div key={task.id} className="mb-2 flex flex-wrap items-center gap-2">
              <span>{task.title} · {task.status}</span>
              {task.latestFeedback && <p>Phản hồi: {task.latestFeedback}</p>}
              {!['done', 'cancelled'].includes(task.status) && <button className={button} disabled={mutation.busy}
                onClick={() => void mutation.save(base + '/' + task.id + '/complete', 'PUT')}>Xác nhận hoàn thành</button>}
            </div>)}</Panel>
          </section>}
        </>}
      </>;
    }}</Panel>
  </div>;
}
