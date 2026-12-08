import React, { useState, useEffect } from 'react';
import {
  X,
  Bell,
  Mail,
  Smartphone,
  MessageCircle,
  Moon,
  Clock,
  CheckCircle,
  ShieldCheck,
  Save,
  Volume2,
  Calendar,
  Award,
  UserCheck,
  CreditCard,
  Flag
} from 'lucide-react';
import { StudentNotificationPreferences, UpdateNotificationPreferencesInput } from '../types/student.types';
import { studentApi } from '../services/studentApi';

interface NotificationSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationSettingsModal: React.FC<NotificationSettingsModalProps> = ({
  isOpen,
  onClose
}) => {
  const [loading, setLoading] = useState<boolean>(true);
  const [saving, setSaving] = useState<boolean>(false);
  const [saveSuccess, setSaveSuccess] = useState<boolean>(false);

  // Preference states
  const [inAppPopup, setInAppPopup] = useState<boolean>(true);
  const [inAppSound, setInAppSound] = useState<boolean>(true);
  const [emailEnabled, setEmailEnabled] = useState<boolean>(true);
  const [emailFrequency, setEmailFrequency] = useState<'instant_urgent' | 'daily' | 'weekly' | 'off'>('instant_urgent');
  const [smsEnabled, setSmsEnabled] = useState<boolean>(false);
  const [zaloEnabled, setZaloEnabled] = useState<boolean>(true);

  // Category subscriptions
  const [subExams, setSubExams] = useState<boolean>(true);
  const [subGrades, setSubGrades] = useState<boolean>(true);
  const [subAttendance, setSubAttendance] = useState<boolean>(true);
  const [subFees, setSubFees] = useState<boolean>(true);
  const [subActivities, setSubActivities] = useState<boolean>(true);

  // Quiet hours
  const [quietHoursEnabled, setQuietHoursEnabled] = useState<boolean>(true);
  const [quietHoursStart, setQuietHoursStart] = useState<string>('22:00');
  const [quietHoursEnd, setQuietHoursEnd] = useState<string>('06:00');

  useEffect(() => {
    if (!isOpen) {
      setSaveSuccess(false);
      return;
    }

    let isMounted = true;
    setLoading(true);
    studentApi.getNotificationPreferences()
      .then((pref: StudentNotificationPreferences) => {
        if (!isMounted) return;
        setInAppPopup(pref.inAppPopupEnabled);
        setInAppSound(pref.inAppSoundEnabled);
        setEmailEnabled(pref.emailNotificationEnabled);
        setEmailFrequency(pref.emailDigestFrequency || 'instant_urgent');
        setSmsEnabled(pref.smsNotificationEnabled);
        setZaloEnabled(pref.zaloNotificationEnabled);
        setSubExams(pref.subscribeExams);
        setSubGrades(pref.subscribeGrades);
        setSubAttendance(pref.subscribeAttendance);
        setSubFees(pref.subscribeFees);
        setSubActivities(pref.subscribeActivities);
        setQuietHoursEnabled(pref.quietHoursEnabled);
        setQuietHoursStart(pref.quietHoursStart || '22:00');
        setQuietHoursEnd(pref.quietHoursEnd || '06:00');
      })
      .catch((err) => {
        console.error('Error fetching notification preferences', err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [isOpen]);

  if (!isOpen) return null;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    const payload: UpdateNotificationPreferencesInput = {
      inAppPopupEnabled: inAppPopup,
      inAppSoundEnabled: inAppSound,
      emailNotificationEnabled: emailEnabled,
      emailDigestFrequency: emailFrequency,
      smsNotificationEnabled: smsEnabled,
      zaloNotificationEnabled: zaloEnabled,
      subscribeExams: subExams,
      subscribeGrades: subGrades,
      subscribeAttendance: subAttendance,
      subscribeFees: subFees,
      subscribeActivities: subActivities,
      quietHoursEnabled,
      quietHoursStart,
      quietHoursEnd
    };

    try {
      await studentApi.updateNotificationPreferences(payload);
      setSaveSuccess(true);
      setTimeout(() => {
        setSaveSuccess(false);
        onClose();
      }, 1200);
    } catch (err) {
      console.error('Failed to update notification preferences', err);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/50 backdrop-blur-xs animate-fade-in overflow-y-auto font-['Plus_Jakarta_Sans',sans-serif]">
      <div className="bg-white rounded-3xl shadow-2xl border border-slate-200/90 w-full max-w-xl overflow-hidden animate-zoom-in my-auto">
        {/* Header */}
        <div className="px-6 py-4.5 bg-gradient-to-r from-blue-700 via-indigo-700 to-indigo-800 text-white flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-white/15 flex items-center justify-center backdrop-blur-xs shadow-inner">
              <Bell className="w-5 h-5 text-amber-300" />
            </div>
            <div>
              <h3 className="font-extrabold text-base">Cài Đặt Nhận Thông Báo</h3>
              <p className="text-xs text-blue-100">Tùy biến kênh thông báo, tần suất & chế độ không làm phiền</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Content Body */}
        {loading ? (
          <div className="p-12 text-center text-slate-500">
            <div className="w-8 h-8 border-3 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
            <p className="text-xs font-medium">Đang tải cài đặt thông báo cá nhân...</p>
          </div>
        ) : (
          <form onSubmit={handleSave} className="p-6 space-y-6 max-h-[75vh] overflow-y-auto text-xs">
            {/* 1. Kênh Thông Báo */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <Smartphone className="w-4 h-4 text-indigo-600" />
                <span>Kênh tiếp nhận thông báo</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {/* In-app Popup */}
                <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-all flex items-start justify-between">
                  <div className="space-y-1 pr-2">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Bell className="w-3.5 h-3.5 text-blue-600" />
                      <span>Thông báo trên Web</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Chuông đỏ & popup thông báo khi đăng nhập</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer mt-0.5">
                    <input
                      type="checkbox"
                      checked={inAppPopup}
                      onChange={(e) => setInAppPopup(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {/* Sound */}
                <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-all flex items-start justify-between">
                  <div className="space-y-1 pr-2">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Volume2 className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Âm thanh thông báo</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Phát âm báo ding khi có thông báo quan trọng</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer mt-0.5">
                    <input
                      type="checkbox"
                      checked={inAppSound}
                      onChange={(e) => setInAppSound(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {/* Zalo OA */}
                <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-all flex items-start justify-between">
                  <div className="space-y-1 pr-2">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <MessageCircle className="w-3.5 h-3.5 text-blue-500" />
                      <span>Zalo Official Account</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Gửi tin nhắn qua Zalo của Học sinh & Phụ huynh</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer mt-0.5">
                    <input
                      type="checkbox"
                      checked={zaloEnabled}
                      onChange={(e) => setZaloEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {/* SMS Brandname */}
                <div className="p-3 rounded-2xl border border-slate-200 bg-slate-50/60 hover:bg-white transition-all flex items-start justify-between">
                  <div className="space-y-1 pr-2">
                    <div className="font-semibold text-slate-800 flex items-center gap-1.5">
                      <Smartphone className="w-3.5 h-3.5 text-purple-600" />
                      <span>SMS Brandname</span>
                    </div>
                    <p className="text-[11px] text-slate-500">Tin nhắn khẩn cấp về SĐT đã đăng ký</p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer mt-0.5">
                    <input
                      type="checkbox"
                      checked={smsEnabled}
                      onChange={(e) => setSmsEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>
              </div>

              {/* Email Options */}
              <div className="p-3.5 rounded-2xl border border-slate-200 bg-slate-50/80 space-y-2.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-amber-600" />
                    <div>
                      <span className="font-semibold text-slate-800">Email thông báo (minhanh.hs@thpt.edu.vn)</span>
                      <p className="text-[11px] text-slate-500">Gửi văn bản thông báo đính kèm về hộp thư điện tử</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailEnabled}
                      onChange={(e) => setEmailEnabled(e.target.checked)}
                      className="sr-only peer"
                    />
                    <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                  </label>
                </div>

                {emailEnabled && (
                  <div className="pt-2 border-t border-slate-200/70 flex items-center justify-between gap-3">
                    <span className="text-slate-600 font-medium">Tần suất gửi Email:</span>
                    <select
                      value={emailFrequency}
                      onChange={(e) => setEmailFrequency(e.target.value as any)}
                      className="px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs focus:ring-2 focus:ring-indigo-500 font-medium"
                    >
                      <option value="instant_urgent">Gửi ngay khi có tin khẩn cấp / quan trọng</option>
                      <option value="daily">Bản tin tổng hợp mỗi ngày (17:30)</option>
                      <option value="weekly">Bản tin tuần (Sáng thứ Hai)</option>
                      <option value="off">Tắt gửi định kỳ</option>
                    </select>
                  </div>
                )}
              </div>
            </div>

            {/* 2. Danh mục đăng ký nhận tin */}
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-slate-900 font-bold text-sm">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Chủ đề & Danh mục quan tâm</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {/* Exams */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={subExams}
                    onChange={(e) => setSubExams(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <Calendar className="w-3.5 h-3.5 text-blue-600" />
                    <span className="font-medium text-slate-800">Lịch thi & Khảo thí</span>
                  </div>
                </label>

                {/* Grades */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={subGrades}
                    onChange={(e) => setSubGrades(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <Award className="w-3.5 h-3.5 text-purple-600" />
                    <span className="font-medium text-slate-800">Điểm số & Xếp loại</span>
                  </div>
                </label>

                {/* Attendance */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={subAttendance}
                    onChange={(e) => setSubAttendance(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <UserCheck className="w-3.5 h-3.5 text-emerald-600" />
                    <span className="font-medium text-slate-800">Điểm danh & Nề nếp</span>
                  </div>
                </label>

                {/* Fees */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors">
                  <input
                    type="checkbox"
                    checked={subFees}
                    onChange={(e) => setSubFees(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <CreditCard className="w-3.5 h-3.5 text-amber-600" />
                    <span className="font-medium text-slate-800">Học phí & Các khoản thu</span>
                  </div>
                </label>

                {/* Activities */}
                <label className="flex items-center gap-2.5 p-2.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 cursor-pointer transition-colors sm:col-span-2">
                  <input
                    type="checkbox"
                    checked={subActivities}
                    onChange={(e) => setSubActivities(e.target.checked)}
                    className="w-4 h-4 rounded text-indigo-600 focus:ring-indigo-500 border-slate-300"
                  />
                  <div className="flex items-center gap-2 flex-1">
                    <Flag className="w-3.5 h-3.5 text-rose-600" />
                    <span className="font-medium text-slate-800">Hoạt động ngoại khóa & Đoàn thanh niên</span>
                  </div>
                </label>
              </div>
            </div>

            {/* 3. Khung Giờ Không Làm Phiền (Quiet Hours) */}
            <div className="p-3.5 rounded-2xl border border-indigo-100 bg-indigo-50/40 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Moon className="w-4 h-4 text-indigo-700" />
                  <div>
                    <span className="font-bold text-slate-900">Giờ yên tĩnh (Không làm phiền)</span>
                    <p className="text-[11px] text-slate-600">Tắt chuông và thông báo đẩy trong khung giờ nghỉ ngơi</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    checked={quietHoursEnabled}
                    onChange={(e) => setQuietHoursEnabled(e.target.checked)}
                    className="sr-only peer"
                  />
                  <div className="w-9 h-5 bg-slate-300 peer-focus:outline-hidden rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-indigo-600"></div>
                </label>
              </div>

              {quietHoursEnabled && (
                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-indigo-100/80">
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" /> Bắt đầu từ:
                    </label>
                    <input
                      type="time"
                      value={quietHoursStart}
                      onChange={(e) => setQuietHoursStart(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                  <div>
                    <label className="block text-slate-600 text-[11px] font-medium mb-1 flex items-center gap-1">
                      <Clock className="w-3 h-3 text-slate-400" /> Đến hết lúc:
                    </label>
                    <input
                      type="time"
                      value={quietHoursEnd}
                      onChange={(e) => setQuietHoursEnd(e.target.value)}
                      className="w-full px-3 py-1.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-xs font-semibold focus:ring-2 focus:ring-indigo-500"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Save Status / Success alert */}
            {saveSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center gap-2 text-emerald-800 animate-in fade-in">
                <CheckCircle className="w-4 h-4 text-emerald-600 shrink-0" />
                <span className="font-semibold text-xs">Đã lưu cấu hình thông báo thành công!</span>
              </div>
            )}

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-2 border-t border-slate-200">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-semibold transition-colors cursor-pointer"
              >
                Đóng
              </button>
              <button
                type="submit"
                disabled={saving}
                className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 active:scale-98 text-white font-bold flex items-center gap-1.5 shadow-md shadow-indigo-600/20 transition-all cursor-pointer disabled:opacity-60"
              >
                {saving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                    <span>Đang lưu...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu cài đặt</span>
                  </>
                )}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
