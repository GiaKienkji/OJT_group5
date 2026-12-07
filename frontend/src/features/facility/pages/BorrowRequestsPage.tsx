import React, { useState, useEffect } from 'react';
import { Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { facilityApi, BorrowRequest, Asset } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtDateTime, Loading, ErrorBox, Empty, Toast,
} from '../../shared/ui';

export const BorrowRequestsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assets.manage');
  const canSubmit = hasPermission('workflow.submit');

  const [list, setList] = useState<BorrowRequest[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'error' } | null>(null);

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

  const showToast = (message: string, tone: 'success' | 'error' = 'success') => {
    setToast({ message, tone });
    setTimeout(() => setToast(null), 4000);
  };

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
    }
  };

  const handleHandover = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setHandoverError('');
    try {
      await facilityApi.handoverBorrow(selectedReq.id, { note: handoverNote.trim() || undefined });
      setHandoverOpen(false);
      setSelectedReq(null);
      setHandoverNote('');
      await load();
      showToast('Đã xác nhận bàn giao thiết bị.');
    } catch (e: unknown) {
      setHandoverError(e instanceof Error ? e.message : 'Bàn giao thiết bị thất bại.');
    }
  };

  const handleReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedReq) return;
    setReturnError('');
    try {
      await facilityApi.returnBorrow(selectedReq.id, {
        condition: returnCondition.trim() || 'Tốt',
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
        title="Quản lý Mượn / Trả thiết bị"
        subtitle="Tiếp nhận yêu cầu mượn, bàn giao và xác nhận trả thiết bị (FAC-10, FAC-11, FAC-12)"
        action={
          canSubmit && (
            <PrimaryButton onClick={() => { setCreateError(''); setCreateOpen(true); }}>
              <Plus className="w-4 h-4" aria-hidden="true" />
              Mượn thiết bị
            </PrimaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={() => setToast(null)} tone={toast.tone} />}

      <Card>
        {!canManage ? (
          <Empty
            text="Bạn có thể tạo yêu cầu mượn thiết bị mới bằng nút 'Mượn thiết bị'."
            hint="Danh sách theo dõi bàn giao toàn trường chỉ hiển thị cho nhân viên quản lý CSVC."
          />
        ) : list.length === 0 ? (
          <Empty text="Chưa có yêu cầu mượn thiết bị nào." hint="Nhấn 'Mượn thiết bị' để gửi yêu cầu mượn thiết bị đang hoạt động." />
        ) : (
          <TableWrap label="Danh sách yêu cầu mượn trả thiết bị">
            <table className="min-w-full">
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
                {list.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">
                      {req.assetCode ? `${req.assetCode} - ${req.assetName}` : `${req.assetId.slice(0, 8)}...`}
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
            <PrimaryButton type="submit">Gửi yêu cầu</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Xác nhận bàn giao thiết bị" onClose={() => setHandoverOpen(false)} open={handoverOpen}>
        <form onSubmit={handleHandover} className="space-y-4">
          {handoverError && <ErrorBox message={handoverError} />}
          <p className="text-sm text-slate-600">
            Bạn đang xác nhận bàn giao thiết bị{' '}
            <strong className="text-slate-900">{selectedReq?.assetCode ? `${selectedReq.assetCode} - ${selectedReq.assetName}` : selectedReq?.id.slice(0, 8)}</strong>.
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
            <PrimaryButton type="submit">Xác nhận bàn giao</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Xác nhận trả thiết bị" onClose={() => setReturnOpen(false)} open={returnOpen}>
        <form onSubmit={handleReturn} className="space-y-4">
          {returnError && <ErrorBox message={returnError} />}
          <p className="text-sm text-slate-600">
            Kiểm tra và xác nhận thu hồi thiết bị{' '}
            <strong className="text-slate-900">{selectedReq?.assetCode ? `${selectedReq.assetCode} - ${selectedReq.assetName}` : selectedReq?.id.slice(0, 8)}</strong>.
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
            <PrimaryButton type="submit">Xác nhận thu hồi</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
