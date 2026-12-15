import React, { useState, useEffect } from 'react';
import {
  Settings,
  User,
  Bell,
  Shield,
  Save,
  CheckCircle2,
  Lock,
  Smartphone,
  Mail,
  MapPin
} from 'lucide-react';
import { useParentProfile } from '../hooks/useParentProfile';
import { parentApi } from '../services/parentApi';
import { ParentNotificationPreferences } from '../types/parent.types';

const PROFILE_OVERRIDE_KEY = 'soms_parent_profile_settings_v1';

export const ParentSettingsPage: React.FC = () => {
  const { profile } = useParentProfile();
  const [activeTab, setActiveTab] = useState<'profile' | 'notifications' | 'security'>('profile');

  // Editable Parent Profile
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [occupation, setOccupation] = useState('');

  // Notification Preferences (synced with real backend API)
  const [prefs, setPrefs] = useState<ParentNotificationPreferences>({
    receiveFeeAlerts: true,
    receiveProcedureAlerts: true,
    receiveAcademicAlerts: true,
    receiveActivityAlerts: true,
    enableWebRealtime: true,
    enableEmailDigest: true,
    enableZaloSmsUrgent: true
  });
  const [isSavingPrefs, setIsSavingPrefs] = useState(false);

  // Password Change
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  useEffect(() => {
    try {
      const saved = localStorage.getItem(PROFILE_OVERRIDE_KEY);
      const parsed = saved ? JSON.parse(saved) : null;
      setFullName(parsed?.fullName || profile?.fullName || '');
      setPhone(parsed?.phone || profile?.phone || '');
      setEmail(parsed?.email || profile?.email || '');
      setAddress(parsed?.address || profile?.address || '');
      setOccupation(parsed?.occupation || 'Kỹ sư / Phụ huynh');
    } catch {
      setFullName(profile?.fullName || '');
      setPhone(profile?.phone || '');
      setEmail(profile?.email || '');
      setAddress(profile?.address || '');
    }
  }, [profile]);

  useEffect(() => {
    let active = true;
    parentApi
      .getNotificationPreferences()
      .then((data) => {
        if (active && data) setPrefs(data);
      })
      .catch(() => {
        // Keep defaults
      });
    return () => {
      active = false;
    };
  }, []);

  const [isSavingProfile, setIsSavingProfile] = useState(false);
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSavingProfile(true);
    try {
      await parentApi.updateMyProfile({ fullName: fullName.trim(), phone: phone.trim() });
      try {
        localStorage.setItem(
          PROFILE_OVERRIDE_KEY,
          JSON.stringify({ fullName: fullName.trim(), phone: phone.trim(), email, address, occupation })
        );
      } catch {
        // ignore
      }
      showToast('Đã cập nhật thông tin liên hệ của Phụ huynh vào hệ thống!');
    } catch (err: any) {
      showToast(err?.message || 'Không thể lưu thông tin lúc này. Vui lòng thử lại.');
    } finally {
      setIsSavingProfile(false);
    }
  };

  const handleSavePreferences = async () => {
    setIsSavingPrefs(true);
    try {
      const saved = await parentApi.updateNotificationPreferences(prefs);
      setPrefs(saved);
      showToast('Đã cập nhật cấu hình kênh nhận thông báo!');
    } catch {
      showToast('Không thể lưu cấu hình thông báo lên máy chủ.');
    } finally {
      setIsSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    if (!currentPassword || !newPassword) {
      setPasswordError('Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.');
      return;
    }
    if (newPassword.length < 8) {
      setPasswordError('Mật khẩu mới phải có ít nhất 8 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setPasswordError('Xác nhận mật khẩu mới không khớp.');
      return;
    }
    setIsChangingPassword(true);
    try {
      await parentApi.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      showToast('Đã cập nhật mật khẩu tài khoản Phụ huynh thành công!');
    } catch (err: any) {
      setPasswordError(err?.message || 'Mật khẩu hiện tại không đúng hoặc không thể cập nhật.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Banner */}
      <div className="bg-gradient-to-r from-slate-800 via-blue-900 to-indigo-900 rounded-3xl p-6 sm:p-7 text-white shadow-md flex items-center gap-4">
        <div className="w-14 h-14 rounded-2xl bg-white/15 border border-white/20 flex items-center justify-center shrink-0">
          <Settings className="w-7 h-7 text-sky-300" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl font-black tracking-tight">Tài khoản &amp; Bảo mật Phụ huynh</h1>
          <p className="text-xs sm:text-sm text-blue-100 mt-1">
            Cập nhật thông tin liên hệ, tùy chỉnh kênh nhận thông báo khẩn và bảo mật phiên đăng nhập.
          </p>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex flex-wrap gap-2">
        {[
          { id: 'profile', label: 'Thông tin Phụ huynh', icon: User },
          { id: 'notifications', label: 'Kênh nhận thông báo', icon: Bell },
          { id: 'security', label: 'Mật khẩu & Thiết bị', icon: Shield }
        ].map((t) => {
          const Icon = t.icon;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-4 py-2.5 rounded-xl text-xs font-bold inline-flex items-center gap-2 transition-all cursor-pointer ${
                activeTab === t.id
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: Profile */}
      {activeTab === 'profile' && (
        <form onSubmit={handleSaveProfile} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5 max-w-3xl">
          <h2 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100">
            Thông tin cá nhân &amp; Liên hệ khẩn cấp
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Họ và tên Phụ huynh</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Số điện thoại liên hệ</label>
              <div className="relative">
                <Smartphone className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="tel"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 font-mono"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Email nhận bảng điểm &amp; biên lai</label>
              <div className="relative">
                <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1.5">Nghề nghiệp / Đơn vị công tác</label>
              <input
                type="text"
                value={occupation}
                onChange={(e) => setOccupation(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block font-bold text-slate-700 mb-1.5">Địa chỉ liên hệ</label>
              <div className="relative">
                <MapPin className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={isSavingProfile}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingProfile ? 'Đang lưu...' : 'Lưu thay đổi'}</span>
            </button>
          </div>
        </form>
      )}

      {/* Tab 2: Notifications */}
      {activeTab === 'notifications' && (
        <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-5 max-w-3xl">
          <h2 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100">
            Cấu hình kênh nhận thông báo từ Nhà trường
          </h2>

          <div className="divide-y divide-slate-100 text-xs">
            {[
              { key: 'receiveAcademicAlerts', title: 'Cảnh báo Học tập & Điểm số', desc: 'Nhận thông báo khi có điểm kiểm tra mới hoặc nhận xét của GVBM.' },
              { key: 'receiveFeeAlerts', title: 'Thông báo Học phí & Biên lai', desc: 'Nhắc hạn đóng học phí và gửi biên lai điện tử ngay khi gạch nợ.' },
              { key: 'receiveProcedureAlerts', title: 'Thủ tục & Đơn cần ký xác nhận', desc: 'Báo ngay khi con gửi đơn xin nghỉ, hoãn thi hoặc phúc khảo cần phụ huynh ký.' },
              { key: 'receiveActivityAlerts', title: 'Thông báo Sự kiện & Họp phụ huynh', desc: 'Lịch họp PHHS, hoạt động ngoại khóa và ngày lễ của nhà trường.' },
              { key: 'enableWebRealtime', title: 'Thông báo trực tiếp trên trình duyệt (Realtime)', desc: 'Hiển thị banner tức thì khi đang mở Cổng Phụ huynh.' },
              { key: 'enableEmailDigest', title: 'Gửi báo cáo tổng hợp qua Email', desc: 'Nhận tóm tắt chuyên cần và điểm số cuối mỗi tuần.' },
              { key: 'enableZaloSmsUrgent', title: 'Nhận tin nhắn khẩn qua Zalo / SMS', desc: 'Cảnh báo ngay khi con vắng không phép hoặc có sự cố y tế.' }
            ].map((item) => {
              const k = item.key as keyof ParentNotificationPreferences;
              return (
                <label key={item.key} className="py-3.5 flex items-center justify-between gap-4 cursor-pointer">
                  <div>
                    <div className="font-bold text-slate-900">{item.title}</div>
                    <div className="text-[11px] text-slate-500 mt-0.5">{item.desc}</div>
                  </div>
                  <input
                    type="checkbox"
                    checked={Boolean(prefs[k])}
                    onChange={(e) => setPrefs((prev) => ({ ...prev, [k]: e.target.checked }))}
                    className="w-4 h-4 rounded accent-blue-600 cursor-pointer shrink-0"
                  />
                </label>
              );
            })}
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="button"
              disabled={isSavingPrefs}
              onClick={handleSavePreferences}
              className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold text-xs inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
            >
              <Save className="w-4 h-4" />
              <span>{isSavingPrefs ? 'Đang lưu...' : 'Lưu cấu hình thông báo'}</span>
            </button>
          </div>
        </div>
      )}

      {/* Tab 3: Security */}
      {activeTab === 'security' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-4xl">
          <form onSubmit={handleChangePassword} className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4 text-xs">
            <h2 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
              <Lock className="w-4 h-4 text-blue-600" />
              <span>Đổi mật khẩu đăng nhập</span>
            </h2>

            {passwordError && (
              <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-semibold">
                {passwordError}
              </div>
            )}

            <div>
              <label className="block font-bold text-slate-700 mb-1">Mật khẩu hiện tại</label>
              <input
                type="password"
                value={currentPassword}
                onChange={(e) => setCurrentPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Mật khẩu mới (tối thiểu 8 ký tự)</label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label className="block font-bold text-slate-700 mb-1">Xác nhận mật khẩu mới</label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500"
              />
            </div>

            <button
              type="submit"
              disabled={isChangingPassword}
              className="w-full py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-bold cursor-pointer"
            >
              {isChangingPassword ? 'Đang cập nhật...' : 'Cập nhật mật khẩu'}
            </button>
          </form>

          <div className="bg-white rounded-2xl border border-slate-200/80 p-6 shadow-2xs space-y-4 text-xs">
            <h2 className="text-base font-extrabold text-slate-900 pb-3 border-b border-slate-100 flex items-center gap-2">
              <Shield className="w-4 h-4 text-emerald-600" />
              <span>Phiên đăng nhập hiện tại</span>
            </h2>
            <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="font-bold text-slate-900">Thiết bị đang truy cập</span>
                <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                  An toàn
                </span>
              </div>
              <p className="text-[11px] text-slate-600 break-all">{navigator.userAgent}</p>
              <p className="text-[11px] text-slate-500">
                Thời gian truy cập: <strong>{new Date().toLocaleString('vi-VN')}</strong>
              </p>
            </div>
          </div>
        </div>
      )}

      {toastMsg && (
        <div className="fixed bottom-6 right-6 z-50 bg-slate-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-semibold flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
          <span>{toastMsg}</span>
        </div>
      )}
    </div>
  );
};
