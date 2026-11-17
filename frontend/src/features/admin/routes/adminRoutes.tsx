import React, { useState } from 'react';
import { AdminLayout } from '../layouts/AdminLayout';
import { AdminDashboardPage } from '../pages/AdminDashboardPage';
import { UserManagementPage } from '../pages/UserManagementPage';
import { RolePermissionsPage } from '../pages/RolePermissionsPage';
import { SchoolConfigPage } from '../pages/SchoolConfigPage';
import { AuditLogsPage } from '../pages/AuditLogsPage';

export const AdminRoutes: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [targetId, setTargetId] = useState<string | undefined>(undefined);

  const handleNavigate = (tab: string, id?: string) => {
    setCurrentTab(tab);
    setTargetId(id);
  };

  const getPageInfo = () => {
    switch (currentTab) {
      case 'users':
        return {
          title: 'Quản lý Tài khoản & Phân quyền',
          subtitle: 'Thêm mới, quản trị trạng thái khóa, đặt lại mật khẩu và gán vai trò nhiệm vụ cho người dùng'
        };
      case 'roles':
        return {
          title: 'Ma trận Phân quyền theo Vị trí Việc làm',
          subtitle: 'Thiết lập danh mục các vai trò nhiệm vụ và phân quyền chức năng chi tiết trong nhà trường'
        };
      case 'config':
        return {
          title: 'Cấu hình Đơn vị Trường & Niên khóa',
          subtitle: 'Quản lý thông tin pháp lý đơn vị trường học, thiết lập năm học và học kỳ chuẩn'
        };
      case 'audit':
        return {
          title: 'Nhật ký Hệ thống & Giám sát An ninh',
          subtitle: 'Theo dõi lịch sử đăng nhập, quản lý phiên truy cập và ghi nhận vết thay đổi dữ liệu'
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
      case 'config':
        return <SchoolConfigPage />;
      case 'audit':
        return <AuditLogsPage />;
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
