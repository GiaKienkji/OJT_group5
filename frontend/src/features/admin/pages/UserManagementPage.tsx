import React, { useEffect, useState } from 'react';
import { 
  Search, 
  Plus, 
  Lock, 
  Unlock, 
  KeyRound, 
  Download, 
  Upload, 
  UserCog, 
  FileSpreadsheet, 
  CheckCircle2, 
  AlertCircle, 
  X, 
  Copy,
  Users
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { UserItem, CreateUserInput } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';
import { ConfirmationModal } from '../../../components/ConfirmationModal';
import { EmptyState } from '../../../components/EmptyState';

const roleNameMap: Record<string, string> = {
  'system_admin': 'Quản trị hệ thống',
  'school_management': 'Ban Giám Hiệu',
  'academic_affairs': 'Giáo vụ',
  'head_of_department': 'Tổ trưởng chuyên môn',
  'teacher': 'Giáo viên (gồm GVCN)',
  'accountant': 'Kế toán',
  'facility_staff': 'Nhân viên CSVC',
  'student': 'Học sinh',
  'parent': 'Phụ huynh'
};

const allAvailableRoles = [
  { code: 'system_admin', nameVi: 'Quản trị hệ thống' },
  { code: 'school_management', nameVi: 'Ban Giám Hiệu' },
  { code: 'academic_affairs', nameVi: 'Giáo vụ' },
  { code: 'head_of_department', nameVi: 'Tổ trưởng chuyên môn' },
  { code: 'teacher', nameVi: 'Giáo viên (gồm GVCN)' },
  { code: 'accountant', nameVi: 'Kế toán' },
  { code: 'facility_staff', nameVi: 'Nhân viên CSVC' },
  { code: 'student', nameVi: 'Học sinh' },
  { code: 'parent', nameVi: 'Phụ huynh' }
];

interface ImportedUserPreview {
  fullName: string;
  email: string;
  phone: string;
  roles: string[];
  isValid: boolean;
  validationError?: string;
}

export const UserManagementPage: React.FC = () => {
  const { showToast } = useToast();
  const [users, setUsers] = useState<UserItem[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  // Modals state
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [showLockModal, setShowLockModal] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const [selectedUser, setSelectedUser] = useState<UserItem | null>(null);
  const [newPassword, setNewPassword] = useState('Soms@2026');

  // Edit User Form state
  const [editForm, setEditForm] = useState<{
    fullName: string;
    email: string;
    phone: string;
    roles: string[];
    status: 'active' | 'locked' | 'inactive';
  }>({
    fullName: '',
    email: '',
    phone: '',
    roles: [],
    status: 'active'
  });

  // Create Form state
  const [createForm, setCreateForm] = useState<CreateUserInput>({
    fullName: '',
    email: '',
    phone: '',
    password: 'Soms@2026',
    roleCodes: ['teacher']
  });

  // Import State
  const [previewList, setPreviewList] = useState<ImportedUserPreview[]>([]);
  const [importFileName, setImportFileName] = useState('');

  const loadUsers = () => {
    let list = schoolDataStore.getUsers();
    if (searchTerm.trim()) {
      const term = searchTerm.toLowerCase();
      list = list.filter(u => 
        u.fullName.toLowerCase().includes(term) || 
        u.email.toLowerCase().includes(term) || 
        (u.phone && u.phone.includes(term))
      );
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

  // Open Edit Modal
  const handleOpenEdit = (user: UserItem) => {
    setSelectedUser(user);
    setEditForm({
      fullName: user.fullName,
      email: user.email,
      phone: user.phone || '',
      roles: [...user.roles],
      status: user.status
    });
    setShowEditModal(true);
  };

  // Submit Edit Modal
  const handleSaveEdit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedUser) return;
    if (!editForm.fullName.trim()) {
      showToast('Họ và tên không được để trống', 'error');
      return;
    }
    if (editForm.roles.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 vai trò', 'error');
      return;
    }

    schoolDataStore.updateUser(selectedUser.id, {
      fullName: editForm.fullName.trim(),
      phone: editForm.phone.trim(),
      roles: editForm.roles,
      roleNamesVi: editForm.roles.map(r => roleNameMap[r] || r),
      status: editForm.status
    });

    showToast(`Đã cập nhật thông tin và vai trò của ${editForm.fullName} thành công!`, 'success');
    setShowEditModal(false);
    setSelectedUser(null);
  };

  // Toggle Lock
  const handleConfirmLock = () => {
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

  // Reset Password
  const handleResetPassword = () => {
    if (!selectedUser) return;
    schoolDataStore.resetUserPassword(selectedUser.id, newPassword);
    showToast(`Đã đặt lại mật khẩu cho ${selectedUser.fullName} thành: ${newPassword}`, 'success');
    setShowResetModal(false);
    setSelectedUser(null);
  };

  // Create User
  const handleCreateUser = (e: React.FormEvent) => {
    e.preventDefault();
    if (!createForm.fullName.trim() || !createForm.email.trim()) return;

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

  // ADM-20: Export CSV filtered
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
      const roleSuffix = roleFilter ? `_${roleFilter}` : '';
      const statusSuffix = statusFilter ? `_${statusFilter}` : '';
      link.setAttribute('download', `danh_sach_tai_khoan_SOMS${roleSuffix}${statusSuffix}_${new Date().toISOString().slice(0, 10)}.csv`);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      showToast(`Đã xuất ${users.length} tài khoản theo bộ lọc ra file CSV thành công!`, 'success');
    } catch {
      showToast('Lỗi khi xuất danh sách', 'error');
    }
  };

  // ADM-19: Export error rows from CSV preview
  const exportErrorRows = () => {
    const errorRows = previewList.filter(p => !p.isValid);
    if (errorRows.length === 0) {
      showToast('Không có dòng lỗi nào cần tải về', 'info');
      return;
    }
    const headers = ['Họ và tên', 'Email', 'Số điện thoại', 'Vai trò', 'Lý do không hợp lệ'];
    const rows = errorRows.map(r => [
      r.fullName,
      r.email,
      r.phone,
      r.roles.join('; '),
      r.validationError || 'Dữ liệu không hợp lệ'
    ]);
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(row => row.map(v => `"${v}"`).join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `Danh_sach_dong_loi_import_${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    showToast(`Đã xuất ${errorRows.length} dòng lỗi ra file CSV để bạn sửa lại!`, 'warning');
  };

  // Download Sample Template
  const downloadSampleTemplate = () => {
    const headers = ['Họ và tên', 'Email', 'Số điện thoại', 'Mã vai trò (teacher/student/parent/accountant/facility_staff/academic_affairs)'];
    const sampleRows = [
      ['Nguyễn Thị Lan', 'lan.nguyen@soms.edu.vn', '0912345678', 'teacher'],
      ['Trần Minh Quân', 'quan.tm@soms.edu.vn', '0987654321', 'student'],
      ['Phạm Hoàng Long', 'long.ph@soms.edu.vn', '0901234567', 'academic_affairs']
    ];
    const csvContent = '\uFEFF' + [headers.join(','), ...sampleRows.map(r => r.map(v => `"${v}"`).join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Mau_nhap_tai_khoan_SOMS.csv';
    link.click();
    showToast('Đã tải xuống file mẫu nhập liệu!', 'info');
  };

  // Parse real uploaded CSV file
  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportFileName(file.name);

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = event.target?.result as string;
      if (!text) return;

      const lines = text.split(/\r\n|\n/).filter(line => line.trim().length > 0);
      if (lines.length <= 1) {
        showToast('File CSV không có dữ liệu hoặc chỉ có dòng tiêu đề', 'warning');
        return;
      }

      const dataLines = lines.slice(1);
      const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      const parsed: ImportedUserPreview[] = dataLines.map(line => {
        const parts = line.split(',').map(s => s.trim().replace(/^["']|["']$/g, ''));
        const fullName = parts[0] || '';
        const email = parts[1] || '';
        const phone = parts[2] || '';
        const role = parts[3] || 'teacher';

        const isValidEmail = emailRegex.test(email);

        return {
          fullName,
          email,
          phone,
          roles: [role],
          isValid: isValidEmail && fullName.length > 0,
          validationError: !fullName ? 'Thiếu họ tên' : !isValidEmail ? 'Email không hợp lệ' : undefined
        };
      });

      setPreviewList(parsed);
      showToast(`Đã nạp thành công ${parsed.length} dòng từ file "${file.name}"!`, 'info');
    };
    reader.readAsText(file);
  };

  // Load sample preview for demo
  const handleLoadSamplePreview = () => {
    setImportFileName('Danh_sach_can_bo_giao_vien_moi_2026.csv');
    setPreviewList([
      { fullName: 'Đỗ Hải Đăng', email: 'haidang.gv@soms.edu.vn', phone: '0977888999', roles: ['teacher'], isValid: true },
      { fullName: 'Trịnh Cẩm Tú', email: 'camtu.gv@soms.edu.vn', phone: '0966555444', roles: ['teacher'], isValid: true },
      { fullName: 'Phan Bảo Nam', email: 'baonam.gv@soms.edu.vn', phone: '0911222333', roles: ['head_of_department'], isValid: true },
      { fullName: 'Ngô Thu Trang', email: 'thutrang.gv@soms.edu.vn', phone: '0988000111', roles: ['teacher'], isValid: true },
      { fullName: 'Lê Minh Khang (Lỗi email)', email: 'leminhkhang_invalid_email', phone: '0933444555', roles: ['student'], isValid: false, validationError: 'Email không hợp lệ' }
    ]);
  };

  // Execute Import
  const handleConfirmImport = () => {
    const validRows = previewList.filter(p => p.isValid);
    if (validRows.length === 0) {
      showToast('Không có dữ liệu hợp lệ để nhập khẩu', 'error');
      return;
    }

    const payload = validRows.map(r => ({
      fullName: r.fullName,
      email: r.email,
      phone: r.phone,
      status: 'active' as const,
      roles: r.roles,
      roleNamesVi: r.roles.map(rc => roleNameMap[rc] || rc)
    }));

    const imported = schoolDataStore.importUsers(payload);
    showToast(`Đã nhập khẩu thành công ${imported} tài khoản vào hệ thống!`, 'success');
    setShowImportModal(false);
    setPreviewList([]);
    setImportFileName('');
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    showToast('Đã sao chép mật khẩu vào bộ nhớ tạm!', 'info');
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Quản lý Danh sách Tài khoản</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý tài khoản truy cập hệ thống của Ban Giám Hiệu, Giáo viên, Nhân viên, Học sinh và Phụ huynh.
          </p>
        </div>

        <div className="flex items-center gap-2.5 flex-wrap">
          <button
            onClick={() => setShowImportModal(true)}
            className="px-3.5 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Upload className="w-4 h-4" />
            <span>Import Excel/CSV</span>
          </button>

          <button
            onClick={() => setShowCreateModal(true)}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Plus className="w-4 h-4" />
            <span>Thêm tài khoản mới</span>
          </button>

          <button
            onClick={exportExcelCSV}
            className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Download className="w-4 h-4" />
            <span>Xuất Excel</span>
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
            className="w-full pl-10 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 transition-colors"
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

          {(searchTerm || roleFilter || statusFilter) && (
            <button
              onClick={() => { setSearchTerm(''); setRoleFilter(''); setStatusFilter(''); }}
              className="text-xs text-blue-600 hover:text-blue-800 font-semibold px-2 py-1 whitespace-nowrap"
            >
              Đặt lại
            </button>
          )}
        </div>
      </div>

      {/* Users Table */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        {users.length === 0 ? (
          <EmptyState
            icon={Users}
            title="Không tìm thấy người dùng"
            description="Không có tài khoản nào phù hợp với bộ lọc tìm kiếm hoặc danh sách trống."
            actionButton={{
              label: 'Thêm tài khoản đầu tiên',
              onClick: () => setShowCreateModal(true)
            }}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50/80 border-b border-slate-200 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 px-4">Người dùng</th>
                  <th className="py-3 px-4">Vai trò chức năng</th>
                  <th className="py-3 px-4">Liên hệ</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs">
                {users.map((u) => {
                  const isLocked = u.status === 'locked';
                  return (
                    <tr 
                      key={u.id} 
                      className={`hover:bg-blue-50/40 transition-colors ${isLocked ? 'bg-slate-50/50 opacity-75' : ''}`}
                    >
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 ${
                            isLocked 
                              ? 'bg-slate-200 text-slate-500' 
                              : 'bg-blue-100 text-blue-700'
                          }`}>
                            {u.fullName.charAt(0)}
                          </div>
                          <div>
                            <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                              <span>{u.fullName}</span>
                              {isLocked && (
                                <span className="px-1.5 py-0.5 rounded text-[10px] bg-rose-50 text-rose-600 font-bold border border-rose-200">
                                  Đã khóa
                                </span>
                              )}
                            </div>
                            <div className="text-[11px] text-slate-400">{u.email}</div>
                          </div>
                        </div>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex flex-wrap gap-1">
                          {u.roles.map(r => (
                            <span 
                              key={r} 
                              className={`px-2 py-0.5 rounded-md text-[10px] font-semibold border ${
                                r === 'school_management'
                                  ? 'bg-purple-50 text-purple-700 border-purple-200'
                                  : r === 'system_admin'
                                  ? 'bg-indigo-50 text-indigo-700 border-indigo-200'
                                  : r === 'academic_affairs'
                                  ? 'bg-amber-50 text-amber-700 border-amber-200'
                                  : r === 'teacher'
                                  ? 'bg-blue-50 text-blue-700 border-blue-200'
                                  : r === 'accountant'
                                  ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : 'bg-slate-100 text-slate-600 border-slate-200'
                              }`}
                            >
                              {roleNameMap[r] || r}
                            </span>
                          ))}
                        </div>
                      </td>

                      <td className="py-3.5 px-4 text-slate-600 font-mono text-[11px]">
                        {u.phone || <span className="text-slate-400 italic">Chưa có SĐT</span>}
                      </td>

                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                          u.status === 'active' 
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' 
                            : 'bg-rose-50 text-rose-700 border border-rose-200'
                        }`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status === 'active' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          {u.status === 'active' ? 'Hoạt động' : 'Bị khóa'}
                        </span>
                      </td>

                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Sửa thông tin & Đổi vai trò (ADM-07, ADM-12) */}
                          <button
                            onClick={() => handleOpenEdit(u)}
                            className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Chỉnh sửa thông tin & đổi vai trò (ADM-07, ADM-12)"
                          >
                            <UserCog className="w-4 h-4" />
                          </button>

                          {/* Đặt lại mật khẩu */}
                          <button
                            onClick={() => {
                              setSelectedUser(u);
                              setNewPassword('Soms@' + Math.floor(1000 + Math.random() * 9000));
                              setShowResetModal(true);
                            }}
                            className="p-1.5 text-slate-500 hover:text-amber-600 hover:bg-amber-50 rounded-lg transition-colors"
                            title="Đặt lại mật khẩu"
                          >
                            <KeyRound className="w-4 h-4" />
                          </button>

                          {/* Khóa/Mở khóa */}
                          <button
                            onClick={() => {
                              setSelectedUser(u);
                              setShowLockModal(true);
                            }}
                            className={`p-1.5 rounded-lg transition-colors ${
                              isLocked 
                                ? 'text-emerald-600 hover:bg-emerald-50' 
                                : 'text-rose-600 hover:bg-rose-50'
                            }`}
                            title={isLocked ? 'Mở khóa tài khoản' : 'Khóa tài khoản'}
                          >
                            {isLocked ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* MODAL 1: Chỉnh sửa thông tin & Đổi vai trò (ADM-07, ADM-12) */}
      {showEditModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <UserCog className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Chỉnh sửa Tài khoản & Gán vai trò</h3>
                  <p className="text-xs text-slate-500">Mã: {selectedUser.id} • {selectedUser.email}</p>
                </div>
              </div>
              <button 
                onClick={() => setShowEditModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  value={editForm.fullName}
                  onChange={e => setEditForm({ ...editForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email (Định danh)</label>
                  <input
                    type="email"
                    disabled
                    value={editForm.email}
                    className="w-full px-3.5 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    value={editForm.phone}
                    onChange={e => setEditForm({ ...editForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Phân bổ vai trò nhiệm vụ (Gán 1 hoặc nhiều vai trò)
                </label>
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-3 rounded-xl border border-slate-200 max-h-48 overflow-y-auto">
                  {allAvailableRoles.map(role => {
                    const isChecked = editForm.roles.includes(role.code);
                    return (
                      <label 
                        key={role.code}
                        className={`flex items-center gap-2 p-2 rounded-lg text-xs cursor-pointer transition-colors border ${
                          isChecked 
                            ? 'bg-blue-50/80 border-blue-200 text-blue-900 font-semibold' 
                            : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setEditForm({ ...editForm, roles: [...editForm.roles, role.code] });
                            } else {
                              setEditForm({ ...editForm, roles: editForm.roles.filter(r => r !== role.code) });
                            }
                          }}
                          className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                        />
                        <span className="truncate">{role.nameVi}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Trạng thái tài khoản</label>
                <select
                  value={editForm.status}
                  onChange={e => setEditForm({ ...editForm, status: e.target.value as any })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                >
                  <option value="active">Đang hoạt động</option>
                  <option value="locked">Khóa truy cập</option>
                </select>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowEditModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Lưu thay đổi
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: Import Excel/CSV (ADM-19) */}
      {showImportModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Nhập danh sách tài khoản từ Excel/CSV</h3>
                  <p className="text-xs text-slate-500">Tự động tạo tài khoản hàng loạt cho Giáo viên, Học sinh hoặc Phụ huynh</p>
                </div>
              </div>
              <button 
                onClick={() => { setShowImportModal(false); setPreviewList([]); }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 space-y-5">
              {/* Instructions and Template Download */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-4">
                <div>
                  <div className="text-xs font-bold text-slate-800">Tải file biểu mẫu chuẩn</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">Sử dụng file mẫu có sẵn các cột bắt buộc: Họ tên, Email, Số điện thoại, Mã vai trò.</div>
                </div>
                <button
                  onClick={downloadSampleTemplate}
                  className="px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 shrink-0 transition-colors shadow-2xs"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Tải file mẫu (.CSV)</span>
                </button>
              </div>

              {/* Upload Dropzone */}
              <div className="border-2 border-dashed border-slate-300 hover:border-emerald-500 bg-slate-50/50 hover:bg-emerald-50/20 rounded-2xl p-6 text-center transition-all relative">
                <input
                  type="file"
                  id="csv-file-input"
                  accept=".csv,text/csv"
                  onChange={handleFileChange}
                  className="hidden"
                />

                <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
                <p className="text-xs font-bold text-slate-800 mb-1">Kéo thả file CSV vào đây hoặc bấm nút bên dưới</p>
                <p className="text-[11px] text-slate-500 mb-3">Hỗ trợ định dạng .CSV (Tối đa 10MB, tối đa 500 dòng/lần)</p>

                <div className="flex items-center justify-center gap-2.5 flex-wrap">
                  <label
                    htmlFor="csv-file-input"
                    className="px-3.5 py-1.5 bg-white border border-slate-300 hover:bg-slate-100 text-slate-700 text-xs font-bold rounded-xl shadow-2xs transition-colors cursor-pointer inline-flex items-center gap-1.5"
                  >
                    <Upload className="w-3.5 h-3.5 text-blue-600" />
                    <span>Chọn file CSV từ máy tính</span>
                  </label>

                  <button
                    type="button"
                    onClick={handleLoadSamplePreview}
                    className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors inline-flex items-center gap-1.5"
                  >
                    <span>Xem trước dữ liệu mẫu (5 tài khoản)</span>
                  </button>
                </div>
              </div>

              {/* Preview Table */}
              {previewList.length > 0 && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-800">
                      Xem trước dữ liệu ({previewList.length} dòng) - File: <span className="text-blue-600">{importFileName}</span>
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="text-emerald-600 font-semibold">
                        Hợp lệ: {previewList.filter(p => p.isValid).length} / {previewList.length}
                      </span>
                      {previewList.some(p => !p.isValid) && (
                        <button
                          type="button"
                          onClick={exportErrorRows}
                          className="px-2.5 py-1 bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          title="Tải danh sách các dòng lỗi về máy để chỉnh sửa"
                        >
                          <Download className="w-3.5 h-3.5 text-rose-600" />
                          <span>Tải {previewList.filter(p => !p.isValid).length} dòng lỗi (.csv)</span>
                        </button>
                      )}
                    </div>
                  </div>

                  <div className="max-h-48 overflow-y-auto border border-slate-200 rounded-xl overflow-hidden">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead className="bg-slate-100 text-[11px] font-bold text-slate-600 sticky top-0">
                        <tr>
                          <th className="py-2 px-3">Họ và tên</th>
                          <th className="py-2 px-3">Email</th>
                          <th className="py-2 px-3">Số điện thoại</th>
                          <th className="py-2 px-3">Vai trò</th>
                          <th className="py-2 px-3 text-center">Kiểm tra</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100">
                        {previewList.map((row, idx) => (
                          <tr key={idx} className={row.isValid ? 'hover:bg-slate-50' : 'bg-rose-50/50'}>
                            <td className="py-2 px-3 font-semibold text-slate-800">{row.fullName}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600">{row.email}</td>
                            <td className="py-2 px-3 font-mono text-[11px] text-slate-600">{row.phone}</td>
                            <td className="py-2 px-3">
                              <span className="px-2 py-0.5 rounded text-[10px] bg-blue-50 text-blue-700 border border-blue-200">
                                {roleNameMap[row.roles[0]] || row.roles[0]}
                              </span>
                            </td>
                            <td className="py-2 px-3 text-center">
                              {row.isValid ? (
                                <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                                  <CheckCircle2 className="w-3.5 h-3.5" /> Hợp lệ
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[11px] text-rose-600 font-semibold" title={row.validationError}>
                                  <AlertCircle className="w-3.5 h-3.5" /> {row.validationError}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              )}
            </div>

            <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <div className="text-[11px] text-slate-500">
                Mật khẩu mặc định sau khi nhập sẽ là <code className="bg-slate-200 px-1 py-0.5 rounded font-mono">Soms@2026</code>
              </div>
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  onClick={() => { setShowImportModal(false); setPreviewList([]); }}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/70 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="button"
                  onClick={handleConfirmImport}
                  disabled={previewList.filter(p => p.isValid).length === 0}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>Xác nhận nhập {previewList.filter(p => p.isValid).length} tài khoản</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 3: Thêm tài khoản mới */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Thêm tài khoản người dùng mới</h3>
              <button 
                onClick={() => setShowCreateModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateUser} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Họ và tên *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Nguyễn Văn A"
                  value={createForm.fullName}
                  onChange={e => setCreateForm({ ...createForm, fullName: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Email đăng nhập *</label>
                <input
                  type="email"
                  required
                  placeholder="Ví dụ: giaovien@soms.edu.vn"
                  value={createForm.email}
                  onChange={e => setCreateForm({ ...createForm, email: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="tel"
                    placeholder="0988..."
                    value={createForm.phone}
                    onChange={e => setCreateForm({ ...createForm, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Vai trò chính</label>
                  <select
                    value={createForm.roleCodes[0]}
                    onChange={e => setCreateForm({ ...createForm, roleCodes: [e.target.value] })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                  >
                    <option value="teacher">Giáo viên bộ môn & GVCN</option>
                    <option value="school_management">Ban Giám Hiệu</option>
                    <option value="academic_affairs">Tổ Giáo vụ</option>
                    <option value="head_of_department">Tổ trưởng Chuyên môn</option>
                    <option value="accountant">Kế toán - Tài vụ</option>
                    <option value="facility_staff">Quản lý CSVC</option>
                    <option value="system_admin">Quản trị hệ thống</option>
                    <option value="student">Học sinh</option>
                    <option value="parent">Phụ huynh</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mật khẩu khởi tạo</label>
                <input
                  type="text"
                  readOnly
                  value="Soms@2026"
                  className="w-full px-3.5 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-mono text-slate-600"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Tạo tài khoản
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Confirmation Modal khi Khóa/Mở khóa */}
      <ConfirmationModal
        isOpen={showLockModal}
        title={selectedUser?.status === 'locked' ? 'Mở khóa tài khoản' : 'Khóa truy cập tài khoản'}
        message={`Bạn có chắc chắn muốn ${selectedUser?.status === 'locked' ? 'mở khóa lại' : 'khóa tạm thời'} quyền truy cập hệ thống của tài khoản "${selectedUser?.fullName}" (${selectedUser?.email}) không?`}
        confirmText={selectedUser?.status === 'locked' ? 'Mở khóa ngay' : 'Khóa tài khoản'}
        confirmVariant={selectedUser?.status === 'locked' ? 'primary' : 'danger'}
        onConfirm={handleConfirmLock}
        onCancel={() => { setShowLockModal(false); setSelectedUser(null); }}
      />

      {/* Modal Đặt lại Mật khẩu */}
      {showResetModal && selectedUser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Đặt lại mật khẩu</h3>
              <button 
                onClick={() => { setShowResetModal(false); setSelectedUser(null); }}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Mật khẩu mới ngẫu nhiên được sinh cho tài khoản <strong className="text-slate-900">{selectedUser.fullName}</strong>:
              </p>

              <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl">
                <span className="font-mono text-sm font-bold text-blue-600 flex-1">{newPassword}</span>
                <button
                  type="button"
                  onClick={() => copyToClipboard(newPassword)}
                  className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-slate-200/60 rounded-lg transition-colors"
                  title="Sao chép mật khẩu"
                >
                  <Copy className="w-4 h-4" />
                </button>
              </div>

              <div className="text-[11px] text-slate-500 italic">
                * Mật khẩu này sẽ được yêu cầu đổi ngay trong lần đăng nhập đầu tiên của người dùng.
              </div>
            </div>

            <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => { setShowResetModal(false); setSelectedUser(null); }}
                className="px-3.5 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl"
              >
                Hủy
              </button>
              <button
                type="button"
                onClick={handleResetPassword}
                className="px-4 py-2 bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold rounded-xl shadow-xs"
              >
                Xác nhận đổi mật khẩu
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
