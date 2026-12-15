import { type ReactNode, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, BookOpen, CalendarDays, CalendarRange, ChartNoAxesColumnIncreasing, ChevronRight, ContactRound,
  GraduationCap, House, LogOut, School, Search, Settings, UsersRound } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import './academic.css';

const navigation = [
  { label: 'Tổng quan', path: '/academic/dashboard', icon: House, permissions: [] },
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

const searchKey = (value: string) => value.toLocaleLowerCase('vi').normalize('NFD')
  .replace(/\p{Diacritic}/gu, '').replace(/đ/g, 'd');

const currentDate = new Intl.DateTimeFormat('vi-VN', {
  weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric', timeZone: 'Asia/Ho_Chi_Minh',
});

export function AcademicWorkspace({ title, description, children }: {
  title: string;
  description?: string;
  children: ReactNode;
}) {
  const { currentDashboard, setCurrentDashboard, hasPermission, user, logout } = useAuth();
  const visible = navigation.filter(item => !item.permissions.length || item.permissions.some(hasPermission));
  const [historyRevision, setHistoryRevision] = useState(0);
  const [search, setSearch] = useState('');
  const searchInput = useRef<HTMLInputElement>(null);
  const query = searchKey(search.trim());
  const matches = query ? visible.filter(item => searchKey(item.label).includes(query)) : [];
  const isDashboard = currentDashboard === '/academic/dashboard';

  useEffect(() => {
    function focusSearch(event: KeyboardEvent) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchInput.current?.focus();
      }
    }
    window.addEventListener('keydown', focusSearch);
    return () => window.removeEventListener('keydown', focusSearch);
  }, []);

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
    setSearch('');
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
      <button type="button" className="academic-logout" onClick={() => void logout()} title="Đăng xuất" aria-label="Đăng xuất">
        <LogOut size={18} aria-hidden="true" /><span>Đăng xuất</span>
      </button>
    </aside>
    <div className="academic-main">
      <header className="academic-topbar">
        <div className="academic-school">
          <span className="academic-school-icon"><School size={19} aria-hidden="true" /></span>
          <strong>{user?.schoolName || 'SOMS'}</strong>
          <span className="academic-current-page">{title}</span>
        </div>
        <form className="academic-header-search" role="search" aria-label="Tìm màn Giáo vụ"
          onSubmit={event => { event.preventDefault(); if (matches[0]) navigate(matches[0].path); }}
          onBlur={event => { if (!event.currentTarget.contains(event.relatedTarget)) setSearch(''); }}
          onKeyDown={event => { if (event.key === 'Escape' && query) { setSearch(''); searchInput.current?.focus(); } }}>
          <Search size={16} aria-hidden="true" />
          <input ref={searchInput} type="search" aria-label="Tìm màn Giáo vụ" placeholder="Tìm trong Giáo vụ…"
            value={search} onChange={event => setSearch(event.target.value)} />
          <kbd aria-hidden="true">Ctrl K</kbd>
          {query && <ul className="academic-search-results">
            {matches.length ? matches.map(item => <li key={item.path}>
              <button type="button" onClick={() => navigate(item.path)}><item.icon size={16} aria-hidden="true" />{item.label}</button>
            </li>) : <li>Không tìm thấy màn phù hợp.</li>}
          </ul>}
        </form>
        <button type="button" className="academic-user" aria-label="Mở tài khoản Giáo vụ" onClick={() => navigate('/academic/account')}>
          <span className="academic-avatar" aria-hidden="true">{initials}</span>
          <span className="academic-user-name"><strong>{user?.fullName}</strong><small>Giáo vụ</small></span>
        </button>
      </header>
      <main className="academic-content">
        {isDashboard ? <div className="academic-hero">
          <span className="academic-hero-avatar" aria-hidden="true">{initials}</span>
          <div>
            <div className="academic-hero-meta"><strong>Xin chào, {user?.fullName || 'Giáo vụ'}</strong>
              <span><CalendarDays size={15} aria-hidden="true" />{currentDate.format(new Date())}</span>
            </div>
            <h1>{title}</h1>
            {user?.schoolName && <span className="academic-hero-school"><School size={14} aria-hidden="true" />{user.schoolName}</span>}
          </div>
        </div> : <div className="academic-page-heading">
          <h1>{title}</h1>
          {description && <p>{description}</p>}
        </div>}
        <div className="academic-page-body" key={historyRevision}>{children}</div>
      </main>
    </div>
  </div>;
}
