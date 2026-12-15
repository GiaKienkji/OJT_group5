import { useState, useRef } from 'react';
import { Plus, X } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { api, Avatar, fields, Panel, Table, useData, useSave } from '../../tv1/api';
import type { Account, Page, Role } from '../services/adminApi';

export function UserManagementPage({ initialSearch = '' }: { initialSearch?: string }) {
  const { user, hasPermission: can } = useAuth();
  const [query, setQuery] = useState('searchTerm=' + encodeURIComponent(initialSearch));
  const [page, setPage] = useState(1);
  const [editing, setEditing] = useState<Account>();
  const [mode, setMode] = useState('');
  const modal = useRef<HTMLDialogElement>(null);
  const roles = useData<Role[]>('admin/roles');
  const accounts = useData<Page<Account>>('admin/users?pageSize=15&page=' + page + '&' + query);
  const { run, busy } = useSave(accounts.reload);
  const open = (name: string, account?: Account) => {
    setEditing(account);
    setMode(name);
    modal.current?.showModal();
  };
  const schoolId = user?.schoolId;
  const create = can('users.create') && can('roles.manage');
  async function submit(form: HTMLFormElement) {
    const data = fields(form);
    const roleCodes = new FormData(form).getAll('role');
    if (mode === 'Nhập CSV') {
      const file = new FormData(form).get('file') as File;
      const rows = (await file.text()).trim().split(/\r?\n/);
      if (rows.shift()?.trim() !== 'fullName,email,phone,roleCode,password')
        throw new Error('Tiêu đề CSV chưa đúng.');
      const users = rows.map((row, index) => {
        const columns = row.split(',');
        if (columns.length !== 5 || row.includes('"'))
          throw new Error('Kiểm tra dòng ' + (index + 2) + '. Mỗi dòng cần đúng 5 cột đơn.');
        const [fullName, email, phone, roleCode, password] = columns;
        return { fullName, email, phone, roleCode, password };
      });
      await api('admin/users/import', 'POST', { users, schoolId });
    } else if (mode === 'Đặt lại mật khẩu') {
      await api('admin/users/' + editing!.id + '/reset-password', 'POST', { newPassword: data.password });
    } else {
      if (can('roles.manage') && !roleCodes.length) throw new Error('Hãy chọn ít nhất một vai trò.');
      await api(editing ? 'admin/users/' + editing.id : 'admin/users', editing ? 'PUT' : 'POST', {
        ...data,
        schoolId,
        roleCodes,
      });
    }
    modal.current?.close();
  }
  return (
    <Panel
      title={'Tài khoản' + (accounts.data ? ' · ' + accounts.data.totalCount : '')}
      action={
        create && (
          <div className="tv-row">
            <button className="tv-btn" onClick={() => open('Nhập CSV')}>
              Nhập CSV
            </button>
            <button className="tv-btn primary" onClick={() => open('Thêm tài khoản')}>
              <Plus size={17} />
              Thêm tài khoản
            </button>
          </div>
        )
      }
    >
      <form
        className="tv-row mb-5"
        onSubmit={(e) => {
          e.preventDefault();
          setPage(1);
          setQuery(new URLSearchParams(fields(e.currentTarget)).toString());
        }}
      >
        <input
          className="flex-1"
          placeholder="Tên, email hoặc điện thoại"
          name="searchTerm"
          defaultValue={initialSearch}
        />
        <select name="roleCode">
          <option value="">Tất cả vai trò</option>
          {roles.data?.map((r) => (
            <option key={r.code} value={r.code}>
              {r.nameVi}
            </option>
          ))}
        </select>
        <select name="status">
          <option value="">Mọi trạng thái</option>
          <option value="active">Hoạt động</option>
          <option value="suspended">Đã khóa</option>
          <option value="inactive">Ngừng hoạt động</option>
        </select>
        <button className="tv-btn">Tìm kiếm</button>
      </form>
      {can('roles.manage') && roles.status}
      {accounts.status}
      {accounts.data && (
        <>
          <Table
            headers={['Người dùng', 'Vai trò', 'Trạng thái', 'Thao tác']}
            rows={accounts.data.items.map((u) => {
              const active = u.status === 'active';
              return (
                <tr key={u.id}>
                  <td>
                    <div className="tv-row">
                      <Avatar name={u.fullName} src={u.avatarPath} />
                      <div>
                        <strong>{u.fullName}</strong>
                        <small>{u.email}</small>
                      </div>
                    </div>
                  </td>
                  <td>
                    {u.roleNamesVi.map((r) => (
                      <span className="tv-tag" key={r}>
                        {r}
                      </span>
                    ))}
                  </td>
                  <td>
                    <span className={'tv-tag ' + (active ? 'good' : 'bad')}>
                      {active ? 'Hoạt động' : u.status === 'inactive' ? 'Ngừng hoạt động' : 'Đã khóa'}
                    </span>
                  </td>
                  <td>
                    {user?.userId === u.id ? (
                      'Bạn'
                    ) : (
                      <div className="tv-row">
                        {can('users.update') && (
                          <button className="tv-btn" onClick={() => open('Sửa tài khoản', u)}>
                            Sửa
                          </button>
                        )}
                        {can('users.reset_password') && (
                          <button className="tv-btn" onClick={() => open('Đặt lại mật khẩu', u)}>
                            Mật khẩu
                          </button>
                        )}
                        {can('users.deactivate') && (
                          <button
                            disabled={busy}
                            className={'tv-btn ' + (active ? 'danger' : '')}
                            onClick={() => {
                              if (confirm((active ? 'Khóa ' : 'Mở khóa ') + u.fullName + '?'))
                                void run(() =>
                                  api('admin/users/' + u.id + '/status', 'PATCH', {
                                    status: active ? 'suspended' : 'active',
                                  }),
                                );
                            }}
                          >
                            {active ? 'Khóa' : 'Mở khóa'}
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          />
          <div className="tv-row mt-5">
            <button className="tv-btn" disabled={page <= 1} onClick={() => setPage(page - 1)}>
              Trước
            </button>
            Trang {page}
            <button
              className="tv-btn"
              disabled={page * 15 >= accounts.data.totalCount}
              onClick={() => setPage(page + 1)}
            >
              Sau
            </button>
          </div>
        </>
      )}
      <dialog className="tv-dialog" ref={modal} onClose={() => setMode('')}>
        <div className="tv-between">
          <h2>{mode}</h2>
          <button aria-label="Đóng" disabled={busy} onClick={() => modal.current?.close()}>
            <X />
          </button>
        </div>
        {mode && (
          <form
            className="grid gap-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              void run(() => submit(form));
            }}
          >
            {mode === 'Nhập CSV' ? (
              <label>
                fullName,email,phone,roleCode,password
                <input name="file" type="file" accept=".csv" required />
              </label>
            ) : (
              <>
                {mode !== 'Đặt lại mật khẩu' && (
                  <>
                    <label>
                      Họ tên
                      <input name="fullName" required defaultValue={editing?.fullName} />
                    </label>
                    <label>
                      Email
                      <input
                        name="email"
                        type="email"
                        disabled={!!editing}
                        required
                        defaultValue={editing?.email}
                      />
                    </label>
                    <label>
                      Điện thoại
                      <input type="tel" name="phone" defaultValue={editing?.phone} />
                    </label>
                    {can('roles.manage') && (
                      <fieldset className="tv-grid">
                        <legend>Vai trò</legend>
                        {roles.data?.map((r) => (
                          <label key={r.code} className="tv-check">
                            <input
                              name="role"
                              type="checkbox"
                              defaultChecked={editing?.roles.includes(r.code)}
                              value={r.code}
                            />
                            {r.nameVi}
                          </label>
                        ))}
                      </fieldset>
                    )}
                  </>
                )}
                {(!editing || mode === 'Đặt lại mật khẩu') && (
                  <label>
                    Mật khẩu mới {editing?.fullName}
                    <input
                      name="password"
                      type="password"
                      minLength={8}
                      autoComplete="new-password"
                      required
                    />
                  </label>
                )}
              </>
            )}
            <button className="tv-btn primary" disabled={busy}>
              {busy ? 'Đang lưu…' : 'Lưu'}
            </button>
          </form>
        )}
      </dialog>
    </Panel>
  );
}
