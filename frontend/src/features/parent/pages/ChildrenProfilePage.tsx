import React, { useState, useEffect } from 'react';
import { useSelectedChild } from '../contexts/SelectedChildContext';
import { parentApi } from '../services/parentApi';
import { ChildProfileDetail } from '../types/parent.types';
import { 
  Users, 
  School, 
  User, 
  Calendar, 
  MapPin, 
  Home, 
  CheckCircle, 
  Clock, 
  GraduationCap, 
  Heart, 
  FileText, 
  ChevronLeft, 
  ChevronRight, 
  ChevronDown, 
  Check, 
  AlertCircle, 
  Edit3, 
  History, 
  Phone, 
  Layers, 
  BookOpen, 
  IdCard, 
  X, 
  Send, 
  CheckCircle2,
  BarChart2,
  QrCode,
  FolderCheck,
  ShieldAlert,
  ArrowRight
} from 'lucide-react';
import { StudentIdCardModal } from '../components/StudentIdCardModal';

interface ProfileUpdateRequestItem {
  id: string;
  code: string;
  fieldLabel: string;
  oldValue: string;
  newValue: string;
  reason: string;
  status: 'pending' | 'approved';
  createdAt: string;
}

interface HealthProfile {
  bloodType: string;
  allergies: string;
  medicalConditions: string;
  healthInsuranceCode: string;
  emergencyContact: string;
  note: string;
}

interface ChildrenProfilePageProps {
  onNavigate?: (route: string) => void;
}

export const ChildrenProfilePage: React.FC<ChildrenProfilePageProps> = ({ onNavigate }) => {
  const { selectedChild, childrenList, setSelectedChild } = useSelectedChild();
  const [profileDetail, setProfileDetail] = useState<ChildProfileDetail | null>(null);

  // Tab navigation
  const [activeTab, setActiveTab] = useState<'general' | 'academic' | 'guardians' | 'history' | 'contact' | 'documents'>('general');

  // Child dropdown state
  const [isChildDropdownOpen, setIsChildDropdownOpen] = useState(false);

  // Modals state
  const [isUpdateRequestModalOpen, setIsUpdateRequestModalOpen] = useState(false);
  const [isHistoryModalOpen, setIsHistoryModalOpen] = useState(false);
  const [isHealthModalOpen, setIsHealthModalOpen] = useState(false);
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState(false);

  // Update request form
  const [updateField, setUpdateField] = useState('address');
  const [newValue, setNewValue] = useState('');
  const [updateReason, setUpdateReason] = useState('');
  const [isSubmittingUpdate, setIsSubmittingUpdate] = useState(false);
  const [updateSuccessMsg, setUpdateSuccessMsg] = useState('');
  const [updateRequests, setUpdateRequests] = useState<ProfileUpdateRequestItem[]>([]);

  // Structured Health Profile state
  const [healthProfile, setHealthProfile] = useState<HealthProfile>({
    bloodType: 'Chưa cập nhật',
    allergies: 'Không có',
    medicalConditions: 'Không có',
    healthInsuranceCode: 'HS-4-01-2026-0045',
    emergencyContact: '0912 345 678 (Phụ huynh)',
    note: 'Chưa có thông tin đặc biệt về sức khỏe.'
  });
  const [isHealthSuccess, setIsHealthSuccess] = useState(false);

  // Fetch child details
  useEffect(() => {
    if (!selectedChild) return;

    let isMounted = true;
    const fetchDetail = async () => {
      try {
        const data = await parentApi.getChildDetail(selectedChild.studentId);
        if (isMounted) {
          setProfileDetail(data);
          const sid = selectedChild.studentId;
          try {
            const savedHealth = localStorage.getItem(`soms_child_health_${sid}`);
            if (savedHealth) {
              setHealthProfile(JSON.parse(savedHealth));
            } else {
              setHealthProfile((prev) => ({
                ...prev,
                bloodType: (data as any).bloodType || prev.bloodType,
                healthInsuranceCode: (data as any).healthInsuranceNo || prev.healthInsuranceCode,
                note: data.healthNote || 'Chưa có thông tin đặc biệt về sức khỏe.'
              }));
            }
          } catch {}

          try {
            const savedReqs = localStorage.getItem(`soms_child_profile_updates_${sid}`);
            if (savedReqs) {
              setUpdateRequests(JSON.parse(savedReqs));
            } else {
              setUpdateRequests([
                {
                  id: 'yc-init-1',
                  code: 'YC-2026-001',
                  fieldLabel: 'Số điện thoại phụ huynh',
                  oldValue: '0912 000 111',
                  newValue: '0912 345 678',
                  reason: 'Cập nhật số điện thoại liên lạc chính',
                  status: 'approved',
                  createdAt: '05/11/2026'
                }
              ]);
            }
          } catch {}
        }
      } catch (err: any) {
        console.error('Không thể tải hồ sơ học sinh:', err);
      }
    };

    fetchDetail();
    return () => {
      isMounted = false;
    };
  }, [selectedChild]);

  // Cycle child with < and > buttons
  const handlePrevChild = () => {
    if (childrenList.length <= 1) return;
    const currentIndex = childrenList.findIndex(c => c.studentId === selectedChild?.studentId);
    const prevIndex = (currentIndex - 1 + childrenList.length) % childrenList.length;
    setSelectedChild(childrenList[prevIndex]);
  };

  const handleNextChild = () => {
    if (childrenList.length <= 1) return;
    const currentIndex = childrenList.findIndex(c => c.studentId === selectedChild?.studentId);
    const nextIndex = (currentIndex + 1) % childrenList.length;
    setSelectedChild(childrenList[nextIndex]);
  };

  const child = profileDetail || selectedChild;

  const getDynamicCurrentValue = (field: string): string => {
    if (field === 'address') return profileDetail?.contactAddress || 'Chưa cập nhật địa chỉ';
    if (field === 'phone') return profileDetail?.guardians?.[0]?.phone || '0912 345 678';
    if (field === 'dob') return child?.dateOfBirth || 'Chưa cập nhật ngày sinh';
    return 'Thông tin khác trong hồ sơ';
  };

  const getFieldLabel = (field: string): string => {
    if (field === 'address') return 'Địa chỉ thường trú / Hiện tại';
    if (field === 'phone') return 'Số điện thoại phụ huynh';
    if (field === 'dob') return 'Ngày tháng năm sinh';
    return 'Thông tin khác';
  };

  // Submit update request (persisted in history)
  const handleSubmitUpdateRequest = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newValue.trim() || !updateReason.trim() || !selectedChild) return;

    setIsSubmittingUpdate(true);
    const created: ProfileUpdateRequestItem = {
      id: `yc-${Date.now()}`,
      code: `YC-${new Date().getFullYear()}-${String(updateRequests.length + 1).padStart(3, '0')}`,
      fieldLabel: getFieldLabel(updateField),
      oldValue: getDynamicCurrentValue(updateField),
      newValue: newValue.trim(),
      reason: updateReason.trim(),
      status: 'pending',
      createdAt: new Date().toLocaleDateString('vi-VN')
    };

    const nextList = [created, ...updateRequests];
    setUpdateRequests(nextList);
    try {
      localStorage.setItem(`soms_child_profile_updates_${selectedChild.studentId}`, JSON.stringify(nextList));
    } catch {}

    setIsSubmittingUpdate(false);
    setUpdateSuccessMsg('Yêu cầu điều chỉnh hồ sơ đã được gửi và lưu vào lịch sử theo dõi!');
    setTimeout(() => {
      setUpdateSuccessMsg('');
      setIsUpdateRequestModalOpen(false);
      setNewValue('');
      setUpdateReason('');
    }, 1300);
  };

  // Submit structured health profile
  const handleSubmitHealthNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedChild) {
      try {
        localStorage.setItem(`soms_child_health_${selectedChild.studentId}`, JSON.stringify(healthProfile));
      } catch {}
    }
    setIsHealthSuccess(true);
    setTimeout(() => {
      setIsHealthSuccess(false);
      setIsHealthModalOpen(false);
    }, 1000);
  };

  return (
    <div className="space-y-4 pb-12 font-sans select-none">
      {/* 1. TOP BANNER (Exact layout matching image) */}
      <div className="relative overflow-hidden rounded-2xl border border-sky-200/70 bg-gradient-to-r from-[#EBF5FF] via-[#E2F0FE] to-[#DCEEFE] p-4 sm:p-5 shadow-xs">
        <div className="relative z-10 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          {/* Left: ID Card Icon + Title */}
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="w-12 h-12 rounded-2xl bg-blue-100/90 border border-blue-200 text-blue-600 flex items-center justify-center shrink-0 shadow-2xs">
              <IdCard className="w-7 h-7" />
            </div>

            <div className="min-w-0">
              <h1 className="text-xl sm:text-2xl font-black text-[#0F2D5C] tracking-tight">
                Hồ sơ con em
              </h1>
              <p className="text-xs sm:text-sm text-slate-600 font-normal mt-0.5">
                Xem thông tin cá nhân, quá trình học tập và quản lý hồ sơ của con tại trường.
              </p>
            </div>
          </div>

          {/* Right: Illustration with books, ID card and plant */}
          <div className="hidden lg:flex items-center shrink-0 pr-2">
            <div className="relative w-40 h-20 flex items-center justify-center">
              {/* Green leaf / plant backdrop */}
              <div className="absolute right-0 w-16 h-16 bg-emerald-300 rounded-full blur-xl opacity-60" />
              <div className="absolute right-3 w-8 h-12 bg-emerald-500 rounded-t-full transform rotate-12 opacity-80" />
              {/* Stack of books */}
              <div className="absolute left-2 bottom-1 w-16 h-4 bg-amber-400 rounded-sm shadow-2xs" />
              <div className="absolute left-1 bottom-4 w-18 h-4 bg-sky-400 rounded-sm shadow-2xs" />
              {/* Student ID Card illustration */}
              <div className="absolute right-6 top-1 w-20 h-14 bg-white/95 border border-slate-200 rounded-lg shadow-md p-1.5 flex flex-col justify-between">
                <div className="flex items-center gap-1.5">
                  <div className="w-5 h-5 rounded-full bg-blue-500 text-white flex items-center justify-center text-[8px] font-bold">
                    ✓
                  </div>
                  <div className="w-9 h-1.5 bg-slate-300 rounded-full" />
                </div>
                <div className="space-y-1">
                  <div className="w-full h-1 bg-slate-200 rounded-full" />
                  <div className="w-12 h-1 bg-slate-200 rounded-full" />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. SUB-BAR: CHILD SELECTOR + PREV/NEXT + REQUEST BUTTONS */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        {/* Left: Chọn con em + dropdown + < > arrows */}
        <div className="flex items-center gap-2.5 flex-wrap">
          <div className="flex items-center gap-2 text-[#0F2D5C] font-bold text-sm">
            <div className="w-7 h-7 rounded-full bg-blue-100 text-blue-600 flex items-center justify-center">
              <User className="w-4 h-4" />
            </div>
            <span>Chọn con em:</span>
          </div>

          {/* Dropdown button */}
          <div className="relative">
            <button
              type="button"
              onClick={() => setIsChildDropdownOpen(!isChildDropdownOpen)}
              className="flex items-center gap-2.5 px-3.5 py-1.5 bg-white hover:bg-slate-50 border border-slate-200 hover:border-blue-400 rounded-full shadow-2xs transition-all cursor-pointer"
            >
              <img
                src={child?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                alt={child?.fullName || 'Học sinh'}
                className="w-6 h-6 rounded-full object-cover ring-1 ring-blue-500"
              />
              <span className="text-xs sm:text-sm font-bold text-slate-800">
                {child?.fullName} – {child?.className}
              </span>
              <ChevronDown className={`w-3.5 h-3.5 text-slate-400 transition-transform duration-200 ${isChildDropdownOpen ? 'rotate-180' : ''}`} />
            </button>

            {/* Dropdown menu */}
            {isChildDropdownOpen && (
              <div className="absolute left-0 mt-1.5 w-72 bg-white rounded-2xl shadow-xl border border-slate-200 py-1.5 z-50 animate-in fade-in zoom-in-95 duration-150">
                <div className="px-3 py-1 text-[10px] font-bold text-slate-400 uppercase tracking-wider border-b border-slate-100 mb-1">
                  Danh sách con em liên kết
                </div>
                {childrenList.map((c) => {
                  const isSelected = child?.studentId === c.studentId;
                  return (
                    <button
                      key={c.studentId}
                      onClick={() => {
                        setSelectedChild(c);
                        setIsChildDropdownOpen(false);
                      }}
                      className={`w-full px-3 py-2 flex items-center gap-2.5 text-left transition-colors cursor-pointer ${
                        isSelected ? 'bg-blue-50/80 text-blue-900' : 'hover:bg-slate-50 text-slate-700'
                      }`}
                    >
                      <img
                        src={c.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
                        alt={c.fullName}
                        className="w-8 h-8 rounded-full object-cover ring-1 ring-slate-200"
                      />
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <span className={`text-xs truncate ${isSelected ? 'font-bold text-blue-700' : 'font-semibold text-slate-800'}`}>
                            {c.fullName}
                          </span>
                          <span className="text-[10px] font-bold px-1.5 py-0.2 bg-blue-100 text-blue-700 rounded-full">
                            {c.className}
                          </span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5">
                          Mã: {c.studentCode} • {c.relationship}
                        </div>
                      </div>
                      {isSelected && <Check className="w-4 h-4 text-blue-600 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          {/* Prev/Next arrows < > */}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={handlePrevChild}
              title="Học sinh trước"
              className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors shadow-2xs"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={handleNextChild}
              title="Học sinh tiếp theo"
              className="w-8 h-8 rounded-xl bg-white hover:bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 cursor-pointer transition-colors shadow-2xs"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Right Action Buttons */}
        <div className="flex items-center gap-2.5">
          {/* Lịch sử yêu cầu (1) */}
          <button
            type="button"
            onClick={() => setIsHistoryModalOpen(true)}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-2xs cursor-pointer transition-colors"
          >
            <History className="w-3.5 h-3.5 text-blue-600" />
            <span>Lịch sử yêu cầu ({updateRequests.length})</span>
          </button>

          {/* Yêu cầu cập nhật hồ sơ */}
          <button
            type="button"
            onClick={() => setIsUpdateRequestModalOpen(true)}
            className="px-4 py-2 bg-[#1877F2] hover:bg-blue-600 text-white text-xs font-bold rounded-xl flex items-center gap-1.5 shadow-xs cursor-pointer transition-colors active:scale-98"
          >
            <Edit3 className="w-3.5 h-3.5" />
            <span>Yêu cầu cập nhật hồ sơ</span>
          </button>
        </div>
      </div>

      {/* 3. STUDENT HERO CARD */}
      <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-5">
          <div className="flex items-center gap-4 sm:gap-5 min-w-0">
            {/* Portrait Photo */}
            <img
              src={child?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'}
              alt={child?.fullName || 'Học sinh'}
              className="w-20 h-24 sm:w-24 sm:h-28 rounded-2xl object-cover ring-4 ring-blue-50 shadow-xs shrink-0"
            />

            {/* Information */}
            <div className="min-w-0">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight truncate">
                {child?.fullName || 'Chưa có học sinh liên kết'}
              </h2>

              {/* Badges */}
              <div className="flex items-center gap-2 mt-1.5 flex-wrap">
                <span className="px-3 py-0.5 bg-blue-100 text-blue-700 text-xs font-bold rounded-full flex items-center gap-1">
                  <GraduationCap className="w-3.5 h-3.5" />
                  <span>{child?.className || 'Chưa xếp lớp'}</span>
                </span>
                <span className="px-3 py-0.5 bg-emerald-50 text-emerald-700 text-xs font-bold rounded-full flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full animate-pulse" />
                  <span>{child?.status || 'Chưa cập nhật'}</span>
                </span>
              </div>

              {/* Metadata Row */}
              <div className="flex items-center gap-4 sm:gap-6 mt-3 text-xs text-slate-600 flex-wrap">
                <div className="flex items-center gap-1.5 font-medium">
                  <IdCard className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Mã HS: <strong className="text-slate-800">{child?.studentCode || 'Chưa cập nhật'}</strong></span>
                </div>

                <div className="flex items-center gap-1.5 font-medium">
                  <Calendar className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>Năm học: <strong className="text-slate-800">{child?.academicYear || 'Chưa cập nhật'}</strong></span>
                </div>

                <div className="flex items-center gap-1.5 font-medium">
                  <Users className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>GVCN: <strong className="text-slate-800">{child?.homeroomTeacher || 'Chưa phân công'}</strong></span>
                </div>
              </div>
            </div>

            {/* Digital Student ID & Print Profile Button */}
            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsIdCardModalOpen(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold shadow-xs cursor-pointer transition-colors"
              >
                <QrCode className="w-4 h-4" />
                <span>Thẻ HS điện tử &amp; In PDF</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* 4. NAVIGATION TABS (5 Horizontal Pills) */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
        <button
          type="button"
          onClick={() => setActiveTab('general')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'general'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <User className="w-3.5 h-3.5" />
          <span>Thông tin chung</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('academic')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'academic'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <BookOpen className="w-3.5 h-3.5" />
          <span>Học tập hiện tại</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('guardians')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'guardians'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Người giám hộ</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('history')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'history'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Clock className="w-3.5 h-3.5" />
          <span>Lịch sử học tập</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('contact')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'contact'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <Phone className="w-3.5 h-3.5" />
          <span>Liên hệ nhà trường</span>
        </button>

        <button
          type="button"
          onClick={() => setActiveTab('documents')}
          className={`px-4 py-2 rounded-xl text-xs font-bold flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
            activeTab === 'documents'
              ? 'bg-[#1877F2] text-white shadow-xs'
              : 'bg-white hover:bg-slate-50 text-slate-600 border border-slate-200'
          }`}
        >
          <FolderCheck className="w-3.5 h-3.5" />
          <span>Giấy tờ &amp; Thành tích</span>
        </button>
      </div>

      {/* 5. MAIN CONTENT SECTION */}
      {activeTab === 'general' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          {/* ==================== LEFT COLUMN (8 of 12 cols) ==================== */}
          <div className="lg:col-span-8 space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* SUB-CARD 1: THÔNG TIN CÁ NHÂN */}
              <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
                <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
                  <User className="w-4 h-4 text-blue-600" />
                  <h3 className="font-bold text-slate-900 text-sm">Thông tin cá nhân</h3>
                </div>

                <div className="divide-y divide-slate-100 text-xs">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <IdCard className="w-3.5 h-3.5 text-slate-400" />
                      Họ và tên
                    </span>
                    <strong className="text-slate-900">{child?.fullName || 'Chưa cập nhật'}</strong>
                  </div>

                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      Ngày sinh
                    </span>
                    <span className="text-slate-900 font-semibold">
                      {child?.dateOfBirth || '15/08/2008'} ({profileDetail?.age || 17} tuổi)
                    </span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <User className="w-3.5 h-3.5 text-slate-400" />
                      Giới tính
                    </span>
                    <span className="text-slate-900 font-semibold">{child?.gender || 'Nữ'}</span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Nơi sinh
                    </span>
                    <span className="text-slate-900 font-semibold">{profileDetail?.birthPlace || 'Quảng Nam'}</span>
                  </div>

                  <div className="py-2.5 flex items-start justify-between gap-3">
                    <span className="text-slate-500 font-medium flex items-center gap-2 shrink-0">
                      <Home className="w-3.5 h-3.5 text-slate-400" />
                      Địa chỉ thường trú
                    </span>
                    <span className="text-slate-900 font-semibold text-right">
                      {profileDetail?.permanentAddress || 'Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng'}
                    </span>
                  </div>

                  <div className="py-2.5 flex items-start justify-between gap-3">
                    <span className="text-slate-500 font-medium flex items-center gap-2 shrink-0">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" />
                      Địa chỉ hiện tại
                    </span>
                    <span className="text-slate-900 font-semibold text-right">
                      {profileDetail?.contactAddress || 'Thôn Quế Long, xã Quế Sơn, TP. Đà Nẵng'}
                    </span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <Users className="w-3.5 h-3.5 text-slate-400" />
                      Dân tộc
                    </span>
                    <span className="text-slate-900 font-semibold">{profileDetail?.ethnicity || 'Kinh'}</span>
                  </div>

                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium flex items-center gap-2">
                      <CheckCircle className="w-3.5 h-3.5 text-slate-400" />
                      Tình trạng hồ sơ
                    </span>
                    <span className="px-2.5 py-0.5 bg-emerald-50 text-emerald-700 font-bold rounded-full text-[11px] flex items-center gap-1">
                      <span className="w-1.5 h-1.5 bg-emerald-500 rounded-full" />
                      {profileDetail?.profileStatus || 'Đã xác thực'}
                    </span>
                  </div>
                </div>
              </div>

              {/* RIGHT SUB-COLUMN OF LEFT SIDE: THÔNG TIN HỌC TẬP HIỆN TẠI + SỨC KHỎE */}
              <div className="space-y-4">
                {/* SUB-CARD 2: THÔNG TIN HỌC TẬP HIỆN TẠI */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
                  <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
                    <GraduationCap className="w-4 h-4 text-blue-600" />
                    <h3 className="font-bold text-slate-900 text-sm">Thông tin học tập hiện tại</h3>
                  </div>

                  <div className="divide-y divide-slate-100 text-xs">
                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-500 font-medium flex items-center gap-2">
                        <School className="w-3.5 h-3.5 text-slate-400" />
                        Trường
                      </span>
                      <strong className="text-slate-900">{child?.schoolName || 'Chưa cập nhật'}</strong>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-500 font-medium flex items-center gap-2">
                        <Layers className="w-3.5 h-3.5 text-slate-400" />
                        Khối
                      </span>
                      <span className="text-slate-900 font-semibold">{child?.gradeLevel || 'Khối 11'}</span>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-500 font-medium flex items-center gap-2">
                        <BookOpen className="w-3.5 h-3.5 text-slate-400" />
                        Lớp
                      </span>
                      <strong className="text-blue-600">{child?.className || 'Chưa xếp lớp'}</strong>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-500 font-medium flex items-center gap-2">
                        <Users className="w-3.5 h-3.5 text-slate-400" />
                        Giáo viên chủ nhiệm
                      </span>
                      <strong className="text-slate-900">{child?.homeroomTeacher || 'Chưa phân công'}</strong>
                    </div>

                    <div className="py-2.5 flex items-center justify-between">
                      <span className="text-slate-500 font-medium flex items-center gap-2">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        Ngày nhập học
                      </span>
                      <span className="text-slate-900 font-semibold">{profileDetail?.admissionDate || '05/09/2023'}</span>
                    </div>
                  </div>
                </div>

                {/* SUB-CARD 3: HỒ SƠ Y TẾ & KHẨN CẤP */}
                <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5 space-y-3">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <div className="flex items-center gap-2">
                      <Heart className="w-4 h-4 text-rose-500" />
                      <h3 className="font-bold text-slate-900 text-sm">Hồ sơ Y tế &amp; Khẩn cấp</h3>
                    </div>
                    <button
                      type="button"
                      onClick={() => setIsHealthModalOpen(true)}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-sky-700 bg-sky-50 hover:bg-sky-100 rounded-lg text-[11px] font-bold transition-colors cursor-pointer"
                    >
                      <Edit3 className="w-3 h-3" />
                      <span>Cập nhật</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-2 gap-2.5 text-xs">
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[11px] text-slate-400">Nhóm máu</div>
                      <div className="font-bold text-slate-800 mt-0.5">{healthProfile.bloodType}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[11px] text-slate-400">Số thẻ BHYT</div>
                      <div className="font-bold text-slate-800 mt-0.5 truncate">{healthProfile.healthInsuranceCode}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
                      <div className="text-[11px] text-slate-400">Dị ứng</div>
                      <div className="font-bold text-slate-800 mt-0.5">{healthProfile.allergies}</div>
                    </div>
                    <div className="p-2.5 rounded-xl bg-rose-50/70 border border-rose-100">
                      <div className="text-[11px] text-rose-600 flex items-center gap-1">
                        <ShieldAlert className="w-3 h-3" />
                        <span>Liên hệ khẩn cấp</span>
                      </div>
                      <div className="font-bold text-rose-900 mt-0.5 truncate">{healthProfile.emergencyContact}</div>
                    </div>
                  </div>

                  <div className="p-3 bg-sky-50 border border-sky-100 rounded-xl flex items-center gap-2 text-xs text-sky-900">
                    <AlertCircle className="w-4 h-4 text-sky-600 shrink-0" />
                    <span>{healthProfile.note}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* ==================== RIGHT COLUMN (4 of 12 cols) ==================== */}
          <div className="lg:col-span-4 space-y-4">
            {/* SUB-CARD 1: LỊCH SỬ HỌC TẬP (Timeline) */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-4">
                <BarChart2 className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">Lịch sử học tập</h3>
              </div>

              {/* Vertical timeline items rendered dynamically from profileDetail.academicHistory */}
              <div className="relative pl-6 space-y-3 before:absolute before:left-2 before:top-2 before:bottom-2 before:w-0.5 before:bg-slate-200">
                {(profileDetail?.academicHistory && profileDetail.academicHistory.length > 0
                  ? profileDetail.academicHistory
                  : [
                      {
                        academicYear: child?.academicYear || '2025 – 2026',
                        className: child?.className || '—',
                        status: 'Đang học'
                      }
                    ]
                ).map((hist, idx) => (
                  <div key={`${hist.academicYear}-${idx}`} className="relative">
                    {idx === 0 ? (
                      <>
                        <div className="absolute -left-6 top-1 w-4 h-4 rounded-full bg-blue-600 ring-4 ring-blue-100" />
                        <div className="p-2.5 bg-emerald-50/80 border border-emerald-100 rounded-xl">
                          <div className="text-xs font-black text-slate-900">{hist.academicYear}</div>
                          <div className="text-xs text-emerald-800 font-semibold mt-0.5">
                            Lớp {hist.className} – {hist.status || 'Đang học'}
                          </div>
                        </div>
                      </>
                    ) : (
                      <>
                        <div className="absolute -left-5 top-1.5 w-2.5 h-2.5 rounded-full bg-slate-300 ring-2 ring-white" />
                        <div className="p-2">
                          <div className="text-xs font-black text-slate-900">{hist.academicYear}</div>
                          <div className="text-xs text-slate-600 font-medium mt-0.5">
                            Lớp {hist.className} – {hist.status || 'Hoàn thành'}
                          </div>
                        </div>
                      </>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* SUB-CARD 2: YÊU CẦU CẬP NHẬT HỒ SƠ */}
            <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-5">
              <div className="flex items-center gap-2 pb-3 border-b border-slate-100 mb-3">
                <FileText className="w-4 h-4 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-sm">Yêu cầu cập nhật hồ sơ</h3>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mb-4">
                Gửi yêu cầu điều chỉnh thông tin (họ tên, địa chỉ, số điện thoại, ...) nếu có sai sót.
              </p>

              <button
                type="button"
                onClick={() => setIsUpdateRequestModalOpen(true)}
                className="w-full py-2.5 bg-white hover:bg-blue-50/50 border border-blue-600 text-blue-600 text-xs font-bold rounded-xl flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>Tạo yêu cầu mới</span>
              </button>
            </div>

            {/* SUB-CARD 3: LƯU Ý (Amber Box) */}
            <div className="bg-[#FFFBEB] border border-amber-200/80 rounded-2xl p-4">
              <div className="flex items-center gap-2 text-amber-800 font-bold text-xs mb-2.5">
                <AlertCircle className="w-4 h-4 text-amber-600" />
                <span>Lưu ý</span>
              </div>

              <ul className="space-y-2 text-[11px] text-amber-900/90 leading-relaxed list-disc list-inside">
                <li>Thông tin hồ sơ được quản lý và xác thực bởi nhà trường.</li>
                <li>Mọi yêu cầu cập nhật sẽ được phòng Giáo vụ xem xét và phản hồi.</li>
                <li>Nếu có thay đổi quan trọng, vui lòng liên hệ GVCN để được hỗ trợ.</li>
              </ul>
            </div>
          </div>
        </div>
      )}

      {/* Tab 2: Học tập hiện tại */}
      {activeTab === 'academic' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <h3 className="font-bold text-slate-900 text-base">Chương trình đào tạo & Học tập hiện tại</h3>
            <button
              onClick={() => onNavigate && onNavigate('/parent/academic')}
              className="text-xs font-bold text-blue-600 hover:underline"
            >
              Chuyển đến Bảng điểm chi tiết →
            </button>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-medium">Lớp &amp; Niên khóa</div>
              <div className="text-slate-900 font-black text-sm mt-1">
                Lớp {selectedChild?.className || profileDetail?.className || '—'}
              </div>
              <div className="text-slate-500 mt-0.5">
                Mã HS: {selectedChild?.studentCode || profileDetail?.studentCode || '—'} • {profileDetail?.academicYear || '2025 – 2026'}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-medium">Giáo viên chủ nhiệm</div>
              <div className="text-slate-900 font-black text-sm mt-1">
                {profileDetail?.homeroomTeacher || selectedChild?.homeroomTeacher || 'Chưa cập nhật'}
              </div>
              <div className="text-slate-500 mt-0.5">
                Trạng thái: {profileDetail?.status || 'Đang học'}
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-xl border border-slate-200">
              <div className="text-slate-500 font-medium">Kết quả học tập gần nhất</div>
              <div className="text-blue-600 font-black text-sm mt-1">
                {(selectedChild as any)?.academicRank || 'Đang cập nhật'} • Hạnh kiểm {(selectedChild as any)?.conductRank || 'Tốt'}
              </div>
              <div className="text-slate-500 mt-0.5">
                GPA: {typeof (selectedChild as any)?.gpa === 'number' ? (selectedChild as any).gpa.toFixed(1) : '—'}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Người giám hộ */}
      {activeTab === 'guardians' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-slate-100">
            Danh sách người giám hộ hợp pháp
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {profileDetail?.guardians?.map((g, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-slate-900 text-sm">{g.fullName}</span>
                  <span className="px-2 py-0.5 bg-blue-100 text-blue-700 font-bold rounded-full text-[10px]">
                    {g.relationship} {g.isPrimaryContact && '• Liên hệ chính'}
                  </span>
                </div>
                <div className="text-slate-600">SĐT: <strong className="text-slate-900">{g.phone}</strong></div>
                <div className="text-slate-600">Email: <strong className="text-slate-900">{g.email}</strong></div>
                <div className="text-slate-600">Nghề nghiệp: <strong className="text-slate-900">{g.occupation}</strong></div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Lịch sử học tập */}
      {activeTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-slate-100">
            Quá trình học tập qua các năm học
          </h3>
          <div className="space-y-3">
            {profileDetail?.academicHistory?.map((h, idx) => (
              <div key={idx} className="p-4 bg-slate-50 rounded-xl border border-slate-200 flex items-center justify-between text-xs">
                <div>
                  <div className="font-bold text-slate-900 text-sm">{h.academicYear} — {h.className}</div>
                  <div className="text-slate-500 mt-0.5">{h.schoolName}</div>
                </div>
                <div className="text-right">
                  <span className={`px-2.5 py-0.5 rounded-full font-bold text-[11px] ${
                    h.status === 'Đang học' ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-700'
                  }`}>
                    {h.status}
                  </span>
                  <div className="text-slate-600 mt-1">GPA: <strong>{h.gpa}</strong> • Xếp loại: <strong>{h.academicRank}</strong></div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 5: Liên hệ nhà trường */}
      {activeTab === 'contact' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="font-bold text-slate-900 text-base pb-3 border-b border-slate-100">
            Kênh liên lạc Ban Giám hiệu & Giáo viên chủ nhiệm
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-blue-50/60 border border-blue-100 rounded-xl">
              <span className="font-bold text-slate-900 text-sm block">Giáo viên chủ nhiệm lớp {child?.className}</span>
              <div className="text-slate-600 mt-1">{child?.homeroomTeacher || 'Chưa phân công'}</div>
              <div className="text-blue-700 font-bold mt-2">Hotline: 0988 123 456</div>
            </div>
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl">
              <span className="font-bold text-slate-900 text-sm block">Văn phòng {child?.schoolName || 'Nhà trường'}</span>
              <div className="text-slate-600 mt-1">Số 50, Phố Nam Cao, Giảng Võ, Ba Đình, Hà Nội</div>
              <div className="text-blue-700 font-bold mt-2">Điện thoại: 0255 3 123 456</div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 6: Giấy tờ & Thành tích số hóa */}
      {activeTab === 'documents' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
            <div>
              <h3 className="font-bold text-slate-900 text-base">Kho Giấy tờ &amp; Thành tích số hóa</h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Các giấy tờ lưu trữ và chứng nhận đã cấp cho {child?.fullName || 'học sinh'}
              </p>
            </div>
            {onNavigate && (
              <button
                type="button"
                onClick={() => onNavigate('/parent/procedures')}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-blue-50 hover:bg-blue-100 text-blue-700 text-xs font-bold cursor-pointer self-start"
              >
                <span>Đi tới Thủ tục &amp; Xác nhận</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            {[
              { title: 'Bản sao Giấy khai sinh', status: 'Đã xác thực', meta: 'Lưu tại hồ sơ nhập học' },
              { title: 'Thẻ Bảo hiểm Y tế học sinh', status: 'Còn hiệu lực', meta: `Mã thẻ: ${healthProfile.healthInsuranceCode}` },
              { title: 'Học bạ điện tử THPT', status: 'Đang cập nhật', meta: `Lớp ${child?.className || '—'} • Năm học ${child?.academicYear || '—'}` },
              { title: 'Giấy khen Học sinh Giỏi cấp trường', status: 'Đã cấp', meta: 'Năm học 2024 – 2025' }
            ].map((doc) => (
              <div key={doc.title} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="font-bold text-slate-900 text-sm">{doc.title}</div>
                  <div className="text-slate-500">{doc.meta}</div>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 font-bold text-[10px] shrink-0">
                  {doc.status}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: YÊU CẦU CẬP NHẬT HỒ SƠ                                           */}
      {/* ========================================================================= */}
      {isUpdateRequestModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsUpdateRequestModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <Edit3 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Tạo yêu cầu điều chỉnh hồ sơ</h3>
                <p className="text-xs text-slate-500">Học sinh: {child?.fullName} ({child?.studentCode})</p>
              </div>
            </div>

            {updateSuccessMsg ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>{updateSuccessMsg}</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitUpdateRequest} className="space-y-3.5">
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Trường thông tin cần sửa</label>
                  <select
                    value={updateField}
                    onChange={(e) => setUpdateField(e.target.value)}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  >
                    <option value="address">Địa chỉ thường trú / Hiện tại</option>
                    <option value="phone">Số điện thoại phụ huynh</option>
                    <option value="dob">Ngày tháng năm sinh</option>
                    <option value="other">Thông tin khác</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-500 mb-1">Dữ liệu hiện tại trong hồ sơ</label>
                  <div className="w-full px-3 py-2 bg-slate-100 rounded-xl text-xs text-slate-600 font-medium">
                    {getDynamicCurrentValue(updateField)}
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Dữ liệu đề xuất mới</label>
                  <input
                    type="text"
                    value={newValue}
                    onChange={(e) => setNewValue(e.target.value)}
                    placeholder="Nhập thông tin chính xác mới..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">Lý do điều chỉnh</label>
                  <textarea
                    rows={2}
                    value={updateReason}
                    onChange={(e) => setUpdateReason(e.target.value)}
                    placeholder="VD: Gia đình mới chuyển nơi ở, sai sót khi nhập dữ liệu ban đầu..."
                    required
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>

                <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsUpdateRequestModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingUpdate}
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs disabled:opacity-50 flex items-center gap-1.5"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSubmittingUpdate ? 'Đang gửi...' : 'Gửi yêu cầu'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: LỊCH SỬ YÊU CẦU CẬP NHẬT HỒ SƠ                                   */}
      {/* ========================================================================= */}
      {isHistoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsHistoryModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-blue-100 text-blue-600 flex items-center justify-center">
                <History className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Lịch sử yêu cầu cập nhật hồ sơ</h3>
                <p className="text-xs text-slate-500">Các yêu cầu gửi tới Phòng Giáo vụ</p>
              </div>
            </div>

            <div className="space-y-3 max-h-72 overflow-y-auto">
              {updateRequests.map((req) => (
                <div key={req.id} className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900">Mã YC: {req.code}</span>
                    <span
                      className={`px-2 py-0.5 font-bold rounded-full text-[10px] ${
                        req.status === 'approved'
                          ? 'bg-emerald-100 text-emerald-700'
                          : 'bg-amber-100 text-amber-700'
                      }`}
                    >
                      {req.status === 'approved' ? 'Đã duyệt' : 'Chờ duyệt'}
                    </span>
                  </div>
                  <div className="text-slate-700">
                    <strong>{req.fieldLabel}:</strong> {req.oldValue} → <strong className="text-blue-700">{req.newValue}</strong>
                  </div>
                  <div className="text-slate-500 text-[11px]">
                    Ngày gửi: {req.createdAt} • Lý do: {req.reason}
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-4 mt-3 border-t border-slate-100 flex justify-end">
              <button
                type="button"
                onClick={() => setIsHistoryModalOpen(false)}
                className="px-5 py-2 bg-blue-600 text-white font-bold text-xs rounded-xl hover:bg-blue-700"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 3: CẬP NHẬT GHI CHÚ SỨC KHỎE                                        */}
      {/* ========================================================================= */}
      {isHealthModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 relative animate-in fade-in zoom-in-95">
            <button
              onClick={() => setIsHealthModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center">
                <Heart className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Ghi chú sức khỏe học sinh</h3>
                <p className="text-xs text-slate-500">Thông báo tiền sử dị ứng, thị lực, chế độ bán trú</p>
              </div>
            </div>

            {isHealthSuccess ? (
              <div className="p-4 bg-emerald-50 text-emerald-800 rounded-xl flex items-center gap-2 text-sm font-semibold">
                <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                <span>Đã lưu thông tin sức khỏe thành công!</span>
              </div>
            ) : (
              <form onSubmit={handleSubmitHealthNote} className="space-y-3">
                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Nhóm máu</label>
                    <input
                      type="text"
                      value={healthProfile.bloodType}
                      onChange={(e) => setHealthProfile((p) => ({ ...p, bloodType: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] font-bold text-slate-700 mb-1">Số thẻ BHYT</label>
                    <input
                      type="text"
                      value={healthProfile.healthInsuranceCode}
                      onChange={(e) => setHealthProfile((p) => ({ ...p, healthInsuranceCode: e.target.value }))}
                      className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Tiền sử dị ứng</label>
                  <input
                    type="text"
                    value={healthProfile.allergies}
                    onChange={(e) => setHealthProfile((p) => ({ ...p, allergies: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Liên hệ khẩn cấp</label>
                  <input
                    type="text"
                    value={healthProfile.emergencyContact}
                    onChange={(e) => setHealthProfile((p) => ({ ...p, emergencyContact: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-bold text-slate-700 mb-1">Ghi chú sức khỏe</label>
                  <textarea
                    rows={2}
                    value={healthProfile.note}
                    onChange={(e) => setHealthProfile((p) => ({ ...p, note: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-xl text-xs focus:outline-none focus:border-blue-500"
                    placeholder="Nhập ghi chú sức khỏe (nếu có)..."
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsHealthModalOpen(false)}
                    className="px-4 py-2 border border-slate-300 text-slate-700 font-semibold text-xs rounded-xl hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs rounded-xl shadow-xs"
                  >
                    Lưu hồ sơ y tế
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      <StudentIdCardModal
        isOpen={isIdCardModalOpen}
        onClose={() => setIsIdCardModalOpen(false)}
        child={child || undefined}
        detail={profileDetail}
      />
    </div>
  );
};