import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { facilityApi, Room } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field,
  statusTone, statusLabel, roomTypeLabel, Loading, ErrorBox, Empty, Toast,
} from '../../shared/ui';

export const RoomsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('rooms.manage');
  const [list, setList] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Room | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [roomType, setRoomType] = useState('classroom');
  const [capacity, setCapacity] = useState('');
  const [status, setStatus] = useState('available');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 4000);
  };

  const load = async () => {
    setLoading(true);
    setError('');
    try { setList(await facilityApi.getRooms()); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Không tải phòng học'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý phòng học.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải phòng học..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const cap = Number(capacity);
    if (!code.trim()) { setFormError('Mã phòng là bắt buộc.'); return; }
    if (!cap || cap <= 0) { setFormError('Sức chứa phải lớn hơn 0.'); return; }
    setSaving(true);
    setFormError('');
    try {
      const payload = { code: code.trim(), name: name.trim() || undefined, roomType, capacity: cap, status };
      if (editing) {
        await facilityApi.updateRoom(editing.id, payload);
      } else {
        await facilityApi.createRoom(payload);
      }
      setOpen(false);
      setEditing(null);
      await load();
      showToast(editing ? 'Đã cập nhật phòng học.' : 'Đã thêm phòng học.');
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Lưu phòng học thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const reset = () => {
    setEditing(null);
    setCode('');
    setName('');
    setRoomType('classroom');
    setCapacity('');
    setStatus('available');
    setFormError('');
    setOpen(true);
  };
  const startEdit = (r: Room) => {
    setEditing(r);
    setCode(r.code);
    setName(r.name || '');
    setRoomType(r.roomType);
    setCapacity(String(r.capacity));
    setStatus(r.status);
    setFormError('');
    setOpen(true);
  };

  return (
    <div>
      <PageHeader
        title="Quản lý Phòng học"
        subtitle="Tạo, cập nhật và theo dõi trạng thái các phòng học"
        action={canManage && (
          <PrimaryButton onClick={reset}>
            <Plus className="w-4 h-4" aria-hidden="true" />
            Thêm phòng
          </PrimaryButton>
        )}
      />
      {toast && <Toast message={toast.message} onClose={() => setToast(null)} tone={toast.tone} />}
      <Card>
        {list.length === 0 ? (
          <Empty text="Chưa có phòng học nào." hint="Nhấn 'Thêm phòng' để khai báo phòng học hoặc phòng chức năng mới." />
        ) : (
          <TableWrap label="Danh sách phòng học">
            <table className="min-w-full">
              <thead className="bg-slate-50">
                <tr><Th>Mã phòng</Th><Th>Tên</Th><Th>Loại</Th><Th>Sức chứa</Th><Th>Trạng thái</Th><Th>Hành động</Th></tr>
              </thead>
              <tbody>
                {list.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">{r.code}</Td>
                    <Td>{r.name || '-'}</Td>
                    <Td>{roomTypeLabel(r.roomType)}</Td>
                    <Td className="tabular-nums">{r.capacity}</Td>
                    <Td><Badge tone={statusTone(r.status)}>{statusLabel(r.status)}</Badge></Td>
                    <Td><SecondaryButton size="sm" onClick={() => startEdit(r)}>Sửa</SecondaryButton></Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal title={editing ? 'Sửa phòng' : 'Thêm phòng'} onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleSave} className="space-y-3">
          {formError && <ErrorBox message={formError} />}
          <Field label="Mã phòng" required>
            <Input
              required
              autoFocus
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              value={code}
              onChange={(e) => setCode(e.target.value)}
            />
          </Field>
          <Field label="Tên phòng"><Input value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Loại phòng">
            <Select value={roomType} onChange={(e) => setRoomType(e.target.value)}>
              <option value="classroom">Phòng học</option>
              <option value="office">Phòng hành chính</option>
              <option value="laboratory">Phòng thí nghiệm</option>
              <option value="lab">Phòng thực hành</option>
              <option value="computer_lab">Phòng máy tính</option>
              <option value="library">Thư viện</option>
              <option value="hall">Hội trường</option>
              <option value="medical">Phòng y tế</option>
            </Select>
          </Field>
          <Field label="Sức chứa" required><Input type="number" min="1" required value={capacity} onChange={(e) => setCapacity(e.target.value)} /></Field>
          <Field label="Trạng thái">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="available">Hoạt động</option>
              <option value="maintenance">Bảo trì</option>
              <option value="closed">Đóng</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : (editing ? 'Cập nhật' : 'Thêm')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
