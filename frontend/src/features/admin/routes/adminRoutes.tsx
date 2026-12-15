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
  '/admin/profile': 'profile',
};

const tabToPathMap: Record<string, string> = {
  dashboard: '/admin/dashboard',
  users: '/admin/users',
  roles: '/admin/roles',
  settings: '/admin/settings',
  config: '/admin/settings',
  'audit-logs': '/admin/audit-logs',
  audit: '/admin/audit-logs',
  'system-health': '/admin/system-health',
  profile: '/admin/profile',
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

  const renderContent = () => {
    switch (currentTab) {
      case 'users':
        return <UserManagementPage key={targetId} initialSearch={targetId} />;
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
    <AdminLayout currentTab={currentTab} onSelectTab={handleNavigate}>
      {renderContent()}
    </AdminLayout>
  );
};
