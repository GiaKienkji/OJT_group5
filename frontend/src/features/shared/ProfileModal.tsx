import React, { useEffect, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { facilityApi, financeApi } from '../../services/tv4Api';
import { ErrorBox, Field, Input, Loading, Modal, PrimaryButton, SecondaryButton } from './ui';

interface ProfileModalProps {
  open: boolean;
  onClose: () => void;
  scope: 'finance' | 'facility';
}

export const ProfileModal: React.FC<ProfileModalProps> = ({ open, onClose, scope }) => {
  const { updateUserProfile } = useAuth();
  const api = scope === 'finance' ? financeApi : facilityApi;
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [savedNotice, setSavedNotice] = useState('');

  useEffect(() => {
    if (!open) return;
    let active = true;
    setLoading(true);
    setError('');
    setSavedNotice('');
    api.getMe()
      .then((me) => {
        if (!active) return;
        setFullName(me.fullName || '');
        setPhone(me.phone || '');
      })
      .catch((e: unknown) => {
        if (!active) return;
        setError(e instanceof Error ? e.message : 'Không tải được hồ sơ cá nhân.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [open, scope]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName = fullName.trim();
    const trimmedPhone = phone.trim();
    if (!trimmedName) {
      setError('Họ và tên không được để trống.');
      return;
    }
    if (trimmedPhone.length > 30) {
      setError('Số điện thoại không được vượt quá 30 ký tự.');
      return;
    }
    setSaving(true);
    setError('');
    setSavedNotice('');
    try {
      const updated = await api.updateMe({ fullName: trimmedName, phone: trimmedPhone });
      const resolvedName = updated.fullName || trimmedName;
      setFullName(resolvedName);
      setPhone(updated.phone || '');
      updateUserProfile({ fullName: resolvedName });
      setSavedNotice('Đã cập nhật hồ sơ cá nhân.');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Cập nhật hồ sơ thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal title="Hồ sơ cá nhân" open={open} onClose={onClose}>
      {loading ? (
        <Loading text="Đang tải thông tin tài khoản..." />
      ) : (
        <form noValidate onSubmit={handleSave} className="space-y-4">
          {error && <ErrorBox message={error} />}
          {savedNotice && (
            <div role="status" className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
              {savedNotice}
            </div>
          )}
          <Field label="Họ và tên" required>
            <Input
              required
              autoFocus
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
            />
          </Field>
          <Field label="Số điện thoại">
            <Input
              maxLength={30}
              placeholder="Ví dụ: 0912345678"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={onClose}>Đóng</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu thông tin'}
            </PrimaryButton>
          </div>
        </form>
      )}
    </Modal>
  );
};
