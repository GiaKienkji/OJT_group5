import React, { useState, useEffect } from 'react';
import { Wallet, AlertTriangle, Megaphone, Receipt, Landmark, RefreshCcw } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { financeApi, FinanceDashboard, FeeAssignment, Payment } from '../../../services/tv4Api';
import {
  PageHeader, Stat, Card, CardHeader, TableWrap, Th, Td, Badge, SecondaryButton,
  fmtMoney, fmtDate, statusTone, statusLabel, Loading, ErrorBox, Empty,
} from '../../shared/ui';

interface DashData {
  dash: FinanceDashboard;
  debts: FeeAssignment[];
  payments: Payment[];
}

export const FinanceDashboardPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const [data, setData] = useState<DashData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const canView = hasPermission('finance.manage');
  const canTrackDebts = hasPermission('debts.track');
  const canRecordPayments = hasPermission('payments.record');

  const load = async () => {
    if (!canView) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [dash, debts, payments] = await Promise.all([
        financeApi.getDashboard(),
        canTrackDebts ? financeApi.getDebts().catch(() => [] as FeeAssignment[]) : Promise.resolve([] as FeeAssignment[]),
        canRecordPayments ? financeApi.getPayments().catch(() => [] as Payment[]) : Promise.resolve([] as Payment[]),
      ]);
      setData({ dash, debts, payments });
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải được dữ liệu');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  if (!canView) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền truy cập khu vực tài chính.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải tổng quan tài chính..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Empty text="Chưa có dữ liệu tổng quan tài chính." hint="Nhấn Làm mới để tải lại số liệu mới nhất." />;

  const indicator = (v: string | number | undefined): string => {
    const n = typeof v === 'number' ? v : parseFloat(String(v ?? ''));
    if (isNaN(n)) return '-';
    return fmtMoney(n);
  };

  return (
    <div>
      <PageHeader
        title="Tổng quan Tài chính"
        subtitle="Tình hình thu chi và công nợ học sinh"
        action={
          <SecondaryButton onClick={load}>
            <RefreshCcw className="w-4 h-4" aria-hidden="true" />
            Làm mới
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-4 mb-6">
        <Stat label="Đã thu" value={indicator(data.dash.totalCollected)} icon={<Wallet className="w-5 h-5" />} tone="text-emerald-600" />
        <Stat label="Công nợ phải thu" value={indicator(data.dash.outstandingDebt)} icon={<AlertTriangle className="w-5 h-5" />} tone="text-red-600" />
        <Stat label="Chiến dịch đang chạy" value={String(data.dash.activeCampaigns ?? '-')} icon={<Megaphone className="w-5 h-5" />} tone="text-[#0B4F8A]" />
        <Stat label="Thanh toán hôm nay" value={String(data.dash.paymentsToday ?? '-')} icon={<Receipt className="w-5 h-5" />} tone="text-amber-600" />
        <Stat label="Giao dịch chưa đối soát" value={String(data.dash.unreconciledTransactions ?? '-')} icon={<Landmark className="w-5 h-5" />} tone="text-purple-600" />
      </div>

      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader title="Công nợ học sinh gần đây" />
          {data.debts.length === 0 ? (
            <Empty text="Không có công nợ tồn đọng." hint="Các khoản thu chưa thanh toán hoặc thu một phần sẽ hiển thị tại đây." />
          ) : (
            <TableWrap label="Công nợ học sinh gần đây">
              <table className="min-w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Học sinh</Th>
                    <Th>Khoản phí</Th>
                    <Th className="text-right">Phải thu</Th>
                    <Th className="text-right">Còn nợ</Th>
                    <Th>Hạn nộp</Th>
                    <Th>Trạng thái</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.debts.slice(0, 6).map((d) => (
                    <tr key={d.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{d.studentName}</Td>
                      <Td>{d.feeName}</Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(d.amountDue)}</Td>
                      <Td className="text-right text-red-700 font-semibold tabular-nums whitespace-nowrap">{fmtMoney(d.balance)}</Td>
                      <Td className="tabular-nums whitespace-nowrap">{fmtDate(d.dueDate)}</Td>
                      <Td>
                        <Badge tone={statusTone(d.status)}>{statusLabel(d.status)}</Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>

        <Card>
          <CardHeader title="Thanh toán gần đây" />
          {data.payments.length === 0 ? (
            <Empty text="Chưa có giao dịch thanh toán." hint="Các khoản thanh toán học phí mới ghi nhận sẽ hiển thị tại đây." />
          ) : (
            <TableWrap label="Thanh toán gần đây">
              <table className="min-w-full">
                <thead className="bg-slate-50">
                  <tr>
                    <Th>Học sinh</Th>
                    <Th className="text-right">Số tiền</Th>
                    <Th>Hình thức</Th>
                    <Th>Ngày</Th>
                    <Th>Trạng thái</Th>
                  </tr>
                </thead>
                <tbody>
                  {data.payments.slice(0, 6).map((p) => (
                    <tr key={p.id} className="hover:bg-slate-50">
                      <Td className="font-semibold text-slate-900">{p.studentName}</Td>
                      <Td className="text-right tabular-nums whitespace-nowrap">{fmtMoney(p.amount)}</Td>
                      <Td className="whitespace-nowrap">{statusLabel(p.method)}</Td>
                      <Td className="tabular-nums whitespace-nowrap">{fmtDate(p.paidAt)}</Td>
                      <Td>
                        <Badge tone={statusTone(p.status)}>{statusLabel(p.status)}</Badge>
                      </Td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </TableWrap>
          )}
        </Card>
      </div>
    </div>
  );
};