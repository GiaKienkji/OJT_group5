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
  '/management/profile': 'profile',
};

const tabToPathMap: Record<string, string> = {
  dashboard: '/management/dashboard',
  approvals: '/management/approvals',
  timetables: '/management/timetables',
  adjustments: '/management/adjustments',
  tasks: '/management/tasks',
  'academic-plans': '/management/academic-plans',
  announcements: '/management/announcements',
  reports: '/management/reports',
  profile: '/management/profile',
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

  const requiredPermission =
    currentTab === 'timetables'
      ? 'timetables.approve'
      : currentTab === 'adjustments'
        ? 'scheduling.approve'
        : undefined;

  const renderContent = () => {
    if (requiredPermission && !hasPermission(requiredPermission)) {
      return (
        <p role="alert" className="text-sm font-medium text-red-700">
          Bạn không có quyền truy cập trang này.
        </p>
      );
    }

    switch (currentTab) {
      case 'approvals':
        return (
          <ApprovalCenterPage
            key={targetId}
            initialRequestId={targetId}
            onOpenTimetable={(query) => handleNavigate('timetables', undefined, query)}
          />
        );
      case 'timetables':
        return <TimetablesPage />;
      case 'adjustments':
        return <AcademicEventsPage />;
      case 'tasks':
        return <TaskManagementPage key={targetId} initialTaskId={targetId} />;
      case 'academic-plans':
      case 'plans':
        return <AcademicPlansPage />;
      case 'announcements':
        return <SchoolAnnouncementsPage initialId={targetId} />;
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
    <ManagementLayout currentTab={currentTab} onSelectTab={handleNavigate}>
      {renderContent()}
    </ManagementLayout>
  );
};
