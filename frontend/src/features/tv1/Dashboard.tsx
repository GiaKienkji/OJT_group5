import { useState, type ReactNode } from 'react';
import { ChevronLeft, ChevronRight, ArrowRight, RefreshCw, type LucideIcon } from 'lucide-react';
import {
  Area,
  AreaChart,
  Line,
  LineChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Empty } from './api';
import './dashboard.css';

export type Daily = { day: string; events?: number; requests?: number; tasks?: number };
export type Navigate = (tab: string, id?: string) => void;
const iso = (date: Date) => date.toISOString().slice(0, 10);
const today = () =>
  new Date(
    new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Ho_Chi_Minh' }).format(new Date()) + 'T00:00:00Z',
  );

export function Reload({ onClick, loading }: { onClick: () => void; loading: boolean }) {
  return (
    <button
      className="ds-reload"
      disabled={loading}
      onClick={onClick}
      aria-label="Làm mới dữ liệu"
      title="Làm mới dữ liệu"
    >
      <RefreshCw size={16} className={loading ? 'animate-spin' : ''} />
    </button>
  );
}
export function More({ onClick, children = 'Xem tất cả' }: { onClick: () => void; children?: ReactNode }) {
  return (
    <button className="ds-more" onClick={onClick}>
      {children}
      <ArrowRight size={14} />
    </button>
  );
}
export function Card({
  title,
  action,
  children,
  className = '',
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={'ds-card ' + className}>
      <div className="ds-head">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
export function Stat({
  icon: Icon,
  label,
  value,
  detail,
  onClick,
}: {
  icon: LucideIcon;
  label: string;
  value?: number;
  detail?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <i>
        <Icon size={23} />
      </i>
      <div>
        <span>{label}</span>
        <strong>{value?.toLocaleString('vi-VN') ?? '—'}</strong>
        {detail && <small>{detail}</small>}
      </div>
    </>
  );
  return onClick ? (
    <button className="ds-stat" onClick={onClick}>
      {content}
    </button>
  ) : (
    <div className="ds-stat">{content}</div>
  );
}
export function Trend({
  data,
  status,
  manager = false,
}: {
  data?: Daily[];
  status: ReactNode;
  manager?: boolean;
}) {
  const [days, setDays] = useState(7);
  const end = today();
  const rows = Array.from({ length: days }, (_, i) => {
    const day = iso(new Date(end.getTime() - (days - i - 1) * 86400000));
    return { day, events: 0, requests: 0, tasks: 0, ...data?.find((r) => r.day === day) };
  });
  const axes = (
    <>
      <CartesianGrid vertical={false} strokeDasharray="4 5" stroke="#e7ebf3" />
      <XAxis
        dataKey="day"
        tickFormatter={(d) => d.slice(8) + '/' + d.slice(5, 7)}
        tickLine={false}
        axisLine={false}
        tickMargin={10}
        minTickGap={18}
      />
      <YAxis allowDecimals={false} axisLine={false} tickLine={false} width={34} />
      <Tooltip
        labelFormatter={(d) => String(d).split('-').reverse().join('/')}
        contentStyle={{ borderRadius: 12, borderColor: '#ebedf5' }}
      />
    </>
  );
  return (
    <Card
      className="ds-trend"
      title={manager ? 'Hoạt động điều hành' : 'Hoạt động hệ thống'}
      action={
        <div className="ds-tools">
          {manager && (
            <div className="ds-key">
              <span>Hồ sơ mới</span>
              <span>Nhiệm vụ mới</span>
            </div>
          )}
          <select
            aria-label="Khoảng thời gian thống kê"
            value={days}
            onChange={(e) => setDays(Number(e.target.value))}
          >
            {[7, 14, 30].map((n) => (
              <option key={n} value={n}>
                {n} ngày qua
              </option>
            ))}
          </select>
        </div>
      }
    >
      {status}
      {data &&
        (rows.some((r) => r.events || r.tasks || r.requests) ? (
          <>
            {!manager && <small>Số bản ghi nhật ký theo ngày</small>}
            <div className="ds-plot">
              <ResponsiveContainer width="100%" height="100%">
                {manager ? (
                  <LineChart data={rows} margin={{ top: 10, right: 22, bottom: 6, left: 0 }}>
                    {axes}
                    <Line
                      isAnimationActive={false}
                      dataKey="requests"
                      name="Hồ sơ mới"
                      stroke="#9333ea"
                      strokeWidth={3}
                      type="monotone"
                      dot={false}
                    />
                    <Line
                      isAnimationActive={false}
                      dataKey="tasks"
                      name="Nhiệm vụ mới"
                      stroke="#39bff8"
                      strokeWidth={3}
                      type="monotone"
                      dot={false}
                    />
                  </LineChart>
                ) : (
                  <AreaChart data={rows} margin={{ top: 10, right: 22, bottom: 6, left: 0 }}>
                    <defs>
                      <linearGradient id="ds-blue" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#2874f5" stopOpacity=".22" />
                        <stop offset="100%" stopColor="#2874f5" stopOpacity=".01" />
                      </linearGradient>
                    </defs>
                    {axes}
                    <Area
                      isAnimationActive={false}
                      dataKey="events"
                      name="Bản ghi"
                      stroke="#1965ed"
                      strokeWidth={2.5}
                      fill="url(#ds-blue)"
                      dot={days === 7 ? { fill: '#1965ed', r: 3 } : false}
                    />
                  </AreaChart>
                )}
              </ResponsiveContainer>
            </div>
          </>
        ) : (
          <Empty>Chưa phát sinh hoạt động trong khoảng này.</Empty>
        ))}
    </Card>
  );
}
export function Calendar({ data }: { data?: Daily[] }) {
  const now = today(),
    [offset, move] = useState(0);
  const first = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + offset, 1));
  const month = first.getUTCMonth(),
    year = first.getUTCFullYear();
  const days = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const pad = (first.getUTCDay() + 6) % 7;
  return (
    <Card
      title="Lịch"
      action={
        <div className="ds-tools">
          <button aria-label="Tháng trước" onClick={() => move(offset - 1)}>
            <ChevronLeft size={16} />
          </button>
          <button onClick={() => move(0)} title="Về tháng hiện tại">
            Tháng {month + 1}/{year}
          </button>
          <button aria-label="Tháng sau" onClick={() => move(offset + 1)}>
            <ChevronRight size={16} />
          </button>
        </div>
      }
    >
      <div className="ds-calendar">
        {['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'].map((d) => (
          <b key={d}>{d}</b>
        ))}
        {Array.from({ length: days + pad }, (_, i) => {
          const d = i - pad + 1;
          if (d < 1) return <span key={i} />;
          const key = iso(new Date(Date.UTC(year, month, d)));
          const count = data?.find((r) => r.day === key)?.events;
          return (
            <span
              key={i}
              aria-current={key === iso(now) ? 'date' : undefined}
              title={count ? count + ' bản ghi nhật ký' : undefined}
            >
              {d}
            </span>
          );
        })}
      </div>
    </Card>
  );
}
