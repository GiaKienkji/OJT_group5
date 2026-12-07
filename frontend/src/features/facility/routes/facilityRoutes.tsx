import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard, DoorOpen, Package, ClipboardCheck, ArrowLeftRight,
  Wrench, CalendarClock, ShoppingBag, BarChart3, User,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import { SecondaryButton } from '../../shared/ui';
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
  { key: 'reports', label: 'Báo cáo & Xuất file', perms: ['assets.manage', 'rooms.manage'], icon: <BarChart3 className="w-4 h-4" aria-hidden="true" />, page: <FacilityReportsPage /> },
];

export const FacilityRoutes: React.FC = () => {
  const { hasPermission } = useAuth();
  const visibleTabs = useMemo(() => {
    const allowed = TABS.filter((t) => t.perms.some((p) => hasPermission(p)));
    return allowed.length > 0 ? allowed : TABS;
  }, [hasPermission]);

  const [active, setActive] = useState<string>(visibleTabs[0]?.key || 'dashboard');
  const [profileOpen, setProfileOpen] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const canManageProfile = hasPermission('rooms.manage');
  const currentTab = visibleTabs.find((t) => t.key === active) || visibleTabs[0];

  const handleKeyDown = (idx: number, e: React.KeyboardEvent<HTMLButtonElement>) => {
    let nextIdx = -1;
    if (e.key === 'ArrowRight') nextIdx = (idx + 1) % visibleTabs.length;
    else if (e.key === 'ArrowLeft') nextIdx = (idx - 1 + visibleTabs.length) % visibleTabs.length;
    else if (e.key === 'Home') nextIdx = 0;
    else if (e.key === 'End') nextIdx = visibleTabs.length - 1;
    if (nextIdx >= 0) {
      e.preventDefault();
      setActive(visibleTabs[nextIdx].key);
      tabRefs.current[nextIdx]?.focus();
    }
  };

  return (
    <div className="tv4-shell space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200">
        <div role="tablist" aria-label="Phân hệ Cơ sở vật chất" className="flex items-center gap-1 overflow-x-auto pb-0 max-w-full">
          {visibleTabs.map((t, idx) => {
            const selected = currentTab.key === t.key;
            return (
              <button
                key={t.key}
                ref={(el) => { tabRefs.current[idx] = el; }}
                type="button"
                role="tab"
                id={`fac-tab-${t.key}`}
                aria-selected={selected}
                tabIndex={selected ? 0 : -1}
                onKeyDown={(e) => handleKeyDown(idx, e)}
                onClick={(e) => {
                  setActive(t.key);
                  e.currentTarget.scrollIntoView({ block: 'nearest', inline: 'nearest' });
                }}
                className={`relative flex-none flex items-center gap-2 px-3 py-2.5 text-sm font-semibold whitespace-nowrap border-b-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#0B4F8A] ${
                  selected
                    ? 'border-[#0B4F8A] text-[#0B4F8A]'
                    : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.icon}
                {t.label}
              </button>
            );
          })}
        </div>
        {canManageProfile && (
          <SecondaryButton size="sm" onClick={() => setProfileOpen(true)} className="shrink-0 mb-1.5">
            <User className="w-3.5 h-3.5" aria-hidden="true" />
            Hồ sơ cá nhân
          </SecondaryButton>
        )}
      </div>

      <div role="tabpanel" aria-labelledby={`fac-tab-${currentTab.key}`}>
        {currentTab.page}
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="facility" />
    </div>
  );
};
