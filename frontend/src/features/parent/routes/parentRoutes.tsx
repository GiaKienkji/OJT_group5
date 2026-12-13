import React, { useState, useEffect } from 'react';
import { ParentLayout } from '../layouts/ParentLayout';
import { ParentDashboardPage } from '../pages/ParentDashboardPage';
import { ChildrenProfilePage } from '../pages/ChildrenProfilePage';
import { ParentAcademicPage } from '../pages/ParentAcademicPage';
import { ParentAttendancePage } from '../pages/ParentAttendancePage';
import { ParentFeesPage } from '../pages/ParentFeesPage';
import { ParentProceduresPage } from '../pages/ParentProceduresPage';
import { ParentAnnouncementsPage } from '../pages/ParentAnnouncementsPage';
import { ParentMessagesPage } from '../pages/ParentMessagesPage';
import { ParentSupportPage } from '../pages/ParentSupportPage';
import { ParentConductPage } from '../pages/ParentConductPage';
import { ParentSettingsPage } from '../pages/ParentSettingsPage';
import { HomeroomChat, ParentMeetingInvitations } from '../../teaching/TeachingPortals';
import { PublishedSchedulePage } from '../../academic/pages/PublishedSchedulePage';
import { useAuth } from '../../../context/AuthContext';
import { ShieldAlert } from 'lucide-react';

export const ParentRoutes: React.FC = () => {
  const { user, hasRole, hasPermission, logout, setCurrentDashboard } = useAuth();

  // Initialize route from window.location.pathname
  const [currentRoute, setCurrentRoute] = useState<string>(() => {
    const path = window.location.pathname;
    if (path.startsWith('/parent/')) {
      return path;
    }
    return '/parent/dashboard';
  });

  // Handle browser back / forward buttons
  useEffect(() => {
    const handlePopState = () => {
      const path = window.location.pathname;
      if (path.startsWith('/parent')) {
        setCurrentRoute(path);
      }
    };
    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  const handleNavigate = (route: string) => {
    setCurrentRoute(route);
    if (window.location.pathname !== route) {
      window.history.pushState(null, '', route);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // RBAC Guard check (parent or system_admin)
  const isAuthorized = hasRole('parent') || hasRole('system_admin');
  if (!isAuthorized) {
    const fallbackDashboard = user?.defaultDashboard || '/admin/dashboard';
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
        <div className="bg-white p-8 rounded-2xl border border-slate-200 max-w-md w-full text-center shadow-lg">
          <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center mx-auto mb-4">
            <ShieldAlert className="w-7 h-7" />
          </div>
          <h2 className="text-xl font-bold text-slate-900 mb-2">Truy cập bị từ chối (403 Forbidden)</h2>
          <p className="text-xs text-slate-500 mb-6 leading-relaxed">
            Tài khoản hiện tại ({user?.email}) thuộc vai trò <strong>{user?.roles?.join(', ')}</strong>, không có quyền truy cập Cổng thông tin phụ huynh SOMS.
          </p>
          <div className="space-y-2">
            <button
              onClick={() => {
                setCurrentDashboard(fallbackDashboard);
              }}
              className="w-full py-2.5 px-4 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Về Bảng điều khiển của bạn ({fallbackDashboard})
            </button>
            <button
              onClick={() => logout()}
              className="w-full py-2.5 px-4 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl text-xs transition-colors cursor-pointer"
            >
              Đăng xuất
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Route Dispatcher
  const renderPage = () => {
    const route = currentRoute.toLowerCase().split('?')[0];

    switch (route) {
      case '/parent/dashboard':
        return <>
          <ParentDashboardPage onNavigate={handleNavigate} />
          {hasRole('parent') && (
            <div className="mt-6 grid gap-5">
              <ParentMeetingInvitations />
              <HomeroomChat mode="parent" />
            </div>
          )}
        </>;

      case '/parent/children':
        return <ChildrenProfilePage onNavigate={handleNavigate} />;

      case '/parent/academic':
        return <>
          {hasPermission('parent_academics.view') && (
            <button className="mb-4 rounded-lg bg-slate-900 px-4 py-2 font-semibold text-white"
              onClick={() => handleNavigate('/parent/schedule')}>Lịch đã công bố</button>
          )}
          <ParentAcademicPage onNavigate={handleNavigate} />
        </>;

      case '/parent/schedule':
        return hasPermission('parent_academics.view')
          ? <PublishedSchedulePage />
          : <ParentAcademicPage onNavigate={handleNavigate} />;

      case '/parent/attendance':
        return <ParentAttendancePage />;

      case '/parent/conduct':
        return <ParentConductPage />;

      case '/parent/fees':
        return <ParentFeesPage />;

      case '/parent/procedures':
        return <ParentProceduresPage onNavigate={handleNavigate} />;

      case '/parent/announcements':
        return <ParentAnnouncementsPage />;

      case '/parent/messages':
        return <ParentMessagesPage />;

      case '/parent/support':
        return <ParentSupportPage />;

      case '/parent/settings':
        return <ParentSettingsPage />;

      default:
        return <ParentDashboardPage onNavigate={handleNavigate} />;
    }
  };

  return (
    <ParentLayout
      currentRoute={currentRoute}
      onNavigate={handleNavigate}
      unreadCount={1}
    >
      {renderPage()}
    </ParentLayout>
  );
};
