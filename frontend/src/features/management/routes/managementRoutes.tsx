import React, { useState, useEffect } from 'react';
import { useAuth } from '../../../context/AuthContext';
import { TimetablesPage } from '../../academic/pages/TimetablesPage';
import { AcademicEventsPage } from '../../academic/pages/AcademicEventsPage';
import { ManagementLayout } from '../layouts/ManagementLayout';
import { ExecutiveDashboardPage } from '../pages/ExecutiveDashboardPage';
import { ApprovalCenterPage } from '../pages/ApprovalCenterPage';
import { TaskManagementPage } from '../pages/TaskManagementPage';
import { SchoolAnnouncementsPage } from '../pages/SchoolAnnouncementsPage';
import { SchoolReportsPage } from '../pages/SchoolReportsPage';
import { AcademicPlansPage } from '../pages/AcademicPlansPage';
import { ManagementProfilePage } from '../pages/ManagementProfilePage';

const pathToTabMap: Record<string, string> = {
  '/management/dashboard': 'dashboard',
  '/management/approvals': 'approvals',
  '/management/timetables': 'timetables',
  '/management/adjustments': 'adjustments',
  '/management/tasks': 'tasks',
  '/management/academic-plans': 'academic-plans',
  '/management/plans': 'academic-plans',
  '/management/announcements': 'announcements',
  '/management/reports': 'reports',
  '/management/profile': 'profile'
};

const tabToPathMap: Record<string, string> = {
  'dashboard': '/management/dashboard',
  'approvals': '/management/approvals',
  'timetables': '/management/timetables',
  'adjustments': '/management/adjustments',
  'tasks': '/management/tasks',
  'academic-plans': '/management/academic-plans',
  'announcements': '/management/announcements',
  'reports': '/management/reports',
  'profile': '/management/profile'
};

export const ManagementRoutes: React.FC = () => {
  const { hasPermission } = useAuth();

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

  const handleNavigate = (tab: string, id?: string, query?: URLSearchParams) => {
    setCurrentTab(tab);
    setTargetId(id);

    const path = tabToPathMap[tab] || '/management/dashboard';
    const targetUrl = query ? `${path}?${query}` : path;
    if (window.location.pathname + window.location.search !== targetUrl) {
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
      case 'timetables':
        return { title: 'Duyệt thời khóa biểu', subtitle: 'Quản lý các phiên bản theo học kỳ.' };
      case 'adjustments':
        return { title: 'Duyệt điều chỉnh lịch', subtitle: 'Quản lý ca theo lịch công bố.' };
      case 'tasks':
        return {
          title: 'Phân công & Giám sát Kế hoạch Nhà trường (MGT-20, MGT-31)',
          subtitle: 'Ban Giám Hiệu giao nhiệm vụ trọng tâm cho các Tổ chuyên môn, Phòng Giáo vụ và Bộ phận Quản trị thiết bị'
        };
      case 'academic-plans':
      case 'plans':
        return {
          title: 'Kế hoạch Giáo dục & Phân công Chuyên môn (MGT-03 → MGT-06)',
          subtitle: 'Quản trị Kế hoạch giáo dục nhà trường, định mức phân công giáo viên, phân bổ GVCN và duyệt kế hoạch tổ bộ môn'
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
      case 'profile':
        return {
          title: 'Hồ sơ Lãnh đạo Ban Giám Hiệu & Bảo mật',
          subtitle: 'Quản lý thông tin định danh Hiệu trưởng, thiết lập chữ ký số phê duyệt, đổi mật khẩu và giám sát an toàn tài khoản điều hành'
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
  const requiredPermission = currentTab === 'timetables' ? 'timetables.approve'
    : currentTab === 'adjustments' ? 'scheduling.approve' : undefined;

  const renderContent = () => {
    if (requiredPermission && !hasPermission(requiredPermission)) {
      return <p role="alert" className="text-sm font-medium text-red-700">Bạn không có quyền truy cập trang này.</p>;
    }

    switch (currentTab) {
      case 'approvals':
        return <ApprovalCenterPage initialRequestId={targetId} onOpenTimetable={query => handleNavigate('timetables', undefined, query)} />;
      case 'timetables':
        return <TimetablesPage />;
      case 'adjustments':
        return <AcademicEventsPage />;
      case 'tasks':
        return <TaskManagementPage initialTaskId={targetId} />;
      case 'academic-plans':
      case 'plans':
        return <AcademicPlansPage />;
      case 'announcements':
        return <SchoolAnnouncementsPage />;
      case 'reports':
        return <SchoolReportsPage />;
      case 'profile':
        return <ManagementProfilePage />;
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
