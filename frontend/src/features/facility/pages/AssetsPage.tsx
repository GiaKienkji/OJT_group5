import React, { useState, useEffect, useMemo, useRef } from 'react';
import { Package, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  facilityApi,
  Asset,
  AssetCategory,
  Room,
  AssetHistoryRow,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, auditOperationLabel, fmtDateTime, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

type AssetTab = 'assets' | 'categories';

export const AssetsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assets.manage');

  const [tab, setTab] = useState<AssetTab>('assets');
  const [list, setList] = useState<Asset[]>([]);
  const [categories, setCategories] = useState<AssetCategory[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [filterRoomId, setFilterRoomId] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');

  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<Asset | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState('');
  const [serial, setSerial] = useState('');
  const [roomId, setRoomId] = useState('');
  const [status, setStatus] = useState('working');
  const [condition, setCondition] = useState('');
  const [notes, setNotes] = useState('');

  const [catOpen, setCatOpen] = useState(false);
  const [editingCat, setEditingCat] = useState<AssetCategory | null>(null);
  const [catName, setCatName] = useState('');
  const [catActive, setCatActive] = useState(true);
  const [catError, setCatError] = useState('');

  const [assignOpen, setAssignOpen] = useState(false);
  const [targetAsset, setTargetAsset] = useState<Asset | null>(null);
  const [assignRoomId, setAssignRoomId] = useState('');
  const [assignNote, setAssignNote] = useState('');
  const [assignError, setAssignError] = useState('');

  const [condOpen, setCondOpen] = useState(false);
  const [condStatus, setCondStatus] = useState('working');
  const [condText, setCondText] = useState('');
  const [condNote, setCondNote] = useState('');
  const [condError, setCondError] = useState('');

  const [historyOpen, setHistoryOpen] = useState(false);
  const [historyRows, setHistoryRows] = useState<AssetHistoryRow[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [assetFormError, setAssetFormError] = useState('');
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const buildAssetQuery = () => {
    const params: { roomId?: string; category?: string; status?: string } = {};
    if (filterRoomId) params.roomId = filterRoomId;
    if (filterCategory) params.category = filterCategory;
    if (filterStatus) params.status = filterStatus;
    return params;
  };

  const load = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [asts, cats, rms] = await Promise.all([
        facilityApi.getAssets(buildAssetQuery()),
        facilityApi.getAssetCategories(),
        facilityApi.getRooms(),
      ]);
      setList(asts);
      setCategories(cats);
      setRooms(rms);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải danh sách tài sản');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [filterRoomId, filterCategory, filterStatus]);

  const activeCategories = useMemo(() => categories.filter((c) => c.isActive), [categories]);
  const availableRooms = useMemo(() => rooms.filter((r) => r.status === 'available'), [rooms]);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý tài sản.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải tài sản..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const statuses = ['working', 'damaged', 'maintenance', 'retired', 'lost'] as const;
  const hasAssetFilters = Boolean(filterRoomId || filterCategory || filterStatus);

  const handleSaveAsset = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim() || !category.trim()) {
      setAssetFormError('Mã tài sản, tên tài sản và danh mục là bắt buộc.');
      return;
    }
    setAssetFormError('');
    setSaving(true);
    try {
      const payload = {
        code: code.trim(),
        name: name.trim(),
        category: category.trim(),
        serialNumber: serial || undefined,
        roomId: roomId || undefined,
        status,
        condition: condition || undefined,
        notes: notes || undefined,
      };
      if (editing) {
        await facilityApi.updateAsset(editing.id, payload);
      } else {
        await facilityApi.createAsset(payload);
      }
      setOpen(false);
      setEditing(null);
      await load();
      showToast(editing ? 'Đã cập nhật hồ sơ thiết bị.' : 'Đã thêm thiết bị mới.');
    } catch (err: unknown) {
      setAssetFormError(err instanceof Error ? err.message : 'Lưu tài sản thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const resetAssetModal = () => {
    setEditing(null);
    setCode('');
    setName('');
    setCategory(activeCategories[0]?.name || '');
    setSerial('');
    setRoomId('');
    setStatus('working');
    setCondition('');
    setNotes('');
    setOpen(true);
  };

  const startEditAsset = (a: Asset) => {
    setEditing(a);
    setCode(a.code);
    setName(a.name);
    setCategory(a.category);
    setSerial(a.serialNumber || '');
    setRoomId(a.roomId || '');
    setStatus(a.status);
    setCondition(a.condition || '');
    setNotes(a.notes || '');
    setOpen(true);
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!catName.trim()) { setCatError('Tên danh mục là bắt buộc.'); return; }
    setCatError('');
    try {
      if (editingCat) {
        await facilityApi.updateAssetCategory(editingCat.id, { name: catName.trim(), isActive: catActive });
      } else {
        await facilityApi.createAssetCategory({ name: catName.trim(), isActive: catActive });
      }
      setCatOpen(false);
      setEditingCat(null);
      setCatName('');
      setCatActive(true);
      setCatError('');
      await load();
      showToast(editingCat ? 'Đã cập nhật danh mục thiết bị.' : 'Đã thêm danh mục thiết bị.');
    } catch (err: unknown) {
      setCatError(err instanceof Error ? err.message : 'Lưu danh mục thất bại.');
    }
  };

  const toggleCategoryActive = async (c: AssetCategory) => {
    try {
      await facilityApi.updateAssetCategory(c.id, { name: c.name, isActive: !c.isActive });
      await load();
      showToast('Đã cập nhật trạng thái danh mục.');
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Cập nhật danh mục thất bại.', 'error');
    }
  };

  const handleAssignRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAsset) return;
    setAssignError('');
    try {
      await facilityApi.assignAsset({
        assetId: targetAsset.id,
        roomId: assignRoomId || undefined,
        note: assignNote.trim() || undefined,
      });
      setAssignOpen(false);
      setTargetAsset(null);
      setAssignError('');
      await load();
      showToast('Đã cập nhật phân bổ phòng cho thiết bị.');
    } catch (err: unknown) {
      setAssignError(err instanceof Error ? err.message : 'Gán phòng thất bại.');
    }
  };

  const handleSetCondition = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetAsset) return;
    if (!condText.trim()) { setCondError('Vui lòng nhập mô tả tình trạng thiết bị.'); return; }
    setCondError('');
    try {
      await facilityApi.setAssetCondition(targetAsset.id, {
        condition: condText.trim(),
        status: condStatus,
        note: condNote.trim() || undefined,
      });
      setCondOpen(false);
      setTargetAsset(null);
      setCondError('');
      await load();
      showToast('Đã cập nhật tình trạng thiết bị.');
    } catch (err: unknown) {
      setCondError(err instanceof Error ? err.message : 'Cập nhật tình trạng thất bại.');
    }
  };

  const openHistoryModal = async (a: Asset) => {
    setTargetAsset(a);
    setHistoryRows([]);
    setHistoryOpen(true);
    setHistoryLoading(true);
    try {
      setHistoryRows(await facilityApi.getAssetHistory(a.id));
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Không tải được lịch sử thiết bị.', 'error');
    } finally {
      setHistoryLoading(false);
    }
  };

  const handleAssetTabKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    const keys: AssetTab[] = ['assets', 'categories'];
    let nextIdx = -1;
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') nextIdx = idx === 0 ? 1 : 0;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      setTab(keys[nextIdx]);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div>
      <PageHeader
        icon={<Package className="w-6 h-6" />}
        title="Danh mục & Hồ sơ Tài sản"
        subtitle="Quản lý danh mục thiết bị, hồ sơ tài sản, gán phòng và theo dõi tình trạng"
        action={
          tab === 'assets' ? (
            <PrimaryButton onClick={() => { setAssetFormError(''); resetAssetModal(); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Thêm tài sản
            </PrimaryButton>
          ) : (
            <PrimaryButton onClick={() => { setEditingCat(null); setCatName(''); setCatActive(true); setCatError(''); setCatOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Thêm danh mục
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <div role="tablist" aria-label="Quản lý tài sản" className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 mb-6">
        <button
          ref={(el) => { tabRefs.current[0] = el; }}
          type="button"
          role="tab"
          id="assets-tab-assets"
          aria-controls="assets-panel-assets"
          aria-selected={tab === 'assets'}
          tabIndex={tab === 'assets' ? 0 : -1}
          onKeyDown={(e) => handleAssetTabKeyDown(0, e)}
          onClick={() => setTab('assets')}
          className={`flex-none px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2] ${
            tab === 'assets' ? 'border-[#1877F2] text-[#1877F2]' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Hồ sơ thiết bị ({list.length})
        </button>
        <button
          ref={(el) => { tabRefs.current[1] = el; }}
          type="button"
          role="tab"
          id="assets-tab-categories"
          aria-controls="assets-panel-categories"
          aria-selected={tab === 'categories'}
          tabIndex={tab === 'categories' ? 0 : -1}
          onKeyDown={(e) => handleAssetTabKeyDown(1, e)}
          onClick={() => setTab('categories')}
          className={`flex-none px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2] ${
            tab === 'categories' ? 'border-[#1877F2] text-[#1877F2]' : 'border-transparent text-slate-600 hover:text-slate-900'
          }`}
        >
          Danh mục thiết bị ({categories.length})
        </button>
      </div>

      {tab === 'assets' ? (
        <div role="tabpanel" id="assets-panel-assets" aria-labelledby="assets-tab-assets">
        <Card>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-4 border-b border-slate-100">
            <Field label="Phòng học">
              <Select value={filterRoomId} onChange={(e) => setFilterRoomId(e.target.value)}>
                <option value="">Tất cả phòng</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.code}{r.name ? ` - ${r.name}` : ''}
                  </option>
                ))}
              </Select>
            </Field>
            <Field label="Danh mục">
              <Select value={filterCategory} onChange={(e) => setFilterCategory(e.target.value)}>
                <option value="">Tất cả danh mục</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
              </Select>
            </Field>
            <Field label="Trạng thái">
              <Select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value)}>
                <option value="">Tất cả trạng thái</option>
                {statuses.map((s) => (
                  <option key={s} value={s}>{statusLabel(s)}</option>
                ))}
              </Select>
            </Field>
          </div>
          {list.length === 0 ? (
            hasAssetFilters ? (
              <Empty
                text="Không có tài sản phù hợp bộ lọc hiện tại."
                hint="Thử đặt lại bộ lọc để xem toàn bộ tài sản."
                action={(
                  <SecondaryButton
                    size="sm"
                    onClick={() => { setFilterRoomId(''); setFilterCategory(''); setFilterStatus(''); }}
                  >
                    Xóa bộ lọc
                  </SecondaryButton>
                )}
              />
            ) : (
              <Empty text="Chưa có tài sản nào." hint="Nhấn 'Thêm tài sản' để ghi nhận thiết bị mới vào sổ quản lý." />
            )
          ) : (
            <TableWrap label="Danh sách hồ sơ thiết bị">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Mã tài sản</Th><Th>Tên</Th><Th>Danh mục</Th><Th>Serial</Th><Th>Phòng</Th><Th>Trạng thái</Th><Th>Tình trạng</Th><Th>Hành động</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{a.code}</Td>
                      <Td>{a.name}</Td>
                      <Td>{a.category}</Td>
                      <Td className="text-xs text-slate-600">{a.serialNumber || '-'}</Td>
                      <Td className="text-xs text-slate-600">{a.roomName || 'Chưa xếp phòng'}</Td>
                      <Td><Badge tone={statusTone(a.status)}>{statusLabel(a.status)}</Badge></Td>
                      <Td>{a.condition || '-'}</Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          <SecondaryButton size="sm" onClick={() => { setAssetFormError(''); startEditAsset(a); }}>Sửa</SecondaryButton>
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setTargetAsset(a);
                              setAssignRoomId(a.roomId || '');
                              setAssignNote('');
                              setAssignError('');
                              setAssignOpen(true);
                            }}
                          >
                            Gán phòng
                          </SecondaryButton>
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setTargetAsset(a);
                              setCondStatus(a.status);
                              setCondText(a.condition || '');
                              setCondNote('');
                              setCondError('');
                              setCondOpen(true);
                            }}
                          >
                            Tình trạng
                          </SecondaryButton>
                          <SecondaryButton size="sm" onClick={() => openHistoryModal(a)}>Lịch sử</SecondaryButton>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
        </div>
      ) : (
        <div role="tabpanel" id="assets-panel-categories" aria-labelledby="assets-tab-categories">
        <Card>
          {categories.length === 0 ? (
            <Empty text="Chưa có danh mục thiết bị nào." hint="Nhấn 'Thêm danh mục' để phân loại nhóm thiết bị trường học." />
          ) : (
            <TableWrap label="Danh mục loại thiết bị">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Tên danh mục</Th><Th>Số thiết bị</Th><Th>Trạng thái</Th><Th>Hành động</Th>
                  </tr>
                </thead>
                <tbody>
                  {categories.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{c.name}</Td>
                      <Td className="tabular-nums">{c.assetCount ?? 0}</Td>
                      <Td>
                        <Badge tone={c.isActive ? 'green' : 'slate'}>
                          {c.isActive ? 'Hoạt động' : 'Ngưng dùng'}
                        </Badge>
                      </Td>
                      <Td>
                        <div className="flex gap-1.5">
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setEditingCat(c);
                              setCatName(c.name);
                              setCatActive(c.isActive);
                              setCatError('');
                              setCatOpen(true);
                            }}
                          >
                            Sửa
                          </SecondaryButton>
                          <SecondaryButton size="sm" onClick={() => toggleCategoryActive(c)}>
                            {c.isActive ? 'Khóa' : 'Kích hoạt'}
                          </SecondaryButton>
                        </div>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
        </div>
      )}

      <Modal title={editing ? 'Sửa tài sản' : 'Thêm tài sản'} onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleSaveAsset} className="space-y-3">
          {assetFormError && <ErrorBox message={assetFormError} />}
          <Field label="Mã tài sản" required><Input required autoFocus autoCorrect="off" autoCapitalize="none" spellCheck={false} value={code} onChange={(e) => setCode(e.target.value)} /></Field>
          <Field label="Tên tài sản" required><Input required value={name} onChange={(e) => setName(e.target.value)} /></Field>
          <Field label="Danh mục thiết bị" required>
            {activeCategories.length > 0 ? (
              <Select required value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">Chọn danh mục</option>
                {activeCategories.map((c) => (
                  <option key={c.id} value={c.name}>{c.name}</option>
                ))}
                {editing && editing.category && !activeCategories.some((c) => c.name === editing.category) && (
                  <option value={editing.category}>{editing.category}</option>
                )}
              </Select>
            ) : (
              <div className="space-y-1">
                <Input required placeholder="Nhập tên danh mục" value={category} onChange={(e) => setCategory(e.target.value)} />
                <p className="text-xs text-amber-700">Chưa có danh mục đang hoạt động. Hãy tạo ở tab "Danh mục thiết bị" trước khi thêm tài sản.</p>
              </div>
            )}
          </Field>
          <Field label="Số serial"><Input autoCorrect="off" autoCapitalize="none" spellCheck={false} value={serial} onChange={(e) => setSerial(e.target.value)} /></Field>
          <Field label="Phòng">
            <Select value={roomId} onChange={(e) => setRoomId(e.target.value)}>
              <option value="">Chưa xếp phòng</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code}{r.name ? ` - ${r.name}` : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Trạng thái">
            <Select value={status} onChange={(e) => setStatus(e.target.value)}>
              {statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </Select>
          </Field>
          <Field label="Tình trạng"><Input value={condition} onChange={(e) => setCondition(e.target.value)} /></Field>
          <Field label="Ghi chú"><Textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} /></Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang lưu...' : (editing ? 'Cập nhật' : 'Thêm')}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={editingCat ? 'Cập nhật danh mục thiết bị' : 'Thêm danh mục thiết bị'} onClose={() => { setCatOpen(false); setCatError(''); }} open={catOpen}>
        <form noValidate onSubmit={handleSaveCategory} className="space-y-4">
          {catError && <ErrorBox message={catError} />}
          <Field label="Tên danh mục" required>
            <Input required autoFocus value={catName} onChange={(e) => setCatName(e.target.value)} placeholder="VD: Máy chiếu, Máy tính..." />
          </Field>
          <label className="flex items-center gap-2 text-sm text-slate-700">
            <input type="checkbox" checked={catActive} onChange={(e) => setCatActive(e.target.checked)} />
            <span>Đang hoạt động</span>
          </label>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => { setCatOpen(false); setCatError(''); }}>Hủy</SecondaryButton>
            <PrimaryButton type="submit">{editingCat ? 'Lưu thay đổi' : 'Tạo danh mục'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Gán phòng: ${targetAsset?.code ?? ''} - ${targetAsset?.name ?? ''}`} onClose={() => { setAssignOpen(false); setAssignError(''); }} open={assignOpen}>
        <form noValidate onSubmit={handleAssignRoom} className="space-y-4">
          {assignError && <ErrorBox message={assignError} />}
          <Field label="Phòng học tiếp nhận">
            <Select autoFocus value={assignRoomId} onChange={(e) => setAssignRoomId(e.target.value)}>
              <option value="">Thu hồi khỏi phòng (Chưa xếp phòng)</option>
              {availableRooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.code}{r.name ? ` - ${r.name}` : ''}
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Ghi chú điều chuyển">
            <Textarea rows={3} value={assignNote} onChange={(e) => setAssignNote(e.target.value)} placeholder="Lý do điều chuyển phòng (tùy chọn)" />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => { setAssignOpen(false); setAssignError(''); }}>Hủy</SecondaryButton>
            <PrimaryButton type="submit">Xác nhận gán phòng</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Cập nhật tình trạng: ${targetAsset?.code ?? ''}`} onClose={() => { setCondOpen(false); setCondError(''); }} open={condOpen}>
        <form noValidate onSubmit={handleSetCondition} className="space-y-4">
          {condError && <ErrorBox message={condError} />}
          <Field label="Trạng thái vận hành" required>
            <Select value={condStatus} onChange={(e) => setCondStatus(e.target.value)}>
              {statuses.map((s) => <option key={s} value={s}>{statusLabel(s)}</option>)}
            </Select>
          </Field>
          <Field label="Mô tả tình trạng" required>
            <Input required autoFocus value={condText} onChange={(e) => setCondText(e.target.value)} placeholder="VD: Hoạt động ổn định, trầy nhẹ vỏ ngoài" />
          </Field>
          <Field label="Ghi chú kiểm tra">
            <Textarea rows={2} value={condNote} onChange={(e) => setCondNote(e.target.value)} />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => { setCondOpen(false); setCondError(''); }}>Hủy</SecondaryButton>
            <PrimaryButton type="submit">Cập nhật</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Lịch sử thiết bị: ${targetAsset?.code ?? ''} - ${targetAsset?.name ?? ''}`} onClose={() => setHistoryOpen(false)} open={historyOpen}>
        {historyLoading ? (
          <Loading text="Đang tải lịch sử..." />
        ) : historyRows.length === 0 ? (
          <Empty text="Chưa có lịch sử thay đổi cho thiết bị này." hint="Mọi thao tác tạo mới, gán phòng và cập nhật tình trạng sẽ được ghi nhận tại đây." />
        ) : (
          <TableWrap label="Lịch sử thay đổi thiết bị">
            <table className="min-w-full border-separate border-spacing-0 text-xs">
              <thead className="bg-slate-50">
                <tr><Th>Thời gian</Th><Th>Thao tác</Th></tr>
              </thead>
              <tbody>
                {historyRows.map((h, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <Td className="tabular-nums">{fmtDateTime(h.occurredAt)}</Td>
                    <Td className="font-semibold text-slate-900">{auditOperationLabel(h.operation)}</Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Modal>
    </div>
  );
};
