import React, { useState, useEffect, useMemo } from 'react';
import { ClipboardCheck, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  facilityApi, Inventory, InventoryDetail, Asset, Room,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field,
  statusTone, statusLabel, fmtDateTime, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

interface ObsRow {
  assetId: string;
  assetCode: string;
  assetName: string;
  originalRoomName?: string;
  observedRoomId?: string;
  condition: string;
  status: string;
  present: boolean;
}

export const InventoryPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assets.manage');

  const [list, setList] = useState<Inventory[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [obsRows, setObsRows] = useState<ObsRow[]>([]);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [detailOpen, setDetailOpen] = useState(false);
  const [selectedInv, setSelectedInv] = useState<InventoryDetail | null>(null);

  const roomMap = useMemo(() => {
    const m = new Map<string, Room>();
    for (const r of rooms) m.set(r.id, r);
    return m;
  }, [rooms]);

  const detailStats = useMemo(() => {
    const obs = selectedInv?.observations || [];
    let present = 0;
    let discrepancy = 0;
    for (const o of obs) {
      if (o.present) present++;
      if (o.discrepancy) discrepancy++;
    }
    return { total: obs.length, present, discrepancy };
  }, [selectedInv]);

  const load = async () => {
    if (!canManage) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [invRes, asts, rms] = await Promise.all([
        facilityApi.getInventory(),
        facilityApi.getAssets(),
        facilityApi.getRooms(),
      ]);
      setList(invRes.sessions || []);
      setAssets(asts);
      setRooms(rms);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh sách kiểm kê.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!canManage) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền thực hiện kiểm kê tài sản.
      </div>
    );
  }

  const openCreateModal = () => {
    setTitle(`Đợt kiểm kê tài sản ngày ${new Date().toLocaleDateString('vi-VN')}`);
    setFormError('');
    setObsRows(
      assets.map((a) => ({
        assetId: a.id,
        assetCode: a.code,
        assetName: a.name,
        originalRoomName: a.roomName || 'Chưa xếp phòng',
        observedRoomId: a.roomId || '',
        condition: a.condition || 'Tốt',
        status: a.status || 'working',
        present: true,
      })),
    );
    setCreateOpen(true);
  };

  const updateObs = (idx: number, patch: Partial<ObsRow>) => {
    setObsRows((prev) => {
      const clone = [...prev];
      clone[idx] = { ...clone[idx], ...patch };
      return clone;
    });
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setFormError('Vui lòng nhập tên đợt kiểm kê.');
      return;
    }
    if (obsRows.length === 0) {
      setFormError('Chưa có thiết bị nào để kiểm kê.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await facilityApi.createInventory({
        title: title.trim(),
        observations: obsRows.map((o) => ({
          assetId: o.assetId,
          observedRoomId: o.observedRoomId || undefined,
          condition: o.condition.trim() || 'Tốt',
          status: o.status,
          present: o.present,
        })),
      });
      setCreateOpen(false);
      setTitle('');
      await load();
      showToast('Đã lưu kết quả kiểm kê tài sản thành công.');
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Lưu kết quả kiểm kê thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const viewDetail = async (id: string) => {
    try {
      const detail = await facilityApi.getInventoryDetail(id);
      setSelectedInv(detail);
      setDetailOpen(true);
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Không tải được chi tiết kiểm kê.', 'error');
    }
  };

  if (loading) return <Loading text="Đang tải dữ liệu kiểm kê tài sản..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader
        icon={<ClipboardCheck className="w-6 h-6" />}
        title="Kiểm kê Tài sản Định kỳ"
        subtitle="Đối chiếu số lượng thực tế, tình trạng tài sản và phát hiện bất thường"
        action={
          canManage && (
            <PrimaryButton onClick={openCreateModal}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Tạo đợt kiểm kê mới
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        {list.length === 0 ? (
          <Empty text="Chưa có đợt kiểm kê nào được thực hiện." hint="Nhấn 'Tạo đợt kiểm kê mới' để đối chiếu tài sản thực tế theo từng phòng." />
        ) : (
          <TableWrap label="Danh sách đợt kiểm kê tài sản">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Tên đợt kiểm kê</Th>
                  <Th>Thời gian kiểm kê</Th>
                  <Th>Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((inv) => (
                  <tr key={inv.id} className="hover:bg-slate-50">
                    <Td className="font-medium text-slate-900">{inv.title}</Td>
                    <Td className="text-xs text-slate-600 tabular-nums whitespace-nowrap">{fmtDateTime(inv.countedAt)}</Td>
                    <Td>
                      <SecondaryButton size="sm" onClick={() => viewDetail(inv.id)}>
                        Xem chi tiết
                      </SecondaryButton>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Modal title="Tạo phiên kiểm kê thực tế" onClose={() => setCreateOpen(false)} open={createOpen}>
        <form noValidate onSubmit={handleCreate} className="space-y-4 max-h-[80vh] flex flex-col">
          {formError && <ErrorBox message={formError} />}
          <Field label="Tiêu đề phiên kiểm kê" required>
            <Input
              required
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl">
            <TableWrap label="Bảng ghi nhận kiểm kê thiết bị">
              <table className="min-w-full border-separate border-spacing-0 text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <Th>Có mặt</Th>
                    <Th>Mã - Tên thiết bị</Th>
                    <Th>Phòng ghi nhận</Th>
                    <Th>Tình trạng</Th>
                    <Th>Trạng thái</Th>
                  </tr>
                </thead>
                <tbody>
                  {obsRows.map((o, idx) => (
                    <tr key={o.assetId} className="hover:bg-slate-50 border-t border-slate-100">
                      <Td>
                        <input
                          type="checkbox"
                          aria-label={`Có mặt ${o.assetCode} - ${o.assetName}`}
                          checked={o.present}
                          onChange={(e) => updateObs(idx, { present: e.target.checked })}
                          className="rounded text-[#1877F2] focus:ring-[#1877F2]"
                        />
                      </Td>
                      <Td>
                        <div className="font-medium text-slate-900">{o.assetCode}</div>
                        <div className="text-slate-600">{o.assetName}</div>
                      </Td>
                      <Td>
                        <Select
                          aria-label={`Phòng ghi nhận ${o.assetCode}`}
                          value={o.observedRoomId}
                          onChange={(e) => updateObs(idx, { observedRoomId: e.target.value })}
                          className="text-xs py-1"
                        >
                          <option value="">Chưa xếp phòng</option>
                          {rooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.code} ({r.name || 'Phòng'})
                            </option>
                          ))}
                        </Select>
                      </Td>
                      <Td>
                        <Input
                          aria-label={`Tình trạng ${o.assetCode}`}
                          value={o.condition}
                          onChange={(e) => updateObs(idx, { condition: e.target.value })}
                          className="text-xs py-1"
                        />
                      </Td>
                      <Td>
                        <Select
                          aria-label={`Trạng thái ${o.assetCode}`}
                          value={o.status}
                          onChange={(e) => updateObs(idx, { status: e.target.value })}
                          className="text-xs py-1"
                        >
                          <option value="working">Hoạt động</option>
                          <option value="damaged">Hỏng</option>
                          <option value="maintenance">Bảo trì</option>
                          <option value="retired">Thanh lý</option>
                          <option value="lost">Mất</option>
                        </Select>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu đợt kiểm kê'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Chi tiết đợt kiểm kê" onClose={() => setDetailOpen(false)} open={detailOpen}>
        <div className="space-y-4 max-h-[80vh] flex flex-col">
          <div>
            <div className="font-bold text-slate-900 text-base">{selectedInv?.session?.title}</div>
            <div className="text-xs text-slate-600 mt-0.5 tabular-nums">{fmtDateTime(selectedInv?.session?.countedAt)}</div>
            <div className="mt-2 flex flex-wrap gap-2 text-xs font-medium text-slate-700 tabular-nums">
              <span className="px-2.5 py-1 rounded-lg bg-slate-100">Tổng thiết bị: {detailStats.total}</span>
              <span className="px-2.5 py-1 rounded-lg bg-emerald-50 text-emerald-700">Có mặt: {detailStats.present}</span>
              <span className={`px-2.5 py-1 rounded-lg ${detailStats.discrepancy > 0 ? 'bg-amber-50 text-amber-800' : 'bg-slate-100'}`}>
                Lệch kiểm kê: {detailStats.discrepancy}
              </span>
            </div>
          </div>
          <div className="flex-1 overflow-y-auto border border-slate-200 rounded-xl">
            <TableWrap label="Chi tiết đối chiếu kiểm kê">
              <table className="min-w-full border-separate border-spacing-0 text-xs">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <Th>Thiết bị</Th>
                    <Th>Hiện diện</Th>
                    <Th>Phòng kiểm tra</Th>
                    <Th>Tình trạng</Th>
                    <Th>Trạng thái</Th>
                    <Th>Đối chiếu</Th>
                  </tr>
                </thead>
                <tbody>
                  {(selectedInv?.observations || []).map((o) => {
                    const room = o.observedRoomId ? roomMap.get(o.observedRoomId) : undefined;
                    return (
                      <tr key={o.assetId} className="hover:bg-slate-50 border-t border-slate-100">
                        <Td className="font-semibold text-slate-900">{o.code} - {o.name}</Td>
                        <Td>
                          <Badge tone={o.present ? 'green' : 'red'}>
                            {o.present ? 'Có mặt' : 'Vắng mặt'}
                          </Badge>
                        </Td>
                        <Td>{room ? (room.name ? `${room.code} - ${room.name}` : room.code) : (o.observedRoomId ? 'Phòng khác' : 'Chưa xếp phòng')}</Td>
                        <Td>{o.condition || '-'}</Td>
                        <Td>
                          <Badge tone={statusTone(o.status)}>{statusLabel(o.status)}</Badge>
                        </Td>
                        <Td>
                          <Badge tone={o.discrepancy ? 'amber' : 'green'}>
                            {o.discrepancy ? 'Lệch kiểm kê' : 'Khớp'}
                          </Badge>
                        </Td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </TableWrap>
          </div>
          <div className="flex justify-end pt-2">
            <SecondaryButton type="button" onClick={() => setDetailOpen(false)}>Đóng</SecondaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};
