import React, { useState, useEffect, useRef } from 'react';
import { 
  User, 
  Mail, 
  Phone, 
  KeyRound, 
  ShieldCheck, 
  Save, 
  Lock, 
  Building, 
  Calendar, 
  CheckCircle2, 
  Eye, 
  EyeOff,
  Clock,
  Camera,
  Upload,
  Image as ImageIcon,
  MapPin,
  Activity,
  X,
  Check
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { useToast } from '../../../context/ToastContext';
import { schoolDataStore } from '../../../shared/store/schoolDataStore';

const PRESET_AVATARS = [
  'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1570295999919-56ceb5ecca61?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1494790108377-be9c29b29330?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1472099645785-5658abf4ff4e?w=200&h=200&fit=crop&crop=face',
  'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face'
];

export const AdminProfilePage: React.FC = () => {
  const { user, updateUserProfile } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || 'Nguyễn Quản Trị');
  const [phone, setPhone] = useState(user?.phone || '0988111222');
  const [email] = useState(user?.email || 'admin@soms.edu.vn');
  const [staffCode] = useState('QT9901');
  const [savingInfo, setSavingInfo] = useState(false);

  // Real-time clock for Da Nang, Viet Nam
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  // Avatar Management State
  const defaultAvatar = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?w=200&h=200&fit=crop&crop=face';
  const [currentAvatar, setCurrentAvatar] = useState(user?.avatarPath || defaultAvatar);
  const [showAvatarModal, setShowAvatarModal] = useState(false);
  const [selectedAvatarUrl, setSelectedAvatarUrl] = useState(currentAvatar);
  const [customUrl, setCustomUrl] = useState('');
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (user?.avatarPath) {
      setCurrentAvatar(user.avatarPath);
    }
  }, [user?.avatarPath]);

  // Change Password state
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);
  const [savingPass, setSavingPass] = useState(false);

  // Password strength calculation
  const getPasswordStrength = (pass: string) => {
    if (!pass) return { score: 0, label: 'Chưa nhập', color: 'bg-slate-200' };
    let score = 0;
    if (pass.length >= 8) score++;
    if (/[A-Z]/.test(pass)) score++;
    if (/[0-9]/.test(pass)) score++;
    if (/[^A-Za-z0-9]/.test(pass)) score++;

    if (score <= 1) return { score: 1, label: 'Yếu', color: 'bg-rose-500' };
    if (score === 2) return { score: 2, label: 'Trung bình', color: 'bg-amber-500' };
    if (score === 3) return { score: 3, label: 'Khá mạnh', color: 'bg-blue-500' };
    return { score: 4, label: 'Rất mạnh (Tối ưu)', color: 'bg-emerald-500' };
  };

  const strength = getPasswordStrength(newPassword);

  const handleUpdateInfo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!fullName.trim()) {
      showToast('Họ và tên không được để trống', 'error');
      return;
    }
    setSavingInfo(true);
    const ok = await schoolDataStore.updateMyProfile({
      fullName: fullName.trim(),
      phone: phone.trim()
    });
    const allUsers = schoolDataStore.getUsers();
    const currentAdmin = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (currentAdmin) {
      schoolDataStore.updateUser(currentAdmin.id, {
        fullName: fullName.trim(),
        phone: phone.trim()
      });
    }
    updateUserProfile({ fullName: fullName.trim(), phone: phone.trim() });
    schoolDataStore.addAuditLog('PROFILE_UPDATED', `Quản trị viên cập nhật hồ sơ cá nhân: ${fullName}`);
    showToast(
      ok
        ? 'Cập nhật thông tin hồ sơ quản trị viên lên Supabase thành công!'
        : 'Đã lưu tạm ở trình duyệt (chưa đồng bộ được xuống máy chủ).',
      ok ? 'success' : 'warning'
    );
    setSavingInfo(false);
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      showToast('Vui lòng nhập mật khẩu hiện tại', 'error');
      return;
    }
    if (newPassword.length < 8) {
      showToast('Mật khẩu mới phải có độ dài tối thiểu từ 8 ký tự', 'error');
      return;
    }
    if (newPassword !== confirmPassword) {
      showToast('Mật khẩu xác nhận không khớp với mật khẩu mới', 'error');
      return;
    }

    setSavingPass(true);
    const result = await schoolDataStore.changeMyPassword(currentPassword, newPassword);
    if (!result.ok) {
      showToast(result.message || 'Mật khẩu hiện tại không đúng hoặc không thể cập nhật.', 'error');
      setSavingPass(false);
      return;
    }
    schoolDataStore.addAuditLog('PASSWORD_CHANGED', `Quản trị viên (${email}) đã đổi mật khẩu thành công`);
    showToast('Đổi mật khẩu tài khoản Quản trị viên thành công!', 'success');
    setCurrentPassword('');
    setNewPassword('');
    setConfirmPassword('');
    setSavingPass(false);
  };

  // Avatar Handlers
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      showToast('Vui lòng chọn tệp hình ảnh hợp lệ (PNG, JPG, WEBP)', 'error');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showToast('Dung lượng hình ảnh không được vượt quá 5MB', 'error');
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      if (event.target?.result) {
        setSelectedAvatarUrl(event.target.result as string);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleApplyCustomUrl = (e: React.FormEvent) => {
    e.preventDefault();
    if (!customUrl.trim()) return;
    setSelectedAvatarUrl(customUrl.trim());
    showToast('Đã nạp đường dẫn ảnh mẫu xem trước', 'info');
  };

  const handleSaveAvatar = async () => {
    if (!selectedAvatarUrl) return;
    setUploadingAvatar(true);
    const ok = await schoolDataStore.updateMyProfile({ avatarPath: selectedAvatarUrl });
    updateUserProfile({ avatarPath: selectedAvatarUrl });
    setCurrentAvatar(selectedAvatarUrl);

    const allUsers = schoolDataStore.getUsers();
    const currentAdmin = allUsers.find(u => u.email.toLowerCase() === email.toLowerCase());
    if (currentAdmin) {
      schoolDataStore.updateUser(currentAdmin.id, {
        avatarPath: selectedAvatarUrl
      });
    }

    schoolDataStore.addAuditLog('AVATAR_UPDATED', 'Quản trị viên đã cập nhật ảnh đại diện cá nhân mới');
    showToast(
      ok
        ? 'Cập nhật ảnh đại diện Quản trị viên lên Supabase thành công!'
        : 'Đã cập nhật ảnh đại diện tạm ở trình duyệt.',
      ok ? 'success' : 'warning'
    );
    setUploadingAvatar(false);
    setShowAvatarModal(false);
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight">Hồ sơ Quản trị viên & Đổi mật khẩu</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Quản lý thông tin định danh cá nhân, thiết lập mật khẩu bảo mật và giám sát an toàn tài khoản Quản trị hệ thống.
          </p>
        </div>

        {/* Real-Time Live Clock Badge */}
        <div className="flex items-center gap-2.5 px-3.5 py-1.5 rounded-xl bg-blue-50 border border-blue-200/80 shadow-xs">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
          </span>
          <div className="text-[11px] font-mono text-slate-700">
            <span className="font-bold text-blue-900">{currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}</span>
            <span className="text-slate-400 mx-1.5">•</span>
            <span className="font-semibold text-slate-600">{currentTime.toLocaleDateString('vi-VN')}</span>
            <span className="text-slate-400 mx-1.5">•</span>
            <span className="text-emerald-700 font-bold">Đà Nẵng (GMT+7)</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Profile Card & Quick Info (4 cols) */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs text-center">
            {/* Avatar with Camera Overlay & Click to Change */}
            <div className="relative inline-block mb-3 group">
              <div 
                onClick={() => {
                  setSelectedAvatarUrl(currentAvatar);
                  setShowAvatarModal(true);
                }}
                className="relative cursor-pointer"
                title="Bấm để thay đổi ảnh đại diện"
              >
                <img
                  src={currentAvatar}
                  alt={fullName}
                  className="w-24 h-24 rounded-full object-cover ring-4 ring-blue-50 group-hover:ring-blue-300 mx-auto shadow-md transition-all duration-300 group-hover:scale-102"
                />
                <div className="absolute inset-0 rounded-full bg-slate-950/30 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity text-white text-[11px] font-semibold">
                  <Camera className="w-5 h-5 text-white drop-shadow-md" />
                </div>
              </div>

              {/* Online Green Indicator */}
              <span 
                className="absolute top-0.5 right-0.5 w-4 h-4 rounded-full bg-emerald-500 border-2 border-white shadow-xs" 
                title="Trạng thái: Trực tuyến (Đà Nẵng, VN)" 
              />

              {/* Camera Action Button */}
              <button
                type="button"
                onClick={() => {
                  setSelectedAvatarUrl(currentAvatar);
                  setShowAvatarModal(true);
                }}
                className="absolute -bottom-1 -right-1 p-2 rounded-full bg-blue-600 hover:bg-blue-700 text-white shadow-md border-2 border-white transition-transform hover:scale-110 cursor-pointer"
                title="Đổi ảnh đại diện"
              >
                <Camera className="w-3.5 h-3.5" />
              </button>
            </div>

            <h3 className="font-bold text-lg text-slate-900 leading-tight">{fullName}</h3>
            <p className="text-xs text-slate-500 font-mono mt-0.5">{email}</p>

            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 text-blue-700 text-xs font-semibold mt-2.5 border border-blue-100">
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Quản trị viên Hệ thống</span>
            </div>

            {/* Quick change avatar trigger button */}
            <div className="mt-3">
              <button
                type="button"
                onClick={() => {
                  setSelectedAvatarUrl(currentAvatar);
                  setShowAvatarModal(true);
                }}
                className="text-xs text-blue-600 hover:text-blue-700 font-semibold inline-flex items-center gap-1.5 py-1 px-3 rounded-lg hover:bg-blue-50 transition-colors"
              >
                <Camera className="w-3.5 h-3.5" />
                <span>Đổi ảnh đại diện</span>
              </button>
            </div>

            <div className="mt-5 pt-5 border-t border-slate-100 space-y-3 text-left text-xs">
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <User className="w-3.5 h-3.5 text-slate-400" /> Mã cán bộ:
                </span>
                <span className="font-bold text-slate-900 font-mono">{staffCode}</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Building className="w-3.5 h-3.5 text-slate-400" /> Đơn vị:
                </span>
                <span className="font-semibold text-slate-800">THPT Chuyên Thực Nghiệm SOMS</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" /> Ngày cấp:
                </span>
                <span className="font-mono text-slate-700">12/08/2025</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-slate-400" /> Lần đăng nhập cuối:
                </span>
                <span className="font-mono text-emerald-600 font-semibold" title={currentTime.toLocaleTimeString('vi-VN')}>
                  Vừa xong ({currentTime.toLocaleTimeString('vi-VN', { hour: '2-digit', minute: '2-digit' })} • Đà Nẵng, VN)
                </span>
              </div>
              <div className="flex items-center justify-between pt-1 border-t border-dashed border-slate-100">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <MapPin className="w-3.5 h-3.5 text-rose-500" /> Vị trí hiện tại:
                </span>
                <span className="font-bold text-slate-800">Đà Nẵng, Việt Nam</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <Activity className="w-3.5 h-3.5 text-blue-500" /> Đồng hồ thời gian thực:
                </span>
                <span className="font-mono text-blue-700 font-bold">
                  {currentTime.toLocaleTimeString('vi-VN')}
                </span>
              </div>
            </div>
          </div>

          {/* Security Summary Box */}
          <div className="bg-slate-900 text-white rounded-2xl p-5 shadow-sm space-y-3">
            <div className="flex items-center gap-2 text-amber-300 font-bold text-xs uppercase tracking-wider">
              <Lock className="w-4 h-4" />
              <span>Tiêu chuẩn An toàn Mật khẩu</span>
            </div>
            <p className="text-xs text-slate-300 leading-relaxed">
              Tài khoản Quản trị viên nắm giữ toàn quyền cấu hình nhà trường. Khuyến nghị sử dụng mật khẩu trên 8 ký tự, có ký tự in hoa và ký tự đặc biệt.
            </p>
            <div className="pt-2 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-400">
              <span>Vùng kết nối an toàn:</span>
              <span className="text-emerald-400 font-semibold">Đà Nẵng, VN (IP: 113.161.72.88)</span>
            </div>
            <div className="flex items-center justify-between text-[11px] text-slate-400">
              <span>Xác thực 2 yếu tố (2FA):</span>
              <span className="text-emerald-400 font-semibold">Đã sẵn sàng</span>
            </div>
          </div>
        </div>

        {/* Right Column: Edit Profile & Change Password (8 cols) */}
        <div className="lg:col-span-8 space-y-6">
          {/* Section 1: Update Profile Details */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5">
              <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                <User className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Thông tin cá nhân Quản trị</h3>
                <p className="text-xs text-slate-500">Cập nhật họ tên và thông tin liên lạc hiển thị trong hệ thống</p>
              </div>
            </div>

            <form onSubmit={handleUpdateInfo} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Họ và tên Quản trị viên <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      required
                      className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Số điện thoại liên hệ
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Email công vụ (Không thể đổi)
                  </label>
                  <div className="relative">
                    <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="email"
                      value={email}
                      disabled
                      className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed font-mono"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mã định danh cán bộ
                  </label>
                  <input
                    type="text"
                    value={staffCode}
                    disabled
                    className="w-full text-xs px-3 py-2.5 bg-slate-100 border border-slate-200 rounded-xl text-slate-500 cursor-not-allowed font-mono"
                  />
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingInfo}
                  className="px-5 py-2.5 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-4 h-4" />
                  <span>{savingInfo ? 'Đang lưu...' : 'Lưu thay đổi hồ sơ'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Section 2: Change Password (ADM-03) */}
          <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs">
            <div className="flex items-center gap-2.5 pb-4 border-b border-slate-100 mb-5">
              <div className="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
                <KeyRound className="w-4 h-4" />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-sm">Đổi mật khẩu tài khoản (ADM-03)</h3>
                <p className="text-xs text-slate-500">Thiết lập mật khẩu mới có tính bảo mật cao định kỳ 30 ngày</p>
              </div>
            </div>

            <form onSubmit={handleChangePassword} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  Mật khẩu hiện tại <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <input
                    type={showCurrentPass ? 'text' : 'password'}
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Nhập mật khẩu hiện tại..."
                    required
                    className="w-full text-xs pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                  >
                    {showCurrentPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showNewPass ? 'text' : 'password'}
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="Tối thiểu 8 ký tự..."
                      required
                      className="w-full text-xs pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showNewPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>

                  {/* Password Strength Meter */}
                  {newPassword && (
                    <div className="mt-2 space-y-1">
                      <div className="flex items-center justify-between text-[10px]">
                        <span className="text-slate-500">Độ an toàn:</span>
                        <span className="font-bold text-slate-700">{strength.label}</span>
                      </div>
                      <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden flex gap-1">
                        {[1, 2, 3, 4].map((step) => (
                          <div
                            key={step}
                            className={`flex-1 h-full rounded-full transition-all ${
                              step <= strength.score ? strength.color : 'bg-slate-200'
                            }`}
                          />
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    Xác nhận mật khẩu mới <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <input
                      type={showConfirmPass ? 'text' : 'password'}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="Gõ lại mật khẩu mới..."
                      required
                      className="w-full text-xs pl-3 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 font-mono"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showConfirmPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                  {confirmPassword && confirmPassword !== newPassword && (
                    <span className="text-[11px] text-rose-500 mt-1 block">
                      Mật khẩu xác nhận chưa khớp
                    </span>
                  )}
                  {confirmPassword && confirmPassword === newPassword && (
                    <span className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" /> Mật khẩu khớp
                    </span>
                  )}
                </div>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="submit"
                  disabled={savingPass || !newPassword || newPassword !== confirmPassword}
                  className="px-5 py-2.5 bg-amber-600 hover:bg-amber-500 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition-all shadow-xs disabled:opacity-50 cursor-pointer"
                >
                  <KeyRound className="w-4 h-4" />
                  <span>{savingPass ? 'Đang cập nhật...' : 'Cập nhật mật khẩu mới'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      </div>

      {/* Modal Cập nhật Ảnh đại diện (ADM-03) */}
      {showAvatarModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 backdrop-blur-xs p-4 animate-in fade-in">
          <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
            {/* Modal Header */}
            <div className="p-6 border-b border-slate-100 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center">
                  <Camera className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-bold text-slate-900 text-base">Cập nhật Ảnh đại diện Quản trị</h3>
                  <p className="text-xs text-slate-500">Tải lên từ thiết bị, chọn từ ảnh mẫu hoặc dán đường dẫn URL</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-xl hover:bg-slate-100 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6 max-h-[75vh] overflow-y-auto">
              {/* Preview Circle */}
              <div className="flex flex-col items-center justify-center p-4 bg-slate-50 rounded-2xl border border-dashed border-slate-200 text-center">
                <div className="relative mb-2">
                  <img
                    src={selectedAvatarUrl}
                    alt="Xem trước ảnh đại diện"
                    className="w-24 h-24 rounded-full object-cover ring-4 ring-blue-500/30 shadow-lg"
                  />
                  <span className="absolute bottom-1 right-1 w-5 h-5 rounded-full bg-emerald-500 border-2 border-white shadow-xs" />
                </div>
                <span className="text-xs font-bold text-slate-800">Xem trước ảnh đại diện hiển thị</span>
                <span className="text-[11px] text-slate-400 mt-0.5">Sẽ hiển thị trên thanh Header và danh mục tài khoản</span>
              </div>

              {/* Option 1: Upload from Computer */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  1. Tải ảnh trực tiếp từ máy tính
                </label>
                <input
                  type="file"
                  ref={fileInputRef}
                  onChange={handleFileUpload}
                  accept="image/png,image/jpeg,image/webp,image/gif"
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="w-full py-3 px-4 border-2 border-dashed border-blue-200 hover:border-blue-500 bg-blue-50/40 hover:bg-blue-50/70 rounded-2xl text-blue-700 text-xs font-semibold flex items-center justify-center gap-2.5 transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4 text-blue-600" />
                  <span>Chọn tệp ảnh từ máy của bạn (PNG, JPG, WEBP tối đa 5MB)</span>
                </button>
              </div>

              {/* Option 2: Choose from Presets */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  2. Hoặc chọn nhanh từ bộ sưu tập ảnh đại diện mẫu
                </label>
                <div className="grid grid-cols-4 gap-3">
                  {PRESET_AVATARS.map((url, idx) => {
                    const isSelected = selectedAvatarUrl === url;
                    return (
                      <div
                        key={idx}
                        onClick={() => setSelectedAvatarUrl(url)}
                        className={`relative rounded-2xl p-1 cursor-pointer transition-all ${
                          isSelected
                            ? 'ring-3 ring-blue-600 scale-105 shadow-md'
                            : 'hover:opacity-85 hover:scale-102 ring-1 ring-slate-200'
                        }`}
                      >
                        <img
                          src={url}
                          alt={`Avatar mẫu ${idx + 1}`}
                          className="w-full h-16 rounded-xl object-cover"
                        />
                        {isSelected && (
                          <div className="absolute -top-1 -right-1 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
                            <Check className="w-3 h-3 stroke-[3]" />
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Option 3: Image URL */}
              <div>
                <label className="block text-xs font-bold text-slate-800 mb-2">
                  3. Hoặc dán đường dẫn ảnh trực tuyến (URL)
                </label>
                <form onSubmit={handleApplyCustomUrl} className="flex gap-2">
                  <div className="relative flex-1">
                    <ImageIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                    <input
                      type="url"
                      placeholder="https://example.com/my-photo.jpg"
                      value={customUrl}
                      onChange={(e) => setCustomUrl(e.target.value)}
                      className="w-full text-xs pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:border-blue-500 font-mono"
                    />
                  </div>
                  <button
                    type="submit"
                    className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer"
                  >
                    Áp dụng
                  </button>
                </form>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="p-4 sm:p-6 bg-slate-50 border-t border-slate-100 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setShowAvatarModal(false)}
                className="px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-200/60 rounded-xl transition-colors cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                onClick={handleSaveAvatar}
                disabled={uploadingAvatar}
                className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold rounded-xl shadow-xs transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                {uploadingAvatar ? (
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                <span>{uploadingAvatar ? 'Đang lưu ảnh...' : 'Lưu ảnh đại diện mới'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
