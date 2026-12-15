import React, { useState, useEffect } from 'react';
import { DoorOpen, Package, AlertTriangle, Wrench, CalendarClock, ClipboardCheck, RefreshCcw } from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { facilityApi, FacilityStats } from '../../../services/tv4Api';
import {
  PageHeader, Stat, Card, CardHeader, TableWrap, Th, Td, Badge, SecondaryButton,
  statusTone, statusLabel, Loading, ErrorBox, Empty,
} from '../../shared/ui';

export const FacilityDashboardPage: React.FC = () => {
  const { hasPermission } = useAuth();
  const canView = hasPermission('rooms.manage');
  const [stats, setStats] = useState<FacilityStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try { setStats(await facilityApi.getStats()); }
    catch (e: unknown) { setError(e instanceof Error ? e.message : 'Không tải bảng điều khiển'); }
    finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  if (!canView) {
    return (
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs p-10 text-center text-slate-600">
        Bạn không có quyền xem bảng điều khiển CSVC.
      </div>
    );
  }

  if (loading) return <Loading text="Đang tải bảng điều khiển CSVC..." />;
  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!stats) return <Empty text="Chưa có dữ liệu thống kê CSVC." hint="Nhấn Làm mới để tải lại số liệu mới nhất." />;

  const s = stats.summary;

  return (
    <div>
      <PageHeader
        title="Tổng quan Cơ sở vật chất"
        subtitle="Theo dõi số lượng phòng học, tài sản, phiếu sửa chữa, bảo trì đến hạn và đề xuất mua sắm"
        action={
          <SecondaryButton onClick={load}>
            <RefreshCcw className="w-4 h-4" aria-hidden="true" />
            Làm mới
          </SecondaryButton>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-6">
        <Stat label="Phòng học" value={String(s.roomCount)} icon={<DoorOpen className="w-5 h-5" />} />
        <Stat label="Tổng tài sản" value={String(s.assetCount)} icon={<Package className="w-5 h-5" />} />
        <Stat label="Tài sản đang hỏng" value={String(s.assetsNeedingRepair)} icon={<AlertTriangle className="w-5 h-5" />} tone="text-red-600" />
        <Stat label="Phiếu sửa chữa đang mở" value={String(s.openRepairRequests)} icon={<Wrench className="w-5 h-5" />} tone="text-amber-600" />
        <Stat label="Bảo trì đến hạn" value={String(s.maintenanceDueCount)} icon={<CalendarClock className="w-5 h-5" />} tone="text-amber-600" />
        <Stat label="Đề xuất chờ duyệt" value={String(s.pendingProposals)} icon={<ClipboardCheck className="w-5 h-5" />} tone="text-[#0B4F8A]" />
      </div>

      <Card>
        <CardHeader title="Sự cố theo mức độ & trạng thái" />
        {stats.incidents.length === 0 ? (
          <Empty text="Chưa có sự cố nào được ghi nhận." hint="Các báo cáo sự cố thiết bị từ giáo viên hoặc nhân viên CSVC sẽ thống kê tại đây." />
        ) : (
          <TableWrap label="Thống kê sự cố theo mức độ và trạng thái">
            <table className="min-w-full">
              <thead className="bg-slate-50">
                <tr><Th>Mức độ</Th><Th>Trạng thái</Th><Th className="text-right">Số lượng</Th></tr>
              </thead>
              <tbody>
                {stats.incidents.map((i) => (
                  <tr key={`${i.severity}-${i.status}`} className="hover:bg-slate-50">
                    <Td><Badge tone={statusTone(i.severity)}>{statusLabel(i.severity)}</Badge></Td>
                    <Td><Badge tone={statusTone(i.status)}>{statusLabel(i.status)}</Badge></Td>
                    <Td className="text-right font-semibold text-slate-900 tabular-nums whitespace-nowrap">{i.count}</Td>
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
