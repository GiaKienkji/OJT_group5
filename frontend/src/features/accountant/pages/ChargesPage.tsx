import React, { useState, useEffect } from 'react';
import { Wallet } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, FeeAssignment, FeeAssignmentFilters, FeeCampaign, LookupResult } from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtMoney, fmtDate, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

export const ChargesPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canTrackDebts = hasPermission('debts.track');
  const canViewCharges = canTrackDebts || hasPermission('fee_campaigns.manage');
  const canManageCampaigns = hasPermission('fee_campaigns.manage');
  const [list, setList] = useState<FeeAssignment[]>([]);
  const [campaigns, setCampaigns] = useState<FeeCampaign[]>([]);
  const [lookups, setLookups] = useState<LookupResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<FeeAssignmentFilters>({});
  const [debtsOnly, setDebtsOnly] = useState(false);

  const [exemptOpen, setExemptOpen] = useState(false);
  const [exemptCharge, setExemptCharge] = useState<FeeAssignment | null>(null);
  const [exemptAmount, setExemptAmount] = useState('');
  const [exemptReason, setExemptReason] = useState('');
  const [exemptError, setExemptError] = useState('');
  const [savingExemption, setSavingExemption] = useState(false);

  const [remindOpen, setRemindOpen] = useState(false);
  const [remindCharge, setRemindCharge] = useState<FeeAssignment | null>(null);
  const [remindMessage, setRemindMessage] = useState('');
  const [remindError, setRemindError] = useState('');
  const [sendingReminder, setSendingReminder] = useState(false);

  const { toast, showToast, clearToast } = useToast();

  const buildQueryParams = (targetFilters: FeeAssignmentFilters = filters): FeeAssignmentFilters => {
    const out: FeeAssignmentFilters = {};
    if (targetFilters.campaignId) out.campaignId = targetFilters.campaignId;
    if (targetFilters.classId) out.classId = targetFilters.classId;
    if (targetFilters.status) out.status = targetFilters.status;
    if (targetFilters.overdue !== undefined) out.overdue = targetFilters.overdue;
    return out;
  };

  const load = async (targetFilters: FeeAssignmentFilters = filters) => {
    if (!canViewCharges) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const params = buildQueryParams(targetFilters);
      const [data, campaignList, lk] = await Promise.all([
        debtsOnly && canTrackDebts
          ? financeApi.getDebts(params)
          : financeApi.getFeeAssignments(params),
        canManageCampaigns ? financeApi.getFeeCampaigns().catch(() => [] as FeeCampaign[]) : Promise.resolve([] as FeeCampaign[]),
        financeApi.getLookups().catch(() => null),
      ]);
      setList(data);
      setCampaigns(campaignList);
      setLookups(lk);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải khoản thu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, [debtsOnly]);

  if (!canViewCharges) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền theo dõi khoản thu và công nợ.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải khoản thu..." />;
  if (error) return <ErrorBox message={error} onRetry={() => load()} />;

  const hasFilters = Boolean(filters.campaignId || filters.classId || filters.status || filters.overdue !== undefined);

  const handleExemption = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exemptCharge) return;
    const amount = Number(exemptAmount);
    if (!amount || amount <= 0) { setExemptError('Số tiền miễn giảm phải lớn hơn 0.'); return; }
    if (amount > exemptCharge.balance) {
      setExemptError(`Số tiền miễn giảm không được vượt quá số còn nợ (${fmtMoney(exemptCharge.balance)}).`);
      return;
    }
    if (!exemptReason.trim()) { setExemptError('Lý do miễn giảm là bắt buộc.'); return; }
    setExemptError('');
    setSavingExemption(true);
    try {
      await financeApi.createExemption(exemptCharge.id, { amount, reason: exemptReason.trim() });
      setExemptOpen(false); setExemptCharge(null); setExemptAmount(''); setExemptReason('');
      await load();
      showToast('Đã gửi yêu cầu miễn giảm.');
    } catch (e: unknown) {
      setExemptError(e instanceof Error ? e.message : 'Gửi yêu cầu thất bại.');
    } finally {
      setSavingExemption(false);
    }
  };

  const handleSendReminder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!remindCharge) return;
    setRemindError('');
    setSendingReminder(true);
    try {
      const res = await financeApi.sendReminder(remindCharge.id, {
        channel: 'in_app',
        message: remindMessage.trim() || undefined,
        requestKey: crypto.randomUUID(),
      });
      setRemindOpen(false);
      setRemindCharge(null);
      setRemindMessage('');
      setRemindError('');
      showToast(`Đã gửi nhắc nhở (${res.recipientCount} phụ huynh nhận thông báo).`);
    } catch (e: unknown) {
      setRemindError(e instanceof Error ? e.message : 'Gửi nhắc nhở thất bại.');
    } finally {
      setSendingReminder(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Khoản thu & Công nợ"
        subtitle={debtsOnly ? 'Danh sách học sinh còn nợ phải thu' : 'Danh sách tất cả khoản thu đã gán'}
        icon={<Wallet className="w-6 h-6" />}
        action={
          canTrackDebts && (
            <SecondaryButton onClick={() => setDebtsOnly(!debtsOnly)}>
              {debtsOnly ? 'Xem tất cả' : 'Chỉ công nợ'}
            </SecondaryButton>
          )
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <Card>
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <h3 className="font-bold text-slate-900">Bộ lọc</h3>
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 p-4">
          {canManageCampaigns && (
            <Field label="Chiến dịch">
              <Select value={String(filters.campaignId ?? '')} onChange={(e) => setFilters({ ...filters, campaignId: e.target.value || undefined })}>
                <option value="">Tất cả chiến dịch</option>
                {campaigns.map((cp) => (
                  <option key={cp.id} value={cp.id}>{cp.name}</option>
                ))}
              </Select>
            </Field>
          )}
          <Field label="Lớp học">
            <Select value={String(filters.classId ?? '')} onChange={(e) => setFilters({ ...filters, classId: e.target.value || undefined })}>
              <option value="">Tất cả các lớp</option>
              {(lookups?.classes ?? []).map((cl) => (
                <option key={cl.id} value={cl.id}>{cl.code} - {cl.name}</option>
              ))}
            </Select>
          </Field>
          <Field label="Trạng thái">
            <Select value={String(filters.status ?? '')} onChange={(e) => setFilters({ ...filters, status: e.target.value || undefined })}>
              <option value="">Tất cả</option>
              <option value="unpaid">Chưa thu</option>
              <option value="partially_paid">Thu một phần</option>
              <option value="paid">Đã thu</option>
            </Select>
          </Field>
          <Field label="Quá hạn">
            <Select
              value={filters.overdue === undefined ? '' : String(filters.overdue)}
              onChange={(e) => setFilters({ ...filters, overdue: e.target.value === '' ? undefined : e.target.value === 'true' })}
            >
              <option value="">Tất cả</option>
              <option value="true">Có</option>
              <option value="false">Không</option>
            </Select>
          </Field>
          <div className="flex items-end gap-2">
            <SecondaryButton onClick={() => load()}>Lọc</SecondaryButton>
            {hasFilters && (
              <SecondaryButton onClick={() => { setFilters({}); load({}); }}>Đặt lại</SecondaryButton>
            )}
          </div>
        </div>
        {list.length === 0 ? (
          <Empty
            text={debtsOnly ? 'Không có công nợ phù hợp.' : 'Chưa có khoản thu phù hợp bộ lọc.'}
            hint="Hãy thử thay đổi bộ lọc hoặc áp dụng gói phí trong mục Chiến dịch học phí."
            action={hasFilters ? (
              <SecondaryButton size="sm" onClick={() => { setFilters({}); load({}); }}>Đặt lại bộ lọc</SecondaryButton>
            ) : undefined}
          />
        ) : (
          <TableWrap label="Danh sách khoản thu và công nợ học sinh">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Học sinh</Th><Th>Lớp</Th><Th>Khoản phí</Th><Th>Chiến dịch</Th>
                  <Th className="text-right">Phải thu</Th><Th className="text-right">Đã thu</Th><Th className="text-right">Còn nợ</Th><Th>Hạn nộp</Th><Th>Trạng thái</Th><Th>Hành động</Th>
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id} className="hover:bg-slate-50">
                    <Td className="font-semibold text-slate-900">{c.studentName}</Td>
                    <Td className="whitespace-nowrap">{c.className}</Td>
                    <Td>{c.feeName}</Td>
                    <Td className="text-xs text-slate-600">{c.campaignName}</Td>
                    <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(c.amountDue)}</Td>
                    <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(c.amountPaid)}</Td>
                    <Td className={`text-right font-semibold tabular-nums whitespace-nowrap ${c.balance > 0 ? 'text-red-700' : 'text-emerald-700'}`}>{fmtMoney(c.balance)}</Td>
                    <Td className="tabular-nums whitespace-nowrap">{fmtDate(c.dueDate)}</Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-1">
                        <Badge tone={statusTone(c.status)}>{statusLabel(c.status)}</Badge>
                        {c.overdue && <Badge tone="red">Quá hạn</Badge>}
                      </div>
                    </Td>
                    <Td>
                      {c.balance > 0 && canTrackDebts && (
                        <div className="flex flex-wrap gap-1.5">
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setExemptCharge(c);
                              setExemptAmount('');
                              setExemptReason('');
                              setExemptError('');
                              setExemptOpen(true);
                            }}
                          >
                            Miễn giảm
                          </SecondaryButton>
                          <SecondaryButton
                            size="sm"
                            onClick={() => {
                              setRemindCharge(c);
                              setRemindMessage(`${c.feeName}: còn phải nộp ${new Intl.NumberFormat('vi-VN').format(c.balance)} VND.`);
                              setRemindError('');
                              setRemindOpen(true);
                            }}
                          >
                            Nhắc nợ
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

      <Modal title={`Miễn giảm: ${exemptCharge?.studentName ?? ''}`} onClose={() => setExemptOpen(false)} open={exemptOpen}>
        <form noValidate onSubmit={handleExemption} className="space-y-4">
          {exemptError && <ErrorBox message={exemptError} />}
          <p className="text-sm text-slate-600">{exemptCharge?.feeName} (còn nợ {fmtMoney(exemptCharge?.balance)})</p>
          <Field label="Số tiền miễn giảm" required>
            <Input type="number" min="1" autoFocus value={exemptAmount} onChange={(e) => setExemptAmount(e.target.value)} required />
          </Field>
          <Field label="Lý do" required>
            <Textarea value={exemptReason} onChange={(e) => setExemptReason(e.target.value)} required />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setExemptOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={savingExemption}>{savingExemption ? 'Đang gửi...' : 'Gửi yêu cầu'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Nhắc nộp học phí: ${remindCharge?.studentName ?? ''}`} onClose={() => { setRemindOpen(false); setRemindError(''); }} open={remindOpen}>
        <form noValidate onSubmit={handleSendReminder} className="space-y-4">
          {remindError && <ErrorBox message={remindError} />}
          <p className="text-sm text-slate-600">
            Khoản thu <span className="font-semibold text-slate-900">{remindCharge?.feeName}</span>, còn nợ{' '}
            <span className="font-semibold text-red-700">{fmtMoney(remindCharge?.balance)}</span>.
          </p>
          <Field label="Nội dung nhắc nhở (tùy chọn)">
            <Textarea
              rows={4}
              autoFocus
              placeholder="Để trống để hệ thống dùng mẫu nhắc nợ mặc định."
              value={remindMessage}
              onChange={(e) => setRemindMessage(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => { setRemindOpen(false); setRemindError(''); }}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={sendingReminder}>
              {sendingReminder ? 'Đang gửi...' : 'Gửi thông báo'}
            </PrimaryButton>
          </div>
        </form>
      </Modal>
    </div>
  );
};
