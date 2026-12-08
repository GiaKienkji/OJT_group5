import React, { useMemo, useRef, useState } from 'react';
import {
  LayoutDashboard, FolderKanban, Megaphone, Wallet, ArrowLeftRight,
  BadgePercent, Bell, RotateCcw, BarChart3, User,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import { SecondaryButton } from '../../shared/ui';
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
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const canManageProfile = hasPermission('finance.manage');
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
        <div role="tablist" aria-label="Phân hệ Kế toán" className="flex items-center gap-1 overflow-x-auto pb-0 max-w-full">
          {visibleTabs.map((t, idx) => {
            const selected = currentTab.key === t.key;
            return (
              <button
                key={t.key}
                ref={(el) => { tabRefs.current[idx] = el; }}
                type="button"
                role="tab"
                id={`acc-tab-${t.key}`}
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

      <div role="tabpanel" aria-labelledby={`acc-tab-${currentTab.key}`}>
        {currentTab.page}
      </div>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="finance" />
    </div>
  );
};
