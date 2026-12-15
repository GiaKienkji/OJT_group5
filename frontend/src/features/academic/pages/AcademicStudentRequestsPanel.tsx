import { useCallback, useEffect, useState } from 'react';
import { CalendarClock, CheckCircle2, FileCheck2, RefreshCw, UserCheck, XCircle } from 'lucide-react';

const API_BASE = (import.meta.env.VITE_API_BASE_URL ?? '/api').replace(/\/$/, '');

interface ExamPostponementItem {
  id: string;
  studentId: string;
  studentName: string;
  className: string;
  examTitle: string;
  subjectCode: string;
  subjectName: string;
  originalExamDate: string;
  reasonCategory: string;
  reason: string;
  parentPhone?: string | null;
  attachmentFileName?: string | null;
  status: string;
  statusTextVi: string;
  makeupExamDate?: string | null;
  makeupRoomName?: string | null;
  reviewerNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
}

interface DocumentRequestItem {
  id: string;
  requestCode: string;
  serviceCode: string;
  serviceTitle: string;
  studentName: string;
  studentCode: string;
  className: string;
  purpose: string;
  quantity: number;
  deliveryMethod: string;
  appointmentDate?: string | null;
  appointmentTimeSlot?: string | null;
  status: string;
  statusTextVi: string;
  documentNumber?: string | null;
  createdAt: string;
}

interface ProfileUpdateItem {
  id: string;
  studentId: string;
  studentCode: string;
  studentName: string;
  className: string;
  requestContent: string;
  reason: string;
  status: string;
  statusTextVi: string;
  reviewedBy: string;
  note: string;
  createdAt: string;
  reviewedAt?: string | null;
}

function authHeaders(): Record<string, string> {
  const token = localStorage.getItem('soms_access_token');
  const h: Record<string, string> = { 'Content-Type': 'application/json' };
  if (token) h.Authorization = `Bearer ${token}`;
  return h;
}

function statusBadge(status: string, textVi: string) {
  if (status === 'approved' || status === 'completed') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700 border border-emerald-200">
        <CheckCircle2 className="h-3.5 w-3.5" /> {textVi}
      </span>
    );
  }
  if (status === 'rejected') {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 text-xs font-bold text-rose-700 border border-rose-200">
        <XCircle className="h-3.5 w-3.5" /> {textVi}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-700 border border-amber-200">
      {textVi || 'Chờ xử lý'}
    </span>
  );
}

export function AcademicStudentRequestsPanel() {
  const [tab, setTab] = useState<'exam' | 'document' | 'profile'>('exam');
  const [examPostponements, setExamPostponements] = useState<ExamPostponementItem[]>([]);
  const [documentRequests, setDocumentRequests] = useState<DocumentRequestItem[]>([]);
  const [profileUpdates, setProfileUpdates] = useState<ProfileUpdateItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [makeupDateDrafts, setMakeupDateDrafts] = useState<Record<string, string>>({});
  const [makeupRoomDrafts, setMakeupRoomDrafts] = useState<Record<string, string>>({});
  const [noteDrafts, setNoteDrafts] = useState<Record<string, string>>({});

  const loadInbox = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/academic`, { headers: authHeaders() });
      if (!res.ok) throw new Error(`Không thể tải hồ sơ học sinh (${res.status})`);
      const data = await res.json();
      setExamPostponements(Array.isArray(data.examPostponements) ? data.examPostponements : []);
      setDocumentRequests(Array.isArray(data.documentRequests) ? data.documentRequests : []);
      setProfileUpdates(Array.isArray(data.profileUpdates) ? data.profileUpdates : []);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi tải dữ liệu');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInbox();
  }, [loadInbox]);

  const handleReviewExam = async (item: ExamPostponementItem, approve: boolean) => {
    const makeupDate = makeupDateDrafts[item.id]?.trim() || '';
    const makeupRoom = makeupRoomDrafts[item.id]?.trim() || '';
    if (approve && (!makeupDate || !makeupRoom)) {
      setError('Vui lòng nhập đầy đủ Ngày giờ thi bù và Phòng thi bù trước khi duyệt đơn hoãn thi.');
      return;
    }

    setBusyId(item.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/exam-postponements/${item.id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          approve,
          makeupExamDate: approve ? makeupDate : null,
          makeupRoomName: approve ? makeupRoom : null,
          reviewerNote: noteDrafts[item.id]?.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Không thể cập nhật (${res.status})`);
      setMessage(approve ? `Đã duyệt đơn hoãn thi môn ${item.subjectName} của ${item.studentName}.` : `Đã từ chối đơn hoãn thi môn ${item.subjectName}.`);
      await loadInbox();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi duyệt đơn hoãn thi');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewDocument = async (item: DocumentRequestItem, approve: boolean) => {
    setBusyId(item.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/document-requests/${encodeURIComponent(item.id)}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          approve,
          note: noteDrafts[item.id]?.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Không thể cập nhật (${res.status})`);
      setMessage(approve ? `Đã hoàn tất & cấp giấy tờ cho mã hồ sơ ${item.requestCode}.` : `Đã từ chối hồ sơ ${item.requestCode}.`);
      await loadInbox();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi xử lý thủ tục một cửa');
    } finally {
      setBusyId(null);
    }
  };

  const handleReviewProfile = async (item: ProfileUpdateItem, approve: boolean) => {
    setBusyId(item.id);
    setMessage('');
    setError('');
    try {
      const res = await fetch(`${API_BASE}/staff/student-requests/profile-updates/${item.id}/review`, {
        method: 'POST',
        headers: authHeaders(),
        body: JSON.stringify({
          approve,
          note: noteDrafts[item.id]?.trim() || undefined,
        }),
      });
      const payload = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(payload.error || `Không thể cập nhật (${res.status})`);
      setMessage(approve ? `Đã duyệt đề xuất hồ sơ của ${item.studentName}.` : `Đã từ chối đề xuất hồ sơ của ${item.studentName}.`);
      await loadInbox();
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Lỗi khi duyệt đề xuất hồ sơ');
    } finally {
      setBusyId(null);
    }
  };

  const pendingExam = examPostponements.filter(x => x.status === 'pending' || x.status === 'reviewing').length;
  const pendingDoc = documentRequests.filter(x => x.status === 'processing' || x.status === 'pending').length;
  const pendingProfile = profileUpdates.filter(x => x.status === 'pending').length;

  return (
    <section className="academic-surface space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Tiếp nhận &amp; Xét duyệt Đơn từ Học sinh (Giáo vụ)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Xử lý trực tiếp Đơn xin hoãn thi, Thủ tục hành chính một cửa và Đề xuất đính chính hồ sơ / đổi ảnh thẻ từ Cổng Học sinh.
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadInbox()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Làm mới
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        <button
          type="button"
          onClick={() => setTab('exam')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'exam' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <CalendarClock className="h-4 w-4" />
          Đơn xin hoãn thi ({examPostponements.length})
          {pendingExam > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'exam' ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'}`}>
              {pendingExam} chờ
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('document')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'document' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <FileCheck2 className="h-4 w-4" />
          Thủ tục một cửa ({documentRequests.length})
          {pendingDoc > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'document' ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'}`}>
              {pendingDoc} chờ
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-xs font-bold transition ${
            tab === 'profile' ? 'bg-blue-600 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
          }`}
        >
          <UserCheck className="h-4 w-4" />
          Đính chính hồ sơ / Ảnh thẻ ({profileUpdates.length})
          {pendingProfile > 0 && (
            <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${tab === 'profile' ? 'bg-white text-blue-700' : 'bg-amber-500 text-white'}`}>
              {pendingProfile} chờ
            </span>
          )}
        </button>
      </div>

      {message && (
        <div role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-semibold text-emerald-800">
          {message}
        </div>
      )}
      {error && (
        <div role="alert" className="rounded-lg border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-800">
          {error}
        </div>
      )}

      {loading ? (
        <p className="text-xs text-slate-500 py-3">Đang tải danh sách đơn từ học sinh...</p>
      ) : tab === 'exam' ? (
        examPostponements.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">Chưa có đơn xin hoãn thi / thi bù nào từ học sinh.</p>
        ) : (
          <div className="grid gap-3">
            {examPostponements.map(item => {
              const isPending = item.status === 'pending' || item.status === 'reviewing';
              return (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-slate-900">{item.studentName}</span>
                        <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">{item.className}</span>
                        <span className="text-xs font-semibold text-slate-700">
                          {item.subjectName} — {item.examTitle}
                        </span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ngày thi gốc: <strong className="text-slate-800">{item.originalExamDate}</strong>
                        {item.parentPhone ? ` · SĐT phụ huynh: ${item.parentPhone}` : ''}
                      </p>
                    </div>
                    {statusBadge(item.status, item.statusTextVi)}
                  </div>

                  <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">
                    <span className="font-semibold text-slate-900">Lý do ({item.reasonCategory}):</span> {item.reason}
                  </p>

                  {isPending ? (
                    <div className="flex flex-wrap items-end gap-2 pt-1">
                      <label className="grid gap-1 text-[11px] font-semibold text-slate-600">
                        Lịch thi bù dự kiến
                        <input
                          type="text"
                          placeholder="VD: 28/12/2026 (08:00)"
                          value={makeupDateDrafts[item.id] ?? ''}
                          onChange={e => setMakeupDateDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <label className="grid gap-1 text-[11px] font-semibold text-slate-600">
                        Phòng thi bù
                        <input
                          type="text"
                          placeholder="VD: Phòng A201"
                          value={makeupRoomDrafts[item.id] ?? ''}
                          onChange={e => setMakeupRoomDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="w-36 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <label className="grid gap-1 flex-1 min-w-[180px] text-[11px] font-semibold text-slate-600">
                        Ghi chú Giáo vụ
                        <input
                          type="text"
                          placeholder="Ghi chú duyệt hoặc lý do từ chối..."
                          value={noteDrafts[item.id] ?? ''}
                          onChange={e => setNoteDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewExam(item, true)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Duyệt &amp; Xếp lịch bù
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewExam(item, false)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Từ chối
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-xs text-slate-600 space-y-0.5">
                      {item.makeupExamDate && (
                        <p>Lịch thi bù: <strong>{item.makeupExamDate}</strong> {item.makeupRoomName ? `• ${item.makeupRoomName}` : ''}</p>
                      )}
                      {item.reviewerNote && <p className="italic">Ghi chú Giáo vụ: {item.reviewerNote}</p>}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : tab === 'document' ? (
        documentRequests.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">Chưa có hồ sơ thủ tục một cửa nào từ học sinh.</p>
        ) : (
          <div className="grid gap-3">
            {documentRequests.map(item => {
              const isPending = item.status === 'processing' || item.status === 'pending';
              return (
                <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-xs font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
                          {item.requestCode}
                        </span>
                        <span className="font-bold text-sm text-slate-900">{item.serviceTitle}</span>
                      </div>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Học sinh: <strong className="text-slate-800">{item.studentName}</strong> ({item.studentCode} · {item.className})
                        · Số lượng: <strong>{item.quantity}</strong> · Hình thức: <strong>{item.deliveryMethod === 'digital' ? 'Bản điện tử' : 'Nhận trực tiếp'}</strong>
                      </p>
                    </div>
                    {statusBadge(item.status, item.statusTextVi)}
                  </div>

                  <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">
                    <span className="font-semibold text-slate-900">Mục đích sử dụng:</span> {item.purpose}
                  </p>

                  {isPending && (
                    <div className="flex flex-wrap items-end gap-2 pt-1">
                      <label className="grid gap-1 flex-1 min-w-[200px] text-[11px] font-semibold text-slate-600">
                        Ghi chú ký duyệt / hướng dẫn nhận
                        <input
                          type="text"
                          placeholder="VD: Đã ký số và phát hành bản điện tử..."
                          value={noteDrafts[item.id] ?? ''}
                          onChange={e => setNoteDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                        />
                      </label>
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewDocument(item, true)}
                          className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Ký duyệt &amp; Hoàn tất
                        </button>
                        <button
                          type="button"
                          disabled={busyId === item.id}
                          onClick={() => void handleReviewDocument(item, false)}
                          className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                        >
                          Từ chối
                        </button>
                      </div>
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )
      ) : tab === 'profile' ? (
        profileUpdates.length === 0 ? (
          <p className="text-xs text-slate-500 py-3">Chưa có đề xuất đính chính hồ sơ / đổi ảnh thẻ nào từ học sinh.</p>
        ) : (
        <div className="grid gap-3">
          {profileUpdates.map(item => {
            const isPending = item.status === 'pending';
            return (
              <article key={item.id} className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-bold text-sm text-slate-900">{item.studentName}</span>
                      {item.studentCode && (
                        <span className="font-mono text-[11px] font-bold text-slate-600">{item.studentCode}</span>
                      )}
                      <span className="rounded bg-blue-100 px-2 py-0.5 text-[11px] font-bold text-blue-800">{item.className}</span>
                    </div>
                    <p className="text-xs font-semibold text-slate-800 mt-1">{item.requestContent}</p>
                  </div>
                  {statusBadge(item.status, item.statusTextVi)}
                </div>

                {item.reason && (
                  <p className="text-xs text-slate-700 bg-white rounded-lg border border-slate-200 px-3 py-2">
                    <span className="font-semibold text-slate-900">Chi tiết / Lý do:</span> {item.reason}
                  </p>
                )}

                {isPending ? (
                  <div className="flex flex-wrap items-end gap-2 pt-1">
                    <label className="grid gap-1 flex-1 min-w-[200px] text-[11px] font-semibold text-slate-600">
                      Ghi chú xử lý của Phòng Giáo vụ
                      <input
                        type="text"
                        placeholder="VD: Đã đối chiếu hồ sơ gốc và cập nhật lên hệ thống..."
                        value={noteDrafts[item.id] ?? ''}
                        onChange={e => setNoteDrafts(prev => ({ ...prev, [item.id]: e.target.value }))}
                        className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs text-slate-900"
                      />
                    </label>
                    <div className="flex gap-2">
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleReviewProfile(item, true)}
                        className="rounded-lg bg-emerald-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                      >
                        Duyệt cập nhật
                      </button>
                      <button
                        type="button"
                        disabled={busyId === item.id}
                        onClick={() => void handleReviewProfile(item, false)}
                        className="rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-50"
                      >
                        Từ chối
                      </button>
                    </div>
                  </div>
                ) : (
                  item.note && <p className="text-xs text-slate-600 italic">Phản hồi ({item.reviewedBy}): {item.note}</p>
                )}
              </article>
            );
          })}
        </div>
        )
      ) : null}
    </section>
  );
}
