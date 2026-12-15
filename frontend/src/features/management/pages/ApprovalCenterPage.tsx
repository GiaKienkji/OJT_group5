import { useEffect, useState } from 'react';
import { api, Empty, fields, Panel, time, useData, useSave } from '../../tv1/api';
import { priorities, states, type Approval } from '../services/managementApi';
import { useAuth } from '../../../context/AuthContext';
import { academicRequest } from '../../academic/services/classApi';
import { TeacherLeaveReviewQueue } from './TeacherLeaveReviewQueue';
import { AssignmentReviewQueue } from '../../academic/pages/AssignmentReviewQueue';

type TimetableReview = {
  versionId: string;
  schoolId: string;
  schoolName: string;
  semesterId: string;
  semesterName: string;
  academicYear: string;
  versionNo: number;
};

interface ApprovalCenterPageProps {
  initialRequestId?: string;
  onOpenTimetable: (query: URLSearchParams) => void;
}

export const ApprovalCenterPage: React.FC<ApprovalCenterPageProps> = ({
  initialRequestId,
  onOpenTimetable,
}) => {
  const { hasPermission } = useAuth();
  const canReviewTimetable = hasPermission('timetables.approve');
  const [timetableReviews, setTimetableReviews] = useState<TimetableReview[]>();
  const [timetableError, setTimetableError] = useState('');
  const [timetableRefresh, setTimetableRefresh] = useState(0);
  useEffect(() => {
    if (!canReviewTimetable) return;
    const controller = new AbortController();
    setTimetableError('');
    setTimetableReviews(undefined);
    academicRequest<TimetableReview[]>('timetables/review-queue', { signal: controller.signal })
      .then((data) => {
        if (!controller.signal.aborted) setTimetableReviews(data);
      })
      .catch((error) => {
        if (!controller.signal.aborted) setTimetableError(error.message);
      });
    return () => controller.abort();
  }, [canReviewTimetable, timetableRefresh]);

  const { data, status, reload } = useData<Approval[]>('approvals');
  const [tab, setTab] = useState(initialRequestId ? 'all' : 'pending');
  const [query, setQuery] = useState('');
  const delegates = useData<{
    items: { id: string; name: string; reason: string; canRevoke: boolean }[];
    candidates: { id: string; fullName: string }[];
  }>('approvals/delegations');
  const { run, busy } = useSave(() => {
    reload();
    delegates.reload();
  });
  const matches = (item: Approval, key: string) =>
    key === 'all' ||
    (key === 'pending' ? ['pending', 'submitted', 'in_review'].includes(item.status) : item.status === key);
  const list = data
    ?.slice()
    .sort((a, b) => Number(b.id === initialRequestId) - Number(a.id === initialRequestId))
    .filter(
      (item) =>
        matches(item, tab) &&
        [item.title, item.requesterName, item.requestTypeNameVi]
          .join(' ')
          .toLowerCase()
          .includes(query.toLowerCase()),
    );
  return (
    <>
      <div className="tv-between">
        <strong>Hàng đợi chuyên môn</strong>
        <button
          className="tv-btn"
          onClick={() => {
            reload();
            delegates.reload();
            setTimetableRefresh((n) => n + 1);
          }}
        >
          Làm mới
        </button>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {canReviewTimetable && (
          <section
            className="space-y-1.5 rounded-2xl border border-slate-200 bg-white p-3.5 text-xs"
            aria-label="Thời khóa biểu chờ phê duyệt"
          >
            <h3 className="font-semibold text-slate-900">Thời khóa biểu chờ phê duyệt</h3>
            {timetableError && (
              <p className="text-rose-600" role="alert">
                {timetableError}
              </p>
            )}
            {!timetableError && !timetableReviews && (
              <p className="text-slate-500" role="status">
                Đang tải thời khóa biểu.
              </p>
            )}
            {timetableReviews?.length === 0 && (
              <p className="text-slate-500">Chưa có thời khóa biểu cần duyệt.</p>
            )}
            {!!timetableReviews?.length && (
              <ul className="divide-y">
                {timetableReviews.map((review) => (
                  <li
                    key={review.versionId}
                    className="flex flex-wrap items-center justify-between gap-2 py-1.5"
                  >
                    <span>
                      {review.schoolName} · {review.academicYear} · {review.semesterName} · Phiên bản{' '}
                      {review.versionNo}
                    </span>
                    <button
                      type="button"
                      className="rounded border border-slate-300 px-2.5 py-1 hover:bg-slate-50"
                      onClick={() => {
                        const query = new URLSearchParams({
                          schoolId: review.schoolId,
                          semesterId: review.semesterId,
                          versionId: review.versionId,
                        });
                        onOpenTimetable(query);
                      }}
                    >
                      Xét duyệt TKB
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        {hasPermission('workflow.approve') && <TeacherLeaveReviewQueue refresh={timetableRefresh} />}

        {hasPermission('workflow.approve') && <AssignmentReviewQueue refresh={timetableRefresh} />}
      </div>
      <div className="mt-5" />
      <Panel
        title="Hồ sơ"
        action={
          <input
            placeholder="Tìm hồ sơ, người gửi"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        }
      >
        {status}
        {delegates.status}
        {data && (
          <div className="tv-row">
            {['pending', 'approved', 'rejected', 'all'].map((key) => (
              <button key={key} className="tv-btn" aria-pressed={tab === key} onClick={() => setTab(key)}>
                {states[key] || 'Tất cả'} · {data.filter((item) => matches(item, key)).length}
              </button>
            ))}
          </div>
        )}
        {list?.length === 0 && <Empty />}
        {list?.map((item) => (
          <details className="tv-list" key={item.id} open={item.id === initialRequestId || undefined}>
            <summary>
              <strong>{item.title}</strong> · {item.requesterName}　
              <span className="tv-tag">{states[item.status] || item.status}</span>
            </summary>
            <p>
              {item.requestTypeNameVi} · {priorities[item.priority]} · {time(item.createdAt)}
            </p>
            <p>{item.description}</p>
            {item.histories.map((h) => (
              <small key={h.id}>
                {time(h.createdAt)} · {h.actorName} · {states[h.action] || h.action} · {h.note}
              </small>
            ))}
            {delegates.data?.items
              .filter((d) => d.id === item.id)
              .map((d) => (
                <div className="tv-row" key={d.id}>
                  <p>
                    Đã giao {d.name} · {d.reason}
                  </p>
                  {d.canRevoke && (
                    <button
                      disabled={busy}
                      className="tv-btn danger"
                      onClick={() => {
                        if (confirm('Thu hồi ủy quyền hồ sơ?'))
                          void run(() => api('approvals/' + item.id + '/delegate', 'DELETE'));
                      }}
                    >
                      Thu hồi
                    </button>
                  )}
                </div>
              ))}
            {item.canDecide && delegates.data && !delegates.data.items.some((d) => d.id === item.id) && (
              <details className="mt-2">
                <summary>Ủy quyền xử lý</summary>
                {delegates.data.candidates.length === 0 ? (
                  <Empty>Chưa có người nhận đủ quyền.</Empty>
                ) : (
                  <form
                    className="tv-row"
                    onSubmit={(e) => {
                      e.preventDefault();
                      const input = fields(e.currentTarget);
                      if (confirm('Giao quyền xử lý hồ sơ này?'))
                        void run(() => api('approvals/' + item.id + '/delegate', 'PUT', input));
                    }}
                  >
                    <select name="userId" required>
                      <option value="">Chọn người nhận</option>
                      {delegates.data.candidates
                        .filter((c) => c.id !== item.requesterId)
                        .map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.fullName}
                          </option>
                        ))}
                    </select>
                    <input required name="reason" placeholder="Lý do" />
                    <button className="tv-btn" disabled={busy}>
                      Ủy quyền
                    </button>
                  </form>
                )}
              </details>
            )}
            {item.canDecide && (
              <form
                className="tv-row mt-4"
                onSubmit={(event) => {
                  event.preventDefault();
                  const input = fields(event.currentTarget);
                  if (confirm('Xác nhận quyết định cho hồ sơ này?'))
                    void run(() => api('approvals/' + item.id + '/decision', 'POST', input));
                }}
              >
                <select name="decision" required>
                  <option value="">Chọn quyết định</option>
                  <option value="approved">Phê duyệt</option>
                  <option value="rejected">Từ chối</option>
                </select>
                <input required name="note" placeholder="Ý kiến xét duyệt" />
                <button className="tv-btn primary" disabled={busy}>
                  Xác nhận
                </button>
              </form>
            )}
          </details>
        ))}
      </Panel>
    </>
  );
};
