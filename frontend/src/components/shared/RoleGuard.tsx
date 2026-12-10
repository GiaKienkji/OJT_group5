import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { Forbidden403Page } from '../Forbidden403Page';
import { LoadingState } from './LoadingState';

export interface RoleGuardProps {
  allowedRoles: string[];
  targetPortal?: string;
  requiredRoleName?: string;
  fallback?: React.ReactNode;
  children: React.ReactNode;
}

/**
 * UI-level role navigation guard for consistent user experience across modules.
 * IMPORTANT: UI route/component guards NEVER replace backend API authorization ([Authorize] / RBAC checks).
 */
export const RoleGuard: React.FC<RoleGuardProps> = ({
  allowedRoles,
  targetPortal,
  requiredRoleName,
  fallback,
  children,
}) => {
  const { user, isLoading } = useAuth();

  if (isLoading) {
    return <LoadingState message="Đang kiểm tra phiên đăng nhập..." />;
  }

  if (!user) {
    return (
      <Forbidden403Page
        targetPortal={targetPortal ?? 'Khu vực yêu cầu đăng nhập'}
        requiredRoleName={requiredRoleName ?? allowedRoles.join(', ')}
      />
    );
  }

  const normalizedAllowed = allowedRoles.map((r) => r.trim().toLowerCase());
  const userRoles = (user.roles ?? []).map((r) => r.trim().toLowerCase());
  const hasPermission =
    userRoles.includes('system_admin') ||
    userRoles.some((role) => normalizedAllowed.includes(role));

  if (!hasPermission) {
    return (
      <>
        {fallback ?? (
          <Forbidden403Page
            targetPortal={targetPortal}
            requiredRoleName={requiredRoleName ?? allowedRoles.join(', ')}
          />
        )}
      </>
    );
  }

  return <>{children}</>;
};
