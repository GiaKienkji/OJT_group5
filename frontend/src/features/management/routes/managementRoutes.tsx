import React, { useState, useEffect } from 'react';
import { ManagementLayout } from '../layouts/ManagementLayout';
import { ExecutiveDashboardPage } from '../pages/ExecutiveDashboardPage';
import { ApprovalCenterPage } from '../pages/ApprovalCenterPage';
import { TaskManagementPage } from '../pages/TaskManagementPage';
import { SchoolAnnouncementsPage } from '../pages/SchoolAnnouncementsPage';
import { SchoolReportsPage } from '../pages/SchoolReportsPage';

const pathToTabMap: Record<string, string> = {
  '/management/dashboard': 'dashboard',
  '/management/approvals': 'approvals',
  '/management/tasks': 'tasks',
  '/management/announcements': 'announcements',
  '/management/reports': 'reports'
};

const tabToPathMap: Record<string, string> = {
  'dashboard': '/management/dashboard',
  'approvals': '/management/approvals',
  'tasks': '/management/tasks',
  'announcements': '/management/announcements',
  'reports': '/management/reports'
};

export const ManagementRoutes: React.FC = () => {
  // Read initial route from URL path or default to dashboard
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

    const targetUrl = tabToPathMap[tab] || '/management/dashboard';
    if (window.location.pathname !== targetUrl) {
      window.history.pushState(null, '', targetUrl);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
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
      case 'announcements':
        return {
          title: 'Phát hành Thông báo & Truyền thông Nhà trường',
          subtitle: 'Ban Giám Hiệu gửi thông báo chỉ đạo, lịch công tác và công văn hỏa tốc tới từng nhóm đối tượng (MGT-26, MGT-27)'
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
      case 'announcements':
        return <SchoolAnnouncementsPage />;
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
