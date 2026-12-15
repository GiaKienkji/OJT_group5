import { useState, type ReactNode, useEffect } from 'react';
import {
  Activity,
  Bell,
  CalendarDays,
  ChartColumn,
  ChevronDown,
  ClipboardCheck,
  FileCheck2,
  GraduationCap,
  History,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  UserRound,
  UsersRound,
  X,
  type LucideIcon,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { api, Avatar, Empty, time, useData, useSave, type Setting } from './api';
import './workspace.css';

type Link = [string, string, LucideIcon];
const admin: Link[] = [
  ['users', 'Tài khoản', UsersRound],
  ['roles', 'Vai trò và quyền', ShieldCheck],
  ['settings', 'Cấu hình trường', Settings],
  ['audit-logs', 'Nhật ký hoạt động', History],
  ['system-health', 'Tình trạng hệ thống', Activity],
];
const management: Link[] = [
  ['approvals', 'Trung tâm phê duyệt', FileCheck2],
  ['tasks', 'Nhiệm vụ', ClipboardCheck],
  ['academic-plans', 'Kế hoạch giáo dục', GraduationCap],
  ['timetables', 'Thời khóa biểu', CalendarDays],
  ['adjustments', 'Điều chỉnh lịch', History],
  ['announcements', 'Thông báo', Megaphone],
  ['reports', 'Báo cáo', ChartColumn],
];
type Message = { id: string; title: string; messageText: string; readAt?: string; createdAt: string };
export type LayoutProps = {
  currentTab: string;
  onSelectTab: (tab: string, target?: string) => void;
  children: ReactNode;
};

export function Workspace({
  currentTab,
  onSelectTab,
  children,
  manager,
}: LayoutProps & { manager: boolean }) {
  const { user, logout, updateUserProfile } = useAuth();
  const [syncError, setSyncError] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const [menu, setMenu] = useState('');
  const [search, setSearch] = useState('');
  const inbox = useData<Message[]>('tv1/inbox');
  const brand = useData<Setting[]>('tv1/settings/branding');
  const logo = brand.data?.[0] && JSON.parse(brand.data[0].data).logo;
  const { run, busy } = useSave(inbox.reload);
  const role = manager ? 'Ban Giám hiệu' : 'Quản trị hệ thống';
  const links: Link[] = [
    ['dashboard', 'Tổng quan', LayoutDashboard],
    ...(manager ? management : admin),
    ['profile', 'Hồ sơ cá nhân', UserRound],
  ];
  const navigate = (id: string, target?: string) => {
    setDrawer(false);
    setMenu('');
    setSearch('');
    onSelectTab(id, target);
  };
  useEffect(() => {
    if (currentTab === 'dashboard') window.scrollTo({ top: 0, behavior: 'instant' });
  }, [currentTab]);
  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenu('');
        setDrawer(false);
      }
      if ((event.ctrlKey || event.metaKey) && event.key === 'k') {
        event.preventDefault();
        setMenu('search');
      }
    };
    const update = () => {
      brand.reload();
      inbox.reload();
    };
    window.addEventListener('keydown', close);
    window.addEventListener('tv1:updated', update);
    const refresh = async () => {
      update();
      try {
        const current = await api<{ userId: string; schoolName: string }>('auth/me');
        if (current.userId === user?.userId) updateUserProfile(current);
        setSyncError(false);
      } catch {
        setSyncError(true);
      }
    };
    window.addEventListener('focus', refresh);
    return () => {
      window.removeEventListener('keydown', close);
      window.removeEventListener('tv1:updated', update);
      window.removeEventListener('focus', refresh);
    };
  }, []);
  if (!user) return null;
  const name = user.schoolName || 'Chưa có tên trường';
  const unread = inbox.data?.filter((n) => !n.readAt).length;
  return (
    <div
      className={
        'tv ' +
        (currentTab === 'dashboard' ? (manager ? 'ds-shell ds-manager ' : 'ds-shell ds-admin ') : '') +
        (collapsed ? 'tv-small ' : '') +
        (drawer ? 'tv-open' : '')
      }
    >
      {drawer && (
        <button className="tv-shade" aria-label="Đóng điều hướng" onClick={() => setDrawer(false)} />
      )}
      <aside>
        <div className="tv-brand">
          {logo ? <img src={logo} alt="" /> : <GraduationCap size={30} />}
          <div>
            <strong>SOMS</strong>
            <span title={name}>{name}</span>
          </div>
          <button onClick={() => setDrawer(false)} className="tv-mobile" aria-label="Đóng">
            <X />
          </button>
        </div>
        <nav aria-label="Điều hướng">
          {links.map(([id, label, Icon], index) => (
            <div key={id}>
              {(index === 1 || id === 'profile') && (
                <small>{id === 'profile' ? 'Cá nhân' : manager ? 'Điều hành' : 'Quản trị'}</small>
              )}
              <button
                title={label}
                aria-current={currentTab === id ? 'page' : undefined}
                onClick={() => navigate(id)}
              >
                <Icon size={19} />
                <span>{label}</span>
              </button>
            </div>
          ))}
        </nav>
        <button
          className="tv-collapse"
          aria-label="Thu gọn điều hướng"
          onClick={() => setCollapsed(!collapsed)}
        >
          {collapsed ? (
            <PanelLeftOpen />
          ) : (
            <>
              <PanelLeftClose />
              <span>Thu gọn</span>
            </>
          )}
        </button>
      </aside>
      <div className="tv-body">
        <header>
          <button className="tv-mobile" onClick={() => setDrawer(true)} aria-label="Mở điều hướng">
            <Menu />
          </button>
          <div className="tv-school" title={name}>
            {name}
          </div>
          <button className="ds-search" title="Tìm kiếm (Ctrl + K)" onClick={() => setMenu('search')}>
            <Search size={19} />
            {currentTab === 'dashboard' && <span className="hidden md:inline">Tìm kiếm nhanh…</span>}
          </button>
          <button
            className="relative"
            title="Hộp thư"
            onClick={() => {
              inbox.reload();
              setMenu('inbox');
            }}
          >
            <Bell size={19} />
            {!!unread && <b>{unread}</b>}
          </button>
          <button className="tv-user" onClick={() => setMenu('account')}>
            <Avatar name={user.fullName} src={user.avatarPath} />
            <span>
              {user.fullName}
              <small>{role}</small>
            </span>
            <ChevronDown size={15} />
          </button>
          {menu && (
            <>
              <button className="tv-shade" aria-label="Đóng menu" onClick={() => setMenu('')} />
              <div className={menu === 'search' ? 'tv-menu ds-search-menu' : 'tv-menu'}>
                {menu === 'account' && (
                  <>
                    <strong>{user.fullName}</strong>
                    <small>{role}</small>
                    <button onClick={() => navigate('profile')}>
                      <UserRound size={18} />
                      Hồ sơ và mật khẩu
                    </button>
                    <button onClick={() => void logout()}>
                      <LogOut size={18} />
                      Đăng xuất
                    </button>
                  </>
                )}
                {menu === 'search' && (
                  <>
                    <input
                      autoFocus
                      placeholder="Tìm trang hoặc dữ liệu…"
                      maxLength={100}
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                    />
                    {links
                      .filter(([, label]) => label.toLowerCase().includes(search.toLowerCase()))
                      .map(([id, label]) => (
                        <button key={id} onClick={() => navigate(id)}>
                          {label}
                        </button>
                      ))}
                    {search.trim().length >= 2 && (
                      <SearchResults
                        term={search.trim()}
                        manager={manager}
                        links={links}
                        navigate={navigate}
                      />
                    )}
                  </>
                )}
                {menu === 'inbox' && (
                  <>
                    <strong>Thông báo của tôi</strong>
                    {inbox.status}
                    {inbox.data?.length === 0 && <Empty />}
                    {inbox.data?.map((n) => (
                      <button
                        key={n.id}
                        disabled={busy || !!n.readAt}
                        onClick={() => run(() => api('tv1/inbox/' + n.id, 'PUT'), 'Đã đánh dấu đã đọc.')}
                      >
                        <div>
                          {!n.readAt && <span className="tv-tag">Mới</span>} {n.title}
                          <small>{time(n.createdAt)}</small>
                          {n.messageText}
                        </div>
                      </button>
                    ))}
                  </>
                )}
              </div>
            </>
          )}
        </header>
        <main>
          {currentTab !== 'dashboard' && (
            <div className="tv-path">
              {role}　/　{links.find(([id]) => id === currentTab)?.[1]}
            </div>
          )}
          {currentTab !== 'dashboard' && <h1>{links.find(([id]) => id === currentTab)?.[1]}</h1>}
          {syncError && (
            <div role="alert" className="tv-error">
              Không thể đồng bộ hồ sơ. <button onClick={() => window.location.reload()}>Tải lại</button>
            </div>
          )}
          {brand.data === undefined && brand.status}
          {inbox.data === undefined && inbox.status}
          {user.schoolId ? children : <div role="alert">Tài khoản chưa được gắn với trường.</div>}
        </main>
      </div>
    </div>
  );
}

type Match = { page: string; target: string; label: string };
function SearchResults({
  term,
  manager,
  links,
  navigate,
}: {
  term: string;
  manager: boolean;
  links: Link[];
  navigate: LayoutProps['onSelectTab'];
}) {
  const [debounced, setDebounced] = useState('');
  useEffect(() => {
    const timer = setTimeout(() => setDebounced(term), 250);
    return () => clearTimeout(timer);
  }, [term]);
  return debounced === term ? (
    <Matches
      path={'tv1/search?manager=' + manager + '&term=' + encodeURIComponent(term)}
      links={links}
      navigate={navigate}
    />
  ) : null;
}
function Matches({
  path,
  links,
  navigate,
}: {
  path: string;
  links: Link[];
  navigate: LayoutProps['onSelectTab'];
}) {
  const { data, status } = useData<Match[]>(path);
  return (
    <>
      {status}
      {data?.length === 0 && <Empty>Không có dữ liệu khớp.</Empty>}
      {data?.map(({ page, target, label }, i) => (
        <button key={page + target + i} onClick={() => navigate(page, target)}>
          <span>
            {label}
            <small>
              {links.find(([id]) => id === page)?.[1]}
              {page === 'users' ? ' · ' + target : ''}
            </small>
          </span>
        </button>
      ))}
    </>
  );
}
