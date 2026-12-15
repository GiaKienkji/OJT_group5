import React, { createContext, useContext, useState, useEffect } from 'react';
import { CurrentUser, LoginResponse } from '../types/auth';
import { schoolDataStore } from '../shared/store/schoolDataStore';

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
  if (window.location.pathname === '/teacher/schedule' && user.roles.includes('teacher'))
    return '/teacher/schedule';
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
  const [user, setUser] = useState<CurrentUser | null>(() => {
    const token = localStorage.getItem(TOKEN_KEY);
    if (!token || token.startsWith('mock_jwt_token_for_demo_')) return null;
    const saved = localStorage.getItem(USER_KEY);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return null;
      }
    }
    return null;
  });

  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [currentDashboard, setCurrentDashboard] = useState<string>(() => {
    return user?.defaultDashboard || '/login';
  });

  useEffect(() => {
    const checkAuth = async () => {
      const token = localStorage.getItem(TOKEN_KEY);
      if (!token || token.startsWith('mock_jwt_token_for_demo_')) {
        handleLogoutCleanup();
        setIsLoading(false);
        return;
      }

      try {
        const res = await fetch('/api/auth/me', {
          headers: {
            Authorization: `Bearer ${token}`
          }
        });

        if (res.ok) {
          const freshUser: CurrentUser = await res.json();
          setUser(freshUser);
          localStorage.setItem(USER_KEY, JSON.stringify(freshUser));
          setCurrentDashboard(restoredDashboard(freshUser));
          if (freshUser.schoolName) {
            schoolDataStore.setSchoolNameCache(freshUser.schoolName);
          }
          void schoolDataStore.syncFromBackend(freshUser.schoolId ?? undefined, freshUser.roles);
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
              localStorage.setItem(USER_KEY, JSON.stringify(data.user));
              setUser(data.user);
              setCurrentDashboard(restoredDashboard(data.user));
            } else {
              handleLogoutCleanup();
            }
          } else {
            handleLogoutCleanup();
          }
        }
      } catch {
        // Network or server offline; keep local session if valid
      } finally {
        setIsLoading(false);
      }
    };

    checkAuth();
  }, []);

  useEffect(() => {
    const onSchoolUpdated = (e: Event) => {
      const nextName = (e as CustomEvent<{ name?: string }>).detail?.name;
      if (!nextName) return;
      setUser(prev => {
        if (!prev || prev.schoolName === nextName) return prev;
        const updated = { ...prev, schoolName: nextName };
        localStorage.setItem(USER_KEY, JSON.stringify(updated));
        return updated;
      });
    };
    window.addEventListener('soms:school-updated', onSchoolUpdated);
    return () => window.removeEventListener('soms:school-updated', onSchoolUpdated);
  }, []);

  // Real-time account lock enforcement: If admin locks the account, revoke session immediately
  useEffect(() => {
    if (!user) return;

    const checkLockStatus = () => {
      const allUsers = schoolDataStore.getUsers();
      const currentInStore = allUsers.find(
        u => u.email.toLowerCase() === user.email.toLowerCase() || u.id === user.userId
      );
      if (currentInStore && currentInStore.status === 'locked') {
        alert('Tài khoản của bạn đã bị Quản trị viên khóa. Phiên làm việc bị thu hồi ngay lập tức.');
        handleLogoutCleanup();
      }
    };

    return schoolDataStore.subscribe(checkLockStatus);
  }, [user]);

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
    const normalized = emailOrCode.trim().toLowerCase();

    // 1. Kiểm tra trạng thái tài khoản: Nếu tài khoản bị khóa trong Store -> Từ chối đăng nhập ngay
    const storeUser = schoolDataStore.getUsers().find(u => u.email.toLowerCase() === normalized);
    if (storeUser && storeUser.status === 'locked') {
      return {
        success: false,
        message: 'Tài khoản này đã bị khóa bởi Quản trị viên hệ thống. Vui lòng liên hệ Văn phòng nhà trường để được hỗ trợ.'
      };
    }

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
        localStorage.setItem(USER_KEY, JSON.stringify(data.user));

        setUser(data.user);
        const targetDashboard = data.user.defaultDashboard || '/admin/dashboard';
        setCurrentDashboard(targetDashboard);
        if (window.location.pathname !== targetDashboard) {
          window.history.pushState(null, '', targetDashboard);
        }
        void schoolDataStore.syncFromBackend(data.user.schoolId ?? undefined, data.user.roles);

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
      localStorage.setItem(USER_KEY, JSON.stringify(data.user));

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
        await fetch('/api/auth/logout', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ refreshToken })
        });
      } catch {
        // Ignore network errors on logout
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
      localStorage.setItem(USER_KEY, JSON.stringify(updated));
      return updated;
    });
  };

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
