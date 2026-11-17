import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Plus, 
  Lock, 
  Unlock, 
  KeyRound, 
  Download, 
  X, 
  Copy,
  AlertCircle
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { UserItem, CreateUserInput } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';

export const UserManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [newPassword, setNewPassword] = useState('Soms@2026');

  // Form state
  const [createForm, setCreateForm] = useState<CreateUserInput>({
    fullName: '',
    email: '',
    phone: '',
    password: 'Soms@2026',
    roleCodes: ['teacher']
  });

  const loadUsers = () => {
    let list = schoolDataStore.getUsers();
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(u => u.fullName.toLowerCase().includes(term) || u.email.toLowerCase().includes(term) || (u.phone && u.phone.includes(term)));
    }
    if (roleFilter) {
      list = list.filter(u => u.roles.includes(roleFilter));
    }
    if (statusFilter) {
      list = list.filter(u => u.status === statusFilter);
    }
    setUsers(list);
  };

  useEffect(() => {
    loadUsers();
    return schoolDataStore.subscribe(loadUsers);
  }, [searchTerm, roleFilter, statusFilter]);

  const handleToggleLock = () => {
    if (!selectedUser) return;
    const nextStatus = selectedUser.status === 'locked' ? 'active' : 'locked';
    schoolDataStore.setUserStatus(selectedUser.id, nextStatus);
    showToast(
      nextStatus === 'locked' 
        ? `Đã khóa tài khoản của ${selectedUser.fullName}` 
        : `Đã mở khóa tài khoản của ${selectedUser.fullName}`,
      nextStatus === 'locked' ? 'warning' : 'success'
    );
    setShowLockModal(false);
    setSelectedUser(null);
  };

  const handleResetPassword = () => {
    if (!selectedUser) return;
    schoolDataStore.resetUserPassword(selectedUser.id, newPassword);
    showToast(`Đã đặt lại mật khẩu cho ${selectedUser.fullName} thành: ${newPassword}`, 'success');
    setShowResetModal(false);
    setSelectedUser(null);
  };

  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.fullName.trim() || !createForm.email.trim()) return;

    const roleNameMap: Record<string, string> = {
      'school_management': 'Ban Giám Hiệu',
      'system_admin': 'Quản trị hệ thống',
      'academic_affairs': 'Tổ Giáo vụ',
      'head_of_department': 'Tổ trưởng Chuyên môn',
      'teacher': 'Giáo viên bộ môn',
      'accountant': 'Kế toán trưởng',
      'facility_staff': 'Quản lý CSVC',
      'student': 'Học sinh',
      'parent': 'Phụ huynh'
    };

    schoolDataStore.createUser({
      fullName: createForm.fullName.trim(),
      email: createForm.email.trim(),
      phone: (createForm.phone || '').trim(),
      status: 'active',
      roles: createForm.roleCodes,
      roleNamesVi: createForm.roleCodes.map(r => roleNameMap[r] || r)
    });

    showToast(`Đã tạo tài khoản mới thành công cho ${createForm.fullName}!`, 'success');
    setShowCreateModal(false);
    setCreateForm({
      fullName: '',
      email: '',
      phone: '',
      password: 'Soms@2026',
      roleCodes: ['teacher']
    });
  };

  const exportExcelCSV = () => {
    try {
      const headers = ['Mã ID', 'Họ và tên', 'Email đăng nhập', 'Số điện thoại', 'Vai trò đảm nhiệm', 'Trạng thái', 'Ngày tạo'];
      const rows = users.map(u => [
        u.id,
        u.fullName,
        u.email,
        u.phone || 'Chưa cập nhật',
        u.roleNamesVi.join('; '),
        u.status === 'active' ? 'Đang hoạt động' : 'Đã bị khóa',
        new Date(u.createdAt).toLocaleDateString('vi-VN')
      ]);

      const csvContent = '\uFEFF' + [
        headers.join(','),
        ...rows.map(r => r.map(val => `"${val}"`).join(','))
      ].join('\r\n');

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.setAttribute('href', url);
      link.setAttribute('download', `danh_sach_tai_khoan_SOMS_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast('Đã xuất danh sách tài khoản ra file CSV thành công!', 'success');
    } catch {
      showToast('Lỗi khi xuất danh sách', 'error');
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast('Đã sao chép mật khẩu vào bộ nhớ tạm!', 'info');
  };

  return (
    <div className="p-8 space-y-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Quản lý Danh sách Tài khoản</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý tài khoản truy cập hệ thống của Ban Giám Hiệu, Giáo viên, Nhân viên, Học sinh và Phụ huynh.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tài khoản mới</span>
          </button>
          <button
            onClick={exportExcelCSV}
            className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Xuất file Excel</span>
          </button>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-center gap-3">
        <div className="flex-1 w-full relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Tìm theo họ tên, email, số điện thoại..."
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
          />
        </div>

        <div className="flex items-center gap-3 w-full md:w-auto">
          <select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
          >
            <option value="">-- Tất cả vai trò --</option>
            <option value="school_management">Ban Giám Hiệu</option>
            <option value="system_admin">Quản trị hệ thống</option>
            <option value="academic_affairs">Tổ Giáo vụ</option>
            <option value="head_of_department">Tổ trưởng Chuyên môn</option>
            <option value="teacher">Giáo viên bộ môn & GVCN</option>
            <option value="accountant">Kế toán - Tài vụ</option>
            <option value="facility_staff">Quản lý CSVC</option>
            <option value="student">Học sinh</option>
            <option value="parent">Phụ huynh</option>
          </select>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
          >
            <option value="">-- Tất cả trạng thái --</option>
            <option value="active">Đang hoạt động</option>
            <option value="locked">Bị khóa</option>
          </select>
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 font-semibold uppercase tracking-wider">
              <tr>
                <th className="px-6 py-3.5">Họ và tên</th>
                <th className="px-6 py-3.5">Email & Số điện thoại</th>
                <th className="px-6 py-3.5">Vai trò phụ trách</th>
                <th className="px-6 py-3.5">Trạng thái</th>
                <th className="px-6 py-3.5 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {users.length === 0 ? (
                <tr>
                  <td colSpan={5} className="px-6 py-12 text-center text-slate-400">
                    Không tìm thấy tài khoản nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-xs">
                          {u.fullName.charAt(0)}
                        </div>
                        <div>
                          <div className="font-bold text-slate-900">{u.fullName}</div>
                          <div className="text-[11px] text-slate-400 font-mono">ID: {u.id}</div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="font-medium text-slate-800">{u.email}</div>
                      <div className="text-[11px] text-slate-400 font-mono">{u.phone || 'Chưa cập nhật SĐT'}</div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex flex-wrap gap-1">
                        {u.roleNamesVi.map((roleName, idx) => (
                          <span key={idx} className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-blue-50 text-blue-700 border border-blue-100">
                            {roleName}
                          </span>
                        ))}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-semibold ${
                        u.status === 'active' 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                        {u.status === 'active' ? 'Đang hoạt động' : 'Đã khóa'}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => { setSelectedUser(u); setShowResetModal(true); }}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-all"
                          title="Đặt lại mật khẩu"
                        >
                          <KeyRound className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => { setSelectedUser(u); setShowLockModal(true); }}
                          className={`p-1.5 rounded-lg transition-all ${
                            u.status === 'locked' 
                              ? 'text-emerald-600 hover:bg-emerald-50' 
                              : 'text-rose-500 hover:bg-rose-50'
                          }`}
                          title={u.status === 'locked' ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                        >
                          {u.status === 'locked' ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Modal: Tạo tài khoản mới */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Cấp Tài khoản Người dùng Mới</h3>
              <button onClick={() => setShowCreateModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={createForm.fullName}
                  onChange={(e) => setCreateForm({ ...createForm, fullName: e.target.value })}
                  placeholder="Ví dụ: Hoàng Văn Tuấn"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Email đăng nhập *</label>
                <input
                  type="email"
                  required
                  value={createForm.email}
                  onChange={(e) => setCreateForm({ ...createForm, email: e.target.value })}
                  placeholder="tuan.hv@soms.edu.vn"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số điện thoại liên hệ</label>
                <input
                  type="tel"
                  value={createForm.phone}
                  onChange={(e) => setCreateForm({ ...createForm, phone: e.target.value })}
                  placeholder="0988xxxxxx"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Vai trò phân công</label>
                <select
                  value={createForm.roleCodes[0]}
                  onChange={(e) => setCreateForm({ ...createForm, roleCodes: [e.target.value] })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                >
                  <option value="teacher">Giáo viên bộ môn</option>
                  <option value="academic_affairs">Tổ Giáo vụ</option>
                  <option value="head_of_department">Tổ trưởng Chuyên môn</option>
                  <option value="school_management">Ban Giám Hiệu</option>
                  <option value="accountant">Kế toán - Tài vụ</option>
                  <option value="facility_staff">Quản lý CSVC</option>
                  <option value="student">Học sinh</option>
                  <option value="parent">Phụ huynh</option>
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mật khẩu mặc định khởi tạo</label>
                <input
                  type="text"
                  readOnly
                  value="Soms@2026"
                  className="w-full px-3 py-2 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 font-mono text-xs"
                />
                <span className="text-[10px] text-slate-400 mt-1 block">Người dùng sẽ được yêu cầu đổi mật khẩu ở lần đăng nhập đầu tiên.</span>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Khóa / Mở khóa tài khoản */}
      {showLockModal && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <AlertCircle className="w-5 h-5 text-amber-500" />
              <span>{selectedUser.status === 'locked' ? 'Mở khóa tài khoản' : 'Xác nhận khóa tài khoản'}</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Bạn có chắc chắn muốn {selectedUser.status === 'locked' ? 'mở khóa hoạt động' : 'tạm đình chỉ hoạt động'} cho tài khoản:
              <strong className="block text-slate-900 mt-1 font-semibold">{selectedUser.fullName} ({selectedUser.email})</strong>
            </p>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => { setShowLockModal(false); setSelectedUser(null); }}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleToggleLock}
                className={`px-4 py-2 text-white rounded-xl text-xs font-semibold shadow-xs ${
                  selectedUser.status === 'locked' ? 'bg-emerald-600 hover:bg-emerald-500' : 'bg-rose-600 hover:bg-rose-500'
                }`}
              >
                Xác nhận
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Đặt lại mật khẩu */}
      {showResetModal && selectedUser && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-6 shadow-2xl space-y-4">
            <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-blue-600" />
              <span>Đặt lại Mật khẩu Người dùng</span>
            </h3>
            <p className="text-xs text-slate-600 leading-relaxed">
              Mật khẩu mới sẽ được gán cho tài khoản:
              <strong className="block text-slate-900 mt-0.5 font-semibold">{selectedUser.fullName}</strong>
            </p>

            <div>
              <label className="block font-semibold text-slate-700 mb-1 text-xs">Mật khẩu mới</label>
              <div className="relative">
                <input
                  type="text"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl font-mono text-xs focus:outline-none focus:border-blue-500 pr-10"
                />
                <button
                  type="button"
                  onClick={() => copyToClipboard(newPassword)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  title="Sao chép"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                onClick={() => { setShowResetModal(false); setSelectedUser(null); }}
                className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
              >
                Hủy bỏ
              </button>
              <button
                onClick={handleResetPassword}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-xs"
              >
                Cập nhật mật khẩu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
