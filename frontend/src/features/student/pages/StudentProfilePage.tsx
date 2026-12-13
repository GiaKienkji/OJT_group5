import React, { useState, useEffect } from 'react';
import { useStudentProfile } from '../hooks/useStudentProfile';
import { studentApi } from '../services/studentApi';
import { studentToast } from '../components/StudentFeedbackHost';
import {
  IdCard,
  Users,
  Calendar,
  Edit3,
  Download,
  User,
  GraduationCap,
  History,
  Award,
  FileText,
  ShieldCheck,
  FileEdit,
  Phone,
  Mail,
  MapPin,
  CheckCircle2,
  X,
  Plus,
  Lock,
  Printer,
  HeartPulse,
  Eye,
  EyeOff,
  KeyRound,
  QrCode,
  Camera
} from 'lucide-react';
import { CreateProfileUpdateRequestPayload, StudentDocument } from '../types/student.types';

export const StudentProfilePage: React.FC = () => {
  const { profile, isLoading, refetch } = useStudentProfile();

  // Active section tab
  const [activeTab, setActiveTab] = useState<string>('personal');

  // Modals state
  const [isUpdateModalOpen, setIsUpdateModalOpen] = useState(false);
  const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);
  const [isIdCardModalOpen, setIsIdCardModalOpen] = useState(false);
  const [isIdCardQrLoaded, setIsIdCardQrLoaded] = useState(false);
  const [previewDocument, setPreviewDocument] = useState<StudentDocument | null>(null);
  const [isDevicesModalOpen, setIsDevicesModalOpen] = useState(false);

  // Privacy & Password-gated Sensitive Fields
  const SENSITIVE_KEYS = ['nationalId', 'ministryId', 'healthInsuranceNo', 'phone', 'emergencyPhone', 'fatherPhone', 'motherPhone'] as const;
  const [revealedFields, setRevealedFields] = useState<Record<string, boolean>>({});
  const [isSensitiveUnlocked, setIsSensitiveUnlocked] = useState(false);
  const [isVerifyModalOpen, setIsVerifyModalOpen] = useState(false);
  const [verifyPasswordInput, setVerifyPasswordInput] = useState('');
  const [verifyPasswordError, setVerifyPasswordError] = useState<string | null>(null);
  const [isVerifyingPassword, setIsVerifyingPassword] = useState(false);
  const [pendingRevealTarget, setPendingRevealTarget] = useState<string | 'ALL' | null>(null);

  // Form states for update request
  const [requestCategory, setRequestCategory] = useState('phone');
  const [requestContent, setRequestContent] = useState('');
  const [requestReason, setRequestReason] = useState('');
  const [isSubmittingRequest, setIsSubmittingRequest] = useState(false);
  const [requestSuccessMsg, setRequestSuccessMsg] = useState<string | null>(null);

  // Form states for password change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPwd, setShowCurrentPwd] = useState(false);
  const [showNewPwd, setShowNewPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);

  // Quick edit contact inline
  const [isEditingContact, setIsEditingContact] = useState(false);
  const [contactPhone, setContactPhone] = useState(profile?.phone || '');
  const [contactAddress, setContactAddress] = useState(profile?.contactAddress || '');
  const [isSavingContact, setIsSavingContact] = useState(false);
  const [contactSaveSuccess, setContactSaveSuccess] = useState(false);

  useEffect(() => {
    if (profile) {
      setContactPhone(profile.phone || '');
      setContactAddress(profile.contactAddress || profile.address || '');
    }
  }, [profile]);

  const handleRequestAvatarChange = () => {
    setRequestCategory('avatar');
    setRequestContent('Đề xuất cập nhật ảnh thẻ / ảnh đại diện học sinh mới đúng quy chuẩn.');
    setRequestReason('');
    setIsUpdateModalOpen(true);
  };

  // Handle submit update request
  const handleCreateUpdateRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestContent.trim()) {
      studentToast('Vui lòng nhập nội dung đề xuất cập nhật.', 'warning');
      return;
    }

    setIsSubmittingRequest(true);
    try {
      const payload: CreateProfileUpdateRequestPayload = {
        requestCategory,
        requestContent,
        reason: requestReason
      };
      await studentApi.submitProfileUpdateRequest(payload);
      setRequestSuccessMsg('Yêu cầu cập nhật hồ sơ đã được gửi thành công đến Phòng Giáo vụ!');
      setRequestContent('');
      setRequestReason('');
      await refetch();
      setTimeout(() => {
        setIsUpdateModalOpen(false);
        setRequestSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      studentToast(err.message || 'Không thể gửi yêu cầu cập nhật.', 'error');
    } finally {
      setIsSubmittingRequest(false);
    }
  };

  // Password strength rules
  const passwordChecks = {
    length: newPassword.length >= 8 && newPassword.length <= 64,
    noSpaces: newPassword.length > 0 && !/\s/.test(newPassword),
    upper: /[A-Z]/.test(newPassword),
    lower: /[a-z]/.test(newPassword),
    digit: /\d/.test(newPassword),
    special: /[^A-Za-z0-9\s]/.test(newPassword),
    different: newPassword.length > 0 && newPassword !== currentPassword
  };
  const passwordScore = [
    passwordChecks.length,
    passwordChecks.upper,
    passwordChecks.lower,
    passwordChecks.digit,
    passwordChecks.special,
    passwordChecks.noSpaces
  ].filter(Boolean).length;

  const isPasswordPolicyValid =
    passwordChecks.length &&
    passwordChecks.noSpaces &&
    passwordChecks.upper &&
    passwordChecks.lower &&
    passwordChecks.digit &&
    passwordChecks.special;

  const closePasswordModal = () => {
    setIsPasswordModalOpen(false);
    setPasswordError(null);
    setPasswordSuccess(null);
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setShowCurrentPwd(false);
    setShowNewPwd(false);
    setShowConfirmPwd(false);
  };

  // Handle password change
  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword) {
      setPasswordError('Vui lòng nhập mật khẩu hiện tại.');
      return;
    }
    if (!passwordChecks.length) {
      setPasswordError('Mật khẩu mới phải có từ 8 đến 64 ký tự.');
      return;
    }
    if (!passwordChecks.noSpaces) {
      setPasswordError('Mật khẩu mới không được chứa khoảng trắng.');
      return;
    }
    if (!passwordChecks.upper || !passwordChecks.lower || !passwordChecks.digit || !passwordChecks.special) {
      setPasswordError('Mật khẩu mới phải gồm chữ hoa, chữ thường, chữ số và ký tự đặc biệt.');
      return;
    }
    if (newPassword === currentPassword) {
      setPasswordError('Mật khẩu mới phải khác mật khẩu hiện tại.');
      return;
    }
    const lowerNew = newPassword.toLowerCase();
    const studentCodeLower = (profile?.studentCode || '').trim().toLowerCase();
    const emailPrefixLower = (profile?.studentEmail || profile?.email || '').split('@')[0].trim().toLowerCase();
    if (studentCodeLower.length >= 4 && lowerNew.includes(studentCodeLower)) {
      setPasswordError('Mật khẩu mới không được chứa mã học sinh.');
      return;
    }
    if (emailPrefixLower.length >= 4 && lowerNew.includes(emailPrefixLower)) {
      setPasswordError('Mật khẩu mới không được chứa tên đăng nhập hoặc email của bạn.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Xác nhận mật khẩu mới không khớp.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await studentApi.changePassword({ currentPassword, newPassword });
      setPasswordSuccess('Đổi mật khẩu thành công! Vui lòng sử dụng mật khẩu mới cho lần đăng nhập tiếp theo.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      setTimeout(() => {
        closePasswordModal();
      }, 1800);
    } catch (err: any) {
      setPasswordError(err.message || 'Không thể đổi mật khẩu.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  // Handle save contact inline
  const handleSaveContact = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedPhone = contactPhone.trim();
    const trimmedAddress = contactAddress.trim();

    if (trimmedPhone) {
      const digitsCount = (trimmedPhone.match(/\d/g) || []).length;
      if (!/^[\d\s+\-()]{9,20}$/.test(trimmedPhone) || digitsCount < 9 || digitsCount > 15) {
        studentToast('Số điện thoại không đúng định dạng (cần từ 9 đến 15 chữ số).', 'warning');
        return;
      }
    }

    if (trimmedAddress.length > 300) {
      studentToast('Địa chỉ liên hệ không được vượt quá 300 ký tự.', 'warning');
      return;
    }

    setIsSavingContact(true);
    try {
      await studentApi.updateContact({
        phone: trimmedPhone,
        contactAddress: trimmedAddress
      });
      setContactSaveSuccess(true);
      setIsEditingContact(false);
      await refetch();
      setTimeout(() => setContactSaveSuccess(false), 3000);
    } catch (err: any) {
      studentToast(err?.message || 'Không thể lưu thông tin liên hệ.', 'error');
    } finally {
      setIsSavingContact(false);
    }
  };

  const maskValue = (val: string, visibleStart = 4) => {
    if (!val) return '******';
    const trimmed = val.trim();
    if (trimmed.length <= visibleStart) return '******';
    return `${trimmed.slice(0, visibleStart)}${'*'.repeat(Math.min(8, trimmed.length - visibleStart))}`;
  };

  const applyRevealTarget = (target: string | 'ALL') => {
    if (target === 'ALL') {
      const allMap: Record<string, boolean> = {};
      SENSITIVE_KEYS.forEach((k) => { allMap[k] = true; });
      setRevealedFields(allMap);
    } else {
      setRevealedFields((prev) => ({ ...prev, [target]: true }));
    }
  };

  const handleToggleSensitiveField = (fieldKey: string) => {
    if (revealedFields[fieldKey]) {
      setRevealedFields((prev) => ({ ...prev, [fieldKey]: false }));
      return;
    }
    if (!isSensitiveUnlocked) {
      setPendingRevealTarget(fieldKey);
      setVerifyPasswordInput('');
      setVerifyPasswordError(null);
      setIsVerifyModalOpen(true);
      return;
    }
    applyRevealTarget(fieldKey);
  };

  const allSensitiveRevealed = SENSITIVE_KEYS.every((k) => Boolean(revealedFields[k]));
  const anySensitiveRevealed = SENSITIVE_KEYS.some((k) => Boolean(revealedFields[k]));

  const handleToggleAllSensitive = () => {
    if (allSensitiveRevealed) {
      setRevealedFields({});
      setIsSensitiveUnlocked(false);
      return;
    }
    if (!isSensitiveUnlocked) {
      setPendingRevealTarget('ALL');
      setVerifyPasswordInput('');
      setVerifyPasswordError(null);
      setIsVerifyModalOpen(true);
      return;
    }
    applyRevealTarget('ALL');
  };

  const handleLockAndHideAll = () => {
    setRevealedFields({});
    setIsSensitiveUnlocked(false);
  };

  const handleVerifyPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifyPasswordInput.trim()) {
      setVerifyPasswordError('Vui lòng nhập mật khẩu tài khoản của bạn.');
      return;
    }
    setIsVerifyingPassword(true);
    setVerifyPasswordError(null);
    try {
      await studentApi.verifyProfilePassword(verifyPasswordInput);
      setIsSensitiveUnlocked(true);
      if (pendingRevealTarget) {
        applyRevealTarget(pendingRevealTarget);
      }
      setIsVerifyModalOpen(false);
      setVerifyPasswordInput('');
      setPendingRevealTarget(null);
    } catch (err: any) {
      setVerifyPasswordError(err?.message || 'Mật khẩu không chính xác. Vui lòng thử lại.');
    } finally {
      setIsVerifyingPassword(false);
    }
  };

  // Consolidated 4-tab navigation configuration
  const tabs = [
    { id: 'personal', label: 'Lý lịch & Gia đình', icon: User },
    { id: 'academic', label: 'Học tập & Khen thưởng', icon: GraduationCap },
    { id: 'documents', label: 'Hồ sơ số & Yêu cầu', icon: FileText, badge: profile?.updateRequests?.length },
    { id: 'security', label: 'Tài khoản & Bảo mật', icon: ShieldCheck }
  ];

  const fullName = profile?.fullName || 'Học sinh';
  const studentCode = profile?.studentCode || 'Chưa cập nhật';
  const className = profile?.className || 'Chưa xếp lớp';
  const academicYear = profile?.academicYear || 'Chưa cập nhật';
  const schoolName = profile?.schoolName || 'Chưa cập nhật';
  const avatarUrl = profile?.avatarUrl || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face';

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="top-loading-bar" />
        <div className="space-y-2">
          <div className="h-7 w-48 rounded-xl skeleton-shimmer" />
          <div className="h-4 w-80 max-w-full rounded-lg skeleton-shimmer" />
        </div>

        {/* Hero Skeleton */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-full skeleton-shimmer shrink-0" />
            <div className="space-y-3">
              <div className="h-7 w-52 rounded-xl skeleton-shimmer" />
              <div className="flex flex-wrap gap-2">
                <div className="h-6 w-28 rounded-full skeleton-shimmer" />
                <div className="h-6 w-24 rounded-full skeleton-shimmer" />
                <div className="h-6 w-32 rounded-full skeleton-shimmer" />
              </div>
            </div>
          </div>
          <div className="flex gap-2.5">
            <div className="h-10 w-36 rounded-xl skeleton-shimmer" />
            <div className="h-10 w-36 rounded-xl skeleton-shimmer" />
          </div>
        </div>

        {/* Tabs Skeleton */}
        <div className="bg-white rounded-2xl p-2 border border-slate-100 flex gap-2">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-10 w-40 rounded-xl skeleton-shimmer" />
          ))}
        </div>

        {/* Content Cards Skeleton */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {[1, 2].map((card) => (
            <div key={card} className="bg-white rounded-2xl p-6 border border-slate-100 space-y-4">
              <div className="h-6 w-52 rounded-lg skeleton-shimmer" />
              <div className="space-y-3 pt-2">
                {[1, 2, 3, 4, 5, 6].map((row) => (
                  <div key={row} className="flex justify-between gap-4 py-1.5 border-b border-slate-50">
                    <div className="h-4 w-32 rounded skeleton-shimmer" />
                    <div className="h-4 w-40 rounded skeleton-shimmer" />
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* 1. Header Page Title & Subtitle */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-2.5">
            <User className="w-6 h-6 text-blue-600" />
            <span>Hồ sơ học sinh</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 font-medium mt-0.5">
            Thông tin cá nhân, quá trình học tập và hồ sơ giáo dục chính thức của học sinh
          </p>
        </div>
      </div>

      {/* 2. Hero Identity Card (bám sát bố cục ảnh) */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden animate-fade-up">
        {/* School campus photo background with gradient blend */}
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden">
          <div
            className="w-full h-full bg-cover bg-right bg-no-repeat transition-transform duration-700 hover:scale-105"
            style={{
              backgroundImage: "url('/assets/clean-school-bg.jpg')",
              backgroundPosition: "right 20% center"
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/80 via-30% to-transparent" />
        </div>

        {/* Content of Hero Card */}
        <div className="relative z-10 p-6 sm:p-8 flex flex-col lg:flex-row items-start lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5 sm:gap-6">
            {/* Avatar Circle with Upload */}
            <div className="relative group shrink-0">
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-20 h-20 sm:w-24 sm:h-24 rounded-full object-cover ring-4 ring-white shadow-md"
              />
              <button
                type="button"
                onClick={handleRequestAvatarChange}
                title="Đề xuất đổi ảnh thẻ học sinh (qua Giáo vụ duyệt)"
                className="absolute bottom-0 right-0 w-8 h-8 rounded-full bg-blue-600 hover:bg-blue-700 text-white border-2 border-white shadow-md flex items-center justify-center transition-transform hover:scale-105 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            {/* Name, Status, Badges */}
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
                  {fullName}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                  <span>{profile?.status || 'Đang học'}</span>
                </span>
              </div>

              {/* 3 Inline Badges matching screenshot */}
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/60">
                  <IdCard className="w-3.5 h-3.5 text-slate-500" />
                  <span>Mã HS: <strong className="font-mono text-slate-900">{studentCode}</strong></span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/60">
                  <Users className="w-3.5 h-3.5 text-slate-500" />
                  <span>Lớp: <strong className="text-blue-700">{className}</strong></span>
                </span>

                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-100/90 text-xs font-semibold text-slate-700 border border-slate-200/60">
                  <Calendar className="w-3.5 h-3.5 text-slate-500" />
                  <span>Niên khóa: <strong className="text-slate-900">{academicYear}</strong></span>
                </span>
              </div>
            </div>
          </div>

          {/* Action Buttons on Hero Banner */}
          <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto pt-3 lg:pt-0 border-t lg:border-t-0 border-slate-100">
            <button
              onClick={() => {
                setIsIdCardQrLoaded(false);
                setIsIdCardModalOpen(true);
              }}
              className="px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
            >
              <QrCode className="w-4 h-4 text-blue-300" />
              <span>Thẻ học sinh (QR)</span>
            </button>

            <button
              onClick={() => setIsUpdateModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all cursor-pointer"
            >
              <Edit3 className="w-4 h-4" />
              <span>Yêu cầu cập nhật</span>
            </button>

            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200/90 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
            >
              <Download className="w-4 h-4 text-slate-600" />
              <span>Tải hồ sơ</span>
            </button>
          </div>
        </div>
      </div>

      {/* Contact Save Success Alert */}
      {contactSaveSuccess && (
        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs sm:text-sm font-semibold flex items-center gap-2.5 shadow-xs">
          <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          <span>Thông tin liên hệ của học sinh đã được cập nhật thành công vào hệ thống.</span>
        </div>
      )}

      {/* 3. Segmented Tab Navigation Bar (Chia thành từng phần, không dồn thành 1 trang) */}
      <div className="bg-white rounded-2xl p-2 border border-slate-100 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-thin">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`flex items-center gap-2 px-3.5 py-2.5 rounded-xl font-bold text-xs sm:text-sm transition-all whitespace-nowrap cursor-pointer ${
                isActive
                  ? 'bg-blue-600 text-white shadow-sm shadow-blue-500/20'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-50'
              }`}
            >
              <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-white' : 'text-slate-400'}`} />
              <span>{tab.label}</span>
              {tab.badge !== undefined && tab.badge > 0 && (
                <span className={`text-[10px] font-black px-1.5 py-0.5 rounded-full ${
                  isActive ? 'bg-white/20 text-white' : 'bg-blue-50 text-blue-600'
                }`}>
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 4. Tab Content Views */}
      <div key={activeTab} className="transition-all animate-fade-up">
        {/* ================= TAB 1: THÔNG TIN CÁ NHÂN & ĐỊNH DANH ================= */}
        {activeTab === 'personal' && (
          <div className="space-y-6">
            {/* Thanh bảo mật thông tin nhạy cảm */}
            <div className="p-3.5 sm:p-4 rounded-2xl bg-slate-900 text-white flex flex-wrap items-center justify-between gap-3 shadow-xs">
              <div className="flex items-center gap-2.5 text-xs">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${isSensitiveUnlocked ? 'bg-emerald-500/20 text-emerald-300' : 'bg-amber-500/20 text-amber-300'}`}>
                  <Lock className="w-4 h-4" />
                </div>
                <div>
                  <div className="font-bold">
                    {isSensitiveUnlocked
                      ? 'Đã xác thực mật khẩu — Có thể xem các trường bảo mật'
                      : 'Thông tin nhạy cảm (CCCD, BHYT, SĐT) đang được bảo vệ'}
                  </div>
                  <div className="text-[11px] text-slate-300">
                    Bấm biểu tượng con mắt ở từng mục hoặc nút bên phải và nhập mật khẩu để mở xem.
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleAllSensitive}
                  className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                >
                  {allSensitiveRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  <span>{allSensitiveRevealed ? 'Ẩn tất cả' : 'Xem tất cả'}</span>
                </button>

                {(anySensitiveRevealed || isSensitiveUnlocked) && (
                  <button
                    type="button"
                    onClick={handleLockAndHideAll}
                    className="px-3 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer"
                  >
                    <Lock className="w-3.5 h-3.5" />
                    <span>Khóa lại</span>
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Box 1: Thông tin định danh cơ bản */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <User className="w-5 h-5 text-blue-600" />
                    <span>Thông tin nhân thân &amp; Định danh</span>
                  </h3>
                  <span className="text-xs font-semibold px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700">
                    Chính thức
                  </span>
                </div>

                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Họ và tên</span>
                    <span className="font-bold text-slate-900">{fullName}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Ngày sinh</span>
                    <span className="font-bold text-slate-900">
                      {profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('vi-VN') : 'Chưa cập nhật'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Giới tính</span>
                    <span className="font-bold text-slate-900">{profile?.gender || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Nơi sinh</span>
                    <span className="font-bold text-slate-900">{profile?.birthPlace || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">Mã định danh Bộ GD&amp;ĐT</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-slate-900 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/60">
                        {profile?.ministryId
                          ? (revealedFields.ministryId ? profile.ministryId : maskValue(profile.ministryId, 4))
                          : 'Chưa cập nhật'}
                      </span>
                      {profile?.ministryId && (
                        <button
                          type="button"
                          onClick={() => handleToggleSensitiveField('ministryId')}
                          className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          title={revealedFields.ministryId ? 'Ẩn mã định danh' : 'Nhập mật khẩu để xem'}
                        >
                          {revealedFields.ministryId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="py-2.5 flex items-center justify-between gap-2">
                    <span className="text-slate-500 font-medium">CCCD / Mã định danh</span>
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono font-bold text-slate-900 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/60">
                        {profile?.nationalId
                          ? (revealedFields.nationalId ? profile.nationalId : maskValue(profile.nationalId, 4))
                          : 'Chưa cập nhật'}
                      </span>
                      {profile?.nationalId && (
                        <button
                          type="button"
                          onClick={() => handleToggleSensitiveField('nationalId')}
                          className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                          title={revealedFields.nationalId ? 'Ẩn số CCCD' : 'Nhập mật khẩu để xem'}
                        >
                          {revealedFields.nationalId ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                        </button>
                      )}
                    </div>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Ngày cấp / Nơi cấp CCCD</span>
                    <span className="font-semibold text-slate-800 text-right">
                      {profile?.nationalIdIssueDate || profile?.nationalIdIssuePlace
                        ? `${profile?.nationalIdIssueDate || '—'} • ${profile?.nationalIdIssuePlace || '—'}`
                        : 'Chưa cập nhật'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Diện chính sách / Ưu tiên</span>
                    <span className="font-semibold text-slate-800 text-right">{profile?.policyCategory || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Dân tộc</span>
                    <span className="font-bold text-slate-900">{profile?.ethnicity || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Tôn giáo</span>
                    <span className="font-bold text-slate-900">{profile?.religion || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Quốc tịch</span>
                    <span className="font-bold text-slate-900">{profile?.nationality || 'Chưa cập nhật'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Đoàn thể</span>
                    <span className="font-semibold text-blue-700">{profile?.unionMember || 'Chưa cập nhật'}</span>
                  </div>
                </div>
              </div>

              {/* Box 2: Địa chỉ & Liên lạc */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                      <MapPin className="w-5 h-5 text-blue-600" />
                      <span>Địa chỉ cư trú &amp; Liên lạc</span>
                    </h3>
                    <button
                      onClick={() => setIsEditingContact(!isEditingContact)}
                      className="text-xs font-bold text-blue-600 hover:text-blue-700 hover:underline cursor-pointer"
                    >
                      {isEditingContact ? 'Hủy' : 'Chỉnh sửa nhanh'}
                    </button>
                  </div>

                  {isEditingContact ? (
                    <form onSubmit={handleSaveContact} className="space-y-4 pt-2">
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">Số điện thoại liên lạc</label>
                        <input
                          type="text"
                          value={contactPhone}
                          onChange={(e) => setContactPhone(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-bold text-slate-600 block mb-1">Địa chỉ liên hệ hiện tại</label>
                        <textarea
                          rows={2}
                          value={contactAddress}
                          onChange={(e) => setContactAddress(e.target.value)}
                          className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => setIsEditingContact(false)}
                          className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                        >
                          Hủy
                        </button>
                        <button
                          type="submit"
                          disabled={isSavingContact}
                          className="px-4 py-1.5 rounded-lg bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 disabled:opacity-50"
                        >
                          {isSavingContact ? 'Đang lưu...' : 'Lưu thay đổi'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                      <div className="py-2.5">
                        <span className="text-slate-500 font-medium block">Địa chỉ thường trú (theo CCCD)</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">
                          {profile?.permanentAddress || 'Chưa cập nhật'}
                        </span>
                      </div>
                      <div className="py-2.5">
                        <span className="text-slate-500 font-medium block">Địa chỉ liên hệ hiện tại</span>
                        <span className="font-semibold text-slate-900 mt-0.5 block">
                          {contactAddress || 'Chưa cập nhật'}
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between">
                        <span className="text-slate-500 font-medium">Email học sinh</span>
                        <span className="font-mono font-bold text-blue-700">
                          {profile?.studentEmail || profile?.email || 'Chưa cập nhật'}
                        </span>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-medium">Số điện thoại cá nhân</span>
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono font-bold text-slate-900">
                            {contactPhone
                              ? (revealedFields.phone ? contactPhone : maskValue(contactPhone, 4))
                              : 'Chưa cập nhật'}
                          </span>
                          {contactPhone && (
                            <button
                              type="button"
                              onClick={() => handleToggleSensitiveField('phone')}
                              className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                              title={revealedFields.phone ? 'Ẩn SĐT' : 'Nhập mật khẩu để xem'}
                            >
                              {revealedFields.phone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="py-2.5 flex items-center justify-between gap-2">
                        <span className="text-slate-500 font-medium">Liên hệ khẩn cấp</span>
                        <div className="flex items-center gap-1.5 text-right">
                          {profile?.emergencyContactName || profile?.emergencyContactPhone ? (
                            <>
                              <span className="font-semibold text-slate-800">
                                {profile?.emergencyContactName || 'Chưa cập nhật'}
                                {profile?.emergencyContactPhone && (
                                  <>
                                    {' '}&bull;{' '}
                                    <span className="font-mono text-rose-700 font-bold">
                                      {revealedFields.emergencyPhone
                                        ? profile.emergencyContactPhone
                                        : maskValue(profile.emergencyContactPhone, 4)}
                                    </span>
                                  </>
                                )}
                              </span>
                              {profile?.emergencyContactPhone && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleSensitiveField('emergencyPhone')}
                                  className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors cursor-pointer"
                                  title={revealedFields.emergencyPhone ? 'Ẩn SĐT khẩn cấp' : 'Nhập mật khẩu để xem'}
                                >
                                  {revealedFields.emergencyPhone ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                                </button>
                              )}
                            </>
                          ) : (
                            <span className="font-semibold text-slate-500">Chưa cập nhật</span>
                          )}
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Y tế & Bảo hiểm */}
                <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100/70 space-y-2.5 mt-4">
                  <div className="text-xs font-bold text-blue-900 flex items-center gap-1.5">
                    <HeartPulse className="w-4 h-4 text-rose-500" />
                    <span>Bảo hiểm Y tế &amp; Tình trạng Sức khỏe</span>
                  </div>
                  <div className="grid grid-cols-2 gap-3 text-xs">
                    <div>
                      <span className="text-slate-500">Mã thẻ BHYT:</span>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <strong className="text-slate-900 font-mono">
                          {profile?.healthInsuranceNo
                            ? (revealedFields.healthInsuranceNo ? profile.healthInsuranceNo : maskValue(profile.healthInsuranceNo, 5))
                            : 'Chưa cập nhật'}
                        </strong>
                        {profile?.healthInsuranceNo && (
                          <button
                            type="button"
                            onClick={() => handleToggleSensitiveField('healthInsuranceNo')}
                            className="p-0.5 rounded text-slate-400 hover:text-blue-600 cursor-pointer"
                            title={revealedFields.healthInsuranceNo ? 'Ẩn mã BHYT' : 'Nhập mật khẩu để xem'}
                          >
                            {revealedFields.healthInsuranceNo ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                          </button>
                        )}
                      </div>
                    </div>
                    <div>
                      <span className="text-slate-500">Nhóm máu:</span>
                      <strong className="block text-slate-900 mt-0.5">{profile?.bloodType || 'Chưa cập nhật'}</strong>
                    </div>
                  </div>
                  <div className="text-xs text-slate-600 font-medium pt-1 border-t border-blue-100">
                    Sức khỏe: <strong className="text-slate-800">{profile?.healthStatus || 'Chưa cập nhật'}</strong>
                  </div>
                </div>
              </div>
            </div>

            {/* Box 3: Thông tin Tuyển sinh, Học bổng & Năng khiếu */}
            <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Award className="w-5 h-5 text-blue-600" />
                  <span>Tuyển sinh đầu vào, Học bổng &amp; Hoạt động CLB</span>
                </h3>
                <span className="text-xs font-semibold px-2.5 py-0.5 rounded-md bg-blue-50 text-blue-700">
                  Hồ sơ bổ sung
                </span>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-xs font-medium">Trường THCS tốt nghiệp</div>
                  <div className="font-bold text-slate-900 mt-1">{profile?.previousSchool || 'Trường THCS Nguyễn Trãi – Q. Thanh Xuân'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-100">
                  <div className="text-slate-500 text-xs font-medium">Điểm tuyển sinh đầu vào lớp 10</div>
                  <div className="font-bold text-blue-700 mt-1">{profile?.admissionScore || '42,75 / 50 điểm (Tuyển thẳng / Lớp chọn)'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-emerald-50/70 border border-emerald-100">
                  <div className="text-emerald-700 text-xs font-medium">Học bổng / Khen thưởng hiện tại</div>
                  <div className="font-bold text-emerald-900 mt-1">{profile?.scholarshipStatus || 'Học bổng Khuyến khích học tập HK I'}</div>
                </div>
                <div className="p-3.5 rounded-xl bg-amber-50/70 border border-amber-100">
                  <div className="text-amber-700 text-xs font-medium">CLB tham gia &amp; Năng khiếu</div>
                  <div className="font-bold text-amber-900 mt-1">{profile?.clubsAndTalents || 'CLB Tin học trẻ, Đội tuyển Toán 11'}</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: HỌC TẬP HIỆN TẠI ================= */}
        {activeTab === 'academic' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Box: Trường & Khối Lớp */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <GraduationCap className="w-5 h-5 text-blue-600" />
                    <span>Thông tin Lớp học &amp; Đào tạo</span>
                  </h3>
                  <span className="text-xs font-bold text-blue-700 bg-blue-50 px-2.5 py-1 rounded-lg">
                    Chính khóa
                  </span>
                </div>

                <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Trường đào tạo</span>
                    <span className="font-bold text-slate-900">{schoolName}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Khối học</span>
                    <span className="font-bold text-slate-900">{profile?.gradeLevel || 'Khối 11'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Lớp biên chế</span>
                    <span className="font-bold text-blue-600 text-base">{className}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Phòng học sinh hoạt</span>
                    <span className="font-bold text-slate-900">{profile?.classRoom || 'Phòng A203 - Tầng 2 Dãy A'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Ban / Tổ hợp môn học</span>
                    <span className="font-bold text-slate-800">{profile?.combination || 'Khoa học Tự nhiên'}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Niên khóa đào tạo</span>
                    <span className="font-bold text-slate-900">{academicYear}</span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Ngày nhập học</span>
                    <span className="font-bold text-slate-900">
                      {profile?.admissionDate
                        ? new Date(profile.admissionDate).toLocaleDateString('vi-VN')
                        : '05/09/2023'}
                    </span>
                  </div>
                  <div className="py-2.5 flex items-center justify-between">
                    <span className="text-slate-500 font-medium">Chức vụ trong lớp</span>
                    <span className="font-bold text-amber-700 bg-amber-50 px-2 py-0.5 rounded">
                      {profile?.studentRole || 'Lớp phó Học tập'}
                    </span>
                  </div>
                </div>
              </div>

              {/* Box: Giáo viên chủ nhiệm & Ban Cán sự */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                    <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                      <Users className="w-5 h-5 text-blue-600" />
                      <span>Giáo viên chủ nhiệm &amp; Quản lý lớp</span>
                    </h3>
                  </div>

                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-100 space-y-3 mt-3">
                    <div className="flex items-center gap-3">
                      <div className="w-12 h-12 rounded-xl bg-blue-100 text-blue-700 font-bold flex items-center justify-center text-lg">
                        GV
                      </div>
                      <div>
                        <div className="text-sm sm:text-base font-bold text-slate-900">
                          {profile?.homeroomTeacher || 'Chưa cập nhật GVCN'}
                        </div>
                        <div className="text-xs text-blue-600 font-semibold">Giáo viên Chủ nhiệm lớp {className}</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-2 pt-2 border-t border-slate-200/60 text-xs">
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Phone className="w-3.5 h-3.5 text-slate-400" />
                        <span className="font-mono">{profile?.emergencyContactPhone || 'Liên hệ Văn phòng'}</span>
                      </div>
                      <div className="flex items-center gap-1.5 text-slate-600">
                        <Mail className="w-3.5 h-3.5 text-slate-400" />
                        <span className="truncate">{`gvcn.${className.toLowerCase().replace(/\s+/g, '')}@soms.edu.vn`}</span>
                      </div>
                    </div>
                  </div>

                  <div className="mt-4 space-y-2">
                    <h4 className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ghi chú học vụ từ nhà trường</h4>
                    <p className="text-xs sm:text-sm text-slate-600 leading-relaxed bg-blue-50/40 p-3.5 rounded-xl border border-blue-100/60">
                      Học sinh chấp hành nghiêm túc nội quy nhà trường, có thành tích học tập tốt và tích cực tham gia các phong trào thi đua của Đoàn trường.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 1 (PHẦN 2): PHỤ HUYNH & NGƯỜI GIÁM HỘ ================= */}
        {activeTab === 'personal' && (
          <div className="space-y-6">
            {profile?.guardians && profile.guardians.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {profile.guardians.map((guardian, idx) => {
                  const revealKey = idx === 0 ? 'fatherPhone' : 'motherPhone';
                  const isRevealed = Boolean(revealedFields[revealKey]);
                  const isMother = guardian.relationship.toLowerCase().includes('mẹ');
                  return (
                    <div key={`${guardian.relationship}-${idx}`} className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${isMother ? 'bg-pink-50 text-pink-600' : 'bg-blue-50 text-blue-600'}`}>
                            <User className="w-4 h-4" />
                          </div>
                          <h3 className="text-base sm:text-lg font-bold text-slate-900">{guardian.relationship}</h3>
                        </div>
                        {guardian.isPrimaryContact && (
                          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold bg-blue-50 text-blue-700 border border-blue-200">
                            Liên hệ chính
                          </span>
                        )}
                      </div>

                      <div className="divide-y divide-slate-100 text-xs sm:text-sm">
                        <div className="py-2.5 flex items-center justify-between">
                          <span className="text-slate-500 font-medium">Họ và tên</span>
                          <span className="font-bold text-slate-900">{guardian.fullName}</span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <span className="text-slate-500 font-medium">Quan hệ</span>
                          <span className="font-bold text-slate-900">{guardian.relationship}</span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between gap-2">
                          <span className="text-slate-500 font-medium">Số điện thoại</span>
                          <div className="flex items-center gap-1.5">
                            {isRevealed ? (
                              <a href={`tel:${guardian.phone.replace(/\s+/g, '')}`} className="font-mono font-bold text-blue-600 hover:underline">
                                {guardian.phone}
                              </a>
                            ) : (
                              <span className="font-mono font-bold text-slate-900">{maskValue(guardian.phone, 4)}</span>
                            )}
                            <button
                              type="button"
                              onClick={() => handleToggleSensitiveField(revealKey)}
                              className="p-1 rounded-md text-slate-400 hover:text-blue-600 hover:bg-blue-50 cursor-pointer"
                              title={isRevealed ? 'Ẩn SĐT' : 'Nhập mật khẩu để xem'}
                            >
                              {isRevealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                            </button>
                          </div>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <span className="text-slate-500 font-medium">Email</span>
                          <span className="font-mono font-bold text-slate-700">{guardian.email || 'Chưa cập nhật'}</span>
                        </div>
                        <div className="py-2.5 flex items-center justify-between">
                          <span className="text-slate-500 font-medium">Nghề nghiệp</span>
                          <span className="font-semibold text-slate-800">{guardian.occupation || 'Chưa cập nhật'}</span>
                        </div>
                        <div className="py-2.5">
                          <span className="text-slate-500 font-medium block">Địa chỉ liên hệ</span>
                          <span className="font-semibold text-slate-800 mt-0.5 block">
                            {guardian.address || profile?.permanentAddress || 'Chưa cập nhật'}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            ) : (
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm text-center text-xs sm:text-sm text-slate-500">
                Chưa có thông tin phụ huynh / người giám hộ trong hồ sơ. Vui lòng gửi yêu cầu cập nhật hồ sơ nếu cần bổ sung.
              </div>
            )}
          </div>
        )}

        {/* ================= TAB 2 (PHẦN 2): LỊCH SỬ HỌC TẬP ================= */}
        {activeTab === 'academic' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <History className="w-5 h-5 text-blue-600" />
                <span>Quá trình học tập qua các năm</span>
              </h3>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                    <th className="py-3 px-3">Niên khóa</th>
                    <th className="py-3 px-3">Lớp</th>
                    <th className="py-3 px-3">Trường</th>
                    <th className="py-3 px-3 text-center">ĐTB / Xếp loại</th>
                    <th className="py-3 px-3 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {profile?.academicHistory?.map((hist, idx) => (
                    <tr key={idx} className="hover:bg-slate-50 transition-colors">
                      <td className="py-3.5 px-3 font-bold text-slate-900 font-mono">
                        {hist.academicYear}
                      </td>
                      <td className="py-3.5 px-3 font-extrabold text-blue-700">
                        {hist.className}
                      </td>
                      <td className="py-3.5 px-3 text-slate-800 font-medium">
                        {hist.schoolName}
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span className="font-bold text-slate-900 font-mono">{hist.gpa != null ? hist.gpa.toFixed(1) : '—'}</span>
                        <span className="text-xs text-slate-500 ml-1.5">({hist.academicRank || '—'})</span>
                      </td>
                      <td className="py-3.5 px-3 text-right">
                        <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-xs font-bold ${
                          hist.status === 'Đang học'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                        }`}>
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{hist.status}</span>
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ================= TAB 2 (PHẦN 3): KHEN THƯỞNG & KỶ LUẬT ================= */}
        {activeTab === 'academic' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Khen thưởng */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <Award className="w-5 h-5 text-amber-500" />
                    <span>Thành tích &amp; Khen thưởng</span>
                  </h3>
                </div>

                <div className="space-y-3">
                  {profile?.awards?.map((award, idx) => (
                    <div key={idx} className="p-4 rounded-xl border border-slate-100 bg-amber-50/30 flex items-start gap-3">
                      <div className="w-9 h-9 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                        <Award className="w-5 h-5" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <h4 className="text-xs sm:text-sm font-bold text-slate-900">{award.title}</h4>
                        <div className="text-xs text-slate-500 mt-1">Cấp bởi: {award.issuer}</div>
                        <div className="text-[11px] text-amber-700 font-semibold mt-0.5">Ngày khen thưởng: {award.dateAchieved}</div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Kỷ luật */}
              <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
                <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                  <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                    <ShieldCheck className="w-5 h-5 text-emerald-600" />
                    <span>Kỷ luật &amp; Rèn luyện</span>
                  </h3>
                </div>

                <div className="p-8 rounded-2xl bg-emerald-50/50 border border-emerald-100 text-center space-y-2">
                  <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto">
                    <CheckCircle2 className="w-6 h-6" />
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">Học sinh không có vi phạm kỷ luật</h4>
                  <p className="text-xs text-slate-500">
                    Học sinh luôn chấp hành tốt nội quy trường lớp, xếp loại Rèn luyện đạt mức Tốt suốt các năm học.
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 6: HỒ SƠ & TÀI LIỆU SỐ HÓA ================= */}
        {activeTab === 'documents' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                <span>Hồ sơ &amp; Văn bằng số hóa</span>
              </h3>
              <span className="text-xs text-slate-500">Lưu trữ điện tử có chứng thực</span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {profile?.documents?.map((doc, idx) => (
                <div key={idx} className="p-4 rounded-xl border border-slate-100 bg-slate-50/60 hover:bg-slate-100/60 transition-colors flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate" title={doc.documentName}>
                        {doc.documentName}
                      </h4>
                      <div className="text-[11px] text-slate-500 flex items-center gap-2 mt-0.5">
                        <span>{doc.documentType}</span>
                        <span>•</span>
                        <span>{doc.fileSize}</span>
                        <span>•</span>
                        <span className="text-emerald-700 font-bold">Đã xác thực</span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setPreviewDocument(doc)}
                    className="p-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:text-blue-600 hover:border-blue-600 transition-colors shrink-0 cursor-pointer"
                    title="Xem chi tiết tài liệu"
                  >
                    <Eye className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* ================= TAB 7: TÀI KHOẢN & BẢO MẬT ================= */}
        {activeTab === 'security' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-6">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-5 h-5 text-blue-600" />
                <span>Tài khoản &amp; Bảo mật</span>
              </h3>
            </div>

            <div className="divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Tên đăng nhập</span>
                <span className="font-mono font-bold text-slate-900">{profile?.accountSecurity?.username || profile?.studentCode || '—'}</span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Email đăng nhập hệ thống</span>
                <span className="font-mono font-bold text-blue-700">{profile?.accountSecurity?.loginEmail || profile?.email || 'Chưa cập nhật'}</span>
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Tài khoản Google liên kết</span>
                {profile?.accountSecurity?.googleLinked !== false ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Đã liên kết (Google Workspace Education)</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-slate-100 text-slate-600 border border-slate-200">
                    <span>Chưa liên kết</span>
                  </span>
                )}
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Trạng thái xác thực</span>
                {profile?.accountSecurity?.isVerified !== false ? (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-emerald-50 text-emerald-700 border border-emerald-200">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>Đã xác thực</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-bold bg-amber-50 text-amber-700 border border-amber-200">
                    <span>Chờ xác thực</span>
                  </span>
                )}
              </div>
              <div className="py-3 flex items-center justify-between">
                <span className="text-slate-500 font-medium">Lần đăng nhập gần nhất</span>
                <span className="text-slate-700 font-semibold">{profile?.accountSecurity?.lastLogin || 'Hôm nay – 07:42 (trên trình duyệt Chrome, Windows)'}</span>
              </div>
            </div>

            {/* Security Action Buttons matching screenshot */}
            <div className="pt-2 flex flex-wrap items-center gap-3">
              <button
                onClick={() => setIsPasswordModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-2 shadow-sm transition-all cursor-pointer"
              >
                <Lock className="w-4 h-4" />
                <span>Đổi mật khẩu</span>
              </button>

              <button
                onClick={() => setIsDevicesModalOpen(true)}
                className="px-4 py-2.5 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer"
              >
                <KeyRound className="w-4 h-4 text-slate-500" />
                <span>Quản lý thiết bị</span>
              </button>
            </div>
          </div>
        )}

        {/* ================= TAB 3 (PHẦN 2): YÊU CẦU CẬP NHẬT HỒ SƠ ================= */}
        {activeTab === 'documents' && (
          <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div>
                <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                  <FileEdit className="w-5 h-5 text-blue-600" />
                  <span>Yêu cầu cập nhật hồ sơ đã gửi</span>
                </h3>
                <p className="text-xs text-slate-500">Các yêu cầu điều chỉnh thông tin gửi lên Phòng Giáo vụ</p>
              </div>

              <button
                onClick={() => setIsUpdateModalOpen(true)}
                className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm flex items-center gap-1.5 cursor-pointer shadow-xs"
              >
                <Plus className="w-4 h-4" />
                <span>Tạo yêu cầu mới</span>
              </button>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs sm:text-sm">
                <thead>
                  <tr className="text-slate-500 font-bold border-b border-slate-100 uppercase tracking-wider">
                    <th className="py-3 px-3 w-12 text-center">#</th>
                    <th className="py-3 px-3">Nội dung yêu cầu</th>
                    <th className="py-3 px-3 w-40">Ngày gửi</th>
                    <th className="py-3 px-3 w-32 text-right">Trạng thái</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {profile?.updateRequests?.map((req, idx) => {
                    const statusStyle =
                      req.status === 'approved'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        : req.status === 'pending'
                        ? 'bg-amber-50 text-amber-700 border-amber-200'
                        : 'bg-red-50 text-red-700 border-red-200';

                    return (
                      <tr key={idx} className="hover:bg-slate-50 transition-colors">
                        <td className="py-3.5 px-3 text-center font-bold text-slate-600 font-mono">
                          {req.orderNo}
                        </td>
                        <td className="py-3.5 px-3">
                          <div className="font-bold text-slate-900">{req.requestContent}</div>
                          {req.note && <div className="text-xs text-slate-500 mt-0.5">{req.note}</div>}
                        </td>
                        <td className="py-3.5 px-3 text-slate-600 font-mono text-xs whitespace-nowrap">
                          {req.submittedAt}
                        </td>
                        <td className="py-3.5 px-3 text-right">
                          <span className={`inline-block px-2.5 py-1 rounded-full text-xs font-bold border ${statusStyle}`}>
                            {req.statusTextVi}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}
      </div>

      {/* ================= MODAL 1: YÊU CẦU CẬP NHẬT THÔNG TIN ================= */}
      {isUpdateModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-7 shadow-2xl border border-slate-100 animate-in fade-in zoom-in-95 duration-150">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Edit3 className="w-5 h-5 text-blue-600" />
                <span>Gửi yêu cầu cập nhật thông tin hồ sơ</span>
              </h3>
              <button
                onClick={() => setIsUpdateModalOpen(false)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {requestSuccessMsg ? (
              <div className="py-8 text-center space-y-3">
                <CheckCircle2 className="w-12 h-12 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">{requestSuccessMsg}</p>
              </div>
            ) : (
              <form onSubmit={handleCreateUpdateRequest} className="space-y-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Danh mục cần cập nhật</label>
                  <select
                    value={requestCategory}
                    onChange={(e) => setRequestCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="avatar">Đề xuất cập nhật ảnh thẻ học sinh</option>
                    <option value="phone">Cập nhật số điện thoại liên hệ</option>
                    <option value="address">Chỉnh sửa địa chỉ thường trú / liên hệ</option>
                    <option value="nationalId">Bổ sung / đính chính CCCD hoặc Mã định danh</option>
                    <option value="parent">Cập nhật thông tin Phụ huynh / Người giám hộ</option>
                    <option value="health">Cập nhật thông tin thẻ BHYT &amp; Sức khỏe</option>
                    <option value="other">Yêu cầu điều chỉnh thông tin khác</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Nội dung đề xuất thay đổi (*)</label>
                  <input
                    type="text"
                    required
                    value={requestContent}
                    onChange={(e) => setRequestContent(e.target.value)}
                    placeholder="Ví dụ: Thay đổi số điện thoại từ 090... sang 098..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Lý do / Giấy tờ minh chứng đính kèm</label>
                  <textarea
                    rows={3}
                    value={requestReason}
                    onChange={(e) => setRequestReason(e.target.value)}
                    placeholder="Ghi rõ lý do đính chính (kèm số công văn, bản sao CCCD nếu có)..."
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-medium focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setIsUpdateModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs sm:text-sm font-semibold text-slate-600 hover:bg-slate-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isSubmittingRequest}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs sm:text-sm font-bold shadow-sm disabled:opacity-50"
                  >
                    {isSubmittingRequest ? 'Đang gửi...' : 'Gửi yêu cầu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 2: ĐỔI MẬT KHẨU ================= */}
      {isPasswordModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 sm:p-7 shadow-2xl border border-slate-100 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <h3 className="text-base sm:text-lg font-bold text-slate-900 flex items-center gap-2">
                <Lock className="w-5 h-5 text-blue-600" />
                <span>Đổi mật khẩu tài khoản</span>
              </h3>
              <button
                type="button"
                onClick={closePasswordModal}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {passwordSuccess ? (
              <div className="py-6 text-center space-y-2">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <p className="text-sm font-bold text-slate-900">{passwordSuccess}</p>
              </div>
            ) : (
              <form onSubmit={handleChangePassword} className="space-y-4">
                {passwordError && (
                  <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-semibold">
                    {passwordError}
                  </div>
                )}

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mật khẩu hiện tại</label>
                  <div className="relative">
                    <input
                      type={showCurrentPwd ? 'text' : 'password'}
                      required
                      autoComplete="current-password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full px-3 py-2 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowCurrentPwd(!showCurrentPwd)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showCurrentPwd ? 'Ẩn mật khẩu hiện tại' : 'Hiện mật khẩu hiện tại'}
                    >
                      {showCurrentPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mật khẩu mới</label>
                  <div className="relative">
                    <input
                      type={showNewPwd ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      className="w-full px-3 py-2 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPwd(!showNewPwd)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showNewPwd ? 'Ẩn mật khẩu mới' : 'Hiện mật khẩu mới'}
                    >
                      {showNewPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Strength bar */}
                  {newPassword.length > 0 && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 font-medium">Độ mạnh mật khẩu:</span>
                        <span
                          className={`font-bold ${
                            passwordScore >= 6
                              ? 'text-emerald-600'
                              : passwordScore >= 4
                              ? 'text-amber-600'
                              : 'text-rose-600'
                          }`}
                        >
                          {passwordScore >= 6 ? 'Mạnh' : passwordScore >= 4 ? 'Trung bình' : 'Yếu'}
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            passwordScore >= 6
                              ? 'bg-emerald-500'
                              : passwordScore >= 4
                              ? 'bg-amber-500'
                              : 'bg-rose-500'
                          }`}
                          style={{ width: `${Math.round((passwordScore / 6) * 100)}%` }}
                        />
                      </div>
                    </div>
                  )}

                  {/* Policy checklist */}
                  <ul className="mt-2.5 p-3 rounded-xl bg-slate-50 border border-slate-100 space-y-1 text-[11px]">
                    {[
                      { ok: passwordChecks.length, text: 'Từ 8 đến 64 ký tự' },
                      { ok: passwordChecks.upper, text: 'Có ít nhất 1 chữ in hoa (A–Z)' },
                      { ok: passwordChecks.lower, text: 'Có ít nhất 1 chữ thường (a–z)' },
                      { ok: passwordChecks.digit, text: 'Có ít nhất 1 chữ số (0–9)' },
                      { ok: passwordChecks.special, text: 'Có ít nhất 1 ký tự đặc biệt (@, #, $, !...)' },
                      { ok: passwordChecks.noSpaces, text: 'Không chứa khoảng trắng' }
                    ].map((rule) => (
                      <li
                        key={rule.text}
                        className={`flex items-center gap-1.5 font-medium ${
                          rule.ok ? 'text-emerald-700' : 'text-slate-500'
                        }`}
                      >
                        <CheckCircle2
                          className={`w-3.5 h-3.5 shrink-0 ${
                            rule.ok ? 'text-emerald-600' : 'text-slate-300'
                          }`}
                        />
                        <span>{rule.text}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Xác nhận mật khẩu mới</label>
                  <div className="relative">
                    <input
                      type={showConfirmPwd ? 'text' : 'password'}
                      required
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="w-full px-3 py-2 pr-10 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label={showConfirmPwd ? 'Ẩn xác nhận mật khẩu' : 'Hiện xác nhận mật khẩu'}
                    >
                      {showConfirmPwd ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword.length > 0 && confirmPassword !== newPassword && (
                    <p className="mt-1 text-[11px] font-semibold text-rose-600">
                      Mật khẩu xác nhận chưa khớp.
                    </p>
                  )}
                </div>

                <div className="pt-2 flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isChangingPassword}
                    onClick={closePasswordModal}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                  >
                    Hủy
                  </button>
                  <button
                    type="submit"
                    disabled={isChangingPassword || !isPasswordPolicyValid || newPassword !== confirmPassword}
                    className="px-5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {isChangingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* ================= MODAL 3: IN / TẢI HỒ SƠ HỌC SINH (SƠ YẾU LÝ LỊCH CHUẨN BỘ GD&ĐT) ================= */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs overflow-y-auto">
          <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto">
            {/* Action Bar */}
            <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-6">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-blue-600" />
                <h3 className="text-base sm:text-lg font-bold text-slate-900">
                  Phiếu Sơ yếu lý lịch học sinh (Bản chính thức)
                </h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="px-3.5 py-1.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In phiếu</span>
                </button>
                <button
                  onClick={() => setIsPrintModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Printable Document Format */}
            <div className="space-y-6 text-xs sm:text-sm font-serif p-4 border border-slate-200 rounded-xl bg-white">
              {/* Header */}
              <div className="text-center space-y-1 pb-4 border-b border-slate-300">
                <div className="font-bold uppercase tracking-wider text-[11px] text-slate-600">
                  SỞ GIÁO DỤC VÀ ĐÀO TẠO HÀ NỘI
                </div>
                <div className="font-extrabold uppercase text-sm sm:text-base text-slate-900">
                  {schoolName}
                </div>
                <div className="text-slate-500 italic text-[11px]">
                  CỘNG HÒA XÃ HỘI CHỦ NGHĨA VIỆT NAM — Độc lập • Tự do • Hạnh phúc
                </div>
                <h2 className="text-base sm:text-lg font-black uppercase text-slate-900 pt-3">
                  PHIẾU THÔNG TIN HỌC SINH THPT
                </h2>
                <div className="text-xs text-slate-600">Niên khóa: {academicYear}</div>
              </div>

              {/* General Info */}
              <div className="space-y-2.5 text-xs">
                <div className="grid grid-cols-2 gap-4">
                  <div>Họ và tên: <strong className="uppercase font-bold text-slate-900">{fullName}</strong></div>
                  <div>Mã số học sinh: <strong className="font-mono text-slate-900">{studentCode}</strong></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>Ngày sinh: <strong>{profile?.dateOfBirth ? new Date(profile.dateOfBirth).toLocaleDateString('vi-VN') : '15/08/2008'}</strong></div>
                  <div>Giới tính: <strong>{profile?.gender || 'Nữ'}</strong></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>Nơi sinh: <strong>{profile?.birthPlace || '—'}</strong></div>
                  <div>Số CCCD: <strong className="font-mono">{isSensitiveUnlocked ? (profile?.nationalId || '—') : maskValue(profile?.nationalId || '001308012345', 4)}</strong></div>
                </div>
                <div>Lớp học: <strong>{className}</strong> — Ban/Tổ hợp: <strong>{profile?.combination || 'Khoa học Tự nhiên'}</strong></div>
                <div>Giáo viên chủ nhiệm: <strong>{profile?.homeroomTeacher || '—'}</strong></div>
                <div>Địa chỉ thường trú: <strong>{profile?.permanentAddress || '—'}</strong></div>
                {profile?.guardians && profile.guardians.length > 0 ? (
                  profile.guardians.map((g, idx) => (
                    <div key={idx}>
                      {g.relationship}: <strong>{g.fullName}</strong> (SĐT: {isSensitiveUnlocked ? g.phone : maskValue(g.phone, 4)})
                    </div>
                  ))
                ) : (
                  <div>Phụ huynh / Người giám hộ: <strong>Chưa cập nhật</strong></div>
                )}
              </div>

              {/* Signatures */}
              <div className="pt-6 grid grid-cols-2 gap-4 text-center text-xs">
                <div>
                  <div className="font-bold text-slate-700">HỌC SINH KÝ TÊN</div>
                  <div className="text-[10px] text-slate-400 italic">(Ký và ghi rõ họ tên)</div>
                  <div className="h-16 flex items-end justify-center font-bold text-slate-900">{fullName}</div>
                </div>
                <div>
                  <div className="font-bold text-slate-700">XÁC NHẬN BAN GIÁM HIỆU</div>
                  <div className="text-[10px] text-slate-400 italic">(Ký tên và đóng dấu)</div>
                  <div className="h-16 flex items-end justify-center font-bold text-slate-900">HIỆU TRƯỞNG</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 4: THẺ HỌC SINH ĐIỆN TỬ (QR CODE) ================= */}
      {isIdCardModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative">
            <button
              onClick={() => setIsIdCardModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="text-center mb-4">
              <h3 className="text-base font-black text-slate-900">Thẻ Học sinh Điện tử</h3>
              <p className="text-xs text-slate-500">Dùng quét điểm danh, thư viện và xác minh thi</p>
            </div>

            <div className="rounded-2xl overflow-hidden border border-slate-200 shadow-lg bg-gradient-to-br from-[#0B4F8A] via-blue-700 to-indigo-800 text-white p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-white/15 pb-3">
                <div>
                  <div className="text-[10px] uppercase tracking-widest text-blue-200 font-bold">
                    Sở GD&amp;ĐT Thành phố Hà Nội
                  </div>
                  <div className="text-sm font-black uppercase tracking-tight">{schoolName}</div>
                </div>
                <span className="px-2 py-0.5 rounded-full bg-emerald-400/20 border border-emerald-300/40 text-emerald-100 text-[10px] font-bold">
                  Đang học
                </span>
              </div>

              <div className="flex items-center gap-4">
                <img
                  src={avatarUrl}
                  alt={fullName}
                  className="w-20 h-24 rounded-xl object-cover ring-2 ring-white/60 shrink-0 bg-white"
                />
                <div className="space-y-1 text-xs min-w-0">
                  <div className="text-base font-black uppercase tracking-tight truncate">{fullName}</div>
                  <div className="text-blue-100">Mã HS: <strong className="font-mono text-white">{studentCode}</strong></div>
                  <div className="text-blue-100">Lớp: <strong className="text-white">{className}</strong></div>
                  <div className="text-blue-100">Niên khóa: <strong className="text-white">{academicYear}</strong></div>
                </div>
              </div>

              <div className="bg-white rounded-xl p-3 text-slate-900 flex items-center justify-between gap-3">
                <div className="text-[11px] space-y-0.5">
                  <div className="font-bold text-slate-900">Mã QR Định danh SOMS</div>
                  <div className="text-slate-500">Hợp lệ trong năm học {academicYear}</div>
                  <div className="font-mono text-[10px] text-blue-700 font-bold">ID: {studentCode}-{className}</div>
                </div>
                <div className="relative w-16 h-16 shrink-0">
                  {!isIdCardQrLoaded && (
                    <div className="absolute inset-0 rounded-lg skeleton-shimmer border border-slate-200" />
                  )}
                  <img
                    src={`https://api.qrserver.com/v1/create-qr-code/?size=90x90&data=${encodeURIComponent(`SOMS_STUDENT:${studentCode}:${fullName}:${className}`)}`}
                    alt="QR Thẻ học sinh"
                    onLoad={() => setIsIdCardQrLoaded(true)}
                    className={`w-16 h-16 rounded-lg border border-slate-200 transition-opacity duration-300 ${isIdCardQrLoaded ? 'opacity-100' : 'opacity-0'}`}
                  />
                </div>
              </div>
            </div>

            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => window.print()}
                className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-1.5 cursor-pointer"
              >
                <Printer className="w-3.5 h-3.5" />
                <span>In thẻ</span>
              </button>
              <button
                type="button"
                onClick={() => setIsIdCardModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 5: XEM TRƯỚC TÀI LIỆU SỐ HÓA ================= */}
      {previewDocument && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-100 relative space-y-4">
            <button
              onClick={() => setPreviewDocument(null)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <FileText className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="text-sm font-black text-slate-900 truncate">{previewDocument.documentName}</h3>
                <p className="text-xs text-slate-500">
                  {previewDocument.documentType} &bull; {previewDocument.fileSize} &bull; Đã xác thực
                </p>
              </div>
            </div>

            <div className="p-6 rounded-2xl bg-slate-50 border border-slate-200 text-center space-y-2">
              <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
              <div className="text-xs font-bold text-slate-800">
                Tài liệu điện tử hợp lệ được lưu trữ tại Văn phòng {schoolName}
              </div>
              <p className="text-[11px] text-slate-500">
                Học sinh: <strong>{fullName}</strong> ({studentCode}) &bull; Ngày xác thực: {previewDocument.verifiedDate}
              </p>
            </div>

            <div className="flex justify-end gap-2">
              {previewDocument.fileUrl && previewDocument.fileUrl !== '#' ? (
                <a
                  href={previewDocument.fileUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Mở / Tải tài liệu</span>
                </a>
              ) : (
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>In bản xác nhận</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => setPreviewDocument(null)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 5B: QUẢN LÝ THIẾT BỊ & PHIÊN ĐĂNG NHẬP ================= */}
      {isDevicesModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative space-y-4">
            <button
              onClick={() => setIsDevicesModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-sm font-black text-slate-900">Thiết bị &amp; Phiên đăng nhập</h3>
                <p className="text-xs text-slate-500">Quản lý phiên đang hoạt động của tài khoản</p>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-emerald-50/60 border border-emerald-200 space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Thiết bị hiện tại</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                  Đang hoạt động
                </span>
              </div>
              <p className="text-slate-600 break-all text-[11px]">{navigator.userAgent}</p>
              <p className="text-slate-500 text-[11px]">
                Đăng nhập gần nhất: <strong>{profile?.accountSecurity?.lastLogin || new Date().toLocaleString('vi-VN')}</strong>
              </p>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setIsDevicesModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ================= MODAL 6: XÁC THỰC MẬT KHẨU ĐỂ XEM THÔNG TIN NHẠY CẢM ================= */}
      {isVerifyModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 relative space-y-4">
            <button
              onClick={() => {
                setIsVerifyModalOpen(false);
                setPendingRevealTarget(null);
              }}
              className="absolute top-4 right-4 p-1.5 rounded-full text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <Lock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-slate-900">Xác thực mật khẩu</h3>
                <p className="text-xs text-slate-500">
                  Nhập mật khẩu tài khoản để xem thông tin cá nhân bảo mật
                </p>
              </div>
            </div>

            <form onSubmit={handleVerifyPasswordSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Mật khẩu tài khoản SOMS *
                </label>
                <input
                  type="password"
                  autoFocus
                  value={verifyPasswordInput}
                  onChange={(e) => setVerifyPasswordInput(e.target.value)}
                  placeholder="Nhập mật khẩu hiện tại..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                {verifyPasswordError && (
                  <p className="text-xs text-rose-600 font-semibold mt-1.5">{verifyPasswordError}</p>
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    setIsVerifyModalOpen(false);
                    setPendingRevealTarget(null);
                  }}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isVerifyingPassword}
                  className="px-4 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold disabled:opacity-50 cursor-pointer"
                >
                  {isVerifyingPassword ? 'Đang xác thực...' : 'Xác nhận & Mở xem'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
