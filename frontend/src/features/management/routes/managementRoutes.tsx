import React, { useState } from 'react';
import { ManagementLayout } from '../layouts/ManagementLayout';
import { ExecutiveDashboardPage } from '../pages/ExecutiveDashboardPage';
import { ApprovalCenterPage } from '../pages/ApprovalCenterPage';
import { TaskManagementPage } from '../pages/TaskManagementPage';
import { SchoolReportsPage } from '../pages/SchoolReportsPage';

export const ManagementRoutes: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<string>('dashboard');
  const [targetId, setTargetId] = useState<string | undefined>(undefined);

  const handleNavigate = (tab: string, id?: string) => {
    setCurrentTab(tab);
    setTargetId(id);
  };

  const getPageInfo = () => {
    switch (currentTab) {
      case 'approvals':
        return {
          title: 'Trung tâm Xét duyệt Hồ sơ & Đơn từ',
          subtitle: 'Xem xét và ký duyệt điện tử các tờ trình xin nghỉ phép, đổi tiết dạy thay, mượn phòng học và đề xuất mua sắm CSVC'
        };
      case 'tasks':
        return {
          title: 'Phân công & Giám sát Kế hoạch Nhà trường',
          subtitle: 'Ban Giám Hiệu giao nhiệm vụ trọng tâm cho các Tổ chuyên môn, Phòng Giáo vụ và Bộ phận Quản trị thiết bị'
        };
      case 'reports':
        return {
          title: 'Báo cáo Hoạt động Toàn trường & Niên khóa',
          subtitle: 'Thống kê kết quả đào tạo, chuyên cần học sinh, tiến độ vào điểm và tình hình tài chính trường học'
        };
      case 'dashboard':
      default:
        return {
          title: 'Trung tâm Điều hành Ban Giám Hiệu',
          subtitle: 'Giám sát vận hành thời gian thực, quản lý kế hoạch năm học và các đề xuất cần BGH xem xét ký duyệt'
        };
    }
  };

  const { title, subtitle } = getPageInfo();

  const renderContent = () => {
    switch (currentTab) {
      case 'approvals':
        return <ApprovalCenterPage initialRequestId={targetId} />;
      case 'tasks':
        return <TaskManagementPage initialTaskId={targetId} />;
      case 'reports':
        return <SchoolReportsPage />;
      case 'dashboard':
      default:
        return <ExecutiveDashboardPage onNavigateTab={handleNavigate} />;
    }
  };

  return (
    <ManagementLayout
      currentTab={currentTab}
      onSelectTab={handleNavigate}
      title={title}
      subtitle={subtitle}
    >
      {renderContent()}
    </ManagementLayout>
  );
};
