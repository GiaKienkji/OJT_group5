import React, { Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  FolderKanban,
  Megaphone,
  Wallet,
  ArrowLeftRight,
  BadgePercent,
  Bell,
  RotateCcw,
  BarChart3,
  GraduationCap,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import { Tv4PortalBottomItem, Tv4PortalLayout, Tv4PortalNavItem } from '../../shared/Tv4PortalLayout';
import { Loading } from '../../shared/ui';
import { FinanceDashboardPage } from '../pages/FinanceDashboardPage';
import { FeeCategoriesPage } from '../pages/FeeCategoriesPage';
import { FeeCampaignsPage } from '../pages/FeeCampaignsPage';
import { ChargesPage } from '../pages/ChargesPage';
import { ExemptionsPage } from '../pages/ExemptionsPage';
import { NoticesPage } from '../pages/NoticesPage';
import { AdjustmentsPage } from '../pages/AdjustmentsPage';
import { PaymentsPage } from '../pages/PaymentsPage';
import { FinanceReportsPage } from '../pages/FinanceReportsPage';

const AccountantFeesDashboard = React.lazy(() =>
  import('../pages/AccountantFeesDashboard').then((m) => ({ default: m.AccountantFeesDashboard })),
);

interface AccountantRouteDef extends Tv4PortalNavItem {
  route: string;
  perms: string[];
}

const ACCOUNTANT_ROUTES: AccountantRouteDef[] = [
  {
    key: 'dashboard',
    route: '/accountant/dashboard',
    label: 'Tổng quan',
    perms: ['finance.manage'],
    icon: <LayoutDashboard className="w-5 h-5" aria-hidden="true" />,
    description: 'Tình hình thu chi, công nợ và giao dịch trong ngày',
    keywords: 'tong quan dashboard thu chi cong no tai chinh',
  },
  {
    key: 'categories',
    route: '/accountant/categories',
    label: 'Danh mục khoản thu',
    perms: ['fee_categories.manage'],
    icon: <FolderKanban className="w-5 h-5" aria-hidden="true" />,
    description: 'Quản lý mã và tên các khoản học phí',
    keywords: 'danh muc loai phi khoan thu ma phi',
  },
  {
    key: 'campaigns',
    route: '/accountant/campaigns',
    label: 'Chiến dịch học phí',
    perms: ['fee_campaigns.manage'],
    icon: <Megaphone className="w-5 h-5" aria-hidden="true" />,
    description: 'Tạo đợt thu, quy định mức phí và áp dụng gói phí',
    keywords: 'chien dich dot thu quy dinh goi phi',
  },
  {
    key: 'charges',
    route: '/accountant/charges',
    label: 'Khoản thu & Công nợ',
    perms: ['debts.track', 'fee_campaigns.manage'],
    icon: <Wallet className="w-5 h-5" aria-hidden="true" />,
    description: 'Theo dõi khoản thu, công nợ học sinh và gửi nhắc nợ',
    keywords: 'khoan thu cong no nhac no hoc sinh',
  },
  {
    key: 'payments',
    route: '/accountant/payments',
    label: 'Thanh toán & Đối soát',
    perms: ['payments.record', 'payments.reconcile'],
    icon: <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />,
    description: 'Ghi nhận thanh toán, nhập sao kê ngân hàng và biên nhận',
    keywords: 'thanh toan doi soat sao ke ngan hang bien nhan pdf',
  },
  {
    key: 'exemptions',
    route: '/accountant/exemptions',
    label: 'Miễn giảm',
    perms: ['finance.manage', 'workflow.approve'],
    icon: <BadgePercent className="w-5 h-5" aria-hidden="true" />,
    description: 'Đề xuất và phê duyệt miễn giảm khoản thu',
    keywords: 'mien giam phe duyet ho so chinh sach',
  },
  {
    key: 'notices',
    route: '/accountant/notices',
    label: 'Thông báo',
    perms: ['finance.manage'],
    icon: <Bell className="w-5 h-5" aria-hidden="true" />,
    description: 'Soạn và gửi thông báo thu phí tới phụ huynh',
    keywords: 'thong bao phu huynh nhac hoc phi',
  },
  {
    key: 'adjustments',
    route: '/accountant/adjustments',
    label: 'Điều chỉnh & Hoàn tiền',
    perms: ['finance.manage', 'workflow.approve'],
    icon: <RotateCcw className="w-5 h-5" aria-hidden="true" />,
    description: 'Yêu cầu hoàn tiền hoặc điều chỉnh sai sót giao dịch',
    keywords: 'dieu chinh hoan tien sai sot giao dich',
  },
  {
    key: 'reports',
    route: '/accountant/reports',
    label: 'Báo cáo & Xuất file',
    perms: ['finance.manage'],
    icon: <BarChart3 className="w-5 h-5" aria-hidden="true" />,
    description: 'Tổng hợp số liệu thu chi, công nợ và xuất Excel/PDF',
    keywords: 'bao cao xuat file excel pdf thong ke thu chi',
  },
  {
    key: 'student-fees',
    route: '/accountant/student-fees',
    label: 'Thu học phí HS/PH',
    perms: ['finance.manage', 'debts.track', 'payments.record'],
    icon: <GraduationCap className="w-5 h-5" aria-hidden="true" />,
    description: 'Cổng thu học phí trực tuyến, biên lai và miễn giảm NĐ 81',
    keywords: 'thu hoc phi hoc sinh phu huynh vietqr nd81',
  },
];

const BOTTOM_NAV_KEYS = ['dashboard', 'charges', 'payments', 'student-fees'];
const BOTTOM_SHORT_LABELS: Record<string, string> = {
  dashboard: 'Tổng quan',
  charges: 'Công nợ',
  payments: 'Thanh toán',
  'student-fees': 'Thu HS/PH',
};

function resolveKeyFromPath(pathname: string, visible: AccountantRouteDef[]): string {
  const normalized = pathname.toLowerCase().split('?')[0].replace(/\/+$/, '');
  const matched = visible.find((item) => item.route === normalized);
  return matched?.key || visible[0]?.key || 'dashboard';
}

export const AccountantRoutes: React.FC = () => {
  const { hasPermission } = useAuth();

  const visibleRoutes = useMemo(() => {
    const allowed = ACCOUNTANT_ROUTES.filter((item) => item.perms.some((p) => hasPermission(p)));
    return allowed.length > 0 ? allowed : ACCOUNTANT_ROUTES;
  }, [hasPermission]);

  const [activeKey, setActiveKey] = useState<string>(() => {
    if (typeof window === 'undefined') return visibleRoutes[0]?.key || 'dashboard';
    return resolveKeyFromPath(window.location.pathname, visibleRoutes);
  });
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/accountant')) {
        setActiveKey(resolveKeyFromPath(path, visibleRoutes));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [visibleRoutes]);

  const currentRoute = visibleRoutes.find((item) => item.key === activeKey) || visibleRoutes[0];
  const resolvedKey = currentRoute?.key || 'dashboard';

  const handleNavigateByKey = useCallback(
    (key: string) => {
      const target = visibleRoutes.find((item) => item.key === key) || visibleRoutes[0];
      if (!target) return;
      setActiveKey(target.key);
      if (typeof window !== 'undefined' && window.location.pathname !== target.route) {
        window.history.pushState(null, '', target.route);
      }
      if (typeof window !== 'undefined') {
        window.scrollTo({ top: 0, behavior: 'smooth' });
      }
    },
    [visibleRoutes],
  );

  const navItems = useMemo<Tv4PortalNavItem[]>(
    () =>
      visibleRoutes.map(({ key, label, icon, description, keywords }) => ({
        key,
        label,
        icon,
        description,
        keywords,
      })),
    [visibleRoutes],
  );

  const bottomItems = useMemo<Tv4PortalBottomItem[]>(
    () =>
      BOTTOM_NAV_KEYS.map((key) => visibleRoutes.find((item) => item.key === key))
        .filter((item): item is AccountantRouteDef => Boolean(item))
        .map((item) => ({
          key: item.key,
          label: BOTTOM_SHORT_LABELS[item.key] || item.label,
          icon: item.icon,
        })),
    [visibleRoutes],
  );

  const renderPage = () => {
    switch (resolvedKey) {
      case 'dashboard':
        return (
          <FinanceDashboardPage
            onNavigate={handleNavigateByKey}
            onViewProfile={() => setProfileOpen(true)}
          />
        );
      case 'categories':
        return <FeeCategoriesPage />;
      case 'campaigns':
        return <FeeCampaignsPage />;
      case 'charges':
        return <ChargesPage />;
      case 'payments':
        return <PaymentsPage />;
      case 'exemptions':
        return <ExemptionsPage />;
      case 'notices':
        return <NoticesPage />;
      case 'adjustments':
        return <AdjustmentsPage />;
      case 'reports':
        return <FinanceReportsPage />;
      case 'student-fees':
        return (
          <Suspense fallback={<Loading text="Đang tải cổng thu học phí HS/PH..." />}>
            <AccountantFeesDashboard />
          </Suspense>
        );
      default:
        return (
          <FinanceDashboardPage
            onNavigate={handleNavigateByKey}
            onViewProfile={() => setProfileOpen(true)}
          />
        );
    }
  };

  return (
    <Tv4PortalLayout
      portalTitle="Cổng Quản lý Tài chính"
      roleLabel="Kế toán"
      roleCode="accountant"
      portalIcon={<Wallet className="w-5 h-5" />}
      searchPlaceholder="Tìm chức năng tài chính (học phí, công nợ...)"
      navItems={navItems}
      bottomItems={bottomItems}
      activeKey={resolvedKey}
      onSelectKey={handleNavigateByKey}
      onOpenProfile={() => setProfileOpen(true)}
    >
      <div>{renderPage()}</div>
      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="finance" />
    </Tv4PortalLayout>
  );
};
