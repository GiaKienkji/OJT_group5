import { ArrowRight, CalendarDays, RefreshCw } from 'lucide-react';
import type { ReactNode } from 'react';
import { useAuth } from '../../context/AuthContext';
import './dashboard.css';

export function Dashboard({
  children,
  actions,
  reload,
  loading,
}: {
  children: ReactNode;
  actions: ReactNode;
  reload: () => void;
  loading: boolean;
}) {
  const { user } = useAuth();
  const today = new Intl.DateTimeFormat('vi-VN', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
    timeZone: 'Asia/Ho_Chi_Minh',
  }).format(new Date());
  return (
    <div className="tv-overview">
      <section className="tv-hero">
        <div className="tv-day">
          <CalendarDays size={15} />
          {today}
        </div>
        <h1>Xin chào, {user?.fullName}</h1>
        <div className="tv-row">
          {actions}
          <button
            type="button"
            disabled={loading}
            className="tv-btn"
            onClick={reload}
            title="Làm mới dữ liệu"
            aria-label="Làm mới dữ liệu"
          >
            <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </section>
      {children}
    </div>
  );
}

export function More({ onClick, children = 'Xem tất cả' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button className="tv-more" onClick={onClick}>
      {children} <ArrowRight size={15} />
    </button>
  );
}

export function Bar({ value, max }: { value: number; max: number }) {
  return (
    <span className="tv-track" aria-hidden="true">
      <span style={{ width: (max > 0 ? Math.min(100, (100 * value) / max) : 0) + '%' }} />
    </span>
  );
}
