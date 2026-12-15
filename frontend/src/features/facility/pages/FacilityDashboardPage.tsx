import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeftRight,
  CalendarClock,
  ChevronRight,
  ClipboardCheck,
  DoorOpen,
  Package,
  RefreshCcw,
  School,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { facilityApi, FacilityStats } from '../../../services/tv4Api';
import {
  Badge,
  Card,
  CardHeader,
  Empty,
  ErrorBox,
  Loading,
  SecondaryButton,
  Stat,
  TableWrap,
  Td,
  Th,
  Tv4PriorityItem,
  Tv4PriorityStrip,
  Tv4QuickAction,
  Tv4QuickActionsBar,
  Tv4WelcomeBanner,
  statusLabel,
  statusTone,
} from '../../shared/ui';

interface FacilityDashboardPageProps {
  onNavigate?: (key: string) => void;
  onViewProfile?: () => void;
}

export const FacilityDashboardPage: React.FC<FacilityDashboardPageProps> = ({
  onNavigate,
  onViewProfile,
}) => {
  const { user, hasPermission } = useAuth();
  const canView = hasPermission('rooms.manage');
  const [stats, setStats] = useState<FacilityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      setStats(await facilityApi.getStats());
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Không tải bảng điều khiển');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (canView) {
      load();
    } else {
      setLoading(false);
    }
  }, [canView]);

  if (!canView) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-soft-xs p-10 text-center text-slate-600">
        Bạn không có quyền xem bảng điều khiển CSVC.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải bảng điều khiển CSVC..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!stats) {
    return (
      <Empty
        text="Chưa có dữ liệu thống kê CSVC."
        hint="Nhấn Làm mới để tải lại số liệu mới nhất."
        action={
          <SecondaryButton size="sm" onClick={load}>
            <RefreshCcw className="w-4 h-4" aria-hidden="true" />
            Làm mới
          </SecondaryButton>
        }
      />
    );
  }

  const s = stats.summary;

  const quickActions: Tv4QuickAction[] = [
    {
      label: 'Quản lý phòng học',
      icon: <DoorOpen className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('rooms'),
      toneClass: 'text-[#1877F2] bg-[#F0F6FF] border-blue-200/80 hover:bg-blue-100/70',
    },
    {
      label: 'Kiểm kê tài sản',
      icon: <ClipboardCheck className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('inventory'),
      toneClass: 'text-emerald-700 bg-emerald-50 border-emerald-200/80 hover:bg-emerald-100/70',
    },
    {
      label: 'Mượn / Trả',
      icon: <ArrowLeftRight className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('loans'),
      toneClass: 'text-indigo-700 bg-indigo-50 border-indigo-200/80 hover:bg-indigo-100/70',
    },
    {
      label: 'Sự cố & Sửa chữa',
      icon: <Wrench className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('repairs'),
      toneClass: 'text-amber-800 bg-amber-50 border-amber-200/80 hover:bg-amber-100/70',
    },
    {
      label: 'Bảo trì định kỳ',
      icon: <CalendarClock className="w-3.5 h-3.5" />,
      onClick: () => onNavigate?.('maintenance'),
      toneClass: 'text-purple-700 bg-purple-50 border-purple-200/80 hover:bg-purple-100/70',
    },
  ];

  const priorityItems: Tv4PriorityItem[] = [];
  if (s.assetsNeedingRepair > 0 || s.openRepairRequests > 0) {
    const parts: string[] = [];
    if (s.assetsNeedingRepair > 0) parts.push(`${s.assetsNeedingRepair} tài sản đang hỏng`);
    if (s.openRepairRequests > 0) parts.push(`${s.openRepairRequests} phiếu sửa chữa đang mở`);
    priorityItems.push({
      id: 'repairs',
      text: `Có ${parts.join(' và ')} cần xử lý`,
      actionLabel: 'Xử lý ngay',
      onClick: () => onNavigate?.('repairs'),
      tone: 'rose',
    });
  }
  if (s.maintenanceDueCount > 0) {
    priorityItems.push({
      id: 'maintenance',
      text: `Có ${s.maintenanceDueCount} lịch bảo trì định kỳ đến hạn`,
      actionLabel: 'Xem lịch',
      onClick: () => onNavigate?.('maintenance'),
      tone: 'amber',
    });
  }
  if (s.pendingProposals > 0) {
    priorityItems.push({
      id: 'proposals',
      text: `Có ${s.pendingProposals} đề xuất mua sắm đang chờ phê duyệt`,
      actionLabel: 'Xem đề xuất',
      onClick: () => onNavigate?.('proposals'),
      tone: 'blue',
    });
  }

  return (
    <div className="space-y-6">
      {/* Row 0: Welcome Banner */}
      <Tv4WelcomeBanner
        fullName={user?.fullName || 'Nhân viên CSVC'}
        roleLabel="Quản lý Cơ sở vật chất"
        pills={[
          { icon: <School className="w-3.5 h-3.5" />, label: user?.schoolName || 'Trường THPT Chuyên SOMS' },
          { icon: <DoorOpen className="w-3.5 h-3.5" />, label: `${s.roomCount} phòng học` },
          { icon: <Package className="w-3.5 h-3.5" />, label: `${s.assetCount} tài sản` },
        ]}
        onViewProfile={onViewProfile}
      />

      {/* Row 1: Quick Actions Bar */}
      <Tv4QuickActionsBar
        actions={quickActions}
        rightSlot={
          <SecondaryButton size="sm" onClick={load}>
            <RefreshCcw className="w-3.5 h-3.5" aria-hidden="true" />
            Làm mới
          </SecondaryButton>
        }
      />

      {/* Row 2: 6 KPI Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
        <Stat
          label="Phòng học"
          value={String(s.roomCount)}
          icon={<DoorOpen className="w-6 h-6" />}
          iconBg="bg-[#F0F6FF]"
          tone="text-[#1877F2]"
          onClick={onNavigate ? () => onNavigate('rooms') : undefined}
        />
        <Stat
          label="Tổng tài sản"
          value={String(s.assetCount)}
          icon={<Package className="w-6 h-6" />}
          iconBg="bg-emerald-50"
          tone="text-emerald-600"
          onClick={onNavigate ? () => onNavigate('assets') : undefined}
        />
        <Stat
          label="Tài sản đang hỏng"
          value={String(s.assetsNeedingRepair)}
          icon={<AlertTriangle className="w-6 h-6" />}
          iconBg="bg-rose-50"
          tone="text-rose-600"
          onClick={onNavigate ? () => onNavigate('assets') : undefined}
        />
        <Stat
          label="Phiếu sửa chữa đang mở"
          value={String(s.openRepairRequests)}
          icon={<Wrench className="w-6 h-6" />}
          iconBg="bg-amber-50"
          tone="text-amber-600"
          onClick={onNavigate ? () => onNavigate('repairs') : undefined}
        />
        <Stat
          label="Bảo trì đến hạn"
          value={String(s.maintenanceDueCount)}
          icon={<CalendarClock className="w-6 h-6" />}
          iconBg="bg-indigo-50"
          tone="text-indigo-600"
          onClick={onNavigate ? () => onNavigate('maintenance') : undefined}
        />
        <Stat
          label="Đề xuất chờ duyệt"
          value={String(s.pendingProposals)}
          icon={<ShoppingBag className="w-6 h-6" />}
          iconBg="bg-purple-50"
          tone="text-purple-600"
          onClick={onNavigate ? () => onNavigate('proposals') : undefined}
        />
      </div>

      {/* Row 3: Priority Strip (only shown when counts > 0) */}
      <Tv4PriorityStrip items={priorityItems} />

      {/* Row 4: Incidents Breakdown Table */}
      <Card>
        <CardHeader
          title="Sự cố theo mức độ & trạng thái"
          action={
            onNavigate ? (
              <button
                type="button"
                onClick={() => onNavigate('repairs')}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#1877F2] hover:text-[#1465D1] rounded-lg px-2 py-1 hover:bg-[#F0F6FF] transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1877F2]"
              >
                <span>Xem chi tiết</span>
                <ChevronRight className="w-4 h-4" aria-hidden="true" />
              </button>
            ) : undefined
          }
        />
        {stats.incidents.length === 0 ? (
          <Empty
            text="Chưa có sự cố nào được ghi nhận."
            hint="Các báo cáo sự cố thiết bị từ giáo viên hoặc nhân viên CSVC sẽ thống kê tại đây."
          />
        ) : (
          <TableWrap label="Thống kê sự cố theo mức độ và trạng thái">
            <table className="min-w-full border-separate border-spacing-0">
              <thead className="bg-slate-50">
                <tr>
                  <Th>Mức độ</Th>
                  <Th>Trạng thái</Th>
                  <Th className="text-right">Số lượng</Th>
                </tr>
              </thead>
              <tbody>
                {stats.incidents.map((i) => (
                  <tr key={`${i.severity}-${i.status}`} className="hover:bg-slate-50">
                    <Td>
                      <Badge tone={statusTone(i.severity)}>{statusLabel(i.severity)}</Badge>
                    </Td>
                    <Td>
                      <Badge tone={statusTone(i.status)}>{statusLabel(i.status)}</Badge>
                    </Td>
                    <Td className="text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {i.count}
                    </Td>
                  </tr>
                ))}
              </tbody>
            </table>
          </TableWrap>
        )}
      </Card>
    </div>
  );
};
