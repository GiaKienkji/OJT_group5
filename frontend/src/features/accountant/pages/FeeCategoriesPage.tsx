import React, { useState, useEffect } from 'react';
import { FolderKanban, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, FeeCategory } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field,
  statusTone, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const FeeCategoriesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [list, setList] = useState<FeeCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<FeeCategory | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const canManage = hasPermission('fee_categories.manage');

  const load = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      setList(await financeApi.getFeeCategories());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải danh mục');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý danh mục khoản thu.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải danh mục học phí..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const toggleActive = async (cat: FeeCategory) => {
    if (!canManage) return;
    try {
      await financeApi.updateFeeCategory(cat.id, { code: cat.code, name: cat.name, isActive: !cat.isActive });
      await load();
      showToast(cat.isActive ? 'Đã khóa danh mục khoản thu.' : 'Đã kích hoạt danh mục khoản thu.');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Không cập nhật trạng thái', 'error');
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      setFormError('Mã khoản và tên khoản là bắt buộc.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      if (editing) {
        await financeApi.updateFeeCategory(editing.id, { code: code.trim(), name: name.trim(), isActive: active });
      } else {
        await financeApi.createFeeCategory({ code: code.trim(), name: name.trim(), isActive: active });
      }
      setOpen(false);
      setCode('');
      setName('');
      setActive(true);
      setEditing(null);
      await load();
      showToast(editing ? 'Đã cập nhật danh mục khoản thu.' : 'Đã tạo danh mục khoản thu.');
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Không lưu danh mục');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Danh mục Khoản thu"
        subtitle="Quản lý mã và tên các khoản học phí"
        icon={<FolderKanban className="w-6 h-6" />}
        action={canManage ? (
          <PrimaryButton
            onClick={() => {
              setEditing(null);
              setCode('');
              setName('');
              setActive(true);
              setFormError('');
              setOpen(true);
            }}
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            Thêm danh mục
          </PrimaryButton>
        ) : null}
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Danh sách Khoản thu</h3>
        </div>
        {list.length === 0 ? (
          <Empty text="Chưa có danh mục khoản thu nào." hint="Nhấn 'Thêm danh mục' để tạo mã khoản học phí đầu tiên." />
        ) : (
          <TableWrap label="Danh sách danh mục khoản thu">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr><Th>Mã</Th><Th>Tên</Th><Th>Trạng thái</Th><Th>Hành động</Th></tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">{c.code}</Td>
                    <Td>{c.name}</Td>
                    <Td>
                      <Badge tone={statusTone(c.isActive ? 'active' : 'closed')}>
                        {c.isActive ? 'Hoạt động' : 'Khóa'}
                      </Badge>
                    </Td>
                    <Td>
                      {canManage && (
                        <div className="flex gap-2">
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setEditing(c);
                              setCode(c.code);
                              setName(c.name);
                              setActive(c.isActive);
                              setFormError('');
                              setOpen(true);
                            }}
                          >
                            Sửa
                          </SecondaryButton>
                          <SecondaryButton size="sm" onClick={() => toggleActive(c)}>
                            {c.isActive ? 'Khóa' : 'Kích hoạt'}
                          </SecondaryButton>
                        </div>
                      )}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal title={editing ? 'Sửa danh mục' : 'Thêm danh mục'} onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleSave} className="space-y-4">
          {formError && <ErrorBox message={formError} />}
          <Field label="Mã khoản" required>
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
          <Field label="Tên khoản" required>
            <Input required value={name} onChange={(e) => setName(e.target.value)} />
          </Field>
          <Field label="Kích hoạt">
            <Select value={active ? '1' : '0'} onChange={(e) => setActive(e.target.value === '1')}>
              <option value="1">Có</option>
              <option value="0">Không</option>
            </Select>
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!canManage || saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
