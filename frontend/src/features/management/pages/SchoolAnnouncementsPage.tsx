import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, Empty, fields, Panel, time, type Setting, useData, useSave } from '../../tv1/api';
import { priorities, type Announcement } from '../services/managementApi';

export function SchoolAnnouncementsPage({ initialId }: { initialId?: string }) {
  const { user, hasPermission } = useAuth();
  const base = 'management/announcements';
  const { data, status, reload } = useData<Announcement[]>(base + '?schoolId=' + user?.schoolId);
  const { run, busy } = useSave(reload);
  const [content, setContent] = useState('');
  const templates = useData<Setting[]>('tv1/settings/templates');
  const publish = hasPermission('announcements.publish_school');
  return (
    <>
      {publish && (
        <Panel title="Soạn thông báo">
          <form
            className="tv-form"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const input = fields(form);
              if (confirm('Phát hành thông báo tới nhóm đã chọn?'))
                void run(async () => {
                  const result = await api<Announcement>(base, 'POST', {
                    ...input,
                    schoolId: user?.schoolId,
                  });
                  form.reset();
                  setContent('');
                  window.dispatchEvent(new Event('tv1:updated'));
                  return 'Đã phát hành tới ' + result.totalTargetCount + ' tài khoản.';
                });
            }}
          >
            <label className="wide">
              Tiêu đề
              <input required name="title" maxLength={250} />
            </label>
            <label>
              Người nhận
              <select name="targetAudience" required>
                <option value="">Chọn nhóm</option>
                <option value="all">Toàn trường</option>
                <option value="students">Học sinh</option>
                <option value="parents">Phụ huynh</option>
                <option value="teachers">Giáo viên và cán bộ</option>
              </select>
            </label>
            <label>
              Mức độ
              <select name="priority">
                <option value="normal">Thông thường</option>
                <option value="important">Quan trọng</option>
                <option value="urgent">Khẩn</option>
              </select>
            </label>
            {templates.status}
            {!!templates.data?.length && (
              <label className="wide">
                Mẫu thông báo
                <select
                  defaultValue=""
                  onChange={(e) => {
                    const item = templates.data?.find((t) => t.id === e.target.value);
                    if (item) setContent(JSON.parse(item.data).content);
                  }}
                >
                  <option value="">Chọn mẫu</option>
                  {templates.data.map((t) => {
                    const template = JSON.parse(t.data);
                    return (
                      template.status === 'Hoạt động' && (
                        <option key={t.id} value={t.id}>
                          {template.name}
                        </option>
                      )
                    );
                  })}
                </select>
              </label>
            )}
            <label className="wide">
              Nội dung
              <textarea
                name="content"
                value={content}
                onChange={(e) => setContent(e.target.value)}
                required
              />
            </label>
            <button className="tv-btn primary" disabled={busy}>
              {busy ? 'Đang xử lý…' : 'Phát hành'}
            </button>
          </form>
        </Panel>
      )}
      <Panel
        title="Đã phát hành"
        action={
          <button className="tv-btn" onClick={reload}>
            Làm mới
          </button>
        }
      >
        {status}
        {data?.length === 0 && <Empty />}
        {data
          ?.slice()
          .sort((a, b) => Number(b.id === initialId) - Number(a.id === initialId))
          .map((item) => {
            const unread = item.totalTargetCount - item.readCount;
            const rate = item.totalTargetCount
              ? Math.round((1000 * item.readCount) / item.totalTargetCount) / 10
              : 0;
            const path = base + '/' + item.id;
            return (
              <article key={item.id} className="tv-list">
                <div className="tv-between">
                  <h3>{item.title}</h3>
                  <span className="tv-tag">{priorities[item.priority]}</span>
                </div>
                <small>
                  {item.senderName} · {time(item.createdAt)} · {item.targetAudienceNameVi}
                </small>
                <p>{item.content}</p>
                <div className="tv-between">
                  <span>
                    {item.totalTargetCount} người nhận · {item.readCount} đã đọc · {unread} chưa đọc
                  </span>
                  <strong>{rate}%</strong>
                </div>
                <progress value={rate} max={100} />
                <details className="my-3">
                  <summary>Người đọc gần đây</summary>
                  {!item.recentReaders.length && <Empty />}
                  {item.recentReaders.map((reader, i) => (
                    <p key={i}>
                      {reader.fullName} · {time(reader.readAt)}
                    </p>
                  ))}
                </details>
                {publish && item.canManage && (
                  <div className="tv-row">
                    <button
                      className="tv-btn"
                      disabled={busy || !unread}
                      onClick={() => {
                        if (confirm('Nhắc những người chưa đọc?'))
                          void run(
                            async () => (await api<{ message: string }>(path + '/remind', 'POST')).message,
                          );
                      }}
                    >
                      Nhắc đọc
                    </button>
                    <button
                      className="tv-btn danger"
                      disabled={busy}
                      onClick={() => {
                        if (confirm('Xóa thông báo này khỏi hộp thư của người nhận?'))
                          void run(async () => {
                            await api(path, 'DELETE');
                            window.dispatchEvent(new Event('tv1:updated'));
                          }, 'Đã xóa thông báo.');
                      }}
                    >
                      Xóa
                    </button>
                  </div>
                )}
              </article>
            );
          })}
      </Panel>
    </>
  );
}
