import { useState } from 'react';
import { LockKeyhole, UserRound } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { academicRequest, changeAccountPassword, downloadFile, Grade } from '../services/classApi';

const field = 'rounded border border-slate-300 px-3 py-2 disabled:opacity-50';

export function AcademicAccount() {
  const { user } = useAuth();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  return <div className="academic-account">
    <section className="academic-surface min-w-0 space-y-4">
      <h2 className="academic-account-heading"><UserRound aria-hidden="true" /> Thông tin tài khoản</h2>
      <dl className="academic-account-info text-sm">
        <div><dt>Họ và tên</dt><dd>{user?.fullName}</dd></div>
        <div><dt>Email đăng nhập</dt><dd className="break-all">{user?.email}</dd></div>
        <div><dt>Vai trò</dt><dd>Giáo vụ</dd></div>
        <div><dt>Trường của tài khoản</dt><dd>{user?.schoolName || 'Chưa xác định'}</dd></div>
      </dl>
    </section>
    <section className="academic-surface min-w-0 space-y-4">
    <h2 className="academic-account-heading"><LockKeyhole aria-hidden="true" /> Đổi mật khẩu</h2>
    <form className="grid gap-4" onSubmit={async event => {
      event.preventDefault(); setError(''); setMessage('');
      const form = event.currentTarget;
      const data = new FormData(form);
      if (data.get('new') !== data.get('confirm')) { setError('Mật khẩu xác nhận chưa khớp.'); return; }
      setBusy(true);
      try {
        await changeAccountPassword(String(data.get('current')), String(data.get('new')));
        form.reset(); setMessage('Đã đổi mật khẩu.');
      } catch (err) { setError((err as Error).message); }
      finally { setBusy(false); }
    }}>
      <label className="grid">Mật khẩu hiện tại <input className="w-full" required type="password" autoComplete="current-password" name="current" /></label>
      <label className="grid">Mật khẩu mới <input className="w-full" required type="password" autoComplete="new-password" name="new" /></label>
      <label className="grid">Xác nhận mật khẩu mới <input className="w-full" required type="password" autoComplete="new-password" name="confirm" /></label>
      {error && <p role="alert" className="text-sm text-red-800">{error}</p>}
      {message && <p role="status" className="text-sm text-teal-800">{message}</p>}
      <div className="academic-account-actions">
        <button className="academic-primary" disabled={busy}>{busy ? 'Đang cập nhật…' : 'Đổi mật khẩu'}</button>
      </div>
    </form>
    </section>
  </div>;
}

type Preview = { valid: boolean; rows: { line: number; code: string; name: string; status: string; error?: string }[] };
export function StudentImport({ schoolId, onImported }: { schoolId: string; onImported: () => void }) {
  const [csv, setCsv] = useState('');
  const [preview, setPreview] = useState<Preview>();
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  async function run(commit: boolean) {
    setBusy(true); setError(''); setMessage('');
    try {
      const endpoint = `students/import${commit ? '' : '/preview'}?schoolId=${schoolId}`;
      const options = { method: 'POST', body: JSON.stringify({ csv }) };
      if (commit) {
        const result = await academicRequest<{ imported: number }>(endpoint, options);
        setMessage(`Đã nhập ${result.imported} học sinh.`); setPreview(undefined); setCsv(''); onImported();
      } else setPreview(await academicRequest<Preview>(endpoint, options));
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <section className="academic-editor space-y-3" aria-label="Nhập danh sách học sinh">
    <h2 className="font-semibold">Chọn tệp nhập học sinh</h2>
    <button type="button" className="academic-secondary" onClick={() => downloadFile(new Blob([
      '\uFEFFstudent_code,full_name,date_of_birth,admitted_on,status\r\nHS-DEMO-01,Nguyễn Văn Mẫu,2013-05-01,2026-09-01,enrolled\r\n',
    ], { type: 'text/csv;charset=utf-8' }), 'mau-hoc-sinh.csv')}>Tải mẫu CSV</button>
    <label className="block">Tệp CSV <input type="file" accept=".csv,text/csv" disabled={busy} onChange={async event => {
      const file = event.target.files?.[0];
      setCsv(''); setPreview(undefined); setMessage(''); setError('');
      if (!file) return;
      if (file.size > 800_000) { setError('Tệp vượt giới hạn dung lượng.'); return; }
      try { setCsv(await file.text()); } catch { setError('Không đọc được tệp CSV.'); }
    }} /></label>
    <button type="button" className="academic-secondary" disabled={busy || !csv} onClick={() => void run(false)}>Xem trước</button>
    {preview && <div className="rounded-lg bg-slate-50 p-3">
      <h3 className="font-semibold">Kiểm tra dữ liệu</h3>
      <p className="text-sm">{preview.valid ? 'Các dòng đã hợp lệ.' : 'Sửa các dòng báo lỗi trong tệp rồi chọn lại.'}</p>
      <ul>{preview.rows.map(item => <li key={item.line} className={item.error ? 'text-red-800' : ''}>
        Dòng {item.line} · {item.code} · {item.name} · {item.error ?? item.status}
      </li>)}</ul>
    </div>}
    {preview?.valid && <button type="button" className="academic-primary" disabled={busy} onClick={() => void run(true)}>Nhập toàn bộ</button>}
    {error && <p role="alert">{error}</p>}{message && <p role="status">{message}</p>}
  </section>;
}

export function GradeLevelManager({ schoolId, grades, allowedGrades, refresh }: {
  schoolId: string; grades: Grade[]; allowedGrades: number[]; refresh: () => void;
}) {
  const [editing, setEditing] = useState<Grade | null>(null);
  const [grade, setGrade] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const availableGrades = allowedGrades.filter(number => grades.every(item => item.gradeNumber !== number));

  async function saveGrade() {
    if (grade == null || !availableGrades.includes(grade) || busy) return;
    setBusy(true); setError('');
    try {
      const endpoint = editing ? `grade-levels/${editing.id}` : 'grade-levels';
      await academicRequest(`${endpoint}?schoolId=${schoolId}`, {
        method: editing ? 'PUT' : 'POST', body: JSON.stringify({ gradeNumber: grade }),
      });
      setEditing(null); setGrade(null); refresh();
    } catch (err) { setError((err as Error).message); }
    finally { setBusy(false); }
  }
  return <details className="academic-surface academic-grade-manager">
    <summary>Khối lớp của trường</summary>
    {grades.length > 0 ? <ul className="flex flex-wrap gap-2" aria-label="Khối lớp hiện có">
      {grades.map(item => <li key={item.id} className="flex items-center gap-2 rounded-lg bg-teal-50 px-3 py-1.5 text-sm font-semibold text-teal-800">
        Khối {item.gradeNumber}
        {availableGrades.length > 0 && <button type="button" className="underline" disabled={busy}
          aria-label={`Sửa khối ${item.gradeNumber}`}
          onClick={() => { setEditing(item); setGrade(null); setError(''); }}>Sửa</button>}
      </li>)}
    </ul> : <p className="text-sm text-slate-600">Trường chưa có khối lớp.</p>}
    {availableGrades.length > 0 && <form className="academic-grade-form" onSubmit={event => { event.preventDefault(); void saveGrade(); }}>
      <label className="grid">{editing ? `Đổi khối ${editing.gradeNumber} thành` : 'Khối muốn thêm'}
        <select className={field} required disabled={busy} value={grade ?? ''}
          onChange={event => setGrade(event.target.value ? Number(event.target.value) : null)}>
          <option value="">Chọn khối lớp</option>
          {availableGrades.map(number => <option key={number} value={number}>Khối {number}</option>)}
        </select>
      </label>
      <button className="academic-primary" disabled={busy || grade == null}>{editing ? 'Lưu khối' : 'Thêm khối'}</button>
      {editing && <button type="button" className="academic-secondary" disabled={busy}
        onClick={() => { setEditing(null); setGrade(null); setError(''); }}>Hủy sửa</button>}
    </form>}
    {error && <p role="alert">{error}</p>}
  </details>;
}
