import React, { useState, useEffect, useMemo } from 'react';
import { Plus, RotateCcw } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, Adjustment, Payment } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Field, Textarea, Select,
  statusTone, statusLabel, fmtMoney, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const AdjustmentsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canManage = hasPermission('finance.manage');
  const canApprove = hasPermission('workflow.approve');
  const canRecordPayments = hasPermission('payments.record');
  const canAccess = canManage || canApprove;

  const [list, setList] = useState<Adjustment[]>([]);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [open, setOpen] = useState(false);
  const [paymentId, setPaymentId] = useState('');
  const [type, setType] = useState<'refund' | 'correction'>('refund');
  const [amount, setAmount] = useState('');
  const [reason, setReason] = useState('');
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState('');

  const [decideOpen, setDecideOpen] = useState(false);
  const [decideAdjustment, setDecideAdjustment] = useState<Adjustment | null>(null);
  const [decision, setDecision] = useState<'approved' | 'rejected'>('approved');
  const [decideNote, setDecideNote] = useState('');
  const [decideError, setDecideError] = useState('');
  const [deciding, setDeciding] = useState(false);

  const [executeTarget, setExecuteTarget] = useState<Adjustment | null>(null);
  const [executing, setExecuting] = useState(false);

  const { toast, showToast, clearToast } = useToast();

  const load = async () => {
    if (!canAccess) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [adjs, pays] = await Promise.all([
        financeApi.getAdjustments(),
        canRecordPayments ? financeApi.getPayments().catch(() => [] as Payment[]) : Promise.resolve([] as Payment[]),
      ]);
      setList(adjs);
      setPayments(pays);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải điều chỉnh');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const paymentMap = useMemo(() => {
    const map = new Map<string, Payment>();
    for (const p of payments) map.set(p.id, p);
    return map;
  }, [payments]);

  const verifiedPayments = useMemo(
    () => payments.filter((p) => p.status === 'verified'),
    [payments],
  );

  if (!canAccess) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý điều chỉnh thanh toán.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải điều chỉnh..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;

  const handleSelectPayment = (nextId: string) => {
    setPaymentId(nextId);
    const chosen = paymentMap.get(nextId);
    if (chosen) setAmount(String(chosen.amount));
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentId) {
      setFormError('Vui lòng chọn giao dịch thanh toán đã xác nhận.');
      return;
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      setFormError('Số tiền điều chỉnh phải lớn hơn 0.');
      return;
    }
    const chosen = paymentMap.get(paymentId);
    if (chosen && amt > chosen.amount) {
      setFormError(`Số tiền điều chỉnh không được vượt quá giá trị giao dịch (${fmtMoney(chosen.amount)}).`);
      return;
    }
    if (!reason.trim()) {
      setFormError('Vui lòng nhập lý do điều chỉnh.');
      return;
    }
    setSaving(true);
    setFormError('');
    try {
      await financeApi.createAdjustment({ paymentId, type, amount: amt, reason: reason.trim() });
      setOpen(false);
      setPaymentId('');
      setType('refund');
      setAmount('');
      setReason('');
      await load();
      showToast('Đã gửi yêu cầu điều chỉnh.');
    } catch (e: unknown) {
      setFormError(e instanceof Error ? e.message : 'Gửi điều chỉnh thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleDecide = async () => {
    if (!decideAdjustment) return;
    setDecideError('');
    setDeciding(true);
    try {
      await financeApi.decideAdjustment(decideAdjustment.id, {
        decision,
        note: decideNote.trim() || undefined,
      });
      setDecideOpen(false);
      setDecideAdjustment(null);
      setDecideNote('');
      await load();
      showToast(decision === 'approved' ? 'Đã duyệt điều chỉnh.' : 'Đã từ chối điều chỉnh.');
    } catch (e: unknown) {
      setDecideError(e instanceof Error ? e.message : 'Duyệt thất bại.');
    } finally {
      setDeciding(false);
    }
  };

  const handleExecute = async () => {
    if (!executeTarget) return;
    setExecuting(true);
    try {
      await financeApi.executeAdjustment(executeTarget.id);
      setExecuteTarget(null);
      await load();
      showToast('Đã thực hiện điều chỉnh.');
    } catch (e: unknown) {
      showToast(e instanceof Error ? e.message : 'Thực hiện thất bại.', 'error');
    } finally {
      setExecuting(false);
    }
  };

  const types = [
    { value: 'refund', label: 'Hoàn tiền' },
    { value: 'correction', label: 'Điều chỉnh sai sót' },
  ];

  return (
    <div>
      <PageHeader
        title="Điều chỉnh Thanh toán"
        subtitle="Yêu cầu hoàn tiền hoặc điều chỉnh sai sót giao dịch đã xác nhận"
        icon={<RotateCcw className="w-6 h-6" />}
        action={
          <div className="flex items-center gap-2">
            <SecondaryButton onClick={load}>Làm mới</SecondaryButton>
            {canManage && (
              <PrimaryButton
                onClick={() => {
                  setPaymentId('');
                  setType('refund');
                  setAmount('');
                  setReason('');
                  setFormError('');
                  setOpen(true);
                }}
              >
                <Plus className="w-4 h-4" aria-hidden="true" />
                Yêu cầu điều chỉnh
              </PrimaryButton>
            )}
          </div>
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Danh sách điều chỉnh</h3>
        </div>
        {list.length === 0 ? (
          <Empty text="Chưa có yêu cầu điều chỉnh nào." hint="Nhấn 'Yêu cầu điều chỉnh' để gửi đề xuất hoàn tiền hoặc điều chỉnh giao dịch đã xác nhận." />
        ) : (
          <TableWrap label="Danh sách yêu cầu điều chỉnh thanh toán">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Giao dịch thanh toán</Th>
                  <Th>Loại</Th>
                  <Th className="text-right">Số tiền</Th>
                  <Th>Lý do &amp; Ghi chú duyệt</Th>
                  <Th>Trạng thái</Th>
                  <Th>Hành động</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((a) => {
                  const pay = paymentMap.get(a.paymentId);
                  const pending = a.status === 'submitted' || a.status === 'in_review';
                  const decisionNoteEntry = a.history?.find((h) => h.note);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50">
                      <Td>
                        <div className="font-semibold text-slate-900">
                          {pay ? `${pay.studentCode} - ${pay.studentName}` : 'Giao dịch thanh toán'}
                        </div>
                        {pay?.externalReference && (
                          <div className="font-mono text-xs text-slate-600">
                            {pay.externalReference}
                          </div>
                        )}
                      </Td>
                      <Td className="whitespace-nowrap">{statusLabel(a.type)}</Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(a.amount)}</Td>
                      <Td>
                        <div>{a.reason}</div>
                        {decisionNoteEntry?.note && (
                          <div className="text-xs text-slate-600 mt-0.5">
                            Ghi chú duyệt: {decisionNoteEntry.note}
                          </div>
                        )}
                      </Td>
                      <Td>
                        <Badge tone={statusTone(a.status)}>{statusLabel(a.status)}</Badge>
                      </Td>
                      <Td>
                        <div className="flex gap-2">
                          {pending && canApprove && (
                            <>
                              <SecondaryButton size="sm" onClick={() => { setDecideAdjustment(a); setDecision('approved'); setDecideNote(''); setDecideError(''); setDecideOpen(true); }}>
                                Duyệt
                              </SecondaryButton>
                              <SecondaryButton size="sm" onClick={() => { setDecideAdjustment(a); setDecision('rejected'); setDecideNote(''); setDecideError(''); setDecideOpen(true); }}>
                                Từ chối
                              </SecondaryButton>
                            </>
                          )}
                          {a.status === 'approved' && canManage && (
                            <PrimaryButton size="sm" onClick={() => setExecuteTarget(a)}>
                              Thực hiện
                            </PrimaryButton>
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
      </Card>

      <Modal title="Yêu cầu điều chỉnh" onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleCreate} className="space-y-4">
          {formError && <ErrorBox message={formError} />}
          <Field label="Giao dịch thanh toán (đã xác nhận)" required>
            <Select required autoFocus value={paymentId} onChange={(e) => handleSelectPayment(e.target.value)}>
              <option value="">Chọn giao dịch đã xác nhận</option>
              {verifiedPayments.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.studentCode} - {p.studentName} | {fmtMoney(p.amount)}{p.externalReference ? ` (${p.externalReference})` : ''}
                </option>
              ))}
            </Select>
          </Field>
          {verifiedPayments.length === 0 && (
            <p className="text-xs text-amber-800">
              Hiện chưa có giao dịch nào ở trạng thái "Đã xác nhận". Hãy xác nhận giao dịch ở mục Thanh toán trước khi lập yêu cầu hoàn/điều chỉnh.
            </p>
          )}
          <Field label="Loại điều chỉnh">
            <Select value={type} onChange={(e) => setType(e.target.value as 'refund' | 'correction')}>
              {types.map((t) => (<option key={t.value} value={t.value}>{t.label}</option>))}
            </Select>
          </Field>
          <Field label="Số tiền (VND)" required>
            <Input type="number" min="1" value={amount} onChange={(e) => setAmount(e.target.value)} required />
          </Field>
          <Field label="Lý do" required>
            <Textarea rows={3} value={reason} onChange={(e) => setReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!canManage || saving || verifiedPayments.length === 0}>
              {saving ? 'Đang gửi...' : 'Gửi yêu cầu'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Quyết định điều chỉnh" onClose={() => setDecideOpen(false)} open={decideOpen}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); handleDecide(); }} className="space-y-4">
          {decideError && <ErrorBox message={decideError} />}
          <p className="text-sm text-slate-600">
            {statusLabel(decideAdjustment?.type ?? '')} {fmtMoney(decideAdjustment?.amount)} ({decideAdjustment?.reason ?? ''})
          </p>
          <Field label="Quyết định">
            <Select value={decision} onChange={(e) => setDecision(e.target.value as 'approved' | 'rejected')}>
              <option value="approved">Duyệt</option>
              <option value="rejected">Từ chối</option>
            </Select>
          </Field>
          <Field label="Ghi chú phê duyệt">
            <Textarea
              rows={2}
              placeholder="Ghi chú quyết định của người phê duyệt (tùy chọn)"
              value={decideNote}
              onChange={(e) => setDecideNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setDecideOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!canApprove || deciding}>
              {deciding ? 'Đang lưu...' : (decision === 'approved' ? 'Duyệt' : 'Từ chối')}
            </PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Xác nhận thực hiện điều chỉnh" onClose={() => setExecuteTarget(null)} open={Boolean(executeTarget)}>
        <div className="space-y-4">
          <p className="text-sm text-slate-600">
            Thực hiện hoàn/điều chỉnh số tiền{' '}
            <strong className="text-slate-900">{fmtMoney(executeTarget?.amount)}</strong> sẽ trừ trực tiếp vào số đã thu của học sinh.
          </p>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setExecuteTarget(null)}>Hủy</SecondaryButton>
            <PrimaryButton onClick={handleExecute} disabled={executing}>
              {executing ? 'Đang thực hiện...' : 'Xác nhận thực hiện'}
            </PrimaryButton>
          </div>
        </div>
      </Modal>
    </div>
  );
};
