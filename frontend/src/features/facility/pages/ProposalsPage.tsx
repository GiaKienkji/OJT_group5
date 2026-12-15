import React, { useState, useEffect, useMemo } from 'react';
import { Plus, ShoppingBag } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  facilityApi, Proposal, Asset,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtMoney, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

type ProposalFilter = 'all' | 'pending' | 'approved' | 'rejected';

const PROPOSAL_FILTERS: { key: ProposalFilter; label: string }[] = [
  { key: 'all', label: 'Tất cả' },
  { key: 'pending', label: 'Chờ duyệt' },
  { key: 'approved', label: 'Đã duyệt' },
  { key: 'rejected', label: 'Từ chối' },
];

export const ProposalsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('assets.manage');
  const canApprove = hasPermission('facilities.approve_purchase') || hasPermission('workflow.approve');
  const canAccess = canManage || canApprove;

  const [list, setList] = useState<Proposal[]>([]);
  const [assets, setAssets] = useState<Asset[]>([]);
  const [statusFilter, setStatusFilter] = useState<ProposalFilter>('all');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const { toast, showToast, clearToast } = useToast();

  const [createOpen, setCreateOpen] = useState(false);
  const [propType, setPropType] = useState<'purchase' | 'replacement'>('purchase');
  const [title, setTitle] = useState('');
  const [desc, setDesc] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [estimatedCost, setEstimatedCost] = useState('');
  const [assetId, setAssetId] = useState('');
  const [createError, setCreateError] = useState('');

  const [decisionOpen, setDecisionOpen] = useState(false);
  const [selectedProp, setSelectedProp] = useState<Proposal | null>(null);
  const [decisionType, setDecisionType] = useState<'approved' | 'rejected'>('approved');
  const [decisionNote, setDecisionNote] = useState('');
  const [decisionError, setDecisionError] = useState('');

  const load = async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [props, asts] = await Promise.all([
        facilityApi.getProposals(),
        canManage ? facilityApi.getAssets().catch(() => [] as Asset[]) : Promise.resolve([] as Asset[]),
      ]);
      setList(props);
      setAssets(asts);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không thể tải danh sách đề xuất.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const counts = useMemo(() => {
    const out = { all: list.length, pending: 0, approved: 0, rejected: 0 };
    for (const p of list) {
      if (p.status === 'submitted' || p.status === 'in_review' || p.status === 'pending') out.pending++;
      else if (p.status === 'approved') out.approved++;
      else if (p.status === 'rejected') out.rejected++;
    }
    return out;
  }, [list]);

  const filteredList = useMemo(() => {
    if (statusFilter === 'all') return list;
    if (statusFilter === 'pending') return list.filter((p) => p.status === 'submitted' || p.status === 'in_review' || p.status === 'pending');
    return list.filter((p) => p.status === statusFilter);
  }, [list, statusFilter]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setCreateError('Vui lòng nhập tiêu đề đề xuất.');
      return;
    }
    if (!desc.trim()) {
      setCreateError('Vui lòng nhập mô tả nhu cầu & lý do.');
      return;
    }
    if (propType === 'replacement' && !assetId) {
      setCreateError('Đề xuất thay thế bắt buộc phải chọn thiết bị hiện có.');
      return;
    }
    const qty = Number(quantity);
    if (!Number.isInteger(qty) || qty <= 0) {
      setCreateError('Số lượng phải là số nguyên lớn hơn 0.');
      return;
    }
    const costVal = estimatedCost.trim() === '' ? undefined : Number(estimatedCost);
    if (costVal !== undefined && (isNaN(costVal) || costVal < 0)) {
      setCreateError('Dự toán kinh phí không được âm.');
      return;
    }
    setCreateError('');
    setSaving(true);
    try {
      await facilityApi.createProposal({
        type: propType,
        title: title.trim(),
        description: desc.trim(),
        quantity: qty,
        estimatedCost: costVal,
        assetId: propType === 'replacement' ? assetId : undefined,
      });
      setCreateOpen(false);
      setTitle('');
      setDesc('');
      setQuantity('1');
      setEstimatedCost('');
      setAssetId('');
      await load();
      showToast('Đã gửi đề xuất lên Ban giám hiệu thành công.');
    } catch (e: unknown) {
      setCreateError(e instanceof Error ? e.message : 'Gửi đề xuất thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDecision = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedProp) return;
    setDecisionError('');
    setSaving(true);
    try {
      await facilityApi.decideProposal(selectedProp.id, {
        decision: decisionType,
        note: decisionNote.trim() || undefined,
      });
      setDecisionOpen(false);
      setSelectedProp(null);
      setDecisionNote('');
      await load();
      showToast(`Đã ${decisionType === 'approved' ? 'phê duyệt' : 'từ chối'} đề xuất.`);
    } catch (e: unknown) {
      setDecisionError(e instanceof Error ? e.message : 'Xử lý đề xuất thất bại.');
    } finally {
      setSaving(false);
    }
  };

  if (!canAccess) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập đề xuất mua sắm & thay thế.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải đề xuất mua sắm & thay thế..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  return (
    <div>
      <PageHeader
        icon={<ShoppingBag className="w-6 h-6" />}
        title="Đề xuất Mua sắm & Thay thế Thiết bị"
        subtitle="Lập tờ trình mua sắm, đề xuất thay thế thiết bị hỏng và theo dõi phê duyệt của BGH"
        action={
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={load}>Làm mới</SecondaryButton>
            {canManage && (
              <PrimaryButton onClick={() => { setCreateError(''); setCreateOpen(true); }}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Lập đề xuất mới
              </PrimaryButton>
            )}
          </div>
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        {list.length === 0 ? (
          <Empty text="Chưa có đề xuất nào được tạo." hint="Nhấn 'Lập đề xuất mới' để gửi tờ trình mua sắm hoặc thay thế thiết bị tới Ban giám hiệu." />
        ) : (
          <>
            <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Lọc theo trạng thái đề xuất">
                {PROPOSAL_FILTERS.map((opt) => {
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
                Hiển thị {filteredList.length} / {list.length} đề xuất
              </p>
            </div>
            {filteredList.length === 0 ? (
              <Empty
                text="Không có đề xuất phù hợp bộ lọc."
                action={<SecondaryButton size="sm" onClick={() => setStatusFilter('all')}>Xem tất cả</SecondaryButton>}
              />
            ) : (
              <TableWrap label="Danh sách đề xuất mua sắm và thay thế">
                <table className="min-w-full border-separate border-spacing-0">
                  <thead className="bg-slate-50">
                    <tr>
                      <Th>Loại đề xuất</Th>
                      <Th>Tiêu đề</Th>
                      <Th className="text-right">Số lượng</Th>
                      <Th className="text-right">Dự toán kinh phí</Th>
                      <Th>Trạng thái</Th>
                      <Th>Thao tác</Th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredList.map((p) => {
                  const decisionNoteEntry = p.history?.find((h) => h.note);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <Td>
                        <span className="font-medium text-slate-800 whitespace-nowrap">
                          {p.type === 'purchase' ? 'Mua sắm mới' : 'Thay thế thiết bị'}
                        </span>
                      </Td>
                      <Td>
                        <div>
                          <div className="font-medium text-slate-900">{p.title}</div>
                          {p.description && (
                            <div className="text-xs text-slate-600 mt-0.5 whitespace-pre-line">{p.description}</div>
                          )}
                          {decisionNoteEntry?.note && (
                            <div className="text-xs text-slate-600 mt-0.5">
                              Ý kiến duyệt: {decisionNoteEntry.note}
                            </div>
                          )}
                        </div>
                      </Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{p.quantity}</Td>
                      <Td className="text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                        {p.estimatedCost ? fmtMoney(p.estimatedCost) : '-'}
                      </Td>
                      <Td>
                        <Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge>
                      </Td>
                      <Td>
                        <div className="flex items-center gap-1.5">
                          {canApprove && (p.status === 'submitted' || p.status === 'in_review' || p.status === 'pending') && (
                            <SecondaryButton
                              size="sm"
                              onClick={() => {
                                setSelectedProp(p);
                                setDecisionType('approved');
                                setDecisionNote('');
                                setDecisionError('');
                                setDecisionOpen(true);
                              }}
                            >
                              Xét duyệt
                            </SecondaryButton>
                          )}
                        </div>
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
            )}
          </>
        )}
      </Card>

      <Modal title="Lập đề xuất mua sắm / thay thế" onClose={() => setCreateOpen(false)} open={createOpen}>
        <form noValidate onSubmit={handleCreate} className="space-y-4">
          {createError && <ErrorBox message={createError} />}
          <Field label="Loại đề xuất" required>
            <Select value={propType} onChange={(e) => setPropType(e.target.value as 'purchase' | 'replacement')}>
              <option value="purchase">Mua sắm thiết bị mới</option>
              <option value="replacement">Thay thế thiết bị cũ / hỏng</option>
            </Select>
          </Field>
          {propType === 'replacement' && (
            <Field label="Thiết bị cũ cần thay thế" required>
              <Select value={assetId} onChange={(e) => setAssetId(e.target.value)} required>
                <option value="">Chọn thiết bị cần thay thế</option>
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.code} - {a.name} ({statusLabel(a.status)})
                  </option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Tiêu đề đề xuất" required>
            <Input
              required
              placeholder="VD: Mua sắm thêm 10 màn chiếu tương tác cho khối 9..."
              value={title}
              onChange={(e) => setTitle(e.target.value)}
            />
          </Field>
          <Field label="Mô tả nhu cầu & lý do" required>
            <Textarea
              required
              placeholder="Giải trình nhu cầu thực tế phục vụ công tác giảng dạy..."
              value={desc}
              onChange={(e) => setDesc(e.target.value)}
            />
          </Field>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Field label="Số lượng" required>
              <Input
                type="number"
                min="1"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            </Field>
            <Field label="Dự toán kinh phí (VNĐ)">
              <Input
                type="number"
                min="0"
                placeholder="VD: 50000000"
                value={estimatedCost}
                onChange={(e) => setEstimatedCost(e.target.value)}
              />
            </Field>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang gửi...' : 'Gửi tờ trình'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Phê duyệt đề xuất" onClose={() => setDecisionOpen(false)} open={decisionOpen}>
        <form noValidate onSubmit={handleDecision} className="space-y-4">
          {decisionError && <ErrorBox message={decisionError} />}
          <p className="text-sm text-slate-600">
            Xem xét đề xuất: <strong className="text-slate-900">{selectedProp?.title}</strong>
          </p>
          <Field label="Ý kiến phê duyệt" required>
            <Select value={decisionType} onChange={(e) => setDecisionType(e.target.value as 'approved' | 'rejected')}>
              <option value="approved">Đồng ý phê duyệt (Chấp thuận kinh phí)</option>
              <option value="rejected">Không đồng ý (Từ chối tờ trình)</option>
            </Select>
          </Field>
          <Field label="Ghi chú / Nhận xét lý do">
            <Textarea
              placeholder="Ý kiến chỉ đạo của Ban giám hiệu..."
              value={decisionNote}
              onChange={(e) => setDecisionNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2 pt-2">
            <SecondaryButton type="button" onClick={() => setDecisionOpen(false)}>
              Hủy
            </SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Xác nhận quyết định'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
