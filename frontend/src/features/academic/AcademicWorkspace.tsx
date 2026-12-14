import { type ReactNode, useEffect, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, CalendarRange, ChartNoAxesColumnIncreasing, ChevronRight, ContactRound,
  GraduationCap, LayoutGrid, LogOut, School, Settings, UsersRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './academic.css';

const navigation = [
  { label: 'Tổng quan', path: '/academic/dashboard', icon: LayoutGrid, permissions: [] },
  { label: 'Học sinh', path: '/academic/students', icon: UsersRound, permissions: ['students.manage'] },
  { label: 'Giáo viên', path: '/academic/teachers', icon: ContactRound, permissions: ['teaching_assignments.manage', 'homeroom.assign'] },
  { label: 'Lớp học', path: '/academic/classes', icon: School, permissions: ['classes.manage'] },
  { label: 'Môn học', path: '/academic/subjects', icon: BookOpen, permissions: ['subjects.manage'] },
  { label: 'Thời khóa biểu', path: '/academic/timetables', icon: CalendarDays, permissions: ['timetables.draft'] },
  { label: 'Dạy thay và đổi tiết', path: '/academic/adjustments', icon: CalendarRange, permissions: ['scheduling.manage'] },
  { label: 'Ngoại lệ lịch', path: '/academic/schedule-exceptions', icon: CalendarRange, permissions: ['scheduling.manage'] },
  { label: 'Lịch kiểm tra', path: '/academic/exams', icon: CalendarDays, permissions: ['exams.manage'] },
  { label: 'Báo cáo Giáo vụ', path: '/academic/reports', icon: ChartNoAxesColumnIncreasing, permissions: ['academic.manage'] },
  { label: 'Tài khoản', path: '/academic/account', icon: Settings, permissions: [] },
];

export function AcademicWorkspace({ title, description, children }: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const { currentDashboard, setCurrentDashboard, hasPermission, user, logout } = useAuth();
  const visible = navigation.filter(item => !item.permissions.length || item.permissions.some(hasPermission));
  const [historyRevision, setHistoryRevision] = useState(0);

  useEffect(() => {
    function restoreAcademicPage() {
      const { pathname, search } = window.location;
      if (!navigation.some(item => item.path === pathname &&
          (!item.permissions.length || item.permissions.some(hasPermission)))) return;

      // Several pages read their filters from the URL when they mount.
      if (currentDashboard === pathname) setHistoryRevision(revision => revision + 1);
      setCurrentDashboard(pathname + search);
    }

    window.addEventListener('popstate', restoreAcademicPage);
    return () => window.removeEventListener('popstate', restoreAcademicPage);
  }, [currentDashboard, hasPermission, setCurrentDashboard]);

  const initials = user?.fullName.trim().split(/\s+/).slice(-2).map(part => part[0]).join('').toUpperCase() || 'GV';
  function navigate(path: string) {
    setCurrentDashboard(path);
    window.scrollTo(0, 0);
  }

  return <div className="academic-workspace">
    <aside className="academic-sidebar">
      <button type="button" className="academic-brand" onClick={() => navigate('/academic/dashboard')}>
        <span className="academic-brand-mark"><GraduationCap size={22} aria-hidden="true" /></span>
        <span><strong>SOMS</strong><small>Không gian Giáo vụ</small></span>
      </button>
      <nav className="academic-nav" aria-label="Điều hướng Giáo vụ">
        {visible.map(({ label, path, icon: Icon }) => <button key={path} type="button" className="academic-nav-item"
          aria-current={currentDashboard === path ? 'page' : undefined} onClick={() => navigate(path)}>
          <Icon size={18} aria-hidden="true" /><span>{label}</span>
          {currentDashboard === path && <ChevronRight className="academic-nav-indicator" size={15} aria-hidden="true" />}
        </button>)}
      </nav>
      {user && user.availableDashboards.length > 1 && <div className="academic-role-links">
        {user.availableDashboards.filter(item => item.roleCode.toLowerCase() !== 'academic_affairs').map(item =>
          <button key={item.roleCode} type="button" className="academic-nav-item" onClick={() => navigate(item.route)}>
            <ArrowUpRight size={17} aria-hidden="true" /><span>{item.roleName}</span>
          </button>)}
      </div>}
    </aside>
    <div className="academic-main">
      <header className="academic-topbar">
        <div className="academic-school"><School size={17} aria-hidden="true" /><span>{user?.schoolName || 'SOMS'}</span></div>
        <div className="academic-user">
          <div className="academic-avatar" aria-hidden="true">{initials}</div>
          <span className="academic-user-name">{user?.fullName}</span>
          <button type="button" className="academic-logout" onClick={() => void logout()} title="Đăng xuất" aria-label="Đăng xuất">
            <LogOut size={18} aria-hidden="true" />
          </button>
        </div>
      </header>
      <main className="academic-content">
        <div className="academic-page-heading">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>
        <div className="academic-page-body" key={historyRevision}>{children}</div>
      </main>
    </div>
  </div>;
}
