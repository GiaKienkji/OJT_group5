import React, { useEffect, useState } from 'react';
import { 
  Calendar, 
  CheckCircle2, 
  Plus, 
  Save, 
  School as SchoolIcon,
  X
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { SchoolConfig, AcademicYearItem } from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';

export const SchoolConfigPage: React.FC = () => {
  const { showToast } = useToast();
  const [school, setSchool] = useState<SchoolConfig>(schoolDataStore.getSchoolConfig());
  const [academicYears, setAcademicYears] = useState<AcademicYearItem[]>(schoolDataStore.getAcademicYears());
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [savingSchool, setSavingSchool] = useState(false);

  // New Year Form
  const [yearCode, setYearCode] = useState('2026-2027');
  const [yearName, setYearName] = useState('Năm học 2026 - 2027');
  const [startDate, setStartDate] = useState('2026-09-05');
  const [endDate, setEndDate] = useState('2027-05-31');

  useEffect(() => {
    const update = () => {
      setSchool(schoolDataStore.getSchoolConfig());
      setAcademicYears(schoolDataStore.getAcademicYears());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  const handleUpdateSchool = (e: React.FormEvent) => {
    e.preventDefault();
    setSavingSchool(true);
    try {
      schoolDataStore.updateSchoolConfig(school);
      showToast('Đã lưu cấu hình thông tin nhà trường thành công!', 'success');
    } catch {
      showToast('Lỗi khi lưu cấu hình', 'error');
    } finally {
      setSavingSchool(false);
    }
  };

  const handleCreateYear = (e: React.FormEvent) => {
    e.preventDefault();
    if (!yearCode.trim() || !yearName.trim()) return;

    schoolDataStore.createAcademicYear(yearCode.trim(), yearName.trim(), startDate, endDate);
    showToast(`Đã thêm mới ${yearName}!`, 'success');
    setShowAddYearModal(false);
  };

  const handleActivateYear = (yearId: string) => {
    schoolDataStore.activateAcademicYear(yearId);
    showToast('Đã kích hoạt năm học làm việc hiện hành!', 'success');
  };

  return (
    <div className="p-8 space-y-8 bg-slate-50 min-h-screen">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Cấu hình Đơn vị Trường & Niên khóa Làm việc</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Quản lý thông tin pháp lý đơn vị trường học, thiết lập năm học và học kỳ chuẩn cho toàn bộ phân hệ đào tạo và quản lý.
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* School Information Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <SchoolIcon className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-bold text-base text-slate-900">Thông tin Pháp lý Nhà trường</h3>
              <p className="text-xs text-slate-500">Thông tin hiển thị trên các biểu mẫu báo cáo và phiếu trình</p>
            </div>
          </div>

          <form onSubmit={handleUpdateSchool} className="space-y-4 text-xs">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mã định danh trường *</label>
                <input
                  type="text"
                  required
                  value={school.code}
                  onChange={(e) => setSchool({ ...school, code: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Số điện thoại văn phòng *</label>
                <input
                  type="text"
                  required
                  value={school.phone}
                  onChange={(e) => setSchool({ ...school, phone: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Tên trường đầy đủ *</label>
              <input
                type="text"
                required
                value={school.name}
                onChange={(e) => setSchool({ ...school, name: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>

            <div>
              <label className="block font-semibold text-slate-700 mb-1">Địa chỉ trụ sở *</label>
              <input
                type="text"
                required
                value={school.address}
                onChange={(e) => setSchool({ ...school, address: e.target.value })}
                className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ tên Hiệu trưởng *</label>
                <input
                  type="text"
                  required
                  value={school.principalName}
                  onChange={(e) => setSchool({ ...school, principalName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Họ tên Phó Hiệu trưởng</label>
                <input
                  type="text"
                  value={school.vicePrincipalName}
                  onChange={(e) => setSchool({ ...school, vicePrincipalName: e.target.value })}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <button
                type="submit"
                disabled={savingSchool}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{savingSchool ? 'Đang lưu...' : 'Lưu thông tin trường'}</span>
              </button>
            </div>
          </form>
        </div>

        {/* Academic Years & Semesters Card */}
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
          <div className="flex items-center justify-between border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <Calendar className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-base text-slate-900">Quản lý Niên khóa & Học kỳ</h3>
                <p className="text-xs text-slate-500">Thiết lập năm học hiện hành cho thời khóa biểu</p>
              </div>
            </div>

            <button
              onClick={() => setShowAddYearModal(true)}
              className="px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-xl text-xs font-semibold flex items-center gap-1 transition-all border border-indigo-200"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Thêm năm học</span>
            </button>
          </div>

          <div className="space-y-4">
            {academicYears.map((year) => (
              <div
                key={year.id}
                className={`p-4 rounded-xl border transition-all ${
                  year.isActive
                    ? 'bg-blue-50/50 border-blue-200 shadow-xs'
                    : 'bg-slate-50 border-slate-200'
                }`}
              >
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-slate-900">{year.name}</span>
                    {year.isActive && (
                      <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> Đang áp dụng
                      </span>
                    )}
                  </div>

                  {!year.isActive && (
                    <button
                      onClick={() => handleActivateYear(year.id)}
                      className="text-xs font-semibold text-blue-600 hover:text-blue-700 underline"
                    >
                      Kích hoạt năm này
                    </button>
                  )}
                </div>

                <div className="text-xs text-slate-500 font-mono mb-3">
                  Thời gian: {new Date(year.startDate).toLocaleDateString('vi-VN')} → {new Date(year.endDate).toLocaleDateString('vi-VN')}
                </div>

                {/* Semesters */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                  {year.semesters.map((sem) => (
                    <div key={sem.id} className="p-2.5 bg-white rounded-lg border border-slate-200 text-xs">
                      <div className="flex items-center justify-between font-semibold text-slate-800 mb-0.5">
                        <span>{sem.name}</span>
                        {sem.isCurrent && (
                          <span className="text-[9px] px-1.5 py-0.2 rounded bg-indigo-100 text-indigo-700 font-bold">
                            Đang học
                          </span>
                        )}
                      </div>
                      <div className="text-[10px] text-slate-400 font-mono">
                        {new Date(sem.startDate).toLocaleDateString('vi-VN')} → {new Date(sem.endDate).toLocaleDateString('vi-VN')}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Modal Add Academic Year */}
      {showAddYearModal && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-base font-bold text-slate-900">Thiết Lập Năm Học Mới</h3>
              <button onClick={() => setShowAddYearModal(false)} className="text-slate-400 hover:text-slate-600">
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateYear} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Mã niên khóa *</label>
                <input
                  type="text"
                  required
                  value={yearCode}
                  onChange={(e) => setYearCode(e.target.value)}
                  placeholder="2026-2027"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-mono"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Tên năm học hiển thị *</label>
                <input
                  type="text"
                  required
                  value={yearName}
                  onChange={(e) => setYearName(e.target.value)}
                  placeholder="Năm học 2026 - 2027"
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày bắt đầu *</label>
                  <input
                    type="date"
                    required
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Ngày kết thúc *</label>
                  <input
                    type="date"
                    required
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex justify-end gap-2 pt-3 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setShowAddYearModal(false)}
                  className="px-4 py-2 border border-slate-200 text-slate-600 rounded-xl text-xs font-medium hover:bg-slate-50"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold shadow-xs"
                >
                  Lưu năm học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
