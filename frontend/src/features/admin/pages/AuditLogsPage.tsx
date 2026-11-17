import React, { useEffect, useState } from 'react';
import { 
  RefreshCw,
  LogOut,
  Laptop
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { adminApi } from '../services/adminApi';
import { AuditLogItem, UserSessionItem } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';

export const AuditLogsPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'logs' | 'sessions'>('logs');
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [actionFilter, setActionFilter] = useState('');

  const loadLogs = () => {
    let list = schoolDataStore.getAuditLogs();
    if (actionFilter) {
      list = list.filter(l => l.action.includes(actionFilter));
    }
    setLogs(list);
  };

  const loadSessions = async () => {
    try {
      const res = await adminApi.getActiveSessions();
      setSessions(res);
    } catch (err) {
      console.error(err);
    }
  };

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
      return schoolDataStore.subscribe(loadLogs);
    } else {
      loadSessions();
    }
  }, [activeTab, actionFilter]);

  const handleRevokeSession = async (sessionId: string, userName: string) => {
    try {
      await adminApi.revokeSession(sessionId);
      setSessions(prev => prev.filter(s => s.id !== sessionId));
      showToast(`Đã thu hồi phiên đăng nhập của ${userName}!`, 'success');
    } catch {
      showToast('Lỗi khi thu hồi phiên đăng nhập', 'error');
    }
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Nhật ký Hệ thống & Giám sát An ninh</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ghi nhận vết toàn bộ các hành động phê duyệt, cập nhật tài khoản, phân quyền và phiên đăng nhập hoạt động.
          </p>
        </div>

        {/* Tab Switcher */}
        <div className="flex items-center p-1 bg-slate-200/70 rounded-xl text-xs font-semibold">
          <button
            onClick={() => setActiveTab('logs')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'logs' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Nhật ký Hoạt động ({logs.length})
          </button>
          <button
            onClick={() => setActiveTab('sessions')}
            className={`px-4 py-2 rounded-lg transition-all ${
              activeTab === 'sessions' ? 'bg-white text-slate-900 shadow-xs' : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Phiên đăng nhập ({sessions.length})
          </button>
        </div>
      </div>

      {activeTab === 'logs' ? (
        <div className="space-y-4">
          {/* Filter Bar */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold text-slate-600">Lọc theo nghiệp vụ:</span>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="text-xs px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
              >
                <option value="">-- Tất cả hành động --</option>
                <option value="APPROVE_REQUEST">Phê duyệt hồ sơ</option>
                <option value="REJECT_REQUEST">Từ chối hồ sơ</option>
                <option value="TASK">Cập nhật nhiệm vụ</option>
                <option value="USER">Thao tác tài khoản</option>
                <option value="LOGIN">Đăng nhập hệ thống</option>
                <option value="CONFIG">Cấu hình trường & Năm học</option>
              </select>
            </div>

            <button
              onClick={loadLogs}
              className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl transition-all border border-slate-200"
              title="Làm mới"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>

          {/* Logs Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
                  <tr>
                    <th className="px-6 py-3.5">Hành động</th>
                    <th className="px-6 py-3.5">Người thực hiện</th>
                    <th className="px-6 py-3.5">Nội dung chi tiết</th>
                    <th className="px-6 py-3.5">Địa chỉ IP</th>
                    <th className="px-6 py-3.5 text-right">Thời gian</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  {logs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                        Chưa có bản ghi hoạt động nào phù hợp.
                      </td>
                    </tr>
                  ) : (
                    logs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            log.action.includes('APPROVE')
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.action.includes('REJECT')
                                ? 'bg-rose-100 text-rose-800'
                                : log.action.includes('USER')
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-100 text-slate-700'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{log.actorName}</div>
                          <div className="text-[10px] text-slate-400">{log.roleName}</div>
                        </td>
                        <td className="px-6 py-4 max-w-md">
                          <div className="text-slate-800 leading-relaxed font-medium">{log.details}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                          {log.ipAddress}
                        </td>
                        <td className="px-6 py-4 text-right text-slate-400 font-mono text-[11px]">
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      ) : (
        /* Active Sessions View */
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {sessions.map((s) => (
            <div key={s.id} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between">
              <div>
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <Laptop className="w-4 h-4 text-slate-600" />
                    <span className="font-bold text-xs text-slate-900">{s.ipAddress}</span>
                  </div>
                  <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                    Đang kết nối
                  </span>
                </div>

                <div className="text-sm font-bold text-slate-900">{s.userFullName}</div>
                <div className="text-xs text-slate-500 mt-1 font-mono">{s.userAgent}</div>
              </div>

              <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                <div className="text-[11px] text-slate-400 flex justify-between">
                  <span>Khởi tạo lúc:</span>
                  <span className="font-mono text-slate-600">{new Date(s.createdAt).toLocaleTimeString('vi-VN')}</span>
                </div>

                <button
                  onClick={() => handleRevokeSession(s.id, s.userFullName)}
                  className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all border border-rose-200"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Thu hồi phiên đăng nhập</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
