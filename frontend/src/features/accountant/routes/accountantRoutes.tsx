import React, { useMemo, useState } from 'react';
import {
  LayoutDashboard, FolderKanban, Megaphone, Wallet, ArrowLeftRight,
  BadgePercent, Bell, RotateCcw, BarChart3, User,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import { PortalTabBar, SecondaryButton } from '../../shared/ui';
import { FinanceDashboardPage } from '../pages/FinanceDashboardPage';
import { FeeCategoriesPage } from '../pages/FeeCategoriesPage';
import { FeeCampaignsPage } from '../pages/FeeCampaignsPage';
import { ChargesPage } from '../pages/ChargesPage';
import { ExemptionsPage } from '../pages/ExemptionsPage';
import { NoticesPage } from '../pages/NoticesPage';
import { AdjustmentsPage } from '../pages/AdjustmentsPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { FinanceReportsPage } from '../pages/FinanceReportsPage';

interface TabItem {
  key: string;
  label: string;
  perms: string[];
  icon: React.ReactNode;
  page: React.ReactNode;
}

const TABS: TabItem[] = [
  { key: 'dashboard', label: 'Tổng quan', perms: ['finance.manage'], icon: <LayoutDashboard className="w-4 h-4" aria-hidden="true" />, page: <FinanceDashboardPage /> },
  { key: 'categories', label: 'Danh mục khoản thu', perms: ['fee_categories.manage'], icon: <FolderKanban className="w-4 h-4" aria-hidden="true" />, page: <FeeCategoriesPage /> },
  { key: 'campaigns', label: 'Chiến dịch học phí', perms: ['fee_campaigns.manage'], icon: <Megaphone className="w-4 h-4" aria-hidden="true" />, page: <FeeCampaignsPage /> },
  { key: 'charges', label: 'Khoản thu & Công nợ', perms: ['debts.track', 'fee_campaigns.manage'], icon: <Wallet className="w-4 h-4" aria-hidden="true" />, page: <ChargesPage /> },
  { key: 'payments', label: 'Thanh toán & Đối soát', perms: ['payments.record', 'payments.reconcile'], icon: <ArrowLeftRight className="w-4 h-4" aria-hidden="true" />, page: <PaymentsPage /> },
  { key: 'exemptions', label: 'Miễn giảm', perms: ['finance.manage', 'workflow.approve'], icon: <BadgePercent className="w-4 h-4" aria-hidden="true" />, page: <ExemptionsPage /> },
  { key: 'notices', label: 'Thông báo', perms: ['finance.manage'], icon: <Bell className="w-4 h-4" aria-hidden="true" />, page: <NoticesPage /> },
  { key: 'adjustments', label: 'Điều chỉnh & Hoàn tiền', perms: ['finance.manage', 'workflow.approve'], icon: <RotateCcw className="w-4 h-4" aria-hidden="true" />, page: <AdjustmentsPage /> },
  { key: 'reports', label: 'Báo cáo & Xuất file', perms: ['finance.manage'], icon: <BarChart3 className="w-4 h-4" aria-hidden="true" />, page: <FinanceReportsPage /> },
];

export const AccountantRoutes: React.FC = () => {
  const { hasPermission } = useAuth();
  const visibleTabs = useMemo(() => {
    const allowed = TABS.filter((t) => t.perms.some((p) => hasPermission(p)));
    return allowed.length > 0 ? allowed : TABS;
  }, [hasPermission]);

  const [active, setActive] = useState<string>(visibleTabs[0]?.key || 'dashboard');
  const [profileOpen, setProfileOpen] = useState(false);
  const canManageProfile = hasPermission('finance.manage');
  const currentTab = visibleTabs.find((t) => t.key === active) || visibleTabs[0];

  return (
    <div className="tv4-shell space-y-6">
      <PortalTabBar
        tabs={visibleTabs}
        activeKey={currentTab.key}
        onChange={setActive}
        ariaLabel="Phân hệ Kế toán"
        idPrefix="acc"
        rightSlot={
          canManageProfile ? (
            <SecondaryButton size="sm" onClick={() => setProfileOpen(true)} className="whitespace-nowrap">
              <User className="w-3.5 h-3.5" aria-hidden="true" />
              Hồ sơ cá nhân
            </SecondaryButton>
          ) : undefined
        }
      />

      <div role="tabpanel" id={`acc-panel-${currentTab.key}`} aria-labelledby={`acc-tab-${currentTab.key}`}>
        {currentTab.page}
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="finance" />
    </div>
  );
};
