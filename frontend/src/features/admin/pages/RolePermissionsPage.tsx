import React, { useEffect, useState } from 'react';
import { 
  ShieldCheck, 
  Save, 
  Plus, 
  CheckSquare, 
  Square, 
  X, 
  ShieldPlus
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { adminApi } from '../services/adminApi';
import { RoleDetail, PermissionItem } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';

interface RolePermissionsPageProps {
  initialRoleCode?: string;
}

export const RolePermissionsPage: React.FC<RolePermissionsPageProps> = ({ initialRoleCode }) => {
  const { showToast } = useToast();
  const [roles, setRoles] = useState<RoleDetail[]>([]);
  const [permissions, setPermissions] = useState<PermissionItem[]>([]);
  const [selectedRoleCode, setSelectedRoleCode] = useState<string>(initialRoleCode || 'teacher');
  const [activePermissions, setActivePermissions] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);

  // Create Role Modal
  const [showCreateRoleModal, setShowCreateRoleModal] = useState(false);
  const [newRoleForm, setNewRoleForm] = useState<{
    code: string;
    nameVi: string;
    description: string;
    selectedPerms: string[];
  }>({
    code: '',
    nameVi: '',
    description: '',
    selectedPerms: []
  });

  const loadData = async () => {
    const permsRes = await adminApi.getPermissions();
    const rolesRes = schoolDataStore.getRoles();
    setRoles(rolesRes);
    setPermissions(permsRes);

    const target = rolesRes.find(r => r.code === (initialRoleCode || selectedRoleCode)) || rolesRes[0];
    if (target) {
      setSelectedRoleCode(target.code);
      setActivePermissions(new Set(target.permissionCodes));
    }
  };

  useEffect(() => {
    loadData();
    return schoolDataStore.subscribe(loadData);
  }, [initialRoleCode]);

  const handleSelectRole = (code: string) => {
    setSelectedRoleCode(code);
    const role = roles.find(r => r.code === code);
    if (role) {
      setActivePermissions(new Set(role.permissionCodes));
    }
  };

  const handleTogglePermission = (pCode: string) => {
    const next = new Set(activePermissions);
    if (next.has(pCode)) {
      next.delete(pCode);
    } else {
      next.add(pCode);
    }
    setActivePermissions(next);
  };

  const handleSavePermissions = () => {
    setSaving(true);
    try {
      schoolDataStore.updateRolePermissions(selectedRoleCode, Array.from(activePermissions));
      setRoles(schoolDataStore.getRoles());
      showToast(`Đã lưu cấu hình phân quyền cho vai trò ${selectedRole?.nameVi} thành công!`, 'success');
    } catch (err: any) {
      showToast(err.message || 'Lỗi khi lưu phân quyền', 'error');
    } finally {
      setSaving(false);
    }
  };

  // Submit Create Role
  const handleCreateRoleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newRoleForm.nameVi.trim() || !newRoleForm.code.trim()) {
      showToast('Vui lòng nhập đầy đủ tên và mã vai trò', 'error');
      return;
    }

    const cleanCode = newRoleForm.code.trim().toLowerCase().replace(/\s+/g, '_');

    try {
      const created = schoolDataStore.createRole({
        code: cleanCode,
        nameVi: newRoleForm.nameVi.trim(),
        description: newRoleForm.description.trim() || 'Vai trò tùy chỉnh trong nhà trường',
        userCount: 0,
        permissionCodes: newRoleForm.selectedPerms
      });

      showToast(`Đã tạo thành công vai trò mới: ${created.nameVi} [${created.code}]!`, 'success');
      setShowCreateRoleModal(false);
      setSelectedRoleCode(created.code);
      setActivePermissions(new Set(created.permissionCodes));
      setNewRoleForm({ code: '', nameVi: '', description: '', selectedPerms: [] });
    } catch (err: any) {
      showToast(err.message || 'Lỗi khi tạo vai trò mới', 'error');
    }
  };

  const groupedPermissions = permissions.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {} as Record<string, PermissionItem[]>);

  const selectedRole = roles.find(r => r.code === selectedRoleCode);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Ma trận Phân quyền theo Vị trí Việc làm</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cấu hình phân quyền truy cập chức năng hệ thống theo vai trò nhiệm vụ của cán bộ quản lý, giáo viên và nhân viên.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={() => setShowCreateRoleModal(true)}
            className="px-3.5 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs"
          >
            <Plus className="w-4 h-4 text-blue-600" />
            <span>Tạo vai trò mới (ADM-10)</span>
          </button>

          <button
            onClick={handleSavePermissions}
            disabled={saving}
            className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs disabled:opacity-50"
          >
            <Save className="w-4 h-4" />
            <span>{saving ? 'Đang lưu...' : 'Lưu phân quyền vai trò'}</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Role Selector Sidebar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="flex items-center justify-between px-2 mb-2">
            <span className="text-xs font-semibold text-slate-500 uppercase">Các vai trò ({roles.length})</span>
            <button
              onClick={() => setShowCreateRoleModal(true)}
              className="text-blue-600 hover:text-blue-800 text-[11px] font-bold flex items-center gap-0.5"
            >
              <Plus className="w-3.5 h-3.5" /> Thêm
            </button>
          </div>

          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {roles.map((r) => {
              const isSelected = r.code === selectedRoleCode;
              return (
                <button
                  key={r.code}
                  onClick={() => handleSelectRole(r.code)}
                  className={`w-full text-left p-3 rounded-xl transition-all flex items-center justify-between text-xs ${
                    isSelected
                      ? 'bg-blue-50 text-blue-800 font-bold border border-blue-200 shadow-xs'
                      : 'text-slate-700 hover:bg-slate-50 font-medium'
                  }`}
                >
                  <div className="min-w-0 pr-2">
                    <div className="font-semibold text-slate-900 truncate">{r.nameVi}</div>
                    <div className="text-[10px] text-slate-400 font-mono truncate">{r.code}</div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono block">
                      {r.permissionCodes.length} quyền
                    </span>
                    <span className="text-[9px] text-slate-400 mt-0.5 block">
                      {r.userCount} tài khoản
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Permissions Matrix */}
        <div className="lg:col-span-3 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <span>Quyền hạn vai trò: <strong className="text-blue-600">{selectedRole?.nameVi}</strong></span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                {selectedRole?.description}
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={() => setActivePermissions(new Set(permissions.map(p => p.code)))}
                className="text-[11px] px-2.5 py-1 text-blue-600 hover:bg-blue-50 rounded-lg font-medium"
              >
                Cấp tất cả
              </button>
              <button
                onClick={() => setActivePermissions(new Set())}
                className="text-[11px] px-2.5 py-1 text-slate-500 hover:bg-slate-100 rounded-lg font-medium"
              >
                Bỏ chọn hết
              </button>
            </div>
          </div>

          {/* Grouped by Module */}
          <div className="space-y-6">
            {Object.entries(groupedPermissions).map(([moduleName, modulePerms]) => (
              <div key={moduleName} className="space-y-3">
                <div className="text-xs font-bold text-slate-700 uppercase tracking-wider bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-200/60 flex items-center justify-between">
                  <span>Nhóm nghiệp vụ: {moduleName}</span>
                  <span className="text-[10px] font-normal text-slate-500 font-mono">
                    {modulePerms.filter(p => activePermissions.has(p.code)).length} / {modulePerms.length} quyền được cấp
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {modulePerms.map((p) => {
                    const isChecked = activePermissions.has(p.code);
                    return (
                      <div
                        key={p.code}
                        onClick={() => handleTogglePermission(p.code)}
                        className={`p-3 rounded-xl border text-xs cursor-pointer transition-all flex items-start gap-3 ${
                          isChecked
                            ? 'bg-blue-50/60 border-blue-200 text-blue-900 shadow-xs'
                            : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                        }`}
                      >
                        <div className="shrink-0 mt-0.5">
                          {isChecked ? (
                            <CheckSquare className="w-4 h-4 text-blue-600" />
                          ) : (
                            <Square className="w-4 h-4 text-slate-300" />
                          )}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center justify-between gap-1.5">
                            <span className="font-semibold text-slate-800">{p.nameVi}</span>
                            {p.mappedFeatureCode && (
                              <span className="shrink-0 px-1.5 py-0.5 rounded text-[10px] font-bold font-mono bg-indigo-100 text-indigo-700 border border-indigo-200">
                                {p.mappedFeatureCode}
                              </span>
                            )}
                          </div>
                          <div className="text-[10px] text-slate-500 mt-0.5 leading-relaxed">{p.description}</div>
                          <div className="font-mono text-[9px] text-slate-400 mt-1">{p.code}</div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* MODAL: Tạo vai trò mới (ADM-10) */}
      {showCreateRoleModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <ShieldPlus className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-sm">Tạo vai trò nhiệm vụ mới (ADM-10)</h3>
                  <p className="text-xs text-slate-500">Thiết lập vị trí việc làm mới và gán bộ quyền tương ứng</p>
                </div>
              </div>
              <button 
                onClick={() => setShowCreateRoleModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateRoleSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mã vai trò (Code) *</label>
                  <input
                    type="text"
                    required
                    placeholder="vd: exam_proctor"
                    value={newRoleForm.code}
                    onChange={e => setNewRoleForm({ ...newRoleForm, code: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-800 focus:outline-none focus:border-blue-500"
                  />
                  <span className="text-[10px] text-slate-400">Viết thường, gạch dưới</span>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tên vai trò (Việt) *</label>
                  <input
                    type="text"
                    required
                    placeholder="vd: Cán bộ coi thi & Khảo thí"
                    value={newRoleForm.nameVi}
                    onChange={e => setNewRoleForm({ ...newRoleForm, nameVi: e.target.value })}
                    className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả chức trách & nhiệm vụ</label>
                <textarea
                  rows={2}
                  placeholder="Mô tả phạm vi trách nhiệm của vị trí việc làm này..."
                  value={newRoleForm.description}
                  onChange={e => setNewRoleForm({ ...newRoleForm, description: e.target.value })}
                  className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="block text-xs font-bold text-slate-700">
                    Gán quyền khởi tạo ({newRoleForm.selectedPerms.length} quyền đã chọn)
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      if (newRoleForm.selectedPerms.length === permissions.length) {
                        setNewRoleForm({ ...newRoleForm, selectedPerms: [] });
                      } else {
                        setNewRoleForm({ ...newRoleForm, selectedPerms: permissions.map(p => p.code) });
                      }
                    }}
                    className="text-[10px] font-bold text-blue-600 hover:text-blue-800"
                  >
                    {newRoleForm.selectedPerms.length === permissions.length ? 'Bỏ chọn hết' : 'Chọn tất cả'}
                  </button>
                </div>

                <div className="max-h-48 overflow-y-auto bg-slate-50 p-2.5 rounded-xl border border-slate-200 space-y-1">
                  {permissions.map(p => {
                    const isChecked = newRoleForm.selectedPerms.includes(p.code);
                    return (
                      <label 
                        key={p.code}
                        className="flex items-center gap-2 p-1.5 rounded-lg text-xs cursor-pointer hover:bg-slate-200/60"
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={e => {
                            if (e.target.checked) {
                              setNewRoleForm({ ...newRoleForm, selectedPerms: [...newRoleForm.selectedPerms, p.code] });
                            } else {
                              setNewRoleForm({ ...newRoleForm, selectedPerms: newRoleForm.selectedPerms.filter(c => c !== p.code) });
                            }
                          }}
                          className="w-3.5 h-3.5 text-blue-600 rounded border-slate-300"
                        />
                        <span className="font-medium text-slate-800">{p.nameVi}</span>
                        <span className="text-[10px] text-slate-400 font-mono ml-auto">[{p.code}]</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowCreateRoleModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Xác nhận tạo vai trò
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
