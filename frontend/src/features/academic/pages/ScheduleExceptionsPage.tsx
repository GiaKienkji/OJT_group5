import { useEffect, useState } from 'react';
import { academicRequest, School } from '../services/classApi';

type ScheduleSchool = School & { today: string };
type Room = { id: string; code: string };
type Exception = { id: string; onDate: string; roomId: string | null; startsAt: string | null; endsAt: string | null; reason: string };
type Preview = { affected: { id: string; kind: string; classCode: string; subjectName: string }[]; blocked: boolean;
  hasAdjustment: boolean; finalizedAttendance: boolean };
const field = 'rounded border border-slate-300 px-3 py-2';

export function ScheduleExceptionsPage() {
  const [schools, setSchools] = useState<ScheduleSchool[]>([]);
  const [schoolId, setSchoolId] = useState('');
  const [error, setError] = useState('');
  useEffect(() => {
    const abort = new AbortController();
    academicRequest<ScheduleSchool[]>('events/context', { signal: abort.signal }).then(items => {
      if (abort.signal.aborted) return;
      setSchools(items);
      setSchoolId(items.length === 1 ? items[0].id : '');
    }).catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, []);
  const school = schools.find(item => item.id === schoolId);
  return <section className="academic-surface space-y-4">
    {error && <p role="alert">{error}</p>}
    <label className="grid max-w-sm gap-1">Trường
      <select className={field} value={schoolId} onChange={event => setSchoolId(event.target.value)}>
        <option value="">Chọn trường</option>
        {schools.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
      </select>
    </label>
    {school && <SchoolExceptions key={school.id} school={school} />}
  </section>;
}

function SchoolExceptions({ school }: { school: ScheduleSchool }) {
  const [date, setDate] = useState(school.today);
  const [roomId, setRoomId] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [reason, setReason] = useState('');
  const [preview, setPreview] = useState<Preview>();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [rows, setRows] = useState<Exception[]>([]);
  const [refresh, setRefresh] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const scope = 'schoolId=' + school.id;
  useEffect(() => {
    const abort = new AbortController();
    async function load() {
      const [rooms, rows] = await Promise.all([
        academicRequest<Room[]>('schedule-exceptions/rooms?' + scope, { signal: abort.signal }),
        academicRequest<Exception[]>('schedule-exceptions?' + scope + '&from=' + date + '&to=' + date, { signal: abort.signal }),
      ]);
      if (!abort.signal.aborted) { setRooms(rooms); setRows(rows); }
    }
    setRows([]);
    if (date) void load().catch(err => { if (!abort.signal.aborted) setError(err.message); });
    return () => abort.abort();
  }, [date, scope, refresh]);

  async function submit(commit: boolean) {
    if (commit && !preview) return;
    setBusy(true); setError(''); setNotice('');
    const input = { onDate: date, roomId: roomId || null, reason,
      startsAt: roomId ? startsAt + ':00' : null, endsAt: roomId ? endsAt + ':00' : null };
    try {
      const path = 'schedule-exceptions' + (commit ? '' : '/preview');
      const result = await academicRequest<Preview>(path + '?' + scope, { method: 'POST', body: JSON.stringify(input) });
      if (commit) { setPreview(undefined); setRefresh(value => value + 1); setNotice('Đã lưu ngoại lệ lịch.'); }
      else setPreview(result);
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }

  return <>
    <form className="academic-editor" onChange={() => setPreview(undefined)}
      onSubmit={event => { event.preventDefault(); void submit(false); }}>
      <fieldset className="academic-filters" disabled={busy}>
      <label className="grid gap-1">Ngày theo giờ trường<input className={field} type="date" min={school.today} required value={date}
        onChange={event => setDate(event.target.value)} /></label>
      <label className="grid gap-1">Phạm vi<select className={field} value={roomId} onChange={event => setRoomId(event.target.value)}>
        <option value="">Ngày nghỉ toàn trường</option>
        {rooms.map(room => <option key={room.id} value={room.id}>Khóa phòng {room.code}</option>)}
      </select></label>
      {roomId && <>
        <label className="grid gap-1">Bắt đầu<input type="time" className={field} required value={startsAt} onChange={event => setStartsAt(event.target.value)} /></label>
        <label className="grid gap-1">Kết thúc<input type="time" className={field} required value={endsAt} onChange={event => setEndsAt(event.target.value)} /></label>
      </>}
      <label className="grid gap-1">Lý do<input className={field} value={reason} required maxLength={500}
        onChange={event => setReason(event.target.value)} /></label>
      <button className="academic-primary">Xem ca bị ảnh hưởng</button>
      </fieldset>
    </form>
    {error && <p role="alert">{error}</p>}
    {notice && <p role="status">{notice}</p>}
    {preview && <div className="academic-editor space-y-2">
      <p>{preview.affected.length} ca bị ảnh hưởng.</p>
      <ul>{preview.affected.map(item => <li key={item.kind + item.id}>{item.classCode} · {item.subjectName}</li>)}</ul>
      {preview.blocked ? <p>Hãy xử lý ca công bố, điều chỉnh hoặc điểm danh đã chốt trước.</p>
        : <button className="academic-primary" type="button" disabled={busy} onClick={() => void submit(true)}>Xác nhận ngoại lệ</button>}
    </div>}
    <h2 className="academic-section-title">Ngoại lệ đã lưu trong ngày</h2>
    {rows.length ? <ul>{rows.map(row => <li key={row.id}>
      {row.roomId ? (rooms.find(room => room.id === row.roomId)?.code ?? 'Phòng') + ' · ' + row.startsAt + '–' + row.endsAt : 'Ngày nghỉ toàn trường'}
      {' · '}{row.reason}
    </li>)}</ul> : <p className="academic-empty">Chưa có ngoại lệ trong ngày đã chọn.</p>}
  </>;
}
