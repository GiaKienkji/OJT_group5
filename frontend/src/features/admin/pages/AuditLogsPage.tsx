import React, { useEffect, useState } from 'react';
import { 
  RefreshCw, 
  LogOut, 
  Laptop, 
  Calendar, 
  Search, 
  ChevronLeft, 
  ChevronRight, 
  UserX,
  FileSpreadsheet
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { AuditLogItem, UserSessionItem } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { EmptyState } from '../../../components/EmptyState';

export const AuditLogsPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<'logs' | 'sessions'>('logs');

  // Logs state
  const [logs, setLogs] = useState<AuditLogItem[]>([]);
  const [actionFilter, setActionFilter] = useState('');
  const [actorFilter, setActorFilter] = useState('');
  const [searchTerm, setSearchTerm] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 10;

  // Sessions state (ADM-21/24)
  const [sessions, setSessions] = useState<UserSessionItem[]>([]);
  const [selectedSessionToRevoke, setSelectedSessionToRevoke] = useState<UserSessionItem | null>(null);
  const [showRevokeAllModal, setShowRevokeAllModal] = useState(false);

  const loadLogs = () => {
    let list = schoolDataStore.getAuditLogs();

    if (actionFilter) {
      list = list.filter(l => l.action.toLowerCase().includes(actionFilter.toLowerCase()));
    }
    if (actorFilter) {
      list = list.filter(l => (l.actorName || l.userFullName || '').toLowerCase().includes(actorFilter.toLowerCase()));
    }
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(l => 
        (l.details || '').toLowerCase().includes(term) || 
        l.action.toLowerCase().includes(term) ||
        (l.ipAddress && l.ipAddress.includes(term))
      );
    }
    if (fromDate) {
      list = list.filter(l => new Date(l.createdAt) >= new Date(fromDate));
    }
    if (toDate) {
      const end = new Date(toDate);
      end.setHours(23, 59, 59, 999);
      list = list.filter(l => new Date(l.createdAt) <= end);
    }

    setLogs(list);
    setCurrentPage(1);
  };

  const loadSessions = () => {
    const list = schoolDataStore.getUserSessions();
    setSessions(list);
  };

  useEffect(() => {
    if (activeTab === 'logs') {
      loadLogs();
      return schoolDataStore.subscribe(loadLogs);
    } else {
      loadSessions();
      return schoolDataStore.subscribe(loadSessions);
    }
  }, [activeTab, actionFilter, actorFilter, searchTerm, fromDate, toDate]);

  // Handle Revoke single session
  const handleConfirmRevokeSession = () => {
    if (!selectedSessionToRevoke) return;
    schoolDataStore.revokeSession(selectedSessionToRevoke.id);
    showToast(`Đã thu hồi phiên đăng nhập của ${selectedSessionToRevoke.userFullName}!`, 'success');
    setSelectedSessionToRevoke(null);
  };

  // Handle Revoke all other sessions
  const handleConfirmRevokeAll = () => {
    schoolDataStore.revokeAllOtherSessions('u3'); // current admin ID
    showToast('Đã thu hồi toàn bộ các phiên đăng nhập khác trong hệ thống!', 'success');
    setShowRevokeAllModal(false);
  };

  // ADM-22: Export Audit Logs CSV
  const handleExportLogsCSV = () => {
    try {
      const headers = ['Mã nhật ký', 'Hành động', 'Người thực hiện', 'Vai trò', 'Chi tiết thao tác', 'Địa chỉ IP', 'Thời gian'];
      const rows = logs.map(l => [
        l.id,
        l.action,
        l.actorName || l.userFullName || 'Hệ thống',
        l.roleName || 'N/A',
        l.details,
        l.ipAddress || '127.0.0.1',
        new Date(l.createdAt).toLocaleString('vi-VN')
      ]);

      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(r => r.map(val => `"${val}"`).join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `Nhat_ky_kiem_toan_SOMS_${new Date().toISOString().slice(0, 10)}.csv`;
      link.click();
      showToast(`Đã xuất ${logs.length} bản ghi nhật ký kiểm toán ra file CSV thành công!`, 'success');
    } catch {
      showToast('Lỗi khi xuất file nhật ký kiểm toán', 'error');
    }
  };

  // Pagination calculations
  const totalPages = Math.ceil(logs.length / pageSize) || 1;
  const paginatedLogs = logs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  // Distinct actors for filter
  const allLogs = schoolDataStore.getAuditLogs();
  const distinctActors = Array.from(new Set(allLogs.map(l => l.actorName || l.userFullName || '').filter(Boolean)));

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Nhật ký Hệ thống & Giám sát An ninh (ADM-21, ADM-22, ADM-24)</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Ghi nhận vết tự động toàn bộ thao tác dữ liệu, lịch sử đăng nhập và quản lý phiên truy cập của cán bộ, giáo viên.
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
          {/* Advanced Filter Toolbar (ADM-22) */}
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {/* Search text */}
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" />
                <input
                  type="text"
                  placeholder="Tìm theo nội dung, IP..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full text-xs pl-9 pr-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-500"
                />
              </div>

              {/* Action filter */}
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
              >
                <option value="">-- Tất cả hành động --</option>
                <option value="APPROVE">Phê duyệt hồ sơ</option>
                <option value="REJECT">Từ chối hồ sơ</option>
                <option value="USER">Thao tác tài khoản</option>
                <option value="ROLE">Phân quyền vai trò</option>
                <option value="CONFIG">Cấu hình trường & Năm học</option>
                <option value="BACKUP">Sao lưu & Phục hồi CSDL</option>
                <option value="SESSION">Quản lý phiên đăng nhập</option>
              </select>

              {/* Actor filter */}
              <select
                value={actorFilter}
                onChange={(e) => setActorFilter(e.target.value)}
                className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
              >
                <option value="">-- Tất cả người thực hiện --</option>
                {distinctActors.map((actor, idx) => (
                  <option key={idx} value={actor}>{actor}</option>
                ))}
              </select>

              {/* Export Button */}
              <div className="flex items-center gap-2">
                <button
                  onClick={handleExportLogsCSV}
                  className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center justify-center gap-1.5 transition-all shadow-xs"
                >
                  <FileSpreadsheet className="w-3.5 h-3.5" />
                  <span>Xuất file CSV (ADM-22)</span>
                </button>

                <button
                  onClick={loadLogs}
                  className="p-2 bg-slate-50 hover:bg-slate-100 text-slate-600 rounded-xl border border-slate-200"
                  title="Làm mới dữ liệu"
                >
                  <RefreshCw className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Date range row */}
            <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-slate-100 text-xs text-slate-600">
              <span className="flex items-center gap-1 font-semibold text-slate-500">
                <Calendar className="w-3.5 h-3.5" /> Khoảng thời gian:
              </span>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Từ:</span>
                <input
                  type="date"
                  value={fromDate}
                  onChange={(e) => setFromDate(e.target.value)}
                  className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-mono"
                />
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[11px] text-slate-400">Đến:</span>
                <input
                  type="date"
                  value={toDate}
                  onChange={(e) => setToDate(e.target.value)}
                  className="px-2.5 py-1 text-xs bg-slate-50 border border-slate-200 rounded-lg text-slate-700 font-mono"
                />
              </div>
              {(fromDate || toDate || actionFilter || actorFilter || searchTerm) && (
                <button
                  onClick={() => {
                    setFromDate('');
                    setToDate('');
                    setActionFilter('');
                    setActorFilter('');
                    setSearchTerm('');
                  }}
                  className="text-[11px] text-blue-600 hover:underline font-semibold ml-auto"
                >
                  Xóa bộ lọc
                </button>
              )}
            </div>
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
                  {paginatedLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-8">
                        <EmptyState
                          title="Không tìm thấy bản ghi nào"
                          description="Thử thay đổi bộ lọc hoặc khoảng ngày tìm kiếm của bạn."
                          actionButton={{
                            label: "Xóa bộ lọc tìm kiếm",
                            onClick: () => {
                              setFromDate('');
                              setToDate('');
                              setActionFilter('');
                              setActorFilter('');
                              setSearchTerm('');
                            }
                          }}
                        />
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-6 py-4">
                          <span className={`px-2 py-0.5 rounded text-[10px] font-bold font-mono ${
                            log.action.includes('APPROVE')
                              ? 'bg-emerald-100 text-emerald-800'
                              : log.action.includes('REJECT') || log.action.includes('LOCKED')
                                ? 'bg-rose-100 text-rose-800'
                                : log.action.includes('USER') || log.action.includes('ROLE')
                                  ? 'bg-blue-100 text-blue-800'
                                  : 'bg-slate-100 text-slate-700'
                          }`}>
                            {log.action}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="font-bold text-slate-900">{log.actorName || log.userFullName || 'Hệ thống'}</div>
                          <div className="text-[10px] text-slate-400">{log.roleName || 'Quản trị viên'}</div>
                        </td>
                        <td className="px-6 py-4 max-w-md">
                          <div className="text-slate-800 leading-relaxed font-medium">{log.details}</div>
                        </td>
                        <td className="px-6 py-4 font-mono text-[11px] text-slate-500">
                          {log.ipAddress || '113.190.234.12'}
                        </td>
                        <td className="px-6 py-4 text-right text-slate-400 font-mono text-[11px] whitespace-nowrap">
                          {new Date(log.createdAt).toLocaleString('vi-VN')}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination Controls */}
            {logs.length > 0 && (
              <div className="p-4 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600 bg-slate-50/50">
                <div>
                  Hiển thị <span className="font-bold">{(currentPage - 1) * pageSize + 1}</span> - <span className="font-bold">{Math.min(currentPage * pageSize, logs.length)}</span> trên tổng số <span className="font-bold">{logs.length}</span> bản ghi
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setCurrentPage(p => Math.max(p - 1, 1))}
                    disabled={currentPage === 1}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="font-mono font-bold text-slate-800">
                    Trang {currentPage} / {totalPages}
                  </span>
                  <button
                    onClick={() => setCurrentPage(p => Math.min(p + 1, totalPages))}
                    disabled={currentPage === totalPages}
                    className="p-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 text-slate-600"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      ) : (
        /* TAB 2: ACTIVE SESSIONS (ADM-21, ADM-24) */
        <div className="space-y-4">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h3 className="font-bold text-sm text-slate-900">Quản lý Phiên truy cập Thời gian thực (ADM-21, ADM-24)</h3>
              <p className="text-xs text-slate-500">Giám sát các thiết bị đang kết nối và buộc thu hồi phiên làm việc khi phát hiện bất thường</p>
            </div>
            <button
              onClick={() => setShowRevokeAllModal(true)}
              className="px-3.5 py-2 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-xl text-xs font-bold flex items-center gap-1.5 transition-all shadow-2xs"
            >
              <UserX className="w-4 h-4 text-rose-600" />
              <span>Đăng xuất tất cả thiết bị khác</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {sessions.map((s) => (
              <div key={s.id} className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-4 flex flex-col justify-between hover:shadow-md transition-shadow">
                <div>
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2">
                      <Laptop className="w-4 h-4 text-blue-600" />
                      <span className="font-bold text-xs text-slate-900 font-mono">{s.ipAddress}</span>
                    </div>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                      Đang kết nối
                    </span>
                  </div>

                  <div className="text-sm font-bold text-slate-900">{s.userFullName}</div>
                  <div className="text-xs text-slate-500 mt-1 font-mono leading-relaxed bg-slate-50 p-2 rounded-lg border border-slate-100">
                    {s.userAgent}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 space-y-3 text-xs">
                  <div className="text-[11px] text-slate-400 flex justify-between">
                    <span>Thời điểm đăng nhập:</span>
                    <span className="font-mono text-slate-700 font-medium">{new Date(s.createdAt).toLocaleTimeString('vi-VN')}</span>
                  </div>

                  <button
                    onClick={() => setSelectedSessionToRevoke(s)}
                    className="w-full py-2 bg-rose-50 hover:bg-rose-100 text-rose-600 rounded-xl font-semibold text-xs flex items-center justify-center gap-1.5 transition-all border border-rose-200"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Thu hồi phiên (Buộc đăng xuất)</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Confirmation Modal: Thu hồi 1 phiên */}
      <ConfirmationModal
        isOpen={!!selectedSessionToRevoke}
        title="Xác nhận Thu hồi Phiên đăng nhập"
        message={`Bạn có chắc chắn muốn hủy phiên làm việc của người dùng "${selectedSessionToRevoke?.userFullName}" trên thiết bị IP ${selectedSessionToRevoke?.ipAddress}? Thiết bị này sẽ bị đăng xuất ngay lập tức.`}
        confirmText="Thu hồi phiên ngay"
        confirmVariant="danger"
        onConfirm={handleConfirmRevokeSession}
        onCancel={() => setSelectedSessionToRevoke(null)}
      />

      {/* Confirmation Modal: Thu hồi tất cả phiên khác */}
      <ConfirmationModal
        isOpen={showRevokeAllModal}
        title="Xác nhận Đăng xuất Toàn bộ Thiết bị khác"
        message="Hành động này sẽ buộc đăng xuất tất cả các tài khoản khác đang kết nối trên hệ thống để đảm bảo an ninh mạng. Bạn có chắc chắn muốn thực hiện?"
        confirmText="Xác nhận Đăng xuất toàn bộ"
        confirmVariant="danger"
        onConfirm={handleConfirmRevokeAll}
        onCancel={() => setShowRevokeAllModal(false)}
      />
    </div>
  );
};
