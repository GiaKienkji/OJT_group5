import { useEffect, type ReactNode } from 'react';
import { CalendarDays, GraduationCap, House, LayoutDashboard, LogOut, School, type LucideIcon } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { departmentLinks, teacherLinks } from './teachingRoutes';
import './teaching.css';

export function TeachingWorkspace({ mode, page, children }: {
  mode: 'teacher' | 'department'; page: string; children: ReactNode;
}) {
  const { user, logout, setCurrentDashboard, hasPermission } = useAuth();
  const head = mode === 'department';
  const schedule = page === 'schedule';
  const role = head ? 'Tổ trưởng chuyên môn' : 'Giáo viên';
  const links = head ? departmentLinks : teacherLinks;
  const title = links.find(([id]) => id === page)?.[1] ??
    (head ? 'Quản lý tổ chuyên môn' : schedule ? 'Lịch đã công bố' : 'Tổng quan giảng dạy');

  useEffect(() => {
    window.scrollTo(0, 0);
    document.querySelector('.tv3 nav [aria-current]')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }, [mode, page]);

  function navigate(id: string) {
    if (id !== page) setCurrentDashboard('/' + mode + '/' + id);
  }

  return <div className="tv3">
    <aside>
      <div className="tv3-brand"><GraduationCap size={40} /><div>SOMS<small>{role}</small></div></div>
      <nav aria-label={'Điều hướng ' + role}>
        <button aria-current={page === 'dashboard' ? 'page' : undefined} onClick={() => navigate('dashboard')}>
          {schedule ? <House /> : <LayoutDashboard />}{schedule ? 'Về tổng quan' : 'Tổng quan'}
        </button>
        {!head && hasPermission('teaching_schedule.view') && <button aria-current={schedule ? 'page' : undefined}
          onClick={() => navigate('schedule')}><CalendarDays />Lịch đã công bố</button>}
        {links.map(([id, name, Icon]) => <button key={id} aria-current={page === id ? 'page' : undefined}
          onClick={() => navigate(id)}><Icon />{name}</button>)}
      </nav>
    </aside>
    <div className="tv3-body">
      <header>
        <div className="tv3-school"><School size={19} />{user?.schoolName || 'SOMS'}</div>
        {user && user.availableDashboards.length > 1 && <select aria-label="Chuyển vai trò"
          value={head ? 'head_of_department' : 'teacher'} onChange={e => {
            const dashboard = user.availableDashboards.find(item => item.roleCode === e.target.value);
            if (dashboard) setCurrentDashboard(dashboard.route);
          }}>{user.availableDashboards.map(item => <option key={item.roleCode} value={item.roleCode}>{item.roleName}</option>)}</select>}
        <span className="tv3-avatar">{user?.fullName.trim().split(/\s+/).pop()?.charAt(0)}</span>
        <div className="tv3-name">{user?.fullName}<small>{role}</small></div>
        <button aria-label="Đăng xuất khỏi hệ thống" title="Đăng xuất" onClick={() => logout()}><LogOut size={18} /></button>
      </header>
      <main key={page}>
        <div className="tv3-title"><h1>{page !== 'dashboard' && !schedule && <small>{role}</small>}{title}</h1>
          <span><CalendarDays size={16} />{new Intl.DateTimeFormat('vi-VN', { weekday: 'long', day: '2-digit', month: '2-digit', year: 'numeric' }).format(new Date())}</span>
        </div>

        {schedule ? <div className="tv3-schedule">{children}</div> : children}
        {page === 'dashboard' && <div className="tv3-shortcuts">
          {links.map(([id, name, Icon]) => <a key={id} href={'/' + mode + '/' + id} onClick={event => {
            if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
            event.preventDefault();
            navigate(id);
          }}>
            <Icon size={20} />{name}
          </a>)}
        </div>}
      </main>
    </div>
  </div>;
}

export function Metrics({ items }: { items: [string, number | undefined, LucideIcon][] }) {
  return <dl className="tv3-metrics">{items.map(([label, value, Icon]) =>
    <div key={label}><dt><Icon size={22} />{label}</dt><dd>{value ?? '—'}</dd></div>)}</dl>;
}
