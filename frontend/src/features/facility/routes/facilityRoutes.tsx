import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard, DoorOpen, Package, ClipboardCheck, ArrowLeftRight,
  Wrench, CalendarClock, ShoppingBag, BarChart3, User,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import { PortalTabBar, SecondaryButton } from '../../shared/ui';
import { FacilityDashboardPage } from '../pages/FacilityDashboardPage';
import { RoomsPage } from '../pages/RoomsPage';
import { AssetsPage } from '../pages/AssetsPage';
import { BorrowRequestsPage } from '../pages/BorrowRequestsPage';
import { IncidentsAndRepairsPage } from '../pages/IncidentsAndRepairsPage';
import { MaintenancePage } from '../pages/MaintenancePage';
import { ProposalsPage } from '../pages/ProposalsPage';
import { InventoryPage } from '../pages/InventoryPage';
import { FacilityReportsPage } from '../pages/FacilityReportsPage';

interface TabItem {
  key: string;
  label: string;
  perms: string[];
  icon: React.ReactNode;
  page: React.ReactNode;
}

const TABS: TabItem[] = [
  { key: 'dashboard', label: 'Tổng quan', perms: ['rooms.manage'], icon: <LayoutDashboard className="w-4 h-4" aria-hidden="true" />, page: <FacilityDashboardPage /> },
  { key: 'rooms', label: 'Phòng học', perms: ['rooms.manage'], icon: <DoorOpen className="w-4 h-4" aria-hidden="true" />, page: <RoomsPage /> },
  { key: 'assets', label: 'Tài sản', perms: ['assets.manage'], icon: <Package className="w-4 h-4" aria-hidden="true" />, page: <AssetsPage /> },
  { key: 'inventory', label: 'Kiểm kê', perms: ['assets.manage'], icon: <ClipboardCheck className="w-4 h-4" aria-hidden="true" />, page: <InventoryPage /> },
  { key: 'loans', label: 'Mượn / Trả', perms: ['assets.manage', 'workflow.submit'], icon: <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />, page: <BorrowRequestsPage /> },
  { key: 'repairs', label: 'Sự cố & Sửa chữa', perms: ['repairs.manage', 'workflow.submit'], icon: <Wrench className="w-4 h-4" aria-hidden="true" />, page: <IncidentsAndRepairsPage /> },
  { key: 'maintenance', label: 'Bảo trì định kỳ', perms: ['repairs.manage'], icon: <CalendarClock className="w-4 h-4" aria-hidden="true" />, page: <MaintenancePage /> },
  { key: 'proposals', label: 'Đề xuất mua sắm', perms: ['assets.manage', 'facilities.approve_purchase', 'workflow.approve'], icon: <ShoppingBag className="w-4 h-4" aria-hidden="true" />, page: <ProposalsPage /> },
  { key: 'reports', label: 'Báo cáo & Xuất file', perms: ['assets.manage'], icon: <BarChart3 className="w-4 h-4" aria-hidden="true" />, page: <FacilityReportsPage /> },
];

export const FacilityRoutes: React.FC = () => {
  const { hasPermission } = useAuth();
  const visibleTabs = useMemo(() => {
    const allowed = TABS.filter((t) => t.perms.some((p) => hasPermission(p)));
    return allowed.length > 0 ? allowed : TABS;
  }, [hasPermission]);

  const [active, setActive] = useState<string>(visibleTabs[0]?.key || 'dashboard');
  const [profileOpen, setProfileOpen] = useState(false);
  const canManageProfile = hasPermission('rooms.manage');
  const currentTab = visibleTabs.find((t) => t.key === active) || visibleTabs[0];

  return (
    <div className="tv4-shell space-y-6">
      <PortalTabBar
        tabs={visibleTabs}
        activeKey={currentTab.key}
        onChange={setActive}
        ariaLabel="Phân hệ Cơ sở vật chất"
        idPrefix="fac"
        rightSlot={
          canManageProfile ? (
            <SecondaryButton size="sm" onClick={() => setProfileOpen(true)} className="whitespace-nowrap">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              Hồ sơ cá nhân
            </SecondaryButton>
          ) : undefined
        }
      />

      <div role="tabpanel" id={`fac-panel-${currentTab.key}`} aria-labelledby={`fac-tab-${currentTab.key}`}>
        {currentTab.page}
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="facility" />
    </div>
  );
};
