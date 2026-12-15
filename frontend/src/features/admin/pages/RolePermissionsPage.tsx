import { useState } from 'react';
import { normalizeSearch, permissionName } from '../services/permissionLabels';
import { api, Empty, fields, Panel, useData, useSave } from '../../tv1/api';
import type { Role } from '../services/adminApi';

export function RolePermissionsPage({ initialRoleCode }: { initialRoleCode?: string }) {
  const roles = useData<Role[]>('admin/roles');
  const permissions = useData<{ code: string; description?: string }[]>('admin/roles/permissions');
  const { busy, run } = useSave(roles.reload);
  const [code, setCode] = useState(initialRoleCode);
  const [query, setQuery] = useState('');
  const selected = roles.data?.find((role) => role.code === code) || roles.data?.[0];
  return (
    <>
      <Panel title="Danh sách vai trò">
        {roles.status}
        {roles.data?.length === 0 && <Empty />}
        <div className="tv-row">
          {roles.data?.map((role) => (
            <button
              className="tv-btn"
              aria-pressed={role === selected}
              key={role.code}
              onClick={() => setCode(role.code)}
            >
              {role.nameVi} · {role.userCount}
            </button>
          ))}
        </div>
        <details className="mt-4">
          <summary>Thêm vai trò</summary>
          <form
            className="tv-row mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const data = fields(form);
              void run(async () => {
                await api('admin/roles', 'POST', data);
                setCode(data.code);
                form.reset();
              });
            }}
          >
            <input name="code" required placeholder="Mã vai trò" pattern="[a-z][a-z0-9_]{1,49}" />
            <input name="nameVi" required placeholder="Tên vai trò" />
            <input name="description" placeholder="Mô tả" />
            <button className="tv-btn primary" disabled={busy}>
              Tạo vai trò
            </button>
          </form>
        </details>
      </Panel>
      {permissions.status}
      {selected && permissions.data && (
        <Panel
          title={selected.nameVi}
          action={<input placeholder="Tìm quyền" value={query} onChange={(e) => setQuery(e.target.value)} />}
        >
          <form
            key={selected.code}
            onSubmit={(event) => {
              event.preventDefault();
              const permissionCodes = new FormData(event.currentTarget).getAll('permissions');
              if (confirm('Áp dụng thay đổi cho vai trò này trên toàn hệ thống?'))
                void run(() =>
                  api('admin/roles/permissions', 'PUT', { roleCode: selected.code, permissionCodes }),
                );
            }}
          >
            <fieldset disabled={busy || selected.code === 'system_admin'} className="tv-grid">
              {permissions.data.map((p) => (
                <div
                  key={p.code}
                  hidden={
                    !normalizeSearch([permissionName(p), p.code, p.description].join(' ')).includes(
                      normalizeSearch(query),
                    )
                  }
                >
                  <label className="tv-check">
                    <input
                      type="checkbox"
                      name="permissions"
                      value={p.code}
                      defaultChecked={selected.permissionCodes.includes(p.code)}
                    />
                    <span title={p.code}>{permissionName(p)}</span>
                  </label>
                </div>
              ))}
            </fieldset>
            {selected.code !== 'system_admin' && (
              <button className="tv-btn primary mt-4" disabled={busy}>
                Lưu phân quyền
              </button>
            )}
          </form>
        </Panel>
      )}
    </>
  );
}
