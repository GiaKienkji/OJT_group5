import { Panel, time, useData } from '../../tv1/api';
import { healthPath, type Health } from '../services/adminApi';
export function SystemHealthPage() {
  const { data, status, reload } = useData<Health>(healthPath);
  return (
    <Panel
      title="Kết nối hệ thống"
      action={
        <button className="tv-btn" onClick={reload}>
          Kiểm tra lại
        </button>
      }
    >
      {status}
      {data && (
        <>
          <div className="tv-between">
            Máy chủ API<span className="tv-tag good">{data.status}</span>
          </div>
          <div className="tv-between">
            PostgreSQL<span className="tv-tag good">{data.databaseConnection}</span>
          </div>
          <p>
            {data.activeUsersCount} phiên hoạt động · {data.totalUsersCount} tài khoản
          </p>
          <small>Kiểm tra lúc {time(data.serverTime)}</small>
        </>
      )}
    </Panel>
  );
}
