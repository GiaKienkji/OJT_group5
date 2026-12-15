import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { api, Avatar, Empty, fields, Panel, time, useData, useSave, type Session } from './api';
import type { CurrentUser } from '../../types/auth';

export function Profile() {
  const { user, updateUserProfile } = useAuth();
  const sessions = useData<Session[]>('tv1/sessions');
  const { run, busy } = useSave();
  const [avatar, setAvatar] = useState<string>();
  const [reading, setReading] = useState(false);
  const [imageError, setImageError] = useState('');
  async function choosePhoto(file: File) {
    setImageError('');
    setReading(true);
    try {
      if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type) || file.size > 5 * 1024 * 1024)
        throw new Error();
      const photo = await createImageBitmap(file);
      try {
        const edge = Math.min(photo.width, photo.height);
        const canvas = document.createElement('canvas');
        canvas.width = canvas.height = Math.min(256, edge);
        const context = canvas.getContext('2d');
        if (!context) throw new Error();
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        context.drawImage(
          photo,
          (photo.width - edge) / 2,
          (photo.height - edge) / 2,
          edge,
          edge,
          0,
          0,
          canvas.width,
          canvas.height,
        );
        setAvatar(canvas.toDataURL('image/jpeg', 0.85));
      } finally {
        photo.close();
      }
    } catch {
      setImageError('Không đọc được ảnh. Hãy chọn ảnh JPG, PNG hoặc WebP tối đa 5 MB.');
    } finally {
      setReading(false);
    }
  }
  if (!user) return null;
  return (
    <>
      <div className="tv-grid">
        <Panel
          title="Thông tin cá nhân"
          action={<Avatar name={user.fullName} src={avatar ?? user.avatarPath} />}
        >
          <p>
            {user.email} · {user.schoolName}
          </p>
          <form
            className="grid gap-4 mt-4"
            onSubmit={(event) => {
              event.preventDefault();
              const data = fields(event.currentTarget);
              if (reading || imageError) return;
              if (avatar !== undefined) data.avatarPath = avatar;
              void run(async () => {
                updateUserProfile(await api<CurrentUser>('auth/profile', 'PUT', data));
                setAvatar(undefined);
              });
            }}
          >
            <label>
              Họ và tên
              <input name="fullName" defaultValue={user.fullName} required pattern={'.*\\S.*'} />
            </label>
            <label>
              Điện thoại
              <input type="tel" name="phone" defaultValue={user.phone || ''} />
            </label>
            <div className="tv-row">
              <label className="tv-btn cursor-pointer focus-within:ring-2">
                {reading ? 'Đang đọc ảnh…' : 'Chọn ảnh từ máy'}
                <input
                  className="sr-only"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  disabled={busy || reading}
                  onChange={(event) => {
                    const file = event.currentTarget.files?.[0];
                    event.currentTarget.value = '';
                    if (file) void choosePhoto(file);
                  }}
                />
              </label>
              {(avatar !== undefined || imageError) && (
                <button
                  type="button"
                  className="tv-btn"
                  disabled={busy || reading}
                  onClick={() => {
                    setAvatar(undefined);
                    setImageError('');
                  }}
                >
                  Hủy thay đổi ảnh
                </button>
              )}
              {avatar === undefined && user.avatarPath && (
                <button
                  type="button"
                  className="tv-btn danger"
                  disabled={busy || reading}
                  onClick={() => {
                    setAvatar('');
                    setImageError('');
                  }}
                >
                  Gỡ ảnh
                </button>
              )}
            </div>
            <small>
              JPG, PNG hoặc WebP · Tối đa 5 MB. Ảnh được cắt vuông ở giữa và chỉ lưu khi bấm Lưu hồ sơ.
            </small>
            {imageError && (
              <p role="alert" className="tv-error">
                {imageError}
              </p>
            )}
            <button disabled={busy || reading || !!imageError} className="tv-btn primary">
              Lưu hồ sơ
            </button>
          </form>
        </Panel>
        <Panel title="Đổi mật khẩu">
          <form
            className="grid gap-4"
            onSubmit={(event) => {
              event.preventDefault();
              const form = event.currentTarget;
              const { currentPassword, newPassword, confirm } = fields(form);
              void run(async () => {
                if (newPassword !== confirm) throw new Error('Mật khẩu xác nhận chưa khớp.');
                await api('auth/change-password', 'POST', { currentPassword, newPassword });
                form.reset();
              }, 'Đã đổi mật khẩu.');
            }}
          >
            <label>
              Mật khẩu hiện tại
              <input type="password" name="currentPassword" required autoComplete="current-password" />
            </label>
            <label>
              Mật khẩu mới
              <input type="password" name="newPassword" minLength={8} required autoComplete="new-password" />
            </label>
            <label>
              Xác nhận mật khẩu
              <input type="password" name="confirm" required autoComplete="new-password" />
            </label>
            <button className="tv-btn primary" disabled={busy}>
              Đổi mật khẩu
            </button>
          </form>
        </Panel>
      </div>
      <Panel title="Phiên đăng nhập">
        {sessions.status}
        {sessions.data?.length === 0 && <Empty />}
        {sessions.data?.map((s) => (
          <div key={s.id} className="tv-list">
            <small>{time(s.createdAt)}</small>
            <p>{s.userAgent}</p>
            {s.current ? (
              <span className="tv-tag">Phiên hiện tại</span>
            ) : (
              <button
                className="tv-btn danger"
                disabled={busy}
                onClick={() => {
                  if (confirm('Đăng xuất thiết bị này?'))
                    void run(async () => {
                      await api('tv1/sessions/' + s.id, 'DELETE');
                      sessions.reload();
                    });
                }}
              >
                Thu hồi
              </button>
            )}
          </div>
        ))}
      </Panel>
    </>
  );
}
