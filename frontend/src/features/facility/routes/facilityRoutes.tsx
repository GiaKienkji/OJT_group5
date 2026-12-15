import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Building2,
  CalendarClock,
  ClipboardCheck,
  DoorOpen,
  LayoutDashboard,
  Package,
  ShoppingBag,
  Wrench,
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { ProfileModal } from '../../shared/ProfileModal';
import {
  Tv4PortalBottomItem,
  Tv4PortalLayout,
  Tv4PortalNavItem,
} from '../../shared/Tv4PortalLayout';
import { AssetsPage } from '../pages/AssetsPage';
import { BorrowRequestsPage } from '../pages/BorrowRequestsPage';
import { FacilityDashboardPage } from '../pages/FacilityDashboardPage';
import { FacilityReportsPage } from '../pages/FacilityReportsPage';
import { IncidentsAndRepairsPage } from '../pages/IncidentsAndRepairsPage';
import { InventoryPage } from '../pages/InventoryPage';
import { MaintenancePage } from '../pages/MaintenancePage';
import { ProposalsPage } from '../pages/ProposalsPage';
import { RoomsPage } from '../pages/RoomsPage';

interface FacilityRouteConfig {
  key: string;
  path: string;
  label: string;
  description: string;
  keywords: string;
  perms: string[];
  icon: React.ReactNode;
}

const ROUTES: FacilityRouteConfig[] = [
  {
    key: 'dashboard',
    path: '/facilities/dashboard',
    label: 'Tổng quan',
    description: 'Tổng hợp phòng học, tài sản, sự cố và bảo trì CSVC',
    keywords: 'tong quan dashboard thong ke co so vat chat',
    perms: ['rooms.manage'],
    icon: <LayoutDashboard className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'rooms',
    path: '/facilities/rooms',
    label: 'Phòng học',
    description: 'Danh sách phòng học, phòng chức năng và trạng thái sử dụng',
    keywords: 'phong hoc phong chuc nang suc chua',
    perms: ['rooms.manage'],
    icon: <DoorOpen className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'assets',
    path: '/facilities/assets',
    label: 'Tài sản',
    description: 'Danh mục thiết bị, hồ sơ tài sản và phân bổ phòng',
    keywords: 'tai san thiet bi danh muc gan phong',
    perms: ['assets.manage'],
    icon: <Package className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'inventory',
    path: '/facilities/inventory',
    label: 'Kiểm kê',
    description: 'Kiểm kê định kỳ và đối chiếu tài sản thực tế',
    keywords: 'kiem ke doi chieu tai san',
    perms: ['assets.manage'],
    icon: <ClipboardCheck className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'loans',
    path: '/facilities/loans',
    label: 'Mượn / Trả',
    description: 'Yêu cầu mượn thiết bị, bàn giao và xác nhận thu hồi',
    keywords: 'muon tra ban giao thu hoi thiet bi',
    perms: ['assets.manage', 'workflow.submit'],
    icon: <ArrowLeftRight className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'repairs',
    path: '/facilities/repairs',
    label: 'Sự cố & Sửa chữa',
    description: 'Tiếp nhận sự cố, lập phiếu sửa chữa và phân công xử lý',
    keywords: 'su co sua chua hong hoc phieu sua',
    perms: ['repairs.manage', 'workflow.submit'],
    icon: <Wrench className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'maintenance',
    path: '/facilities/maintenance',
    label: 'Bảo trì định kỳ',
    description: 'Lập lịch bảo dưỡng thiết bị và theo dõi kỳ đến hạn',
    keywords: 'bao tri bao duong dinh ky den han',
    perms: ['repairs.manage'],
    icon: <CalendarClock className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'proposals',
    path: '/facilities/proposals',
    label: 'Đề xuất mua sắm',
    description: 'Lập tờ trình mua sắm mới và thay thế thiết bị',
    keywords: 'de xuat mua sam thay the to trinh',
    perms: ['assets.manage', 'facilities.approve_purchase', 'workflow.approve'],
    icon: <ShoppingBag className="w-5 h-5" aria-hidden="true" />,
  },
  {
    key: 'reports',
    path: '/facilities/reports',
    label: 'Báo cáo & Xuất file',
    description: 'Tổng hợp số liệu kiểm kê, bảo trì và xuất Excel/PDF',
    keywords: 'bao cao xuat file excel pdf',
    perms: ['assets.manage'],
    icon: <BarChart3 className="w-5 h-5" aria-hidden="true" />,
  },
];

const BOTTOM_KEYS = ['dashboard', 'assets', 'repairs', 'loans'];

export const FacilityRoutes: React.FC = () => {
  const { hasPermission } = useAuth();

  const visibleRoutes = useMemo(() => {
    const allowed = ROUTES.filter((r) => r.perms.some((p) => hasPermission(p)));
    return allowed.length > 0 ? allowed : ROUTES;
  }, [hasPermission]);

  const resolveKeyFromPath = useCallback(
    (pathname: string) => {
      const normalized = pathname.toLowerCase().split('?')[0].replace(/\/+$/, '');
      const match = visibleRoutes.find((r) => r.path === normalized);
      return match?.key || visibleRoutes[0]?.key || 'dashboard';
    },
    [visibleRoutes],
  );

  const [activeKey, setActiveKey] = useState<string>(() => resolveKeyFromPath(window.location.pathname));
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (!visibleRoutes.some((r) => r.key === activeKey)) {
      setActiveKey(visibleRoutes[0]?.key || 'dashboard');
    }
  }, [activeKey, visibleRoutes]);

  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/facilities')) {
        setActiveKey(resolveKeyFromPath(path));
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, [resolveKeyFromPath]);

  const handleSelectKey = useCallback(
    (key: string) => {
      const target = visibleRoutes.find((r) => r.key === key) || visibleRoutes[0];
      if (!target) return;
      setActiveKey(target.key);
      if (window.location.pathname !== target.path) {
        window.history.pushState(null, '', target.path);
      }
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [visibleRoutes],
  );

  const navItems = useMemo<Tv4PortalNavItem[]>(
    () =>
      visibleRoutes.map((r) => ({
        key: r.key,
        label: r.label,
        icon: r.icon,
        description: r.description,
        keywords: r.keywords,
      })),
    [visibleRoutes],
  );

  const bottomItems = useMemo<Tv4PortalBottomItem[]>(
    () =>
      BOTTOM_KEYS
        .map((key) => visibleRoutes.find((r) => r.key === key))
        .filter((r): r is FacilityRouteConfig => Boolean(r))
        .map((r) => ({ key: r.key, label: r.label, icon: r.icon })),
    [visibleRoutes],
  );

  const currentRoute = visibleRoutes.find((r) => r.key === activeKey) || visibleRoutes[0];

  const renderPage = () => {
    switch (currentRoute.key) {
      case 'dashboard':
        return (
          <FacilityDashboardPage
            onNavigate={handleSelectKey}
            onViewProfile={() => setProfileOpen(true)}
          />
        );
      case 'rooms':
        return <RoomsPage />;
      case 'assets':
        return <AssetsPage />;
      case 'inventory':
        return <InventoryPage />;
      case 'loans':
        return <BorrowRequestsPage />;
      case 'repairs':
        return <IncidentsAndRepairsPage />;
      case 'maintenance':
        return <MaintenancePage />;
      case 'proposals':
        return <ProposalsPage />;
      case 'reports':
        return <FacilityReportsPage />;
      default:
        return (
          <FacilityDashboardPage
            onNavigate={handleSelectKey}
            onViewProfile={() => setProfileOpen(true)}
          />
        );
    }
  };

  return (
    <>
      <Tv4PortalLayout
        portalTitle="Cổng Cơ sở vật chất"
        portalIcon={<Building2 className="w-5 h-5" />}
        roleLabel="Nhân viên CSVC"
        roleCode="facility_staff"
        navItems={navItems}
        bottomItems={bottomItems}
        activeKey={currentRoute.key}
        onSelectKey={handleSelectKey}
        onOpenProfile={() => setProfileOpen(true)}
        searchPlaceholder="Tìm chức năng CSVC (phòng học, tài sản...)"
      >
        {renderPage()}
      </Tv4PortalLayout>

      <ProfileModal open={profileOpen} onClose={() => setProfileOpen(false)} scope="facility" />
    </>
  );
};
