import React, { useState, useEffect, useMemo, useRef } from 'react';
import { ArrowLeftRight, Plus } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import {
  financeApi,
  Payment,
  BankTransaction,
  BankImportResult,
  LookupResult,
  FeeAssignment,
  Receipt,
} from '../../../services/tv4Api';
import {
  PageHeader, Card, TableWrap, Th, Td, Badge, Modal,
  PrimaryButton, SecondaryButton, Input, Select, Field, Textarea,
  statusTone, statusLabel, fmtMoney, fmtDate, fmtDateTime, Loading, ErrorBox, Empty, Toast, useToast,
} from '../../shared/ui';

type SubTab = 'payments' | 'reconcile' | 'history';

interface ImportRow {
  transactionId: string;
  reference: string;
  amount: string;
  transactionAt: string;
  description: string;
}

const emptyImportRow = (): ImportRow => ({
  transactionId: `TX-${Date.now().toString().slice(-6)}`,
  reference: '',
  amount: '',
  transactionAt: new Date(Date.now() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16),
  description: '',
});

export const PaymentsPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canRecord = hasPermission('payments.record');
  const canReconcile = hasPermission('payments.reconcile');

  const [subTab, setSubTab] = useState<SubTab>('payments');
  const [list, setList] = useState<Payment[]>([]);
  const [bankList, setBankList] = useState<BankTransaction[]>([]);
  const [historyList, setHistoryList] = useState<Payment[]>([]);
  const [lookups, setLookups] = useState<LookupResult | null>(null);
  const [studentCharges, setStudentCharges] = useState<FeeAssignment[]>([]);

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState<{ studentId?: string; status?: string }>({});
  const [bankFilter, setBankFilter] = useState<string>('');
  const [historyStudentId, setHistoryStudentId] = useState<string>('');

  const [open, setOpen] = useState(false);
  const [studentId, setStudentId] = useState('');
  const [amount, setAmount] = useState('');
  const [method, setMethod] = useState<'cash' | 'bank_transfer' | 'gateway'>('cash');
  const [externalReference, setExternalReference] = useState('');
  const [allocations, setAllocations] = useState<{ chargeId: string; amount: string }[]>([{ chargeId: '', amount: '' }]);
  const [paymentFormError, setPaymentFormError] = useState('');

  const [verifyOpen, setVerifyOpen] = useState(false);
  const [verifyPayment, setVerifyPayment] = useState<Payment | null>(null);
  const [verifyDecision, setVerifyDecision] = useState<'verified' | 'rejected'>('verified');
  const [verifyNote, setVerifyNote] = useState('');
  const [verifyError, setVerifyError] = useState('');

  const [importOpen, setImportOpen] = useState(false);
  const [importSource, setImportSource] = useState('VCB');
  const [importRows, setImportRows] = useState<ImportRow[]>([emptyImportRow()]);
  const [importFormError, setImportFormError] = useState('');

  const [reconcileOpen, setReconcileOpen] = useState(false);
  const [reconcileTx, setReconcileTx] = useState<BankTransaction | null>(null);
  const [reconcilePaymentId, setReconcilePaymentId] = useState('');
  const [reconcileError, setReconcileError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lastImportResult, setLastImportResult] = useState<BankImportResult | null>(null);
  const [receiptPreview, setReceiptPreview] = useState<{ receipt: Receipt; payment: Payment } | null>(null);
  const [receiptLoadingId, setReceiptLoadingId] = useState<string | null>(null);
  const [receiptDownloading, setReceiptDownloading] = useState(false);
  const skipFirstFilterLoad = useRef({ payments: true, bank: true, history: true });
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);

  const { toast, showToast, clearToast } = useToast();

  const loadLookups = async () => {
    try {
      setLookups(await financeApi.getLookups());
    } catch {
      // Lookups stay optional if the user lacks finance.manage
    }
  };

  const loadPayments = async () => {
    if (!canRecord && !canReconcile) return;
    setList(await financeApi.getPayments(filters));
  };

  const loadBank = async () => {
    if (!canReconcile) return;
    setBankList(await financeApi.getBankTransactions(bankFilter ? { status: bankFilter } : undefined));
  };

  const loadHistory = async () => {
    if (!canRecord) return;
    setHistoryList(await financeApi.getPaymentHistory(historyStudentId ? { studentId: historyStudentId } : undefined));
  };

  const loadAll = async () => {
    if (!canRecord && !canReconcile) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      await Promise.all([loadPayments(), loadBank(), loadHistory(), loadLookups()]);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải dữ liệu thanh toán');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);
  useEffect(() => {
    if (skipFirstFilterLoad.current.payments) {
      skipFirstFilterLoad.current.payments = false;
      return;
    }
    loadPayments().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Không tải dữ liệu thanh toán.');
    });
  }, [filters.studentId, filters.status]);
  useEffect(() => {
    if (skipFirstFilterLoad.current.bank) {
      skipFirstFilterLoad.current.bank = false;
      return;
    }
    loadBank().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Không tải dữ liệu sao kê ngân hàng.');
    });
  }, [bankFilter]);
  useEffect(() => {
    if (skipFirstFilterLoad.current.history) {
      skipFirstFilterLoad.current.history = false;
      return;
    }
    loadHistory().catch((e: unknown) => {
      setError(e instanceof Error ? e.message : 'Không tải lịch sử thanh toán.');
    });
  }, [historyStudentId]);

  useEffect(() => {
    if (!open || !studentId) {
      setStudentCharges([]);
      return;
    }
    financeApi.getDebts({ studentId }).then(setStudentCharges).catch(() => setStudentCharges([]));
  }, [open, studentId]);

  const candidateBankPayments = useMemo(
    () => list.filter((p) => p.method === 'bank_transfer' && (p.status === 'pending' || p.status === 'verified')),
    [list],
  );

  if (!canRecord && !canReconcile) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền quản lý thanh toán.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải thanh toán..." />;
  if (error) return <ErrorBox message={error} onRetry={loadAll} />;

  const handleSavePayment = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!studentId) { setPaymentFormError('Vui lòng chọn học sinh.'); return; }
    if (!amt || amt <= 0) { setPaymentFormError('Số tiền phải lớn hơn 0.'); return; }
    const allocs = allocations.filter((a) => a.chargeId && Number(a.amount) > 0);
    const sum = allocs.reduce((s, a) => s + Number(a.amount), 0);
    if (allocs.length === 0 || Math.abs(sum - amt) > 0.01) {
      setPaymentFormError('Tổng phân bổ vào các khoản thu phải bằng số tiền thanh toán.');
      return;
    }
    setPaymentFormError('');
    setSaving(true);
    try {
      await financeApi.createPayment({
        studentId,
        amount: amt,
        paymentMethod: method,
        externalReference: method === 'bank_transfer' ? externalReference.trim() || undefined : undefined,
        allocations: allocs.map((a) => ({ chargeId: a.chargeId, amount: Number(a.amount) })),
      });
      setOpen(false);
      setStudentId('');
      setAmount('');
      setMethod('cash');
      setExternalReference('');
      setAllocations([{ chargeId: '', amount: '' }]);
      await loadAll();
      showToast('Đã ghi nhận thanh toán.');
    } catch (err: unknown) {
      setPaymentFormError(err instanceof Error ? err.message : 'Ghi nhận thanh toán thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const addAlloc = () => setAllocations([...allocations, { chargeId: '', amount: '' }]);
  const removeAlloc = (i: number) => setAllocations(allocations.filter((_, idx) => idx !== i));

  const handleSelectCharge = (idx: number, chargeId: string) => {
    const found = studentCharges.find((c) => c.id === chargeId);
    setAllocations((prev) => {
      const next = prev.map((row, rIdx) =>
        rIdx === idx ? { chargeId, amount: found ? String(found.balance) : row.amount } : row,
      );
      if (found && prev.length === 1 && !amount) {
        setAmount(String(found.balance));
      }
      return next;
    });
  };

  const handleVerify = async () => {
    if (!verifyPayment) return;
    setVerifyError('');
    setSaving(true);
    try {
      await financeApi.verifyPayment(verifyPayment.id, {
        decision: verifyDecision,
        note: verifyNote.trim() || undefined,
      });
      setVerifyOpen(false);
      setVerifyPayment(null);
      setVerifyNote('');
      await loadAll();
      showToast(verifyDecision === 'verified' ? 'Đã xác nhận thanh toán.' : 'Đã từ chối thanh toán.');
    } catch (err: unknown) {
      setVerifyError(err instanceof Error ? err.message : 'Xác nhận thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handlePreviewReceipt = async (p: Payment) => {
    setReceiptLoadingId(p.id);
    try {
      const receipt = await financeApi.createReceipt(p.id);
      setReceiptPreview({ receipt, payment: p });
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Không tải được biên nhận.', 'error');
    } finally {
      setReceiptLoadingId(null);
    }
  };

  const handleDownloadReceiptPdf = async (receipt: Receipt) => {
    setReceiptDownloading(true);
    try {
      const blob = await financeApi.downloadReceipt(receipt.id);
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${receipt.receiptCode || 'bien-nhan'}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showToast(`Đã tải biên nhận ${receipt.receiptCode}.`);
    } catch (err: unknown) {
      showToast(err instanceof Error ? err.message : 'Tải biên nhận PDF thất bại.', 'error');
    } finally {
      setReceiptDownloading(false);
    }
  };

  const handleImportBank = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!importSource.trim()) { setImportFormError('Vui lòng nhập tên ngân hàng/nguồn.'); return; }
    const validRows = importRows.filter((r) => r.transactionId.trim() && r.reference.trim() && Number(r.amount) > 0);
    if (validRows.length === 0) { setImportFormError('Cần ít nhất một dòng giao dịch hợp lệ.'); return; }
    setImportFormError('');
    setSaving(true);
    try {
      const res = await financeApi.importBankTransactions({
        source: importSource.trim(),
        transactions: validRows.map((r) => ({
          transactionId: r.transactionId.trim(),
          reference: r.reference.trim(),
          amount: Number(r.amount),
          transactionAt: new Date(r.transactionAt || Date.now()).toISOString(),
          description: r.description.trim() || undefined,
        })),
      });
      setImportOpen(false);
      setImportRows([emptyImportRow()]);
      setLastImportResult(res);
      setSubTab('reconcile');
      await loadAll();
      showToast(`Đã nhập ${res.importedCount} giao dịch (trùng lặp bỏ qua: ${res.duplicateCount}).`);
    } catch (err: unknown) {
      setImportFormError(err instanceof Error ? err.message : 'Nhập sao kê thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const handleReconcile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reconcileTx || !reconcilePaymentId) {
      setReconcileError('Vui lòng chọn giao dịch thanh toán để đối soát.');
      return;
    }
    setReconcileError('');
    setSaving(true);
    try {
      const res = await financeApi.reconcile([{ bankTransactionId: reconcileTx.id, paymentId: reconcilePaymentId }]);
      setReconcileOpen(false);
      setReconcileTx(null);
      setReconcilePaymentId('');
      setReconcileError('');
      await loadAll();
      showToast(`Đã đối soát thành công ${res.matchedCount} giao dịch.`);
    } catch (err: unknown) {
      setReconcileError(err instanceof Error ? err.message : 'Đối soát thất bại.');
    } finally {
      setSaving(false);
    }
  };

  const prefillFromPayment = (idx: number, paymentId: string) => {
    const p = list.find((item) => item.id === paymentId);
    if (!p) return;
    setImportRows((prev) =>
      prev.map((row, rIdx) =>
        rIdx === idx
          ? {
              ...row,
              reference: p.externalReference || '',
              amount: String(p.amount),
              description: `${p.studentCode} - ${p.studentName}`,
            }
          : row,
      ),
    );
  };

  const methods = [
    { value: 'cash', label: 'Tiền mặt' },
    { value: 'bank_transfer', label: 'Chuyển khoản' },
    { value: 'gateway', label: 'Cổng thanh toán' },
  ];

  const subTabs: { key: SubTab; label: string }[] = [
    { key: 'payments', label: `Giao dịch thanh toán (${list.length})` },
    ...(canReconcile ? [{ key: 'reconcile' as SubTab, label: `Sao kê & Đối soát (${bankList.length})` }] : []),
    ...(canRecord ? [{ key: 'history' as SubTab, label: 'Lịch sử thanh toán' }] : []),
  ];

  const handleSubTabKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % subTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + subTabs.length) % subTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = subTabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      setSubTab(subTabs[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div>
      <PageHeader
        title="Thanh toán & Đối soát"
        subtitle="Ghi nhận thanh toán, nhập sao kê ngân hàng, đối soát và cấp biên nhận PDF"
        icon={<ArrowLeftRight className="w-6 h-6" />}
        action={
          <div className="flex flex-wrap gap-2">
            {canReconcile && (
              <SecondaryButton onClick={() => { setImportRows([emptyImportRow()]); setImportFormError(''); setImportOpen(true); }}>
                Nhập sao kê ngân hàng
              </SecondaryButton>
            )}
            {canRecord && (
              <PrimaryButton onClick={() => { setStudentId(''); setAmount(''); setMethod('cash'); setExternalReference(''); setAllocations([{ chargeId: '', amount: '' }]); setPaymentFormError(''); setOpen(true); }}>
                <Plus className="w-4 h-4" aria-hidden="true" />
                Ghi nhận thanh toán
              </PrimaryButton>
            )}
          </div>
        }
      />

      {toast && <Toast message={toast.message} onClose={clearToast} tone={toast.tone} />}

      <div role="tablist" aria-label="Chế độ xem thanh toán" className="flex items-center gap-1 overflow-x-auto border-b border-slate-200 mb-6">
        {subTabs.map((t, idx) => {
          const selected = subTab === t.key;
          return (
            <button
              key={t.key}
              ref={(el) => { tabRefs.current[idx] = el; }}
              type="button"
              role="tab"
              id={`pay-tab-${t.key}`}
              aria-controls={`pay-panel-${t.key}`}
              aria-selected={selected}
              tabIndex={selected ? 0 : -1}
              onKeyDown={(e) => handleSubTabKeyDown(idx, e)}
              onClick={() => setSubTab(t.key)}
              className={`flex-none px-4 py-2.5 text-sm font-semibold border-b-2 whitespace-nowrap cursor-pointer transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#1877F2] ${
                selected ? 'border-[#1877F2] text-[#1877F2]' : 'border-transparent text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.label}
            </button>
          );
        })}
      </div>

      {subTab === 'payments' && (
        <div role="tabpanel" id="pay-panel-payments" aria-labelledby="pay-tab-payments">
        <Card>
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">Danh sách thanh toán</h3>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Select
                aria-label="Lọc trạng thái thanh toán"
                value={filters.status || ''}
                onChange={(e) => {
                  const nextStatus = e.target.value;
                  setFilters((prev) => {
                    const { status: _removed, ...rest } = prev;
                    return nextStatus ? { ...rest, status: nextStatus } : rest;
                  });
                }}
              >
                <option value="">Tất cả trạng thái</option>
                <option value="pending">Chờ xử lý</option>
                <option value="verified">Đã xác nhận</option>
                <option value="rejected">Từ chối</option>
                <option value="refunded">Hoàn tiền</option>
              </Select>
              <SecondaryButton onClick={loadAll}>Làm mới</SecondaryButton>
            </div>
          </div>
          {list.length === 0 ? (
            <Empty text="Chưa có giao dịch thanh toán." hint="Nhấn 'Ghi nhận thanh toán' để nhập phiếu thu cho học sinh." />
          ) : (
            <TableWrap label="Danh sách giao dịch thanh toán">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Học sinh</Th><Th className="text-right">Số tiền</Th><Th>Hình thức</Th><Th>Mã tham chiếu</Th><Th>Ngày</Th><Th>Trạng thái</Th><Th>Hành động</Th>
                  </tr>
                </thead>
                <tbody>
                  {list.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{p.studentName} ({p.className})</Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(p.amount)}</Td>
                      <Td className="whitespace-nowrap">{statusLabel(p.method)}</Td>
                      <Td className="font-mono text-xs text-slate-600">{p.externalReference || '-'}</Td>
                      <Td className="tabular-nums whitespace-nowrap">{fmtDate(p.paidAt)}</Td>
                      <Td><Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge></Td>
                      <Td>
                        <div className="flex flex-wrap gap-1.5">
                          {p.status === 'pending' && canReconcile && (
                            <>
                              <SecondaryButton size="sm" onClick={() => { setVerifyPayment(p); setVerifyDecision('verified'); setVerifyNote(''); setVerifyError(''); setVerifyOpen(true); }}>
                                Xác nhận
                              </SecondaryButton>
                              <SecondaryButton size="sm" onClick={() => { setVerifyPayment(p); setVerifyDecision('rejected'); setVerifyNote(''); setVerifyError(''); setVerifyOpen(true); }}>
                                Từ chối
                              </SecondaryButton>
                            </>
                          )}
                          {p.status === 'verified' && canRecord && (
                            <SecondaryButton
                              size="sm"
                              disabled={receiptLoadingId === p.id}
                              onClick={() => handlePreviewReceipt(p)}
                            >
                              {receiptLoadingId === p.id ? 'Đang tải...' : 'Biên nhận'}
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
        </div>
      )}

      {subTab === 'reconcile' && canReconcile && (
        <div role="tabpanel" id="pay-panel-reconcile" aria-labelledby="pay-tab-reconcile">
        <Card>
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">Giao dịch ngân hàng đã nhập</h3>
            <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
              <Select aria-label="Lọc trạng thái đối soát ngân hàng" value={bankFilter} onChange={(e) => setBankFilter(e.target.value)}>
                <option value="">Tất cả</option>
                <option value="unmatched">Chưa đối soát</option>
                <option value="reconciled">Đã đối soát</option>
              </Select>
              <SecondaryButton onClick={loadBank}>Làm mới</SecondaryButton>
            </div>
          </div>
          {lastImportResult && (
            <div role="status" className="mx-5 mt-4 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-700">
              <span>
                Kết quả nhập sao kê gần nhất: <strong className="text-emerald-700">{lastImportResult.importedCount} giao dịch mới</strong>,{' '}
                <strong className={lastImportResult.duplicateCount > 0 ? 'text-amber-800' : 'text-slate-700'}>
                  {lastImportResult.duplicateCount} giao dịch trùng lặp bị bỏ qua
                </strong>.
              </span>
              <SecondaryButton size="sm" onClick={() => setLastImportResult(null)}>Ẩn</SecondaryButton>
            </div>
          )}
          {bankList.length === 0 ? (
            <Empty text="Chưa có giao dịch ngân hàng nào. Nhấn 'Nhập sao kê ngân hàng' để tải dữ liệu." />
          ) : (
            <TableWrap label="Danh sách sao kê ngân hàng">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Nguồn</Th><Th>Mã GD</Th><Th>Tham chiếu</Th><Th className="text-right">Số tiền</Th><Th>Thời gian</Th><Th>Trạng thái</Th><Th>Hành động</Th>
                  </tr>
                </thead>
                <tbody>
                  {bankList.map((tx) => {
                    const matched = Boolean(tx.paymentId);
                    return (
                      <tr key={tx.id} className="hover:bg-slate-50">
                        <Td className="font-semibold text-slate-900">{tx.source}</Td>
                        <Td className="font-mono text-xs">{tx.transactionId}</Td>
                        <Td className="font-mono text-xs text-slate-600">{tx.reference}</Td>
                        <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(tx.amount)}</Td>
                        <Td className="tabular-nums whitespace-nowrap">{fmtDateTime(tx.transactionAt)}</Td>
                        <Td>
                          <Badge tone={matched ? 'green' : 'amber'}>
                            {matched ? 'Đã đối soát' : 'Chưa khớp'}
                          </Badge>
                        </Td>
                        <Td>
                          {!matched && (
                            <PrimaryButton
                              size="sm"
                              onClick={() => {
                                const exact = candidateBankPayments.find(
                                  (p) => p.amount === tx.amount && p.externalReference === tx.reference,
                                );
                                setReconcileTx(tx);
                                setReconcilePaymentId(exact?.id || '');
                                setReconcileError('');
                                setReconcileOpen(true);
                              }}
                            >
                              Đối soát
                            </PrimaryButton>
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
        </div>
      )}

      {subTab === 'history' && canRecord && (
        <div role="tabpanel" id="pay-panel-history" aria-labelledby="pay-tab-history">
        <Card>
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">Lịch sử thanh toán học sinh</h3>
            <div className="flex flex-wrap gap-2 w-full sm:w-80">
              <Select value={historyStudentId} onChange={(e) => setHistoryStudentId(e.target.value)} aria-label="Lọc theo học sinh">
                <option value="">Tất cả học sinh</option>
                {lookups?.students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.code} - {st.name} ({st.className})
                  </option>
                ))}
              </Select>
            </div>
          </div>
          {historyList.length === 0 ? (
            <Empty text="Không có lịch sử thanh toán." />
          ) : (
            <TableWrap label="Lịch sử thanh toán">
              <table className="min-w-full border-separate border-spacing-0">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Học sinh</Th><Th className="text-right">Số tiền</Th><Th>Hình thức</Th><Th>Người thu / Duyệt</Th><Th>Ngày</Th><Th>Trạng thái</Th><Th>Biên nhận</Th>
                  </tr>
                </thead>
                <tbody>
                  {historyList.map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{p.studentCode} - {p.studentName}</Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(p.amount)}</Td>
                      <Td className="whitespace-nowrap">{statusLabel(p.method)}</Td>
                      <Td className="text-xs text-slate-600">
                        Thu: {p.recordedByName || '-'} / Duyệt: {p.verifiedByName || '-'}
                      </Td>
                      <Td className="tabular-nums whitespace-nowrap">{fmtDateTime(p.paidAt)}</Td>
                      <Td><Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge></Td>
                      <Td>
                        {p.status === 'verified' && (
                          <SecondaryButton
                            size="sm"
                            disabled={receiptLoadingId === p.id}
                            onClick={() => handlePreviewReceipt(p)}
                          >
                            {receiptLoadingId === p.id ? 'Đang tải...' : 'Biên nhận'}
                          </SecondaryButton>
                        )}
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

      <Modal title="Ghi nhận thanh toán" onClose={() => setOpen(false)} open={open}>
        <form noValidate onSubmit={handleSavePayment} className="space-y-4">
          {paymentFormError && <ErrorBox message={paymentFormError} />}
          <Field label="Học sinh" required>
            {lookups?.students.length ? (
              <Select
                required
                autoFocus
                value={studentId}
                onChange={(e) => {
                  setStudentId(e.target.value);
                  setAllocations([{ chargeId: '', amount: '' }]);
                  setAmount('');
                }}
              >
                <option value="">Chọn học sinh</option>
                {lookups.students.map((st) => (
                  <option key={st.id} value={st.id}>
                    {st.code} - {st.name} ({st.className})
                  </option>
                ))}
              </Select>
            ) : (
              <Input required placeholder="ID học sinh" value={studentId} onChange={(e) => setStudentId(e.target.value)} />
            )}
          </Field>
          <Field label="Số tiền (VND)" required>
            <Input type="number" min="1" required value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Field label="Hình thức" required>
            <Select value={method} onChange={(e) => setMethod(e.target.value as 'cash' | 'bank_transfer' | 'gateway')}>
              {methods.map((m) => (<option key={m.value} value={m.value}>{m.label}</option>))}
            </Select>
          </Field>
          {method === 'bank_transfer' && (
            <Field label="Mã tham chiếu trên sao kê">
              <Input value={externalReference} maxLength={100} onChange={(e) => setExternalReference(e.target.value)} />
            </Field>
          )}
          <fieldset className="space-y-2">
            <legend className="block text-xs font-semibold text-slate-700 mb-1">
              Phân bổ vào các khoản thu <span className="text-red-600" aria-hidden="true">*</span>
            </legend>
            {allocations.map((a, idx) => (
              <div key={idx} className="flex flex-wrap sm:flex-nowrap gap-2 items-center">
                {studentCharges.length > 0 ? (
                  <Select
                    aria-label={`Khoản thu phân bổ ${idx + 1}`}
                    value={a.chargeId}
                    onChange={(e) => handleSelectCharge(idx, e.target.value)}
                    className="flex-1 min-w-0"
                  >
                    <option value="">Chọn khoản thu còn nợ</option>
                    {studentCharges.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.campaignName} · {c.feeName} (Nợ {fmtMoney(c.balance)})
                      </option>
                    ))}
                  </Select>
                ) : (
                  <Input
                    aria-label={`Mã khoản thu ${idx + 1}`}
                    placeholder="ID khoản thu"
                    value={a.chargeId}
                    onChange={(e) => setAllocations(allocations.map((al, i) => i === idx ? { ...al, chargeId: e.target.value } : al))}
                  />
                )}
                <Input
                  aria-label={`Số tiền phân bổ ${idx + 1}`}
                  type="number"
                  min="1"
                  placeholder="Số tiền"
                  className="w-full sm:w-32"
                  value={a.amount}
                  onChange={(e) => setAllocations(allocations.map((al, i) => i === idx ? { ...al, amount: e.target.value } : al))}
                />
                {allocations.length > 1 && (
                  <SecondaryButton type="button" size="sm" onClick={() => removeAlloc(idx)}>Xóa</SecondaryButton>
                )}
              </div>
            ))}
            <SecondaryButton type="button" size="sm" onClick={addAlloc}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Thêm phân bổ
            </SecondaryButton>
            {studentId && studentCharges.length === 0 && (
              <p className="text-xs text-amber-800">Học sinh này hiện chưa có khoản công nợ chưa thanh toán.</p>
            )}
          </fieldset>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!canRecord || saving}>{saving ? 'Đang lưu...' : 'Lưu'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title={`Xác nhận: ${verifyPayment?.studentName ?? ''}`} onClose={() => setVerifyOpen(false)} open={verifyOpen}>
        <form noValidate onSubmit={(e) => { e.preventDefault(); handleVerify(); }} className="space-y-4">
          {verifyError && <ErrorBox message={verifyError} />}
          <p className="text-sm text-slate-600">{fmtMoney(verifyPayment?.amount ?? 0)} ({statusLabel(verifyPayment?.status ?? '')})</p>
          <Field label="Quyết định">
            <Select value={verifyDecision} onChange={(e) => setVerifyDecision(e.target.value as 'verified' | 'rejected')}>
              <option value="verified">Xác nhận</option>
              <option value="rejected">Từ chối</option>
            </Select>
          </Field>
          <Field label="Ghi chú xác nhận / từ chối">
            <Textarea
              rows={2}
              placeholder="Ghi chú kiểm tra chứng từ hoặc lý do từ chối (tùy chọn)"
              value={verifyNote}
              onChange={(e) => setVerifyNote(e.target.value)}
            />
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setVerifyOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang lưu...' : 'Xác nhận'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Nhập sao kê ngân hàng" onClose={() => setImportOpen(false)} open={importOpen}>
        <form noValidate onSubmit={handleImportBank} className="space-y-4">
          {importFormError && <ErrorBox message={importFormError} />}
          <Field label="Ngân hàng / Nguồn sao kê" required>
            <Input required autoFocus placeholder="VD: VCB, BIDV, MB" value={importSource} onChange={(e) => setImportSource(e.target.value)} />
          </Field>
          <div className="space-y-3">
            {importRows.map((row, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 p-3 space-y-2">
                {candidateBankPayments.length > 0 && (
                  <Select
                    value=""
                    onChange={(e) => prefillFromPayment(idx, e.target.value)}
                    aria-label="Điền nhanh từ giao dịch chuyển khoản"
                  >
                    <option value="">Điền nhanh tham chiếu từ giao dịch chuyển khoản (tùy chọn)</option>
                    {candidateBankPayments.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.studentName} - {fmtMoney(p.amount)} ({p.externalReference})
                      </option>
                    ))}
                  </Select>
                )}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    aria-label={`Mã giao dịch ngân hàng dòng ${idx + 1}`}
                    required
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Mã giao dịch NH"
                    value={row.transactionId}
                    onChange={(e) => setImportRows(importRows.map((r, i) => i === idx ? { ...r, transactionId: e.target.value } : r))}
                  />
                  <Input
                    aria-label={`Mã tham chiếu dòng ${idx + 1}`}
                    required
                    autoCorrect="off"
                    autoCapitalize="none"
                    spellCheck={false}
                    placeholder="Mã tham chiếu giao dịch"
                    value={row.reference}
                    onChange={(e) => setImportRows(importRows.map((r, i) => i === idx ? { ...r, reference: e.target.value } : r))}
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <Input
                    aria-label={`Số tiền giao dịch dòng ${idx + 1}`}
                    required
                    type="number"
                    min="1"
                    placeholder="Số tiền"
                    value={row.amount}
                    onChange={(e) => setImportRows(importRows.map((r, i) => i === idx ? { ...r, amount: e.target.value } : r))}
                  />
                  <Input
                    aria-label={`Thời gian giao dịch dòng ${idx + 1}`}
                    required
                    type="datetime-local"
                    value={row.transactionAt}
                    onChange={(e) => setImportRows(importRows.map((r, i) => i === idx ? { ...r, transactionAt: e.target.value } : r))}
                  />
                </div>
                <Input
                  aria-label={`Diễn giải dòng ${idx + 1}`}
                  placeholder="Diễn giải"
                  value={row.description}
                  onChange={(e) => setImportRows(importRows.map((r, i) => i === idx ? { ...r, description: e.target.value } : r))}
                />
              </div>
            ))}
            <SecondaryButton size="sm" onClick={() => setImportRows([...importRows, emptyImportRow()])}>
              <Plus className="w-3.5 h-3.5" aria-hidden="true" />
              Thêm dòng sao kê
            </SecondaryButton>
          </div>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => setImportOpen(false)}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={saving}>{saving ? 'Đang nhập...' : 'Nhập sao kê'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal title="Đối soát giao dịch ngân hàng" onClose={() => { setReconcileOpen(false); setReconcileError(''); }} open={reconcileOpen}>
        <form noValidate onSubmit={handleReconcile} className="space-y-4">
          {reconcileError && <ErrorBox message={reconcileError} />}
          <div className="rounded-xl bg-slate-50 border border-slate-200 p-3 text-xs space-y-1 text-slate-700">
            <div><span className="font-semibold">Nguồn:</span> {reconcileTx?.source} ({reconcileTx?.transactionId})</div>
            <div><span className="font-semibold">Tham chiếu:</span> <span className="font-mono">{reconcileTx?.reference}</span></div>
            <div><span className="font-semibold">Số tiền:</span> {fmtMoney(reconcileTx?.amount)}</div>
          </div>
          <Field label="Chọn giao dịch thanh toán chuyển khoản tương ứng" required>
            <Select required value={reconcilePaymentId} onChange={(e) => setReconcilePaymentId(e.target.value)}>
              <option value="">Chọn giao dịch học phí</option>
              {candidateBankPayments.map((p) => {
                const exact = reconcileTx && p.amount === reconcileTx.amount && p.externalReference === reconcileTx.reference;
                return (
                  <option key={p.id} value={p.id}>
                    {exact ? '[Khớp chính xác] ' : ''}{p.studentName} - {fmtMoney(p.amount)} ({p.externalReference || 'Không mã'})
                  </option>
                );
              })}
            </Select>
          </Field>
          <div className="flex justify-end gap-2">
            <SecondaryButton type="button" onClick={() => { setReconcileOpen(false); setReconcileError(''); }}>Hủy</SecondaryButton>
            <PrimaryButton type="submit" disabled={!reconcilePaymentId || saving}>{saving ? 'Đang đối soát...' : 'Khớp đối soát'}</PrimaryButton>
          </div>
        </form>
      </Modal>

      <Modal
        title={`Biên nhận thanh toán: ${receiptPreview?.receipt.receiptCode ?? ''}`}
        onClose={() => setReceiptPreview(null)}
        open={Boolean(receiptPreview)}
      >
        {receiptPreview && (
          <div className="space-y-4">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 space-y-2 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Mã biên nhận:</span>
                <span className="font-mono font-bold text-slate-900">{receiptPreview.receipt.receiptCode}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Học sinh:</span>
                <span className="font-semibold text-slate-900">
                  {receiptPreview.receipt.snapshot?.StudentCode || receiptPreview.payment.studentCode} -{' '}
                  {receiptPreview.receipt.snapshot?.StudentName || receiptPreview.payment.studentName}
                  {receiptPreview.payment.className ? ` (${receiptPreview.payment.className})` : ''}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Hình thức:</span>
                <span className="text-slate-900">{statusLabel(receiptPreview.receipt.snapshot?.Method || receiptPreview.payment.method)}</span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Ngày thanh toán:</span>
                <span className="tabular-nums text-slate-900">
                  {fmtDateTime(receiptPreview.receipt.snapshot?.PaidAt || receiptPreview.payment.paidAt)}
                </span>
              </div>
              <div className="flex justify-between gap-2">
                <span className="text-slate-600">Ngày phát hành:</span>
                <span className="tabular-nums text-slate-900">{fmtDateTime(receiptPreview.receipt.issuedAt)}</span>
              </div>
              <div className="flex justify-between gap-2 pt-2 border-t border-slate-200">
                <span className="font-semibold text-slate-700">Tổng số tiền đã thu:</span>
                <span className="font-extrabold text-emerald-700 tabular-nums">{fmtMoney(receiptPreview.receipt.amount)}</span>
              </div>
            </div>
            <div className="flex justify-end gap-2">
              <SecondaryButton type="button" onClick={() => setReceiptPreview(null)}>Đóng</SecondaryButton>
              <PrimaryButton
                type="button"
                disabled={receiptDownloading}
                onClick={() => handleDownloadReceiptPdf(receiptPreview.receipt)}
              >
                {receiptDownloading ? 'Đang tải PDF...' : 'Tải biên nhận PDF'}
              </PrimaryButton>
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
};
