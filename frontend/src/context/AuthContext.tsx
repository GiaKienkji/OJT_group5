import { teachingRoute } from '../features/teaching/teachingRoutes';
import React, { createContext, useContext, useState, useEffect } from 'react';
import { CurrentUser, LoginResponse } from '../types/auth';

interface AuthContextType {
  user: CurrentUser | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (emailOrCode: string, password: string, rememberMe: boolean) => Promise<{ success: boolean; message?: string }>;
  loginWithGoogle: (idToken: string) => Promise<{ success: boolean; message?: string }>;
  logout: () => Promise<void>;
  updateUserProfile: (updates: Partial<CurrentUser>) => void;
  hasPermission: (permission: string) => boolean;
  hasRole: (role: string) => boolean;
  currentDashboard: string;
  setCurrentDashboard: (route: string) => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'soms_access_token';
const REFRESH_KEY = 'soms_refresh_token';
const USER_KEY = 'soms_user_profile';

function restoredDashboard(user: CurrentUser) {
  if (['/academic/events', '/academic/adjustments', '/academic/exams'].includes(window.location.pathname)) {
    const adjustments = user.permissions.includes('scheduling.manage');
    const exams = user.permissions.includes('exams.manage');
    const route = window.location.pathname === '/academic/exams' && exams
      ? '/academic/exams' : adjustments ? '/academic/adjustments' : exams ? '/academic/exams' : null;
    if (route) {
      if (window.location.pathname !== route) window.history.replaceState(null, '', route + window.location.search);
      return route;
    }
  }
  if (window.location.pathname === '/management/adjustments' && user.permissions.includes('scheduling.approve'))
    return '/management/adjustments';
  if (window.location.pathname === '/academic/schedule-exceptions' && user.permissions.includes('scheduling.manage'))
    return '/academic/schedule-exceptions';
  if (window.location.pathname === '/academic/reports' && user.permissions.includes('academic.manage'))
    return '/academic/reports';
  if (window.location.pathname === '/academic/account' && user.roles.includes('academic_affairs'))
    return '/academic/account';
  const teaching = teachingRoute(window.location.pathname);
  if (teaching && user.roles.includes(teaching.role)) return window.location.pathname;
  if (window.location.pathname === '/parent/schedule' && user.permissions.includes('parent_academics.view'))
    return '/parent/schedule';
  if (window.location.pathname === '/academic/timetables' && user.permissions.includes('timetables.draft'))
    return '/academic/timetables';
  if (window.location.pathname === '/management/timetables' && user.permissions.includes('timetables.approve'))
    return '/management/timetables';
  if (window.location.pathname === '/academic/subjects' && user.permissions.includes('subjects.manage'))
    return '/academic/subjects';
  if (window.location.pathname === '/academic/teachers' &&
      ['teaching_assignments.manage', 'homeroom.assign'].some(permission => user.permissions.includes(permission)))
    return '/academic/teachers';
  if (window.location.pathname === '/academic/students' && user.permissions.includes('students.manage'))
    return '/academic/students';
  if (window.location.pathname.startsWith('/accountant')) {
    const canAccessAccountant =
      user.roles.some((r) => ['accountant', 'system_admin'].includes(r.toLowerCase())) ||
      [
        'finance.manage',
        'fee_categories.manage',
        'fee_campaigns.manage',
        'debts.track',
        'payments.record',
        'payments.reconcile',
      ].some((p) => user.permissions.includes(p));
    if (canAccessAccountant) return window.location.pathname;
  }
  if (window.location.pathname.startsWith('/facilities')) {
    const canAccessFacilities =
      user.roles.some((r) => ['facility_staff', 'system_admin'].includes(r.toLowerCase())) ||
      ['rooms.manage', 'assets.manage', 'repairs.manage', 'facilities.approve_purchase'].some((p) =>
        user.permissions.includes(p),
      );
    if (canAccessFacilities) return window.location.pathname;
  }
  return window.location.pathname === '/academic/classes' && user.permissions.includes('classes.manage')
    ? '/academic/classes'
    : user.defaultDashboard;
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<CurrentUser | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentDashboard, setCurrentDashboard] = useState<string>(() => {
    return '/login';
  });

  useEffect(() => {
    const controller = new AbortController();
    const checkAuth = async () => {
      localStorage.removeItem(USER_KEY);
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || token.startsWith('mock_jwt_token_for_demo_')) {
        handleLogoutCleanup();
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (controller.signal.aborted) return;
        if (res.ok) {
          const freshUser: CurrentUser = await res.json();
          setUser(freshUser);
          setCurrentDashboard(restoredDashboard(freshUser));
        } else if (res.status === 401) {
          // Attempt refresh
          const refreshToken = localStorage.getItem(REFRESH_KEY);
          if (refreshToken) {
            const refreshRes = await fetch('/api/auth/refresh', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ refreshToken })
            });

            if (refreshRes.ok) {
              const data: LoginResponse = await refreshRes.json();
              localStorage.setItem(TOKEN_KEY, data.accessToken);
              localStorage.setItem(REFRESH_KEY, data.refreshToken);
              setUser(data.user);
              setCurrentDashboard(restoredDashboard(data.user));
            } else {
              handleLogoutCleanup();
            }
          } else {
            handleLogoutCleanup();
          }
        }
        else if (res.status === 404 || res.status === 403) handleLogoutCleanup();
        else throw new Error();
      } catch {
        if (!controller.signal.aborted) window.alert('Không thể xác minh phiên đăng nhập. Hãy kiểm tra kết nối và tải lại.');
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    };

    void checkAuth();
    return () => controller.abort();
  }, []);

  const handleLogoutCleanup = () => {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(REFRESH_KEY);
    localStorage.removeItem(USER_KEY);
    setUser(null);
    setCurrentDashboard('/login');
    if (window.location.pathname !== '/login' && window.location.pathname !== '/') {
      window.history.pushState(null, '', '/login');
    }
  };

  const login = async (emailOrCode: string, password: string, rememberMe: boolean) => {
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ emailOrCode, password, rememberMe })
      });

      if (res.ok) {
        const data: LoginResponse = await res.json();
        if (data.user && (data.user as any).status === 'locked') {
          return {
            success: false,
            message: 'Tài khoản này đã bị khóa bởi Quản trị viên hệ thống.'
          };
        }

        localStorage.setItem(TOKEN_KEY, data.accessToken);
        localStorage.setItem(REFRESH_KEY, data.refreshToken);

        setUser(data.user);
        const targetDashboard = data.user.defaultDashboard || '/admin/dashboard';
        setCurrentDashboard(targetDashboard);
        if (window.location.pathname !== targetDashboard) {
          window.history.pushState(null, '', targetDashboard);
        }

        return { success: true };
      }
      const failure = await res.json().catch(() => null);
      return { success: false, message: failure?.message || 'Đăng nhập không thành công.' };
    } catch {
      return { success: false, message: 'Không kết nối được máy chủ đăng nhập.' };
    }
  };

  const loginWithGoogle = async (idToken: string) => {
    try {
      const res = await fetch('/api/auth/google', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      });

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}));
        return {
          success: false,
          message: errorData.message || 'Xác thực Google không thành công.'
        };
      }

      const data: LoginResponse = await res.json();
      localStorage.setItem(TOKEN_KEY, data.accessToken);
      localStorage.setItem(REFRESH_KEY, data.refreshToken);

      setUser(data.user);
      setCurrentDashboard(data.user.defaultDashboard);

      return { success: true };
    } catch {
      return {
        success: false,
        message: 'Không thể kết nối đến máy chủ để xác thực Google.'
      };
    }
  };

  const logout = async () => {
    const refreshToken = localStorage.getItem(REFRESH_KEY);
    if (refreshToken) {
      try {
        const result = await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });
        if (!result.ok) throw new Error();
      } catch {
        window.alert('Chưa thu hồi được phiên trên máy chủ.');
      }
    }
    handleLogoutCleanup();
  };

  const hasPermission = (permission: string) => {
    if (!user) return false;
    return user.permissions.includes(permission);
  };

  const hasRole = (role: string) => {
    if (!user) return false;
    return user.roles.map(r => r.toLowerCase()).includes(role.toLowerCase());
  };

  const updateUserProfile = (updates: Partial<CurrentUser>) => {
    setUser(prev => {
      if (!prev) return null;
      const updated = { ...prev, ...updates };
      return updated;
    });
  };

  useEffect(() => {
    if (!user) return;
    function restoreTeachingPage() {
      const route = teachingRoute(window.location.pathname);
      if (route && user?.roles.includes(route.role)) setCurrentDashboard(window.location.pathname);
    }
    window.addEventListener('popstate', restoreTeachingPage);
    return () => window.removeEventListener('popstate', restoreTeachingPage);
  }, [user]);

  const updateDashboardRoute = (route: string) => {
    setCurrentDashboard(route.split('?')[0]);
    if (window.location.pathname + window.location.search !== route) {
      window.history.pushState(null, '', route);
    }
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        loginWithGoogle,
        logout,
        updateUserProfile,
        hasPermission,
        hasRole,
        currentDashboard,
        setCurrentDashboard: updateDashboardRoute
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export const usePermission = (permission: string): boolean => {
  const { hasPermission } = useAuth();
  return hasPermission(permission);
};
