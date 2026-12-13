import React, { useState, useEffect, useMemo } from 'react';
import {
  ShieldCheck,
  Award,
  AlertTriangle,
  HeartHandshake,
  CheckCircle2,
  Calendar,
  MessageSquare,
  Send,
  Sparkles,
  UserCheck,
  X
} from 'lucide-react';
import { useSelectedChild } from '../hooks/useSelectedChild';
import { parentApi } from '../services/parentApi';

interface ConductRecord {
  id: string;
  date: string;
  type: 'merit' | 'demerit' | 'counselor';
  title: string;
  category: string;
  pointsDelta: number;
  recordedBy: string;
  detail: string;
  parentAcknowledged?: boolean;
}

const DEFAULT_RECORDS: ConductRecord[] = [
  {
    id: 'cd-01',
    date: '06/12/2026',
    type: 'merit',
    title: 'Đạt giải Nhất cuộc thi Sáng tạo Robotics cấp Trường',
    category: 'Hoạt động STEM & Phong trào',
    pointsDelta: 5,
    recordedBy: 'BCH Đoàn Trường',
    detail: 'Học sinh tích cực dẫn dắt đội thi Robotics khối 11 hoàn thành xuất sắc sản phẩm xe tự hành dò line.',
    parentAcknowledged: true
  },
  {
    id: 'cd-02',
    date: '02/12/2026',
    type: 'merit',
    title: 'Hỗ trợ bạn cùng lớp ôn tập môn Toán trước kỳ kiểm tra',
    category: 'Tinh thần tập thể',
    pointsDelta: 3,
    recordedBy: 'Giáo viên Chủ nhiệm',
    detail: 'Nhiệt tình hướng dẫn nhóm học tập đôi bạn cùng tiến, góp phần nâng cao điểm trung bình tổ 2.',
    parentAcknowledged: false
  },
  {
    id: 'cd-03',
    date: '26/11/2026',
    type: 'demerit',
    title: 'Nhắc nhở đi muộn 10 phút đầu giờ chào cờ',
    category: 'Nề nếp & Tác phong',
    pointsDelta: -2,
    recordedBy: 'Đội Cờ Đỏ / GVCN',
    detail: 'Học sinh đến trường lúc 07:10 do tắc đường, đã nhận lỗi và cam kết đi sớm hơn vào các tuần sau.',
    parentAcknowledged: false
  },
  {
    id: 'cd-04',
    date: '19/11/2026',
    type: 'counselor',
    title: 'Ghi nhận tích cực từ Phòng Tư vấn Tâm lý Học đường',
    category: 'Tư vấn & Định hướng',
    pointsDelta: 2,
    recordedBy: 'Cô Nguyễn Lan Hương (Tư vấn học đường)',
    detail: 'Học sinh tham gia đầy đủ chuyên đề Quản lý áp lực mùa thi, tâm lý ổn định và chủ động chia sẻ định hướng khối thi đại học.',
    parentAcknowledged: true
  }
];

export const ParentConductPage: React.FC = () => {
  const { selectedChild } = useSelectedChild();
  const childId = selectedChild?.studentId || 'default';
  const storageKey = `soms_parent_conduct_ack_${childId}`;

  const [acknowledgedMap, setAcknowledgedMap] = useState<Record<string, boolean>>({});
  const [filterType, setFilterType] = useState<'all' | 'merit' | 'demerit' | 'counselor'>('all');
  const [selectedSemester, setSelectedSemester] = useState('Học kỳ I – 2026-2027');

  // Counselor / GVCN quick feedback modal
  const [isConsultModalOpen, setIsConsultModalOpen] = useState(false);
  const [consultTopic, setConsultTopic] = useState('Trao đổi về rèn luyện & tâm lý học tập');
  const [consultContent, setConsultContent] = useState('');
  const [isSendingConsult, setIsSendingConsult] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(storageKey);
      setAcknowledgedMap(saved ? JSON.parse(saved) : {});
    } catch {
      setAcknowledgedMap({});
    }
  }, [storageKey]);

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const records = useMemo(() => {
    return DEFAULT_RECORDS.map((r) => ({
      ...r,
      parentAcknowledged: acknowledgedMap[r.id] ?? r.parentAcknowledged
    }));
  }, [acknowledgedMap]);

  const filtered = useMemo(() => {
    if (filterType === 'all') return records;
    return records.filter((r) => r.type === filterType);
  }, [records, filterType]);

  const stats = useMemo(() => {
    const baseScore = 85;
    const meritPoints = records.filter((r) => r.pointsDelta > 0).reduce((s, r) => s + r.pointsDelta, 0);
    const demeritPoints = records.filter((r) => r.pointsDelta < 0).reduce((s, r) => s + r.pointsDelta, 0);
    const totalScore = Math.max(0, Math.min(100, baseScore + meritPoints + demeritPoints));
    const rank = totalScore >= 80 ? 'Tốt' : totalScore >= 65 ? 'Khá' : totalScore >= 50 ? 'Đạt' : 'Cần cố gắng';
    return {
      totalScore,
      rank,
      meritCount: records.filter((r) => r.type === 'merit').length,
      demeritCount: records.filter((r) => r.type === 'demerit').length,
      unackedCount: records.filter((r) => !r.parentAcknowledged).length
    };
  }, [records]);

  const handleAcknowledge = (id: string) => {
    const next = { ...acknowledgedMap, [id]: true };
    setAcknowledgedMap(next);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
    } catch {
      // ignore
    }
    showToast('Đã xác nhận đã nắm thông tin rèn luyện của con!');
  };

  const handleSendConsult = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedChild || !consultContent.trim()) return;
    setIsSendingConsult(true);
    try {
      await parentApi.sendTeacherMessage(
        selectedChild.studentId,
        `[Sổ Rèn luyện - ${consultTopic}] ${consultContent.trim()}`,
        't1'
      );
      setConsultContent('');
      setIsConsultModalOpen(false);
      showToast('Đã gửi trao đổi tới GVCN / Tư vấn học đường thành công!');
    } catch {
      showToast('Không thể gửi tin nhắn lúc này. Vui lòng thử lại.');
    } finally {
      setIsSendingConsult(false);
    }
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-700 rounded-3xl p-6 sm:p-7 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center shrink-0">
            <ShieldCheck className="w-7 h-7 text-amber-300" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Sổ Rèn luyện, Khen thưởng &amp; Kỷ luật</h1>
            <p className="text-xs sm:text-sm text-emerald-100 mt-1">
              Theo dõi điểm thi đua, khen thưởng, nhắc nhở nội quy và tư vấn tâm lý của{' '}
              <strong className="text-white">{selectedChild?.fullName || 'con em'}</strong>
              {selectedChild?.className ? ` (Lớp ${selectedChild.className})` : ''}.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setIsConsultModalOpen(true)}
          className="px-4 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-xs inline-flex items-center gap-1.5 shadow-sm cursor-pointer self-start md:self-auto"
        >
          <MessageSquare className="w-4 h-4" />
          <span>Trao đổi với GVCN / Tư vấn</span>
        </button>
      </div>

      {/* KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Điểm rèn luyện</div>
            <div className="text-2xl font-black text-emerald-700">{stats.totalScore}/100</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Xếp loại rèn luyện</div>
            <div className="text-2xl font-black text-blue-700">{stats.rank}</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center shrink-0">
            <Award className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Khen thưởng / Điểm cộng</div>
            <div className="text-2xl font-black text-amber-700">{stats.meritCount} lượt</div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex items-center gap-3.5">
          <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex items-center justify-center shrink-0">
            <AlertTriangle className="w-5 h-5" />
          </div>
          <div>
            <div className="text-xs text-slate-500 font-semibold">Nhắc nhở nội quy</div>
            <div className="text-2xl font-black text-rose-600">{stats.demeritCount} lượt</div>
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tất cả (${records.length})` },
            { id: 'merit', label: `Khen thưởng (${stats.meritCount})` },
            { id: 'demerit', label: `Nhắc nhở (${stats.demeritCount})` },
            { id: 'counselor', label: 'Tư vấn học đường' }
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilterType(tab.id as any)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterType === tab.id
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <select
          value={selectedSemester}
          onChange={(e) => setSelectedSemester(e.target.value)}
          className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-emerald-500 cursor-pointer"
        >
          <option>Học kỳ I – 2026-2027</option>
          <option>Học kỳ II – 2025-2026</option>
          <option>Học kỳ I – 2025-2026</option>
        </select>
      </div>

      {/* Records Timeline */}
      <div className="space-y-3">
        {filtered.map((rec) => {
          const isMerit = rec.type === 'merit';
          const isDemerit = rec.type === 'demerit';
          return (
            <div
              key={rec.id}
              className="bg-white rounded-2xl border border-slate-200/80 p-5 shadow-2xs flex flex-col md:flex-row md:items-start justify-between gap-4"
            >
              <div className="flex items-start gap-3.5 min-w-0">
                <div
                  className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                    isMerit
                      ? 'bg-amber-50 text-amber-600 border border-amber-200'
                      : isDemerit
                      ? 'bg-rose-50 text-rose-600 border border-rose-200'
                      : 'bg-indigo-50 text-indigo-600 border border-indigo-200'
                  }`}
                >
                  {isMerit ? (
                    <Award className="w-5 h-5" />
                  ) : isDemerit ? (
                    <AlertTriangle className="w-5 h-5" />
                  ) : (
                    <HeartHandshake className="w-5 h-5" />
                  )}
                </div>

                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-bold text-slate-500 inline-flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5" />
                      {rec.date}
                    </span>
                    <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-[10px] font-bold">
                      {rec.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                        rec.pointsDelta >= 0
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-rose-50 text-rose-700 border border-rose-200'
                      }`}
                    >
                      {rec.pointsDelta >= 0 ? `+${rec.pointsDelta} điểm` : `${rec.pointsDelta} điểm`}
                    </span>
                  </div>

                  <h3 className="text-sm font-extrabold text-slate-900">{rec.title}</h3>
                  <p className="text-xs text-slate-600 leading-relaxed">{rec.detail}</p>
                  <div className="text-[11px] text-slate-400 font-medium">Ghi nhận bởi: {rec.recordedBy}</div>
                </div>
              </div>

              <div className="shrink-0 flex items-center gap-2 self-end md:self-center">
                {rec.parentAcknowledged ? (
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                    <CheckCircle2 className="w-4 h-4" />
                    <span>Phụ huynh đã xem</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={() => handleAcknowledge(rec.id)}
                    className="px-3.5 py-2 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer shadow-xs"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Xác nhận đã nắm</span>
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Consult Modal */}
      {isConsultModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-100 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="text-sm font-black text-slate-900">Trao đổi với GVCN / Phòng Tư vấn</h3>
              <button
                type="button"
                onClick={() => setIsConsultModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSendConsult} className="space-y-3 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Chủ đề trao đổi</label>
                <select
                  value={consultTopic}
                  onChange={(e) => setConsultTopic(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                >
                  <option>Trao đổi về rèn luyện &amp; tâm lý học tập</option>
                  <option>Phối hợp nhắc nhở nề nếp đi học đúng giờ</option>
                  <option>Đặt lịch gặp trực tiếp chuyên viên tư vấn</option>
                </select>
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nội dung gửi nhà trường</label>
                <textarea
                  rows={4}
                  required
                  value={consultContent}
                  onChange={(e) => setConsultContent(e.target.value)}
                  placeholder="Nhập nội dung phụ huynh muốn trao đổi cùng GVCN hoặc Phòng Tư vấn học đường..."
                  className="w-full p-3 rounded-xl border border-slate-200 focus:outline-none focus:border-emerald-500"
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsConsultModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isSendingConsult}
                  className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSendingConsult ? 'Đang gửi...' : 'Gửi trao đổi'}</span>
                </button>
              </div>
            </form>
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
