import { useEffect, useState, type ReactNode } from 'react';
import { academicRead, academicRequest } from '../services/classApi';
import { CalendarRow, schoolTime } from './PublishedSchedulePage';

type Source = { id: string; kind: string; slotId: string | null; staffId: string | null; status: string; reason: string };
type Lesson = CalendarRow & { semesterId: string; originalStaffId: string };
type Adjustment = { id: string; slotId: string; otherSlotId: string | null; substituteStaffId: string | null;
  sourceRequestId: string | null; leaveRequestId: string | null; status: string; reason: string | null;
  requesterName: string; reviewerName: string | null; substituteName: string | null;
  createdAt: string; decidedAt: string | null; decision: string | null; details: string | null;
  revokedAt: string | null; revokedBy: string | null; revocationReason: string | null; revocationDetails: string | null; revision: number };
type Teacher = { id: string; fullName: string; code?: string; sameClass?: boolean; sameSubject?: boolean };
type AffectedLesson = { lesson: Lesson; source: Source; canArrange: boolean };
const field = 'rounded border border-slate-300 px-3 py-2 disabled:opacity-50';
const state: Record<string, string> = { draft: 'Nháp', submitted: 'Chờ duyệt', completed: 'Đã áp dụng', rejected: 'Từ chối',
  reviewing: 'Đang xử lý', approved: 'Đã duyệt', cancelled: 'Đã hủy' };
const describe = (item: CalendarRow) =>
  `${schoolTime(item.startsAt, item.timezone)} · ${item.classCode} · ${item.subjectName} · ${item.teacherName ?? ''} · ${item.roomCode ?? ''}`;

export function ScheduleAdjustments({ schoolId, today, manage, approve, applied }: {
  schoolId: string; today: string; manage: boolean; approve: boolean;
  applied: (date: string, changes: number, refresh: () => void) => ReactNode;
}) {
  const [date, setDate] = useState(() => new URLSearchParams(window.location.search).get('date') || today);
  const [composing, setComposing] = useState(false);
  const [slot, setSlot] = useState('');
  const [other, setOther] = useState('');
  const [staff, setStaff] = useState('');
  const [reason, setReason] = useState('');
  const [kind, setKind] = useState('substitution');
  const [source, setSource] = useState<Source>();
  const [editing, setEditing] = useState<{ id: string; revision: number }>();
  const [sources, setSources] = useState<Source[]>([]);
  const [affected, setAffected] = useState<AffectedLesson[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [rows, setRows] = useState<Adjustment[]>([]);
  const [workDays, setWorkDays] = useState<{ date: string; count: number }[]>([]);
  const [candidates, setCandidates] = useState<Teacher[]>([]);
  const [teacherSearch, setTeacherSearch] = useState('');
  const [searchedTeachers, setSearchedTeachers] = useState(false);
  const [group, setGroup] = useState(approve && !manage ? 'pending' : 'open');
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [rejecting, setRejecting] = useState<string>();
  const [decision, setDecision] = useState('');
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const scope = `schoolId=${schoolId}`;
  const query = `${scope}&onDate=${date}`;

  useEffect(() => {
    if (!manage) return;
    const controller = new AbortController();
    const params = new URLSearchParams(window.location.search);
    for (const key of [...params.keys()]) if (key !== 'academicYearId' && key !== 'semesterId') params.delete(key);
    params.set('schoolId', schoolId);
    academicRead<{ substitutionDays?: { date: string; count: number }[] }>(`dashboard?${params}`, { signal: controller.signal })
      .then(result => { if (!controller.signal.aborted) setWorkDays(result.substitutionDays ?? []); })
      .catch(() => { if (!controller.signal.aborted) setWorkDays([]); });
    return () => controller.abort();
  }, [schoolId, manage, refresh]);

  useEffect(() => {
    if (!date) return;
    const controller = new AbortController();
    const options = { signal: controller.signal };
    setLoading(true); setError('');
    const load = async () => {
      if (!manage) {
        const [adjustments, sessions] = await Promise.all([
          academicRequest<Adjustment[]>(`adjustments?${query}`, options),
          academicRequest<Lesson[]>(`substitutions/sessions?${query}`, options),
        ]);
        return { adjustments, sessions, requests: [], affectedLessons: [] };
      }
      const adjustments = await academicRead<Adjustment[]>(`adjustments?${query}`, options);
      const requests = await academicRead<Source[]>(`schedule-requests?${query}`, options);
      const sessions = await academicRead<Lesson[]>(`substitutions/sessions?${query}`, options);
      const affectedLessons = await academicRead<AffectedLesson[]>(`substitutions/affected-lessons?${query}`, options);
      return { adjustments, requests, sessions, affectedLessons };
    };
    load().then(({ adjustments, requests, sessions, affectedLessons }) => {
      if (controller.signal.aborted) return;
      setRows(adjustments); setSources(requests); setLessons(sessions); setAffected(affectedLessons);
    }).catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [query, date, manage, refresh]);

  useEffect(() => {
    if (composing) document.getElementById('academic-adjustment-form')?.scrollIntoView({ block: 'nearest' });
  }, [composing]);

  function clear() {
    setComposing(false); setSource(undefined); setEditing(undefined); setSlot(''); setOther(''); setStaff(''); setReason('');
    setCandidates([]); setTeacherSearch(''); setSearchedTeachers(false);
  }

  async function act<T>(operation: () => Promise<T>, success?: string) {
    setBusy(true); setError(''); setMessage('');
    try {
      const result = await operation();
      if (success) {
        setMessage(success); setRefresh(value => value + 1);
      }
      return result;
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  function selectSource(item: Source) {
    clear(); setComposing(true); setSource(item); setSlot(item.slotId ?? ''); setReason(item.reason);
    setKind(item.kind === 'swap' ? 'swap' : 'substitution');
  }

  const needsWork = sources.filter(item => item.slotId && ['swap', 'substitution'].includes(item.kind)
    && ['submitted', 'reviewing', 'approved'].includes(item.status)
    && !rows.some(row => row.sourceRequestId === item.id && ['draft', 'submitted'].includes(row.status)));
  const visibleRows = rows.filter(row => group === 'open' ? row.status === 'draft' : group === 'pending'
    ? row.status === 'submitted' : !['draft', 'submitted'].includes(row.status));
  const chosenLesson = lessons.find(item => item.id === slot);
  const chosenOther = lessons.find(item => item.id === other);
  const selectedSemester = new URLSearchParams(window.location.search).get('semesterId');
  const uncovered = affected.filter(({ lesson }) => !selectedSemester || lesson.semesterId === selectedSemester);
  const searchTerm = teacherSearch.trim().toLocaleLowerCase('vi');
  const visibleTeachers = candidates.filter(item => item.id === staff ||
    `${item.fullName} ${item.code ?? ''}`.toLocaleLowerCase('vi').includes(searchTerm));
  function changeDate(value: string) {
    clear(); setRows([]); setSources([]); setLessons([]); setAffected([]); setDate(value);
    if (!value) setLoading(false);
  }

  return <section className="space-y-4" aria-label="Yêu cầu lịch">
    <div className="academic-filters flex flex-wrap items-end justify-between gap-3">
      <label>Ngày điều chỉnh <input className={field} type="date" value={date} disabled={busy}
        onChange={e => changeDate(e.target.value)} /></label>
      {manage && <button className="academic-primary" disabled={!date || busy || loading}
        onClick={() => { clear(); setKind('substitution'); setComposing(true); }}>Tạo phương án</button>}
    </div>
    {workDays.length > 0 && <div className="flex flex-wrap items-center gap-2 text-sm">
      <strong>Ngày có ca cần thay</strong>
      {workDays.map(item => <button key={item.date} className="academic-secondary" aria-pressed={date === item.date}
        disabled={busy} onClick={() => { changeDate(item.date); setGroup('open'); }}>{item.date} · {item.count} ca</button>)}
    </div>}
    <div className="academic-view-switch" role="group" aria-label="Nhóm yêu cầu">
      {([['open', 'Cần xử lý'], ['pending', 'Chờ duyệt'], ['done', 'Đã xử lý']] as const).map(([id, label]) =>
        <button key={id} type="button" disabled={busy} aria-pressed={group === id} onClick={() => { clear(); setGroup(id); }}>{label}</button>)}
    </div>
    {error && <p role="alert" className="text-red-700">{error} <button className="underline" onClick={() => setRefresh(value => value + 1)}>Tải lại</button></p>}
    {message && <p role="status">{message}</p>}
    {loading && <p role="status">Đang tải yêu cầu và ca học.</p>}
    {manage && group === 'open' && <>
      {uncovered.length > 0 && <section className="space-y-2" aria-label="Ca cần dạy thay">
        <h3 className="font-semibold">Ca cần dạy thay</h3>
        <ul className="space-y-2">{uncovered.map(({ lesson, source: leave, canArrange }) => <li key={lesson.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border p-3">
          <span>{describe(lesson)}</span>
          {canArrange ? <button className="academic-secondary" disabled={busy || loading}
            onClick={() => selectSource({ ...leave, slotId: lesson.id })}>Bố trí dạy thay</button> : <span>Ca đã bắt đầu</span>}
        </li>)}</ul>
      </section>}
      <h3 className="font-semibold">Yêu cầu điều chỉnh lịch</h3>
      {!loading && !error && needsWork.length === 0 && <p>Ngày này chưa có yêu cầu cần xử lý.</p>}
      <ul className="space-y-2">{needsWork.map(item => <li key={item.id} className="rounded-lg border p-3">
        {item.kind === 'swap' ? 'Đổi tiết' : 'Yêu cầu lịch'} · {state[item.status] ?? item.status} · {item.reason}
        {item.slotId && lessons.find(lesson => lesson.id === item.slotId) &&
          <p>{describe(lessons.find(lesson => lesson.id === item.slotId)!)}</p>}
        <button className="ml-2 underline" disabled={busy || loading} onClick={() => selectSource(item)}>Lập phương án</button>
      </li>)}</ul>
    </>}
    {manage && composing && <form id="academic-adjustment-form" className="academic-editor grid gap-3 rounded border p-4" onSubmit={async e => {
        e.preventDefault();
        const saved = await act(() => academicRequest<Adjustment>(`adjustments${editing ? '/' + editing.id : ''}?${scope}`, {
          method: editing ? 'PUT' : 'POST', body: JSON.stringify({ slotId: slot, onDate: date,
            otherSlotId: kind === 'swap' ? other : null, substituteStaffId: kind === 'substitution' ? staff : null,
            sourceRequestId: source && source.kind !== 'teacher_leave' ? source.id : null,
            leaveRequestId: source?.kind === 'teacher_leave' ? source.id : null, reason, revision: editing?.revision }),
        }), 'Đã lưu phương án nháp.');
        if (saved) { clear(); setGroup('open'); }
      }}>
        <label>Loại điều chỉnh <select className={field} value={kind} disabled={busy || !!source} onChange={e => { setKind(e.target.value); setOther(''); setStaff(''); }}>
          <option value="substitution">Dạy thay</option><option value="swap">Đổi hai tiết</option>
        </select></label>
        {source && <p>Yêu cầu nguồn: {source.reason} <button type="button" className="underline" disabled={busy} onClick={clear}>Bỏ chọn</button></p>}
        <label>Ca học <select className={field} value={slot} disabled={busy || !!source?.slotId} required onChange={e => {
          setSlot(e.target.value); setStaff(''); setCandidates([]); setTeacherSearch(''); setSearchedTeachers(false);
        }}>
          <option value="">Chọn ca</option>{lessons.filter(item => !source?.staffId || item.originalStaffId === source.staffId)
            .map(item => <option key={item.id} value={item.id}>{describe(item)}</option>)}
        </select></label>
        {kind === 'swap' ? <label>Ca đổi cùng ngày <select className={field} required value={other} onChange={e => setOther(e.target.value)}>
          <option value="">Chọn ca thứ hai</option>{lessons.filter(item => item.id !== slot).map(item =>
            <option key={item.id} value={item.id}>{describe(item)}</option>)}
        </select></label> : <div className="flex flex-wrap gap-2">
          <button type="button" className={`${field} academic-control`} disabled={!slot || busy || loading} onClick={async () => {
            const found = await act(() => academicRead<Teacher[]>(`sessions/${slot}/substitute-candidates?${query}`));
            if (!found) return;
            setCandidates(found); setSearchedTeachers(true);
            if (!found.some(item => item.id === staff)) setStaff('');
          }}>Tìm giáo viên rảnh</button>
          {searchedTeachers && <label>Tìm theo mã hoặc tên
            <input className={field} value={teacherSearch} onChange={e => setTeacherSearch(e.target.value)} />
          </label>}
          <label className="min-w-0 max-w-full">Giáo viên thay <select className={field} required value={staff} onChange={e => setStaff(e.target.value)}>
            <option value="">Chọn giáo viên</option>{visibleTeachers.map(item => <option key={item.id} value={item.id}>
              {item.fullName}{item.sameClass ? ' · Đang dạy lớp này' : ''}{item.sameSubject ? ' · Có phân công môn này' : ''}
            </option>)}
          </select></label>
          {searchedTeachers && visibleTeachers.length === 0 && <p role="status">Không tìm thấy giáo viên phù hợp.</p>}
        </div>}
        <label>Lý do <input className={field} value={reason} maxLength={1000} onChange={e => setReason(e.target.value)} /></label>
        {chosenLesson && <div className="rounded-lg bg-slate-50 p-3 text-sm">
          <p>{describe(chosenLesson)}</p>
          {chosenOther && <p>Ca đổi: {describe(chosenOther)}</p>}
          {staff && <p>Giáo viên thay: {candidates.find(item => item.id === staff)?.fullName}</p>}
        </div>}
        <div className="flex gap-2"><button className="academic-primary" disabled={busy || loading || !slot || (kind === 'swap' ? !other : !staff)}>Lưu phương án nháp</button>
          <button type="button" className="academic-secondary" disabled={busy} onClick={clear}>Hủy</button></div>
      </form>}
    <h3 className="font-semibold">{group === 'open' ? 'Phương án nháp' : group === 'pending' ? 'Phương án chờ duyệt' : 'Lịch sử phương án'}</h3>
    {!loading && !error && visibleRows.length === 0 && <p>Không có phương án phù hợp.</p>}
    <ul className="space-y-2">{visibleRows.map(row => {
      const detail = row.details ? JSON.parse(row.details) as { before: CalendarRow[]; after: CalendarRow[] } : undefined;
      const revocation = row.revocationDetails ? JSON.parse(row.revocationDetails) as { before: CalendarRow[]; after: CalendarRow[] } : undefined;
      const lesson = lessons.find(item => item.id === row.slotId);
      const otherLesson = lessons.find(item => item.id === row.otherSlotId);
      return <li key={row.id} className="space-y-2 rounded border p-3">
        <p>{row.otherSlotId ? 'Đổi tiết' : 'Dạy thay'} · <span className="academic-status" data-active={row.status === 'completed'}>{state[row.status]}</span>
          {lesson && <> · {describe(lesson)}</>}</p>
        {otherLesson && <p>Ca thứ hai: {describe(otherLesson)}</p>}
        {row.substituteName && <p>Giáo viên thay: {row.substituteName}</p>}
        {row.reason && <p>Lý do: {row.reason}</p>}{row.decision && <p>Quyết định: {row.decision}</p>}
        {row.decidedAt && <p>Thời điểm quyết định: {new Date(row.decidedAt).toLocaleString('vi-VN')}</p>}
        <p className="text-sm">Người lập: {row.requesterName} · {new Date(row.createdAt).toLocaleString('vi-VN')}
          {row.reviewerName && ` · Người quyết định: ${row.reviewerName}`}</p>
        {detail && <details><summary>Ca trước và sau điều chỉnh</summary>
          <p>Trước: {detail.before.map(describe).join(' | ')}</p><p>Sau: {detail.after.map(describe).join(' | ')}</p>
        </details>}
        {row.revokedAt && <p>Hủy lúc {new Date(row.revokedAt).toLocaleString('vi-VN')}
          {row.revokedBy && ` · ${row.revokedBy}`}{row.revocationReason && ` · ${row.revocationReason}`}</p>}
        {revocation && <details><summary>Ca trước và sau khi hủy</summary>
          <p>Trước: {revocation.before.map(describe).join(' | ')}</p><p>Sau: {revocation.after.map(describe).join(' | ')}</p>
        </details>}
        {manage && row.status === 'draft' && <>
          <button className={field} disabled={busy} onClick={() => {
            clear(); setComposing(true); setEditing({ id: row.id, revision: row.revision });
            setSlot(row.slotId); setOther(row.otherSlotId ?? ''); setReason(row.reason ?? '');
            setKind(row.otherSlotId ? 'swap' : 'substitution');
            setSource(sources.find(item => item.id === (row.sourceRequestId ?? row.leaveRequestId)));
            if (row.substituteStaffId && row.substituteName) {
              setStaff(row.substituteStaffId); setCandidates([{ id: row.substituteStaffId, fullName: row.substituteName }]);
            }
          }}>Sửa nháp</button>
          <button className={field} disabled={busy} onClick={async () => {
            if (await act(() => academicRequest(`adjustments/${row.id}/submit?${scope}`, { method: 'POST' }), 'Đã gửi duyệt.')) {
              clear(); setGroup('pending');
            }
          }}>Gửi duyệt</button>
        </>}
        {approve && row.status === 'submitted' && <>
          <button className={field} disabled={busy} onClick={() => void act(() =>
            academicRequest(`adjustments/${row.id}/approve?${scope}`, { method: 'POST' }), 'Đã duyệt và cập nhật lịch.')}>Duyệt và cập nhật lịch</button>
          <button className={field} disabled={busy} onClick={() => { setRejecting(row.id); setDecision(''); }}>Từ chối</button>
          {rejecting === row.id && <form onSubmit={async e => {
            e.preventDefault();
            if (await act(() => academicRequest(`adjustments/${row.id}/reject?${scope}`, {
              method: 'POST', body: JSON.stringify({ reason: decision }),
            }), 'Đã từ chối phương án.')) setRejecting(undefined);
          }}>
            <label>Lý do từ chối <input className={field} required value={decision} maxLength={1000} onChange={e => setDecision(e.target.value)} /></label>
            <button className={field} disabled={busy || !decision.trim()}>Xác nhận từ chối</button>
          </form>}
        </>}
      </li>;
    })}</ul>
    {group === 'done' && applied(date, refresh, () => setRefresh(value => value + 1))}
  </section>;
}
