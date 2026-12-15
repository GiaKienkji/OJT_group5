import React, { useState, useEffect, useMemo } from 'react';
import { BadgePercent, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, Exemption, FeeAssignment } from '../../../services/tv4Api';
import { accountantApi } from '../services/accountantApi';
import { StudentFeeExemptionRequest } from '../../student/types/student.types';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Field, Input, Select, Textarea,
  statusTone, statusLabel, fmtMoney, fmtDate, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const ExemptionsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('finance.manage');
  const canApprove = hasPermission('workflow.approve');
  const canAccess = canManage || canApprove;

  const [charges, setCharges] = useState<FeeAssignment[]>([]);
  const [selectedChargeId, setSelectedChargeId] = useState<string>('');
  const [list, setList] = useState<Exemption[]>([]);
  const [portalExemptions, setPortalExemptions] = useState<StudentFeeExemptionRequest[]>([]);
  const [portalBusyId, setPortalBusyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingRows, setLoadingRows] = useState(false);
  const [error, setError] = useState('');

  const [decideOpen, setDecideOpen] = useState(false);
  const [decideExemption, setDecideExemption] = useState<Exemption | null>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [decisionNote, setDecisionNote] = useState('');
  const [decideError, setDecideError] = useState('');

  const [createOpen, setCreateOpen] = useState(false);
  const [createChargeId, setCreateChargeId] = useState('');
  const [createAmount, setCreateAmount] = useState('');
  const [createReason, setCreateReason] = useState('');
  const [createError, setCreateError] = useState('');
  const [saving, setSaving] = useState(false);

  const { toast, showToast, clearToast } = useToast();

  const chargeMap = useMemo(() => {
    const map = new Map<string, FeeAssignment>();
    for (const c of charges) map.set(c.id, c);
    return map;
  }, [charges]);

  const loadExemptions = async (targetChargeId: string) => {
    setLoadingRows(true);
    try {
      setList(await financeApi.getAllExemptions(targetChargeId || undefined));
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Không tải yêu cầu miễn giảm.', 'error');
    } finally {
      setLoadingRows(false);
    }
  };

  const load = async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [assigned, exemptions, portalEx] = await Promise.all([
        financeApi.getFeeAssignments(),
        financeApi.getAllExemptions(selectedChargeId || undefined),
        accountantApi.getAllExemptions('all').catch(() => [] as StudentFeeExemptionRequest[]),
      ]);
      setCharges(assigned);
      setList(exemptions);
      setPortalExemptions(portalEx);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải danh sách khoản thu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (!canAccess) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập chức năng miễn giảm học phí.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải yêu cầu miễn giảm..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const handleChargeChange = async (nextChargeId: string) => {
    setSelectedChargeId(nextChargeId);
    await loadExemptions(nextChargeId);
  };

  const handleDecide = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!decideExemption) return;
    setDecideError('');
    setSaving(true);
    try {
      await financeApi.decideExemption(decideExemption.id, {
        decision,
        note: decisionNote.trim() || undefined,
      });
      setDecideOpen(false);
      setDecideExemption(null);
      setDecisionNote('');
      await load();
      showToast(decision === 'approved' ? 'Đã duyệt miễn giảm.' : 'Đã từ chối miễn giảm.');
    } catch (err: unknown) {
      setDecideError(err instanceof Error ? err.message : 'Duyệt thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!createChargeId) { setCreateError('Vui lòng chọn khoản thu cần miễn giảm.'); return; }
    const amount = Number(createAmount);
    if (!amount || amount <= 0) { setCreateError('Số tiền miễn giảm phải lớn hơn 0.'); return; }
    const targetCharge = chargeMap.get(createChargeId);
    if (targetCharge && amount > targetCharge.balance) {
      setCreateError(`Số tiền miễn giảm không được vượt quá số còn nợ (${fmtMoney(targetCharge.balance)}).`);
      return;
    }
    if (!createReason.trim()) { setCreateError('Vui lòng nhập lý do miễn giảm.'); return; }
    setCreateError('');
    setSaving(true);
    try {
      await financeApi.createExemption(createChargeId, { amount, reason: createReason.trim() });
      setCreateOpen(false);
      setCreateChargeId('');
      setCreateAmount('');
      setCreateReason('');
      await load();
      showToast('Đã tạo yêu cầu miễn giảm.');
    } catch (err: unknown) {
      setCreateError(err instanceof Error ? err.message : 'Tạo yêu cầu thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Yêu cầu Miễn giảm"
        subtitle="Theo dõi và xử lý yêu cầu miễn giảm khoản thu học sinh"
        icon={<BadgePercent className="w-6 h-6" />}
        action={
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={load}>Làm mới</SecondaryButton>
            {canManage && charges.some((c) => c.balance > 0) && (
              <PrimaryButton onClick={() => { setCreateChargeId(selectedChargeId || ''); setCreateAmount(''); setCreateReason(''); setCreateError(''); setCreateOpen(true); }}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Đề xuất miễn giảm
              </PrimaryButton>
            )}
          </div>
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <h3 className="font-bold text-slate-900">Danh sách yêu cầu miễn giảm</h3>
          <div className="w-full sm:w-80">
            <Select value={selectedChargeId} onChange={(e) => handleChargeChange(e.target.value)} aria-label="Lọc theo khoản thu">
              <option value="">Tất cả khoản thu</option>
              {charges.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.studentName} - {c.feeName} (Nợ {fmtMoney(c.balance)})
                </option>
              ))}
            </Select>
          </div>
        </div>
        {loadingRows ? (
          <Loading text="Đang tải danh sách miễn giảm..." />
        ) : list.length === 0 ? (
          <Empty text="Chưa có yêu cầu miễn giảm nào." hint="Nhấn 'Đề xuất miễn giảm' để gửi hồ sơ xét duyệt miễn giảm cho học sinh." />
        ) : (
          <TableWrap label="Danh sách yêu cầu miễn giảm">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Học sinh</Th>
                  <Th>Khoản thu</Th>
                  <Th className="text-right">Số tiền</Th>
                  <Th>Lý do &amp; Ghi chú duyệt</Th>
                  <Th>Ngày tạo</Th>
                  <Th>Trạng thái</Th>
                  <Th>Hành động</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((ex) => {
                  const charge = chargeMap.get(ex.chargeId);
                  const pending = ex.status === 'submitted' || ex.status === 'in_review';
                  const decisionNoteEntry = ex.history?.find((h) => h.note);
                  return (
                    <tr key={ex.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">
                        {ex.studentName || charge?.studentName || 'Học sinh'}
                      </Td>
                      <Td>
                        {ex.feeName
                          ? `${ex.feeName}${charge?.className ? ` (${charge.className})` : ''}`
                          : (charge ? `${charge.feeName} (${charge.className})` : 'Khoản thu')}
                      </Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(ex.amount)}</Td>
                      <Td>
                        <div>{ex.reason}</div>
                        {decisionNoteEntry?.note && (
                          <div className="text-xs text-slate-600 mt-0.5">
                            Ghi chú duyệt: {decisionNoteEntry.note}
                          </div>
                        )}
                      </Td>
                      <Td className="tabular-nums">{fmtDate(ex.createdAt)}</Td>
                      <Td><Badge tone={statusTone(ex.status)}>{statusLabel(ex.status)}</Badge></Td>
                      <Td>
                        {pending && canApprove && (
                          <div className="flex gap-1.5">
                            <SecondaryButton size="sm" onClick={() => { setDecideExemption(ex); setDecision('approved'); setDecisionNote(''); setDecideError(''); setDecideOpen(true); }}>
                              Duyệt
                            </SecondaryButton>
                            <SecondaryButton size="sm" onClick={() => { setDecideExemption(ex); setDecision('rejected'); setDecisionNote(''); setDecideError(''); setDecideOpen(true); }}>
                              Từ chối
                            </SecondaryButton>
                          </div>
                        )}
                      </Td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>

      <Card className="mt-6">
        <div className="px-5 py-4 border-b border-slate-100">
          <h3 className="font-bold text-slate-900">Hồ sơ Miễn giảm từ Cổng Học sinh &amp; Phụ huynh</h3>
        </div>
        {portalExemptions.length === 0 ? (
          <Empty text="Chưa có hồ sơ miễn giảm gửi từ Học sinh / Phụ huynh" />
        ) : (
          <TableWrap label="Hồ sơ Miễn giảm từ Cổng Học sinh và Phụ huynh">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Học sinh</Th>
                  <Th>Chính sách</Th>
                  <Th>Mức giảm</Th>
                  <Th>Lý do</Th>
                  <Th>Trạng thái</Th>
                  <Th>Thao tác</Th>
                </tr>
              </thead>
              <tbody>
                {portalExemptions.map((req) => (
                  <tr key={req.id} className="hover:bg-slate-50">
                    <Td>
                      <div className="font-semibold text-slate-900">{req.studentName}</div>
                      <div className="text-xs text-slate-600">{req.studentCode} · {req.className}</div>
                    </Td>
                    <Td>{req.policyTypeName || req.policyType}</Td>
                    <Td className="font-semibold text-[#1877F2] tabular-nums whitespace-nowrap">
                      {req.policyType === 'gia_han' ? 'Gia hạn 15 ngày' : `${req.discountPercentage}%`}
                    </Td>
                    <Td className="max-w-xs text-xs text-slate-600">{req.reason}</Td>
                    <Td>
                      <Badge tone={req.status === 'approved' ? 'green' : req.status === 'rejected' ? 'red' : 'amber'}>
                        {req.statusTextVi || req.status}
                      </Badge>
                    </Td>
                    <Td>
                      {req.status === 'pending' && (
                        <div className="flex gap-1.5">
                          <PrimaryButton
                            type="button"
                            size="sm"
                            disabled={portalBusyId === req.id}
                            onClick={async () => {
                              setPortalBusyId(req.id);
                              try {
                                await accountantApi.reviewExemption(req.id, {
                                  approve: true,
                                  reviewNotes: 'Phòng Kế toán đã kiểm tra minh chứng và phê duyệt miễn giảm.',
                                });
                                showToast(`Đã duyệt miễn giảm cho ${req.studentName}.`);
                                await load();
                              } catch (err: unknown) {
                                showToast(err instanceof Error ? err.message : 'Lỗi duyệt miễn giảm', 'error');
                              } finally {
                                setPortalBusyId(null);
                              }
                            }}
                          >
                            Duyệt
                          </PrimaryButton>
                          <SecondaryButton
                            type="button"
                            size="sm"
                            disabled={portalBusyId === req.id}
                            onClick={async () => {
                              setPortalBusyId(req.id);
                              try {
                                await accountantApi.reviewExemption(req.id, {
                                  approve: false,
                                  reviewNotes: 'Minh chứng chưa đủ điều kiện miễn giảm theo quy định.',
                                });
                                showToast(`Đã từ chối hồ sơ của ${req.studentName}.`);
                                await load();
                              } catch (err: unknown) {
                                showToast(err instanceof Error ? err.message : 'Lỗi từ chối miễn giảm', 'error');
                              } finally {
                                setPortalBusyId(null);
                              }
                            }}
                          >
                            Từ chối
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

      <Modal title="Quyết định miễn giảm" onClose={() => setDecideOpen(false)} open={decideOpen}>
        <form noValidate onSubmit={handleDecide} className="space-y-4">
          {decideError && <ErrorBox message={decideError} />}
          <p className="text-sm text-slate-600">
            Số tiền: <span className="font-semibold text-slate-900">{fmtMoney(decideExemption?.amount ?? 0)}</span>. Lý do: {decideExemption?.reason ?? ''}
          </p>
          <Field label="Quyết định">
            <Select value={decision} onChange={(e) => setDecision(e.target.value as 'approved' | 'rejected')}>
              <option value="approved">Duyệt</option>
              <option value="rejected">Từ chối</option>
            </Select>
          </Field>
          <Field label="Ghi chú phê duyệt">
            <Textarea value={decisionNote} onChange={(e) => setDecisionNote(e.target.value)} placeholder="Ghi chú quyết định (tùy chọn)" />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setDecideOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!canApprove || saving}>{saving ? 'Đang lưu...' : (decision === 'approved' ? 'Duyệt' : 'Từ chối')}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Đề xuất miễn giảm khoản thu" onClose={() => setCreateOpen(false)} open={createOpen}>
        <form noValidate onSubmit={handleCreate} className="space-y-4">
          {createError && <ErrorBox message={createError} />}
          <Field label="Khoản thu cần miễn giảm" required>
            <Select value={createChargeId} onChange={(e) => setCreateChargeId(e.target.value)} required>
              <option value="">Chọn khoản thu</option>
              {charges.filter((c) => c.balance > 0).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.studentName} - {c.feeName} (Còn nợ {fmtMoney(c.balance)})
                </option>
              ))}
            </Select>
          </Field>
          <Field label="Số tiền miễn giảm" required>
            <Input type="number" min="1" value={createAmount} onChange={(e) => setCreateAmount(e.target.value)} required />
          </Field>
          <Field label="Lý do miễn giảm" required>
            <Textarea value={createReason} onChange={(e) => setCreateReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setCreateOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang gửi...' : 'Gửi đề xuất'}</PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
