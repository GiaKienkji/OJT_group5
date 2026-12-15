import { useState } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { api, date, Empty, fields, Panel, time, useData, useSave, type Setting } from '../../tv1/api';

type School = { name: string; level: string; address?: string; phone?: string; email?: string };
type Year = {
  id: string;
  name: string;
  startDate: string;
  endDate: string;
  isActive: boolean;
  semesters: { id: string; name: string; isCurrent: boolean }[];
};
const tabs = ['Thông tin trường', 'Năm học', 'Danh mục', 'Liên lạc', 'Mẫu thông báo', 'Sao lưu'];

function SchoolInfo() {
  const { user, updateUserProfile } = useAuth();
  const path = 'admin/config/schools/' + user?.schoolId;
  const { data, status, reload } = useData<School>(path);
  const { run, busy } = useSave(reload);
  return (
    <>
      <Panel title="Thông tin đơn vị">
        {status}
        {data && (
          <form
            className="tv-form"
            onSubmit={(e) => {
              e.preventDefault();
              const input = fields(e.currentTarget);
              void run(async () => {
                const school = await api<School>(path, 'PUT', input);
                updateUserProfile({ schoolName: school.name });
              });
            }}
          >
            <label>
              Tên trường
              <input name="name" required defaultValue={data.name} />
            </label>
            <label>
              Cấp học
              <select name="level" defaultValue={data.level}>
                <option value="middle">THCS</option>
                <option value="high">THPT</option>
                <option value="combined">Liên cấp</option>
              </select>
            </label>
            <label>
              Email
              <input type="email" name="email" defaultValue={data.email || ''} />
            </label>
            <label>
              Điện thoại
              <input name="phone" defaultValue={data.phone || ''} />
            </label>
            <label className="wide">
              Địa chỉ
              <input name="address" defaultValue={data.address || ''} />
            </label>
            <button disabled={busy} className="tv-btn primary">
              Lưu thông tin
            </button>
          </form>
        )}
      </Panel>
      <Settings section="branding" title="Logo trường" />
    </>
  );
}

function Years() {
  const { user } = useAuth();
  const schoolId = user?.schoolId;
  const base = 'admin/config/academic-years';
  const { data, status, reload } = useData<Year[]>(base + '/' + schoolId);
  const { busy, run } = useSave(reload);
  const change = (url: string, question: string) => {
    if (confirm(question)) void run(() => api(url, 'POST'));
  };
  return (
    <>
      <Panel title="Thêm năm học">
        <form
          className="tv-row items-end"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const input = fields(form);
            void run(async () => {
              if (input.startDate >= input.endDate) throw new Error('Ngày kết thúc phải sau ngày bắt đầu.');
              await api(base, 'POST', {
                ...input,
                code: input.name,
                schoolId,
                isActive: false,
                semesters: [],
              });
              form.reset();
            });
          }}
        >
          <label>
            Tên năm học
            <input name="name" required />
          </label>
          <label>
            Bắt đầu
            <input type="date" name="startDate" required />
          </label>
          <label>
            Kết thúc
            <input type="date" name="endDate" required />
          </label>
          <button className="tv-btn primary" disabled={busy}>
            Thêm năm học
          </button>
        </form>
      </Panel>
      {status}
      {data?.length === 0 && <Empty />}
      {data?.map((y) => (
        <Panel
          key={y.id}
          title={y.name}
          action={
            y.isActive ? (
              <button
                className="tv-btn danger"
                disabled={busy}
                onClick={() => change('tv1/years/' + y.id + '/close', 'Đóng năm học này?')}
              >
                Đóng năm học
              </button>
            ) : (
              <button
                className="tv-btn"
                disabled={busy}
                onClick={() =>
                  change(
                    base + '/' + y.id + '/activate?schoolId=' + schoolId,
                    'Chuyển sang năm học này và đóng năm đang hoạt động?',
                  )
                }
              >
                Kích hoạt
              </button>
            )
          }
        >
          <p>
            {date(y.startDate)} – {date(y.endDate)}
          </p>
          <div className="tv-row">
            {y.semesters.map((s) => (
              <button
                key={s.id}
                className="tv-btn"
                aria-pressed={y.isActive && s.isCurrent}
                disabled={busy || !y.isActive || s.isCurrent}
                onClick={() => change('tv1/years/' + y.id + '/semesters/' + s.id, 'Chuyển học kỳ hiện tại?')}
              >
                {s.name}
              </button>
            ))}
          </div>
        </Panel>
      ))}
    </>
  );
}

function Settings({ section, title }: { section: string; title: string }) {
  const { user, updateUserProfile } = useAuth();
  const base = 'tv1/settings/' + section;
  const { data, status, reload } = useData<Setting[]>(base);
  const { busy, run } = useSave(reload);
  const [selected, setSelected] = useState<Setting>();
  const single = ['branding', 'communication'].includes(section);
  const record = single ? data?.[0] : selected;
  const current = JSON.parse(record?.data || '{}');
  if (section === 'backup')
    return (
      <Panel
        title="Bản sao thông tin đơn vị"
        action={
          <button
            className="tv-btn primary"
            disabled={busy}
            onClick={() => run(() => api('tv1/backups', 'POST'))}
          >
            Tạo bản sao
          </button>
        }
      >
        {status}
        {data?.length === 0 && <Empty />}
        {data?.map((item) => (
          <div key={item.id} className="tv-between">
            {time(item.updatedAt)} · {JSON.parse(item.data).name}
            <button
              className="tv-btn danger"
              disabled={busy}
              onClick={() => {
                if (confirm('Ghi đè tên trường, cấp học, địa chỉ, email và số điện thoại từ bản sao này?'))
                  void run(async () => {
                    await api('tv1/backups/' + item.id + '/restore', 'POST');
                    updateUserProfile({ schoolName: JSON.parse(item.data).name });
                  });
              }}
            >
              Khôi phục
            </button>
          </div>
        ))}
      </Panel>
    );
  return (
    <Panel title={title}>
      {status}
      {data && (
        <form
          key={record?.id}
          className="tv-form"
          onSubmit={(e) => {
            e.preventDefault();
            const form = e.currentTarget;
            const input = fields(form);
            void run(async () => {
              const id = single ? user?.schoolId : record?.id || crypto.randomUUID();
              await api(base + '/' + id, 'PUT', input);
              setSelected(undefined);
              form.reset();
              window.dispatchEvent(new Event('tv1:updated'));
            });
          }}
        >
          {section === 'branding' ? (
            <label>
              URL logo
              <input name="logo" type="url" pattern="https://.+" defaultValue={current.logo} />
            </label>
          ) : section === 'communication' ? (
            <>
              <label>
                Email liên hệ
                <input type="email" name="email" defaultValue={current.email} />
              </label>
              <label>
                Đường dây hỗ trợ
                <input name="phone" defaultValue={current.phone} />
              </label>
            </>
          ) : (
            <>
              <label>
                Tên
                <input name="name" defaultValue={current.name} required />
              </label>
              <label>
                Trạng thái
                <select name="status" defaultValue={current.status}>
                  <option>Hoạt động</option>
                  <option>Tạm dừng</option>
                </select>
              </label>
              <label className="wide">
                {section === 'templates' ? 'Nội dung' : 'Mô tả'}
                <textarea name="content" required defaultValue={current.content} />
              </label>
            </>
          )}
          <div className="tv-row wide">
            <button className="tv-btn primary" disabled={busy}>
              {single || selected ? 'Lưu thay đổi' : 'Thêm mới'}
            </button>
            {selected && (
              <button type="button" className="tv-btn" onClick={() => setSelected(undefined)}>
                Hủy
              </button>
            )}
          </div>
        </form>
      )}
      {!single && data?.length === 0 && <Empty />}
      {!single &&
        data?.map((item) => {
          const value = JSON.parse(item.data);
          return (
            <div className="tv-list tv-between" key={item.id}>
              {value.name} · {value.status}
              <button className="tv-btn" onClick={() => setSelected(item)}>
                Sửa
              </button>
            </div>
          );
        })}
    </Panel>
  );
}

export function SchoolConfigPage() {
  const [tab, setTab] = useState(0);
  return (
    <>
      <div className="tv-row mb-5">
        {tabs.map((label, i) => (
          <button className="tv-btn" key={label} aria-pressed={i === tab} onClick={() => setTab(i)}>
            {label}
          </button>
        ))}
      </div>
      {tab === 0 ? (
        <SchoolInfo />
      ) : tab === 1 ? (
        <Years />
      ) : (
        <Settings
          key={tab}
          section={['', '', 'catalog', 'communication', 'templates', 'backup'][tab]}
          title={tabs[tab]}
        />
      )}
    </>
  );
}
