import React, { useState, useEffect, useMemo } from 'react';
import { ArrowLeftRight, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { facilityApi, BorrowRequest, Asset } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtDateTime, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

type BorrowFilter = 'all' | 'requested' | 'checked_out' | 'returned';

const BORROW_FILTERS: { key: BorrowFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'requested', label: 'Chờ bàn giao' },
  { key: 'checked_out', label: 'Đang mượn' },
  { key: 'returned', label: 'Đã trả' },
];

export const BorrowRequestsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assets.manage');
  const canSubmit = hasPermission('workflow.submit');

  const [list, setList] = useState<BorrowRequest[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [statusFilter, setStatusFilter] = useState<BorrowFilter>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [assetId, setAssetId] = useState('');
  const [purpose, setPurpose] = useState('');
  const [dueAt, setDueAt] = useState('');
  const [createError, setCreateError] = useState('');

  const [handoverOpen, setHandoverOpen] = useState(false);
  const [selectedReq, setSelectedReq] = useState<BorrowRequest | null>(null);
  const [handoverNote, setHandoverNote] = useState('');
  const [handoverError, setHandoverError] = useState('');

  const [returnOpen, setReturnOpen] = useState(false);
  const [returnCondition, setReturnCondition] = useState('Tốt');
  const [returnStatus, setReturnStatus] = useState('working');
  const [returnNote, setReturnNote] = useState('');
  const [returnError, setReturnError] = useState('');

  const load = async () => {
    if (!canManage && !canSubmit) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [reqs, asts] = await Promise.all([
        canManage ? facilityApi.getBorrowRequests() : Promise.resolve([] as BorrowRequest[]),
        facilityApi.getAssets({ status: 'working' }),
      ]);
      setList(reqs);
      setAssets(asts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh sách mượn trả.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const out = { all: list.length, requested: 0, checked_out: 0, returned: 0 };
    for (const r of list) {
      if (r.status === 'requested' || r.status === 'approved') out.requested++;
      else if (r.status === 'checked_out') out.checked_out++;
      else if (r.status === 'returned') out.returned++;
    }
    return out;
  }, [list]);

  const filteredList = useMemo(() => {
    if (statusFilter === 'all') return list;
    if (statusFilter === 'requested') return list.filter((r) => r.status === 'requested' || r.status === 'approved');
    return list.filter((r) => r.status === statusFilter);
  }, [list, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!assetId) {
      setCreateError('Vui lòng chọn thiết bị.');
      return;
    }
    if (!purpose.trim()) {
      setCreateError('Vui lòng nhập mục đích mượn.');
      return;
    }
    if (dueAt && new Date(dueAt) <= new Date()) {
      setCreateError('Hạn trả dự kiến phải ở thời điểm trong tương lai.');
      return;
    }
    setCreateError('');
    setSaving(true);
    try {
      await facilityApi.createBorrowRequest({
        assetId,
        purpose: purpose.trim(),
        dueAt: dueAt ? new Date(dueAt).toISOString() : undefined,
      });
      setCreateOpen(false);
      setAssetId('');
      setPurpose('');
      setDueAt('');
      await load();
      showToast('Đã tạo yêu cầu mượn thiết bị thành công.');
    } catch (e: unknown) {
      setCreateError(e instanceof Error ? e.message : 'Tạo yêu cầu mượn thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setHandoverError('');
    setSaving(true);
    try {
      await facilityApi.handoverBorrow(selectedReq.id, { note: handoverNote.trim() || undefined });
      setHandoverOpen(false);
      setSelectedReq(null);
      setHandoverNote('');
      await load();
      showToast('Đã xác nhận bàn giao thiết bị.');
    } catch (e: unknown) {
      setHandoverError(e instanceof Error ? e.message : 'Bàn giao thiết bị thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    if (!returnCondition.trim()) {
      setReturnError('Vui lòng nhập tình trạng khi nhận lại.');
      return;
    }
    setReturnError('');
    setSaving(true);
    try {
      await facilityApi.returnBorrow(selectedReq.id, {
        condition: returnCondition.trim(),
        status: returnStatus,
        note: returnNote.trim() || undefined,
      });
      setReturnOpen(false);
      setSelectedReq(null);
      setReturnCondition('Tốt');
      setReturnStatus('working');
      setReturnNote('');
      await load();
      showToast('Đã xác nhận thu hồi / trả thiết bị.');
    } catch (e: unknown) {
      setReturnError(e instanceof Error ? e.message : 'Xác nhận trả thiết bị thất bại.');
    } finally {
      setSaving(false);
    }
  };

  if (!canManage && !canSubmit) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập chức năng mượn trả thiết bị.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải danh sách mượn trả thiết bị..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader
        icon={<ArrowLeftRight className="w-6 h-6" />}
        title="Quản lý Mượn / Trả thiết bị"
        subtitle="Tiếp nhận yêu cầu mượn, bàn giao và xác nhận trả thiết bị"
        action={
          canSubmit && (
            <PrimaryButton onClick={() => { setCreateError(''); setCreateOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Mượn thiết bị
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        {!canManage ? (
          <Empty
            text="Bạn có thể tạo yêu cầu mượn thiết bị mới bằng nút 'Mượn thiết bị'."
            hint="Danh sách theo dõi bàn giao toàn trường chỉ hiển thị cho nhân viên quản lý CSVC."
          />
        ) : list.length === 0 ? (
          <Empty text="Chưa có yêu cầu mượn thiết bị nào." hint="Nhấn 'Mượn thiết bị' để gửi yêu cầu mượn thiết bị đang hoạt động." />
        ) : (
          <>
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái mượn trả">
                {BORROW_FILTERS.map((opt) => {
                  const active = statusFilter === opt.key;
                  return (
                    <button
                      key={opt.key}
                      type="button"
                      aria-pressed={active}
                      onClick={() => setStatusFilter(opt.key)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2] ${
                        active
                          ? 'bg-[#1877F2] text-white border-[#1877F2]'
                          : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                      }`}
                    >
                      {opt.label} ({counts[opt.key]})
                    </button>
                  );
                })}
              </div>
              <p className="text-xs font-medium text-slate-600 tabular-nums">
                Hiển thị {filteredList.length} / {list.length} yêu cầu
              </p>
            </div>
            {filteredList.length === 0 ? (
              <Empty
                text="Không có yêu cầu mượn trả phù hợp bộ lọc."
                action={<SecondaryButton size="sm" onClick={() => setStatusFilter('all')}>Xem tất cả</SecondaryButton>}
              />
            ) : (
              <TableWrap label="Danh sách yêu cầu mượn trả thiết bị">
                <table className="min-w-full border-separate border-spacing-0">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>Thiết bị</Th>
                      <Th>Người yêu cầu</Th>
                      <Th>Mục đích</Th>
                      <Th>Hạn trả dự kiến</Th>
                      <Th>Trạng thái</Th>
                      <Th>Thao tác</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredList.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">
                      {req.assetCode ? `${req.assetCode} - ${req.assetName}` : (req.assetName || 'Thiết bị')}
                    </Td>
                    <Td>{req.requesterName || '-'}</Td>
                    <Td>{req.purpose}</Td>
                    <Td className="tabular-nums">{req.dueAt ? fmtDateTime(req.dueAt) : '-'}</Td>
                    <Td>
                      <Badge tone={statusTone(req.status)}>{statusLabel(req.status)}</Badge>
                    </Td>
                    <Td>
                      <div className="flex items-center gap-1.5">
                        {canManage && (req.status === 'requested' || req.status === 'approved') && (
                          <PrimaryButton
                            size="sm"
                            onClick={() => {
                              setSelectedReq(req);
                              setHandoverNote('');
                              setHandoverError('');
                              setHandoverOpen(true);
                            }}
                          >
                            Bàn giao
                          </PrimaryButton>
                        )}
                        {canManage && req.status === 'checked_out' && (
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setSelectedReq(req);
                              setReturnCondition('Tốt');
                              setReturnStatus('working');
                              setReturnNote('');
                              setReturnError('');
                              setReturnOpen(true);
                            }}
                          >
                            Thu hồi / Trả
                          </SecondaryButton>
                        )}
                      </div>
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
            )}
          </>
        )}
      </Card>

      <Modal title="Tạo yêu cầu mượn thiết bị" onClose={() => setCreateOpen(false)} open={createOpen}>
        <form noValidate onSubmit={handleCreate} className="space-y-4">
          {createError && <ErrorBox message={createError} />}
          <Field label="Thiết bị" required>
            <Select value={assetId} onChange={(e) => setAssetId(e.target.value)} required>
              <option value="">Chọn thiết bị đang hoạt động</option>
              {assets.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.code} - {a.name} ({a.category})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Mục đích mượn" required>
            <Input
              required
              placeholder="VD: Dạy học thực hành môn Tin học, hội thảo..."
              value={purpose}
              onChange={(e) => setPurpose(e.target.value)}
            />
          </Field>
          <Field label="Hạn trả dự kiến">
            <Input
              type="datetime-local"
              value={dueAt}
              onChange={(e) => setDueAt(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang gửi...' : 'Gửi yêu cầu'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Xác nhận bàn giao thiết bị" onClose={() => setHandoverOpen(false)} open={handoverOpen}>
        <form noValidate onSubmit={handleHandover} className="space-y-4">
          {handoverError && <ErrorBox message={handoverError} />}
          <p className="text-sm text-slate-600">
            Bạn đang xác nhận bàn giao thiết bị{' '}
            <strong className="text-slate-900">{selectedReq?.assetCode ? `${selectedReq.assetCode} - ${selectedReq.assetName}` : (selectedReq?.assetName || 'đã chọn')}</strong>.
          </p>
          <Field label="Ghi chú bàn giao">
            <Textarea
              placeholder="Tình trạng phụ kiện kèm theo, số lượng bàn giao..."
              value={handoverNote}
              onChange={(e) => setHandoverNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setHandoverOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang xử lý...' : 'Xác nhận bàn giao'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Xác nhận trả thiết bị" onClose={() => setReturnOpen(false)} open={returnOpen}>
        <form noValidate onSubmit={handleReturn} className="space-y-4">
          {returnError && <ErrorBox message={returnError} />}
          <p className="text-sm text-slate-600">
            Kiểm tra và xác nhận thu hồi thiết bị{' '}
            <strong className="text-slate-900">{selectedReq?.assetCode ? `${selectedReq.assetCode} - ${selectedReq.assetName}` : (selectedReq?.assetName || 'đã chọn')}</strong>.
          </p>
          <Field label="Tình trạng khi nhận lại" required>
            <Input
              required
              placeholder="VD: Hoạt động bình thường, xước nhẹ..."
              value={returnCondition}
              onChange={(e) => setReturnCondition(e.target.value)}
            />
          </Field>
          <Field label="Trạng thái thiết bị cập nhật" required>
            <Select value={returnStatus} onChange={(e) => setReturnStatus(e.target.value)}>
              <option value="working">Hoạt động tốt</option>
              <option value="damaged">Bị hỏng / lỗi</option>
              <option value="maintenance">Cần bảo dưỡng</option>
            </Select>
          </Field>
          <Field label="Ghi chú hoàn trả">
            <Textarea
              placeholder="Nhận xét chi tiết khi nhận lại thiết bị..."
              value={returnNote}
              onChange={(e) => setReturnNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setReturnOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang xử lý...' : 'Xác nhận thu hồi'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
