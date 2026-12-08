import React, { useState, useEffect } from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { UserManagementPage } from '../pages/UserManagementPage';
import { RolePermissionsPage } from '../pages/RolePermissionsPage';
import { SchoolConfigPage } from '../pages/SchoolConfigPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';
import { SystemHealthPage } from '../pages/SystemHealthPage';
import { AdminProfilePage } from '../pages/AdminProfilePage';

const pathToTabMap: Record<string, string> = {
  '/admin/dashboard': 'dashboard',
  '/admin/users': 'users',
  '/admin/roles': 'roles',
  '/admin/settings': 'settings',
  '/admin/config': 'settings',
  '/admin/audit-logs': 'audit-logs',
  '/admin/audit': 'audit-logs',
  '/admin/system-health': 'system-health',
  '/admin/health': 'system-health',
  '/admin/profile': 'profile'
};

const tabToPathMap: Record<string, string> = {
  'dashboard': '/admin/dashboard',
  'users': '/admin/users',
  'roles': '/admin/roles',
  'settings': '/admin/settings',
  'config': '/admin/settings',
  'audit-logs': '/admin/audit-logs',
  'audit': '/admin/audit-logs',
  'system-health': '/admin/system-health',
  'profile': '/admin/profile'
};

export const AdminRoutes: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>(() => {
    const path = window.location.pathname;
    return pathToTabMap[path] || 'dashboard';
  });
  const [targetId, setTargetId] = useState<string | undefined>(undefined);

  // Sync with browser back / forward
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      const tab = pathToTabMap[path] || 'dashboard';
      setCurrentTab(tab);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (tab: string, id?: string) => {
    setCurrentTab(tab);
    setTargetId(id);

    const targetUrl = tabToPathMap[tab] || '/admin/dashboard';
    if (window.location.pathname !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const getPageInfo = () => {
    switch (currentTab) {
      case 'users':
        return {
          title: 'Quản lý Tài khoản & Phân quyền',
          subtitle: 'Thêm mới, quản trị trạng thái khóa, đặt lại mật khẩu và gán vai trò nhiệm vụ cho người dùng (ADM-07, ADM-12, ADM-19)'
        };
      case 'roles':
        return {
          title: 'Ma trận Phân quyền theo Vị trí Việc làm',
          subtitle: 'Thiết lập danh mục các vai trò nhiệm vụ và phân quyền chức năng chi tiết trong nhà trường (ADM-10)'
        };
      case 'settings':
      case 'config':
        return {
          title: 'Cấu hình Đơn vị Trường & Niên khóa',
          subtitle: 'Quản lý thông tin trường học, danh mục dùng chung, cổng liên lạc và sao lưu an toàn CSDL (ADM-15, ADM-16, ADM-25)'
        };
      case 'audit-logs':
      case 'audit':
        return {
          title: 'Nhật ký Hệ thống & Giám sát An ninh (ADM-21, ADM-22, ADM-24)',
          subtitle: 'Theo dõi lịch sử đăng nhập, quản lý phiên truy cập và ghi nhận vết thay đổi dữ liệu'
        };
      case 'system-health':
      case 'health':
        return {
          title: 'Tình trạng Hệ thống & Giám sát Hạ tầng (ADM-23)',
          subtitle: 'Giám sát trực quan trạng thái dịch vụ lõi, tài nguyên máy chủ và lịch sử cảnh báo vận hành'
        };
      case 'profile':
        return {
          title: 'Hồ sơ Cá nhân & Bảo mật Quản trị viên (ADM-03)',
          subtitle: 'Cập nhật thông tin định danh, cấu hình an toàn và đổi mật khẩu quản trị viên'
        };
      case 'dashboard':
      default:
        return {
          title: 'Trung tâm Quản trị & Vận hành Hệ thống',
          subtitle: 'Tổng quan vận hành hệ thống, tình trạng dịch vụ và giám sát phân quyền tài khoản'
        };
    }
  };

  const { title, subtitle } = getPageInfo();

  const renderContent = () => {
    switch (currentTab) {
      case 'users':
        return <UserManagementPage />;
      case 'roles':
        return <RolePermissionsPage initialRoleCode={targetId} />;
      case 'settings':
      case 'config':
        return <SchoolConfigPage />;
      case 'audit-logs':
      case 'audit':
        return <AuditLogsPage />;
      case 'system-health':
      case 'health':
        return <SystemHealthPage />;
      case 'profile':
        return <AdminProfilePage />;
      case 'dashboard':
      default:
        return <AdminDashboardPage onNavigateTab={handleNavigate} />;
    }
  };

  return (
    <AdminLayout
      currentTab={currentTab}
      onSelectTab={handleNavigate}
      title={title}
      subtitle={subtitle}
    >
      {renderContent()}
    </AdminLayout>
  );
};
