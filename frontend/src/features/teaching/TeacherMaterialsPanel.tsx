import { FormEvent, useCallback, useEffect, useState } from 'react';
import { BookOpen, Plus, RefreshCw, Trash2 } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface StudyMaterialDto {
  id: string;
  title: string;
  subject: string;
  chapter: string;
  type: string;
  teacherName: string;
  className: string;
  summary: string;
  url?: string | null;
  updatedAt: string;
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

export function TeacherMaterialsPanel() {
  const [items, setItems] = useState<StudyMaterialDto[]>([]);
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('Toán');
  const [chapter, setChapter] = useState('');
  const [type, setType] = useState('outline');
  const [summary, setSummary] = useState('');
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch(`${API_BASE}/campus/materials`, { headers: authHeaders() });
      if (res.ok) setItems(await res.json());
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const handlePublish = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    setError('');
    setNotice('');
    try {
      const res = await fetch(`${API_BASE}/campus/materials`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          title: title.trim(),
          subject: subject.trim(),
          chapter: chapter.trim() || 'Tài liệu bổ sung',
          type,
          summary: summary.trim() || title.trim(),
          url: url.trim() || null,
        }),
      });
      if (!res.ok) {
        const b = await res.json().catch(() => ({}));
        throw new Error(b.error || 'Không thể đăng tài liệu.');
      }
      setTitle('');
      setChapter('');
      setSummary('');
      setUrl('');
      setNotice('Đã đăng tài liệu mới lên Kho Tài liệu Học sinh!');
      await load();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Lỗi đăng tài liệu');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`${API_BASE}/campus/materials/${id}`, { method: 'DELETE', headers: authHeaders() });
    await load();
  };

  return (
    <section className="grid gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-emerald-600" />
            Đăng tải Tài liệu Học tập (Kho Tài liệu Học sinh)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Tài liệu giáo viên đăng tại đây sẽ hiển thị ngay trong mục Kho tài liệu trên Cổng Học sinh.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void load()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      {notice && <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs font-semibold text-emerald-800">{notice}</div>}
      {error && <div className="rounded-lg bg-rose-50 border border-rose-200 px-3 py-2 text-xs font-semibold text-rose-800">{error}</div>}

      <form onSubmit={handlePublish} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5 bg-slate-50 p-3.5 rounded-xl border border-slate-200">
        <input
          type="text"
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Tiêu đề tài liệu *"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
        <input
          type="text"
          required
          value={subject}
          onChange={(e) => setSubject(e.target.value)}
          placeholder="Môn học (VD: Toán, Ngữ văn...)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
        <select
          value={type}
          onChange={(e) => setType(e.target.value)}
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        >
          <option value="outline">Đề cương ôn tập</option>
          <option value="slide">Slide bài giảng</option>
          <option value="worksheet">Phiếu bài tập</option>
          <option value="past_exam">Đề thi tham khảo</option>
          <option value="video">Video bài giảng</option>
        </select>
        <input
          type="text"
          value={chapter}
          onChange={(e) => setChapter(e.target.value)}
          placeholder="Chương / Chuyên đề"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
        <input
          type="url"
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="Link tài liệu / PDF / Drive (tùy chọn)"
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
        <input
          type="text"
          value={summary}
          onChange={(e) => setSummary(e.target.value)}
          placeholder="Tóm tắt nội dung chính..."
          className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"
        />
        <div className="sm:col-span-2 lg:col-span-3 flex justify-end">
          <button
            type="submit"
            disabled={saving || !title.trim()}
            className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <Plus className="h-3.5 w-3.5" />
            {saving ? 'Đang đăng...' : 'Đăng lên Kho tài liệu'}
          </button>
        </div>
      </form>

      {items.length > 0 && (
        <ul className="divide-y divide-slate-100 border border-slate-200 rounded-xl">
          {items.map((m) => (
            <li key={m.id} className="p-3 flex items-center justify-between gap-3 text-xs">
              <div>
                <div className="font-bold text-slate-900">{m.title}</div>
                <div className="text-slate-500">{m.subject} · {m.chapter} · {m.teacherName} · {m.updatedAt}</div>
              </div>
              <button
                type="button"
                onClick={() => void handleDelete(m.id)}
                className="p-1.5 rounded-lg text-rose-600 hover:bg-rose-50"
                title="Xóa tài liệu"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
