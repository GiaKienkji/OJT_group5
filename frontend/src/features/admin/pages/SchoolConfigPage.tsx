import React, { useEffect, useState } from 'react';
import { 
  Calendar, 
  CheckCircle2, 
  Plus, 
  Save, 
  School as SchoolIcon,
  X,
  ListFilter,
  Mail,
  HardDrive,
  Download,
  RotateCcw,
  Database,
  FileCode2,
  Sliders,
  Check
} from 'lucide-react';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';
import { 
  SchoolConfig, 
  AcademicYearItem, 
  GeneralCategoryItem, 
  NotificationTemplate, 
  CommunicationSettings, 
  BackupRecord 
} from '../types/admin.types';
import { useToast } from '../../../context/ToastContext';
import { ConfirmationModal } from '../../../components/ConfirmationModal';

type ActiveTab = 'info_years' | 'categories' | 'comm_templates' | 'backup_restore';

export const SchoolConfigPage: React.FC = () => {
  const { showToast } = useToast();
  const [activeTab, setActiveTab] = useState<ActiveTab>('info_years');

  // Tab 1 state
  const [school, setSchool] = useState<SchoolConfig>(schoolDataStore.getSchoolConfig());
  const [academicYears, setAcademicYears] = useState<AcademicYearItem[]>(schoolDataStore.getAcademicYears());
  const [showAddYearModal, setShowAddYearModal] = useState(false);
  const [savingSchool, setSavingSchool] = useState(false);
  const [yearCode, setYearCode] = useState('2026-2027');
  const [yearName, setYearName] = useState('Năm học 2026 - 2027');
  const [startDate, setStartDate] = useState('2026-09-05');
  const [endDate, setEndDate] = useState('2027-05-31');

  // Tab 2 state: Categories
  const [categories, setCategories] = useState<GeneralCategoryItem[]>(schoolDataStore.getCategories());
  const [categoryTypeFilter, setCategoryTypeFilter] = useState<'all' | 'grade_level' | 'semester' | 'request_type'>('all');
  const [showAddCatModal, setShowAddCatModal] = useState(false);
  const [newCat, setNewCat] = useState<{
    type: 'grade_level' | 'semester' | 'request_type';
    code: string;
    name: string;
    description: string;
  }>({
    type: 'grade_level',
    code: '',
    name: '',
    description: ''
  });

  // Tab 3 state: Comm Settings & Templates
  const [commSettings, setCommSettings] = useState<CommunicationSettings>(schoolDataStore.getCommunicationSettings());
  const [templates, setTemplates] = useState<NotificationTemplate[]>(schoolDataStore.getNotificationTemplates());
  const [selectedTemplate, setSelectedTemplate] = useState<NotificationTemplate | null>(templates[0] || null);
  const [editingTemplateContent, setEditingTemplateContent] = useState('');
  const [editingTemplateSubject, setEditingTemplateSubject] = useState('');

  // Tab 4 state: Backups
  const [backups, setBackups] = useState<BackupRecord[]>(schoolDataStore.getBackups());
  const [isBackingUp, setIsBackingUp] = useState(false);
  const [selectedRestoreBackup, setSelectedRestoreBackup] = useState<BackupRecord | null>(null);

  useEffect(() => {
    const update = () => {
      setSchool(schoolDataStore.getSchoolConfig());
      setAcademicYears(schoolDataStore.getAcademicYears());
      setCategories(schoolDataStore.getCategories());
      setCommSettings(schoolDataStore.getCommunicationSettings());
      const freshTemplates = schoolDataStore.getNotificationTemplates();
      setTemplates(freshTemplates);
      setBackups(schoolDataStore.getBackups());
    };
    update();
    return schoolDataStore.subscribe(update);
  }, []);

  useEffect(() => {
    if (selectedTemplate) {
      setEditingTemplateContent(selectedTemplate.content);
      setEditingTemplateSubject(selectedTemplate.subject || '');
    }
  }, [selectedTemplate]);

  // Tab 1 Handlers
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

  // Tab 2 Handlers
  const handleToggleCategory = (id: string) => {
    schoolDataStore.toggleCategory(id);
    showToast('Đã thay đổi trạng thái danh mục!', 'info');
  };

  const handleAddCategorySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCat.code.trim() || !newCat.name.trim()) {
      showToast('Vui lòng nhập đầy đủ mã và tên danh mục', 'error');
      return;
    }
    schoolDataStore.addCategory({
      type: newCat.type,
      code: newCat.code.trim().toUpperCase(),
      name: newCat.name.trim(),
      description: newCat.description.trim(),
      isActive: true,
      order: categories.length + 1
    });
    showToast(`Đã thêm danh mục: ${newCat.name}!`, 'success');
    setShowAddCatModal(false);
    setNewCat({ type: 'grade_level', code: '', name: '', description: '' });
  };

  // Tab 3 Handlers
  const handleSaveCommSettings = (e: React.FormEvent) => {
    e.preventDefault();
    schoolDataStore.updateCommunicationSettings(commSettings);
    showToast('Đã lưu thiết lập cấu hình SMTP & SMS Gateway!', 'success');
  };

  const handleSaveTemplate = () => {
    if (!selectedTemplate) return;
    schoolDataStore.updateNotificationTemplate(selectedTemplate.id, {
      content: editingTemplateContent,
      subject: editingTemplateSubject
    });
    showToast(`Đã cập nhật mẫu thông báo "${selectedTemplate.title}" thành công!`, 'success');
  };

  // Tab 4 Handlers
  const handleCreateBackup = (type: 'full' | 'incremental' = 'full') => {
    setIsBackingUp(true);
    setTimeout(() => {
      const b = schoolDataStore.createBackup(type);
      setIsBackingUp(false);
      showToast(`Đã hoàn thành sao lưu CSDL: ${b.fileName} (${b.sizeFormatted})`, 'success');
    }, 800);
  };

  const handleConfirmRestore = () => {
    if (!selectedRestoreBackup) return;
    schoolDataStore.restoreBackup(selectedRestoreBackup.id);
    showToast(`Đã khôi phục dữ liệu từ bản sao lưu ${selectedRestoreBackup.fileName} thành công!`, 'success');
    setSelectedRestoreBackup(null);
  };

  const filteredCategories = categoryTypeFilter === 'all'
    ? categories
    : categories.filter(c => c.type === categoryTypeFilter);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-xl font-bold text-slate-900 tracking-tight">Cấu hình Đơn vị Trường & Tham số Hệ thống</h2>
        <p className="text-xs text-slate-500 mt-0.5">
          Quản lý toàn diện thông tin trường học, niên khóa, danh mục dùng chung, cổng liên lạc và sao lưu an toàn dữ liệu.
        </p>
      </div>

      {/* Modern Tabs Navigation */}
      <div className="flex items-center gap-2 border-b border-slate-200 pb-px overflow-x-auto">
        <button
          onClick={() => setActiveTab('info_years')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 rounded-t-lg whitespace-nowrap ${
            activeTab === 'info_years'
              ? 'border-blue-600 text-blue-600 bg-white shadow-2xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <SchoolIcon className="w-4 h-4" />
          <span>1. Thông tin trường & Niên khóa</span>
        </button>

        <button
          onClick={() => setActiveTab('categories')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 rounded-t-lg whitespace-nowrap ${
            activeTab === 'categories'
              ? 'border-blue-600 text-blue-600 bg-white shadow-2xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <ListFilter className="w-4 h-4" />
          <span>2. Danh mục chung (ADM-15)</span>
        </button>

        <button
          onClick={() => setActiveTab('comm_templates')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 rounded-t-lg whitespace-nowrap ${
            activeTab === 'comm_templates'
              ? 'border-blue-600 text-blue-600 bg-white shadow-2xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <Mail className="w-4 h-4" />
          <span>3. Mẫu thông báo & Email/SMS (ADM-16, 17)</span>
        </button>

        <button
          onClick={() => setActiveTab('backup_restore')}
          className={`flex items-center gap-2 px-4 py-2.5 text-xs font-bold transition-all border-b-2 rounded-t-lg whitespace-nowrap ${
            activeTab === 'backup_restore'
              ? 'border-blue-600 text-blue-600 bg-white shadow-2xs'
              : 'border-transparent text-slate-500 hover:text-slate-800 hover:bg-slate-50'
          }`}
        >
          <HardDrive className="w-4 h-4" />
          <span>4. Sao lưu & Phục hồi CSDL (ADM-25)</span>
        </button>
      </div>

      {/* TAB 1: THÔNG TIN TRƯỜNG & NIÊN KHÓA */}
      {activeTab === 'info_years' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 animate-in fade-in">
          {/* School Information Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <SchoolIcon className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Thông tin Đơn vị Trường học</h3>
                <p className="text-xs text-slate-500">Thông tin pháp lý hiển thị trên học bạ, văn bằng và chứng chỉ</p>
              </div>
            </div>

            <form onSubmit={handleUpdateSchool} className="space-y-4">
              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mã đơn vị</label>
                  <input
                    type="text"
                    disabled
                    value={school.code}
                    className="w-full px-3.5 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl font-mono text-slate-600 cursor-not-allowed"
                  />
                </div>
                <div className="col-span-2">
                  <label className="block text-xs font-bold text-slate-700 mb-1">Cấp trường học</label>
                  <input
                    type="text"
                    disabled
                    value="Trung học Phổ thông (THPT)"
                    className="w-full px-3.5 py-2 text-xs bg-slate-100 border border-slate-200 rounded-xl text-slate-600 cursor-not-allowed"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên trường đầy đủ *</label>
                <input
                  type="text"
                  required
                  value={school.name}
                  onChange={e => setSchool({ ...school, name: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500 font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Địa chỉ trụ sở chính</label>
                <input
                  type="text"
                  value={school.address || ''}
                  onChange={e => setSchool({ ...school, address: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Số điện thoại</label>
                  <input
                    type="text"
                    value={school.phone || ''}
                    onChange={e => setSchool({ ...school, phone: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Email liên hệ</label>
                  <input
                    type="email"
                    value={school.email || ''}
                    onChange={e => setSchool({ ...school, email: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Hiệu trưởng</label>
                  <input
                    type="text"
                    value={school.principalName || ''}
                    onChange={e => setSchool({ ...school, principalName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Phó Hiệu trưởng</label>
                  <input
                    type="text"
                    value={school.vicePrincipalName || ''}
                    onChange={e => setSchool({ ...school, vicePrincipalName: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={savingSchool}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-sm"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingSchool ? 'Đang lưu...' : 'Lưu thông tin nhà trường'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Academic Years Card */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-purple-50 text-purple-600 flex items-center justify-center">
                  <Calendar className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Quản lý Niên khóa & Học kỳ</h3>
                  <p className="text-xs text-slate-500">Khởi tạo năm học mới và kích hoạt học kỳ làm việc hiện tại</p>
                </div>
              </div>

              <button
                onClick={() => setShowAddYearModal(true)}
                className="px-3 py-2 bg-purple-600 hover:bg-purple-500 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm năm học</span>
              </button>
            </div>

            <div className="space-y-4">
              {academicYears.map((ay) => (
                <div
                  key={ay.id}
                  className={`p-4 rounded-xl border transition-all ${
                    ay.isActive
                      ? 'bg-purple-50/50 border-purple-200 ring-1 ring-purple-200'
                      : 'bg-slate-50/50 border-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-2.5">
                      <h4 className="font-bold text-slate-900 text-sm">{ay.name}</h4>
                      {ay.isActive ? (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-600 text-white flex items-center gap-1">
                          <CheckCircle2 className="w-3 h-3" />
                          <span>Đang làm việc</span>
                        </span>
                      ) : (
                        <button
                          onClick={() => handleActivateYear(ay.id)}
                          className="text-[11px] text-purple-600 hover:text-purple-800 font-semibold hover:underline"
                        >
                          Kích hoạt làm việc
                        </button>
                      )}
                    </div>
                    <span className="text-xs font-mono text-slate-500">{ay.code}</span>
                  </div>

                  <div className="text-[11px] text-slate-500 mb-3">
                    Thời gian: {new Date(ay.startDate).toLocaleDateString('vi-VN')} - {new Date(ay.endDate).toLocaleDateString('vi-VN')}
                  </div>

                  <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60">
                    {ay.semesters.map((sem) => (
                      <div
                        key={sem.id}
                        className={`p-2.5 rounded-lg border text-xs flex items-center justify-between ${
                          sem.isCurrent
                            ? 'bg-white border-purple-300 text-purple-900 font-semibold shadow-2xs'
                            : 'bg-white/60 border-slate-200 text-slate-600'
                        }`}
                      >
                        <div>
                          <div>{sem.name}</div>
                          <div className="text-[10px] text-slate-400 font-normal">
                            {new Date(sem.startDate).toLocaleDateString('vi-VN')} - {new Date(sem.endDate).toLocaleDateString('vi-VN')}
                          </div>
                        </div>
                        {sem.isCurrent && (
                          <span className="w-2 h-2 rounded-full bg-purple-600" title="Học kỳ hiện tại" />
                        )}
                      </div>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: DANH MỤC CHUNG (ADM-15) */}
      {activeTab === 'categories' && (
        <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-6 animate-in fade-in">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
                <ListFilter className="w-5 h-5 text-blue-600" />
                <span>Quản lý Danh mục Nghiệp vụ Dùng chung (ADM-15)</span>
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Quy định các danh mục phân loại chuẩn: Khối lớp học, Học kỳ và Danh mục Các loại Tờ trình / Đơn từ
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => setShowAddCatModal(true)}
                className="px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-semibold flex items-center gap-1.5 transition-all shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Thêm danh mục mới</span>
              </button>
            </div>
          </div>

          {/* Sub-filter tabs */}
          <div className="flex items-center gap-2">
            {[
              { id: 'all', label: 'Tất cả danh mục' },
              { id: 'grade_level', label: 'Khối lớp học (K10, K11, K12)' },
              { id: 'semester', label: 'Học kỳ' },
              { id: 'request_type', label: 'Loại tờ trình / Đơn từ' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setCategoryTypeFilter(tab.id as any)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors ${
                  categoryTypeFilter === tab.id
                    ? 'bg-blue-50 text-blue-700 border border-blue-200'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {/* Categories Table */}
          <div className="border border-slate-200 rounded-xl overflow-hidden">
            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-600 border-b border-slate-200 uppercase">
                <tr>
                  <th className="py-2.5 px-4">Nhóm danh mục</th>
                  <th className="py-2.5 px-4">Mã phân loại</th>
                  <th className="py-2.5 px-4">Tên hiển thị</th>
                  <th className="py-2.5 px-4">Mô tả quy chuẩn</th>
                  <th className="py-2.5 px-4 text-center">Trạng thái</th>
                  <th className="py-2.5 px-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCategories.map(cat => (
                  <tr key={cat.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3 px-4">
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-slate-100 text-slate-700">
                        {cat.type === 'grade_level' ? 'Khối lớp' : cat.type === 'semester' ? 'Học kỳ' : 'Loại tờ trình'}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-mono font-bold text-blue-600">{cat.code}</td>
                    <td className="py-3 px-4 font-semibold text-slate-800">{cat.name}</td>
                    <td className="py-3 px-4 text-slate-500 text-[11px]">{cat.description}</td>
                    <td className="py-3 px-4 text-center">
                      <span className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        cat.isActive 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {cat.isActive ? 'Đang áp dụng' : 'Tạm tắt'}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-center">
                      <button
                        onClick={() => handleToggleCategory(cat.id)}
                        className={`text-[11px] font-semibold px-2 py-1 rounded-md transition-colors ${
                          cat.isActive 
                            ? 'text-rose-600 hover:bg-rose-50' 
                            : 'text-emerald-600 hover:bg-emerald-50'
                        }`}
                      >
                        {cat.isActive ? 'Vô hiệu hóa' : 'Kích hoạt'}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: MẪU THÔNG BÁO & EMAIL/SMS (ADM-16, 17) */}
      {activeTab === 'comm_templates' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-in fade-in">
          {/* Left Column: SMTP & SMS Gateway Settings */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center gap-2.5 border-b border-slate-100 pb-3">
              <Sliders className="w-5 h-5 text-blue-600" />
              <div>
                <h4 className="font-bold text-slate-900 text-sm">Cấu hình Cổng Email & SMS</h4>
                <p className="text-[11px] text-slate-500">Thiết lập SMTP Server & SMS Brandname</p>
              </div>
            </div>

            <form onSubmit={handleSaveCommSettings} className="space-y-4">
              <div className="space-y-3">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">1. Cấu hình Email SMTP</span>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">SMTP Host</label>
                  <input
                    type="text"
                    value={commSettings.smtpHost}
                    onChange={e => setCommSettings({ ...commSettings, smtpHost: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Port</label>
                    <input
                      type="number"
                      value={commSettings.smtpPort}
                      onChange={e => setCommSettings({ ...commSettings, smtpPort: parseInt(e.target.value) || 587 })}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Mã hóa SSL/TLS</label>
                    <select
                      value={commSettings.smtpSecure ? 'true' : 'false'}
                      onChange={e => setCommSettings({ ...commSettings, smtpSecure: e.target.value === 'true' })}
                      className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                    >
                      <option value="true">Bật (STARTTLS)</option>
                      <option value="false">Tắt</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Email gửi thông báo</label>
                  <input
                    type="email"
                    value={commSettings.senderEmail}
                    onChange={e => setCommSettings({ ...commSettings, senderEmail: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700"
                  />
                </div>
              </div>

              <div className="space-y-3 pt-3 border-t border-slate-100">
                <span className="text-[11px] font-bold text-slate-500 uppercase tracking-wider block">2. Cấu hình SMS Brandname</span>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tên Brandname SMS</label>
                  <input
                    type="text"
                    value={commSettings.smsBrandname}
                    onChange={e => setCommSettings({ ...commSettings, smsBrandname: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">API Secret Key</label>
                  <input
                    type="password"
                    value={commSettings.smsApiKey}
                    onChange={e => setCommSettings({ ...commSettings, smsApiKey: e.target.value })}
                    className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono text-slate-700"
                  />
                </div>
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-colors flex items-center justify-center gap-1.5"
              >
                <Save className="w-3.5 h-3.5" />
                <span>Lưu thông số Cổng kết nối</span>
              </button>
            </form>
          </div>

          {/* Right 2 Columns: Template Editor */}
          <div className="lg:col-span-2 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <FileCode2 className="w-5 h-5 text-purple-600" />
                <div>
                  <h4 className="font-bold text-slate-900 text-sm">Chỉnh sửa Mẫu Template Thông báo (ADM-16)</h4>
                  <p className="text-[11px] text-slate-500">Soạn thảo nội dung và nhúng các tham số động</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleSaveTemplate}
                className="px-4 py-1.5 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Lưu mẫu thông báo</span>
              </button>
            </div>

            {/* Template Selector */}
            <div className="flex gap-2 overflow-x-auto pb-1">
              {templates.map(tpl => (
                <button
                  key={tpl.id}
                  onClick={() => setSelectedTemplate(tpl)}
                  className={`px-3 py-2 rounded-xl text-left border text-xs shrink-0 transition-all ${
                    selectedTemplate?.id === tpl.id
                      ? 'bg-purple-50 text-purple-900 border-purple-300 font-bold shadow-2xs'
                      : 'bg-slate-50 border-slate-200 text-slate-600 hover:bg-slate-100'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-0.5">
                    <span className="uppercase text-[9px] px-1.5 py-0.2 rounded font-mono bg-white border border-slate-200">
                      {tpl.channel}
                    </span>
                    <span>{tpl.title}</span>
                  </div>
                  <div className="text-[10px] text-slate-400 font-mono">[{tpl.code}]</div>
                </button>
              ))}
            </div>

            {selectedTemplate && (
              <div className="space-y-4 pt-2">
                {selectedTemplate.channel === 'email' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">Tiêu đề Thư (Subject) *</label>
                    <input
                      type="text"
                      value={editingTemplateSubject}
                      onChange={e => setEditingTemplateSubject(e.target.value)}
                      className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500 font-medium"
                    />
                  </div>
                )}

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-700">Nội dung mẫu thông báo</label>
                    <span className="text-[11px] text-slate-400">Các biến có thể nhúng: {selectedTemplate.variables.join(', ')}</span>
                  </div>
                  <textarea
                    rows={7}
                    value={editingTemplateContent}
                    onChange={e => setEditingTemplateContent(e.target.value)}
                    className="w-full p-3.5 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500 font-mono text-slate-800 leading-relaxed"
                  />
                </div>

                {/* Variable tags pills */}
                <div>
                  <span className="text-[11px] font-bold text-slate-600 block mb-1.5">Bấm để chèn biến nhanh vào văn bản:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {selectedTemplate.variables.map(v => (
                      <button
                        key={v}
                        type="button"
                        onClick={() => setEditingTemplateContent(prev => prev + ' ' + v)}
                        className="px-2.5 py-1 rounded-md text-[11px] font-mono bg-purple-50 hover:bg-purple-100 text-purple-700 border border-purple-200 transition-colors"
                      >
                        + {v}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 4: SAO LƯU & PHỤC HỒI CSDL (ADM-25) */}
      {activeTab === 'backup_restore' && (
        <div className="space-y-6 animate-in fade-in">
          {/* Top Banner: Action */}
          <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <Database className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-base font-bold text-slate-900">Sao lưu & Phục hồi CSDL Toàn trường (ADM-25)</h3>
                <p className="text-xs text-slate-500 mt-1 max-w-xl leading-relaxed">
                  Bảo vệ dữ liệu thời gian thực của hệ thống SOMS. Bản sao lưu bao gồm toàn bộ hồ sơ học sinh, sổ điểm điện tử, ma trận phân quyền và nhật ký kiểm toán.
                </p>
              </div>
            </div>

            <div className="flex items-center gap-3 w-full md:w-auto">
              <button
                type="button"
                onClick={() => handleCreateBackup('incremental')}
                disabled={isBackingUp}
                className="flex-1 md:flex-none px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl transition-all shadow-2xs"
              >
                + Sao lưu tăng dần
              </button>

              <button
                type="button"
                onClick={() => handleCreateBackup('full')}
                disabled={isBackingUp}
                className="flex-1 md:flex-none px-5 py-2.5 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center justify-center gap-2"
              >
                {isBackingUp ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <HardDrive className="w-4 h-4" />
                )}
                <span>{isBackingUp ? 'Đang tạo bản sao lưu...' : 'Tạo bản sao lưu ngay (Full)'}</span>
              </button>
            </div>
          </div>

          {/* Backup History Table */}
          <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
            <div className="p-4 bg-slate-50/70 border-b border-slate-200 flex items-center justify-between">
              <div className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                Lịch sử các bản sao lưu ({backups.length} bản lưu an toàn)
              </div>
              <div className="text-[11px] text-slate-500 font-mono">
                Lưu trữ mã hóa SHA-256 an toàn
              </div>
            </div>

            <table className="w-full text-left border-collapse text-xs">
              <thead className="bg-slate-50 text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Tên tệp sao lưu</th>
                  <th className="py-3 px-4">Kiểu sao lưu</th>
                  <th className="py-3 px-4">Dung lượng</th>
                  <th className="py-3 px-4">Mã Checksum</th>
                  <th className="py-3 px-4">Thời gian tạo</th>
                  <th className="py-3 px-4">Trạng thái</th>
                  <th className="py-3 px-4 text-center">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {backups.map(bk => (
                  <tr key={bk.id} className="hover:bg-slate-50/60 transition-colors">
                    <td className="py-3.5 px-4 font-mono font-semibold text-slate-800 flex items-center gap-2">
                      <FileCode2 className="w-4 h-4 text-blue-500 shrink-0" />
                      <span>{bk.fileName}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className={`px-2 py-0.5 rounded text-[10px] font-semibold border ${
                        bk.type === 'full' 
                          ? 'bg-purple-50 text-purple-700 border-purple-200' 
                          : 'bg-blue-50 text-blue-700 border-blue-200'
                      }`}>
                        {bk.type === 'full' ? 'Bản Đầy đủ (Full)' : 'Bản Tăng dần (Inc)'}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-mono font-bold text-slate-700">{bk.sizeFormatted}</td>
                    <td className="py-3.5 px-4 font-mono text-[10px] text-slate-400">{bk.checksum}</td>
                    <td className="py-3.5 px-4 text-slate-600">
                      {new Date(bk.createdAt).toLocaleString('vi-VN')}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] text-emerald-600 font-semibold">
                        <CheckCircle2 className="w-3.5 h-3.5" /> Thành công
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <a
                          href={`#download_${bk.id}`}
                          onClick={(e) => {
                            e.preventDefault();
                            showToast(`Đang tải xuống tệp ${bk.fileName}...`, 'info');
                          }}
                          className="p-1.5 text-slate-500 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Tải tệp sao lưu về máy"
                        >
                          <Download className="w-4 h-4" />
                        </a>

                        <button
                          onClick={() => setSelectedRestoreBackup(bk)}
                          className="px-2.5 py-1 text-rose-600 hover:bg-rose-50 border border-rose-200 rounded-lg text-[11px] font-bold flex items-center gap-1 transition-colors"
                          title="Khôi phục CSDL từ bản này"
                        >
                          <RotateCcw className="w-3 h-3" />
                          <span>Khôi phục</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Confirmation Modal khi Khôi phục Backup */}
      <ConfirmationModal
        isOpen={!!selectedRestoreBackup}
        title="Xác nhận Khôi phục CSDL (Restore)"
        message={`CẢNH BÁO: Bạn đang chuẩn bị khôi phục toàn bộ dữ liệu hệ thống từ bản sao lưu:\n"${selectedRestoreBackup?.fileName}" (${selectedRestoreBackup?.sizeFormatted}).\n\nMọi dữ liệu được tạo sau thời điểm ${selectedRestoreBackup ? new Date(selectedRestoreBackup.createdAt).toLocaleString('vi-VN') : ''} sẽ bị ghi đè hoàn toàn. Bạn có chắc chắn muốn tiến hành?`}
        confirmText="Xác nhận Khôi phục ngay"
        confirmVariant="danger"
        onConfirm={handleConfirmRestore}
        onCancel={() => setSelectedRestoreBackup(null)}
      />

      {/* Modal Thêm Niên khóa mới */}
      {showAddYearModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Thêm Niên khóa mới</h3>
              <button 
                onClick={() => setShowAddYearModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateYear} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mã niên khóa *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: 2026-2027"
                  value={yearCode}
                  onChange={e => setYearCode(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-purple-500"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Tên năm học *</label>
                <input
                  type="text"
                  required
                  placeholder="Ví dụ: Năm học 2026 - 2027"
                  value={yearName}
                  onChange={e => setYearName(e.target.value)}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ngày bắt đầu</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={e => setStartDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Ngày kết thúc</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={e => setEndDate(e.target.value)}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-purple-500"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddYearModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Tạo năm học
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Thêm Danh mục mới (ADM-15) */}
      {showAddCatModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <h3 className="font-bold text-slate-900 text-sm">Thêm Danh mục Nghiệp vụ mới (ADM-15)</h3>
              <button 
                onClick={() => setShowAddCatModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddCategorySubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Loại danh mục *</label>
                <select
                  value={newCat.type}
                  onChange={e => setNewCat({ ...newCat, type: e.target.value as any })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl text-slate-700 focus:outline-none"
                >
                  <option value="grade_level">Khối lớp học</option>
                  <option value="semester">Học kỳ</option>
                  <option value="request_type">Loại tờ trình / Đơn từ</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Mã danh mục *</label>
                  <input
                    type="text"
                    required
                    placeholder="vd: K10, HK3..."
                    value={newCat.code}
                    onChange={e => setNewCat({ ...newCat, code: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl font-mono focus:outline-none focus:border-blue-500 uppercase"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Tên hiển thị *</label>
                  <input
                    type="text"
                    required
                    placeholder="vd: Khối 10 định hướng"
                    value={newCat.name}
                    onChange={e => setNewCat({ ...newCat, name: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">Mô tả quy cách</label>
                <textarea
                  rows={2}
                  placeholder="Ghi chú chi tiết mục đích danh mục..."
                  value={newCat.description}
                  onChange={e => setNewCat({ ...newCat, description: e.target.value })}
                  className="w-full px-3.5 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-blue-500"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setShowAddCatModal(false)}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-100 rounded-xl"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs"
                >
                  Lưu danh mục
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
