import React, { useEffect, useState } from 'react';
import { 
  ShieldCheck, 
  Save, 
  CheckSquare,
  Square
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

  useEffect(() => {
    const init = async () => {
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
    init();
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

  const groupedPermissions = permissions.reduce((acc, p) => {
    if (!acc[p.module]) acc[p.module] = [];
    acc[p.module].push(p);
    return acc;
  }, {} as Record<string, PermissionItem[]>);

  const selectedRole = roles.find(r => r.code === selectedRoleCode);

  return (
    <div className="p-8 space-y-6 bg-slate-50 min-h-screen">
      {/* Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Ma trận Phân quyền theo Vị trí Việc làm</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Cấu hình phân quyền truy cập chức năng hệ thống theo vai trò nhiệm vụ của cán bộ quản lý, giáo viên và nhân viên.
          </p>
        </div>

        <button
          onClick={handleSavePermissions}
          disabled={saving}
          className="px-4 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
        >
          <Save className="w-4 h-4" />
          <span>{saving ? 'Đang lưu...' : 'Lưu phân quyền vai trò'}</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6">
        {/* Role Selector Sidebar */}
        <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-xs space-y-2">
          <div className="text-xs font-semibold text-slate-500 uppercase px-2 mb-2">Các vai trò trong trường</div>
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
                <div>
                  <div className="font-semibold text-slate-900">{r.nameVi}</div>
                  <div className="text-[10px] text-slate-400 font-mono">{r.code}</div>
                </div>
                <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 font-mono">
                  {r.permissionCodes.length} quyền
                </span>
              </button>
            );
          })}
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
                        <div>
                          <div className="font-semibold text-slate-800">{p.nameVi}</div>
                          <div className="text-[10px] text-slate-500 mt-0.5">{p.description}</div>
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
    </div>
  );
};
