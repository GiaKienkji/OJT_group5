import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CreditCard,
  GraduationCap,
  Landmark,
  Megaphone,
  Receipt,
  RefreshCcw,
  School,
  Wallet,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { FeeAssignment, financeApi, FinanceDashboard, Payment } from '../../../services/tv4Api';
import {
  Badge,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  fmtDate,
  fmtMoney,
  Loading,
  SecondaryButton,
  Stat,
  statusLabel,
  statusTone,
  TableWrap,
  Td,
  Th,
  Tv4PriorityItem,
  Tv4PriorityStrip,
  Tv4QuickAction,
  Tv4QuickActionsBar,
  Tv4WelcomeBanner,
} from '../../shared/ui';

interface DashData {
  dash: FinanceDashboard;
  debts: FeeAssignment[];
  payments: Payment[];
}

interface FinanceDashboardPageProps {
  onNavigate?: (key: string) => void;
  onViewProfile?: () => void;
}

export const FinanceDashboardPage: React.FC<FinanceDashboardPageProps> = ({
  onNavigate,
  onViewProfile,
}) => {
  const { user, hasPermission } = useAuth();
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
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-xs p-10 text-center text-slate-600">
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

  const outstandingDebtNum = Number(data.dash.outstandingDebt ?? 0);
  const unreconciledCount = Number(data.dash.unreconciledTransactions ?? 0);

  const quickActions: Tv4QuickAction[] = [
    {
      label: 'Khoản thu & Công nợ',
      icon: <Wallet className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('charges'),
      toneClass: 'text-[#1877F2] bg-[#F0F6FF] border-blue-200/80 hover:bg-blue-100/70',
    },
    {
      label: 'Ghi nhận thanh toán',
      icon: <CreditCard className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('payments'),
      toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200/80 hover:bg-emerald-100/70',
    },
    {
      label: 'Đối soát ngân hàng',
      icon: <Landmark className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('payments'),
      toneClass: 'text-indigo-700 bg-indigo-50 border-indigo-200/80 hover:bg-indigo-100/70',
    },
    {
      label: 'Chiến dịch học phí',
      icon: <Megaphone className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('campaigns'),
      toneClass: 'text-amber-800 bg-amber-50 border-amber-200/80 hover:bg-amber-100/70',
    },
    {
      label: 'Thu học phí HS/PH',
      icon: <GraduationCap className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('student-fees'),
      toneClass: 'text-purple-700 bg-purple-50 border-purple-200/80 hover:bg-purple-100/70',
    },
  ];

  const priorityItems: Tv4PriorityItem[] = [];
  if (outstandingDebtNum > 0) {
    priorityItems.push({
      id: 'outstanding-debt',
      text: `Tổng công nợ học phí còn phải thu: ${fmtMoney(outstandingDebtNum)}`,
      actionLabel: 'Xem công nợ',
      onClick: () => onNavigate?.('charges'),
      tone: 'amber',
    });
  }
  if (unreconciledCount > 0) {
    priorityItems.push({
      id: 'unreconciled-tx',
      text: `Có ${unreconciledCount} giao dịch ngân hàng đang chờ đối soát`,
      actionLabel: 'Đối soát ngay',
      onClick: () => onNavigate?.('payments'),
      tone: 'rose',
    });
  }

  return (
    <div className="space-y-6">
      <Tv4WelcomeBanner
        fullName={user?.fullName || 'Kế toán'}
        roleLabel="Kế toán tài chính"
        pills={[
          { icon: <School className="w-3.5 h-3.5" />, label: user?.schoolName || 'Trường THPT Chuyên SOMS' },
          { icon: <Megaphone className="w-3.5 h-3.5" />, label: `${data.dash.activeCampaigns ?? 0} chiến dịch đang chạy` },
          { icon: <Receipt className="w-3.5 h-3.5" />, label: `${data.dash.paymentsToday ?? 0} giao dịch hôm nay` },
        ]}
        onViewProfile={onViewProfile}
      />

      <Tv4QuickActionsBar
        actions={quickActions}
        rightSlot={
          <SecondaryButton size="sm" onClick={load}>
            <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Làm mới
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        <Stat
          label="Đã thu"
          value={indicator(data.dash.totalCollected)}
          icon={<Wallet className="w-6 h-6" />}
          tone="text-emerald-600"
          iconBg="bg-emerald-50"
          onClick={onNavigate ? () => onNavigate('payments') : undefined}
        />
        <Stat
          label="Công nợ phải thu"
          value={indicator(data.dash.outstandingDebt)}
          icon={<AlertTriangle className="w-6 h-6" />}
          tone="text-rose-600"
          iconBg="bg-rose-50"
          onClick={onNavigate ? () => onNavigate('charges') : undefined}
        />
        <Stat
          label="Chiến dịch đang chạy"
          value={String(data.dash.activeCampaigns ?? '-')}
          icon={<Megaphone className="w-6 h-6" />}
          tone="text-blue-600"
          iconBg="bg-blue-50"
          onClick={onNavigate ? () => onNavigate('campaigns') : undefined}
        />
        <Stat
          label="Thanh toán hôm nay"
          value={String(data.dash.paymentsToday ?? '-')}
          icon={<Receipt className="w-6 h-6" />}
          tone="text-amber-600"
          iconBg="bg-amber-50"
          onClick={onNavigate ? () => onNavigate('payments') : undefined}
        />
        <Stat
          label="Giao dịch chưa đối soát"
          value={String(data.dash.unreconciledTransactions ?? '-')}
          icon={<Landmark className="w-6 h-6" />}
          tone="text-purple-600"
          iconBg="bg-purple-50"
          onClick={onNavigate ? () => onNavigate('payments') : undefined}
        />
      </div>

      <Tv4PriorityStrip items={priorityItems} />

      <div className="grid grid-cols-1 2xl:grid-cols-2 gap-6">
        <Card>
          <CardHeader
            title="Công nợ học sinh gần đây"
            action={
              onNavigate ? (
                <SecondaryButton size="sm" onClick={() => onNavigate('charges')}>
                  Xem tất cả
                </SecondaryButton>
              ) : undefined
            }
          />
          {data.debts.length === 0 ? (
            <Empty text="Không có công nợ tồn đọng." hint="Các khoản thu chưa thanh toán hoặc thu một phần sẽ hiển thị tại đây." />
          ) : (
            <TableWrap label="Công nợ học sinh gần đây">
              <table className="min-w-full border-separate border-spacing-0">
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
          <CardHeader
            title="Thanh toán gần đây"
            action={
              onNavigate ? (
                <SecondaryButton size="sm" onClick={() => onNavigate('payments')}>
                  Xem tất cả
                </SecondaryButton>
              ) : undefined
            }
          />
          {data.payments.length === 0 ? (
            <Empty text="Chưa có giao dịch thanh toán." hint="Các khoản thanh toán học phí mới ghi nhận sẽ hiển thị tại đây." />
          ) : (
            <TableWrap label="Thanh toán gần đây">
              <table className="min-w-full border-separate border-spacing-0">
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
