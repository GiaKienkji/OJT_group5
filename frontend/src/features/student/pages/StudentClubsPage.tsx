import React, { useState, useEffect, useMemo } from 'react';
import {
  Trophy,
  Users,
  Calendar,
  MapPin,
  Clock,
  CheckCircle2,
  Plus,
  LogOut,
  Sparkles,
  Award,
  Search
} from 'lucide-react';
import { studentToast } from '../components/StudentFeedbackHost';

interface SchoolClub {
  id: string;
  name: string;
  category: 'STEM' | 'Thể thao' | 'Học thuật' | 'Nghệ thuật' | 'Tình nguyện';
  schedule: string;
  location: string;
  advisor: string;
  membersCount: number;
  maxMembers: number;
  pointsPerSemester: number;
  description: string;
  nextActivity: string;
}

const SCHOOL_CLUBS: SchoolClub[] = [
  {
    id: 'club-robotics',
    name: 'CLB Robotics & Trí tuệ nhân tạo (STEM)',
    category: 'STEM',
    schedule: 'Chiều Thứ 7 (14:00 – 16:30)',
    location: 'Phòng Lab STEM – Tầng 3 Nhà B',
    advisor: 'Thầy Nguyễn Văn An',
    membersCount: 38,
    maxMembers: 45,
    pointsPerSemester: 15,
    description: 'Lập trình Arduino, thiết kế robot tự hành, thực hành AI và tham gia giải đấu Robotics cấp Thành phố.',
    nextActivity: 'Workshop lắp ráp xe dò line bằng cảm biến hồng ngoại (13/12/2026)'
  },
  {
    id: 'club-english',
    name: 'CLB Tiếng Anh & Tranh biện (Debate)',
    category: 'Học thuật',
    schedule: 'Chiều Thứ 5 (16:15 – 17:45)',
    location: 'Phòng Lab Ngoại ngữ – Nhà A',
    advisor: 'Cô Phạm Minh Thư',
    membersCount: 44,
    maxMembers: 50,
    pointsPerSemester: 12,
    description: 'Rèn luyện kỹ năng thuyết trình, phản biện tiếng Anh học thuật và giao lưu với các trường THPT trong khu vực.',
    nextActivity: 'Mini Debate: AI in Modern High Schools (10/12/2026)'
  },
  {
    id: 'club-basketball',
    name: 'CLB Bóng rổ THPT',
    category: 'Thể thao',
    schedule: 'Chiều Thứ 3 & Chủ Nhật (16:00 – 17:30)',
    location: 'Sân bóng rổ – Khu Thể chất',
    advisor: 'Thầy Lê Minh Đức',
    membersCount: 32,
    maxMembers: 40,
    pointsPerSemester: 10,
    description: 'Tập luyện thể lực, kỹ thuật ném rổ, chiến thuật thi đấu 3x3 và 5x5 chuẩn bị cho Hội khỏe Phù Đổng.',
    nextActivity: 'Trận giao hữu giữa khối 11 và khối 12 (14/12/2026)'
  },
  {
    id: 'club-media',
    name: 'CLB Truyền thông & Nhiếp ảnh',
    category: 'Nghệ thuật',
    schedule: 'Sáng Chủ Nhật (08:30 – 10:30)',
    location: 'Phòng Sinh hoạt Đoàn – Nhà C',
    advisor: 'Cô Lê Thị Mai',
    membersCount: 29,
    maxMembers: 35,
    pointsPerSemester: 12,
    description: 'Chụp ảnh sự kiện nhà trường, thiết kế ấn phẩm truyền thông, dựng video ngắn và viết bài cho bản tin SOMS.',
    nextActivity: 'Lên kịch bản phóng sự ảnh Lễ sơ kết Học kỳ I (14/12/2026)'
  },
  {
    id: 'club-volunteer',
    name: 'Đội Thanh niên Tình nguyện Xanh',
    category: 'Tình nguyện',
    schedule: 'Sáng Thứ 7 (08:00 – 10:30)',
    location: 'Sân trường & Cộng đồng',
    advisor: 'BCH Đoàn Trường',
    membersCount: 52,
    maxMembers: 60,
    pointsPerSemester: 15,
    description: 'Tổ chức chiến dịch bảo vệ môi trường, quyên góp sách giáo khoa, hỗ trợ các hoạt động thiện nguyện địa phương.',
    nextActivity: 'Chiến dịch Đổi giấy vụn lấy cây xanh đợt 2 (19/12/2026)'
  }
];

const JOINED_KEY = 'soms_student_joined_clubs';

export const StudentClubsPage: React.FC = () => {
  const [joinedIds, setJoinedIds] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem(JOINED_KEY);
      return saved ? JSON.parse(saved) : ['club-robotics'];
    } catch {
      return ['club-robotics'];
    }
  });
  const [activeTab, setActiveTab] = useState<'all' | 'mine' | 'schedule'>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');

  useEffect(() => {
    try {
      localStorage.setItem(JOINED_KEY, JSON.stringify(joinedIds));
    } catch {
      // ignore
    }
  }, [joinedIds]);

  const myClubs = useMemo(
    () => SCHOOL_CLUBS.filter((c) => joinedIds.includes(c.id)),
    [joinedIds]
  );

  const totalActivityPoints = useMemo(
    () => myClubs.reduce((sum, c) => sum + c.pointsPerSemester, 0),
    [myClubs]
  );

  const filteredClubs = useMemo(() => {
    const base = activeTab === 'mine' ? myClubs : SCHOOL_CLUBS;
    return base.filter((c) => {
      if (categoryFilter !== 'all' && c.category !== categoryFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.description.toLowerCase().includes(q) ||
          c.advisor.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [activeTab, myClubs, categoryFilter, searchQuery]);

  const handleToggleJoin = (club: SchoolClub) => {
    const isJoined = joinedIds.includes(club.id);
    if (isJoined) {
      setJoinedIds((prev) => prev.filter((id) => id !== club.id));
      studentToast(`Đã rời khỏi ${club.name}.`, 'info');
    } else {
      if (joinedIds.length >= 3) {
        studentToast('Mỗi học sinh chỉ nên tham gia tối đa 3 CLB trong một học kỳ để đảm bảo việc học.', 'warning');
        return;
      }
      setJoinedIds((prev) => [...prev, club.id]);
      studentToast(`Đăng ký tham gia ${club.name} thành công!`, 'success');
    }
  };

  return (
    <div className="space-y-6 font-['Plus_Jakarta_Sans',sans-serif]">
      {/* Banner */}
      <div className="bg-gradient-to-r from-amber-500 via-orange-500 to-rose-600 rounded-3xl p-6 sm:p-7 text-white shadow-md flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-white/15 backdrop-blur-xs border border-white/20 flex items-center justify-center shrink-0">
            <Trophy className="w-7 h-7 text-amber-100" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black tracking-tight">Câu lạc bộ &amp; Hoạt động ngoại khóa</h1>
            <p className="text-xs sm:text-sm text-amber-50 mt-1">
              Đăng ký tham gia CLB yêu thích, theo dõi lịch sinh hoạt và tích lũy điểm rèn luyện phong trào.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-3 self-start md:self-auto">
          <div className="px-3.5 py-2 rounded-xl bg-white/15 border border-white/20 text-xs font-bold flex items-center gap-1.5">
            <Users className="w-4 h-4" />
            <span>Đã tham gia: {myClubs.length}/3 CLB</span>
          </div>
          <div className="px-3.5 py-2 rounded-xl bg-white/15 border border-white/20 text-xs font-bold flex items-center gap-1.5">
            <Award className="w-4 h-4 text-amber-200" />
            <span>+{totalActivityPoints} điểm RL</span>
          </div>
        </div>
      </div>

      {/* Tabs & Search */}
      <div className="bg-white rounded-2xl border border-slate-100 p-4 shadow-2xs flex flex-col lg:flex-row items-stretch lg:items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { id: 'all', label: `Tất cả CLB (${SCHOOL_CLUBS.length})` },
            { id: 'mine', label: `CLB của tôi (${myClubs.length})` },
            { id: 'schedule', label: 'Lịch sinh hoạt & Điểm RL' }
          ].map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as any)}
              className={`px-3.5 py-2 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                activeTab === t.id
                  ? 'bg-orange-500 text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {activeTab !== 'schedule' && (
          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 bg-white focus:outline-none focus:border-orange-500 cursor-pointer"
            >
              <option value="all">Tất cả lĩnh vực</option>
              <option value="STEM">STEM</option>
              <option value="Học thuật">Học thuật</option>
              <option value="Thể thao">Thể thao</option>
              <option value="Nghệ thuật">Nghệ thuật</option>
              <option value="Tình nguyện">Tình nguyện</option>
            </select>

            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Tìm câu lạc bộ..."
                className="w-full sm:w-52 pl-9 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-medium focus:outline-none focus:border-orange-500"
              />
            </div>
          </div>
        )}
      </div>

      {/* Tab Content */}
      {activeTab === 'schedule' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Calendar className="w-4 h-4 text-orange-500" />
              <span>Lịch sinh hoạt sắp tới của các CLB đã tham gia</span>
            </h2>
            {myClubs.length === 0 ? (
              <p className="text-xs text-slate-500 py-6 text-center">
                Em chưa đăng ký CLB nào. Hãy chuyển sang tab "Tất cả CLB" để tham gia nhé!
              </p>
            ) : (
              <div className="space-y-3">
                {myClubs.map((c) => (
                  <div key={c.id} className="p-4 rounded-2xl bg-orange-50/50 border border-orange-100 space-y-1.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-extrabold text-slate-900">{c.name}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 font-bold text-[10px]">
                        +{c.pointsPerSemester} điểm RL
                      </span>
                    </div>
                    <p className="text-orange-800 font-semibold">{c.nextActivity}</p>
                    <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-600 pt-1">
                      <span className="inline-flex items-center gap-1"><Clock className="w-3.5 h-3.5 text-orange-500" />{c.schedule}</span>
                      <span className="inline-flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-orange-500" />{c.location}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-2xs space-y-4">
            <h2 className="text-sm sm:text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <span>Tổng kết điểm rèn luyện ngoại khóa</span>
            </h2>
            <div className="p-4 rounded-2xl bg-gradient-to-br from-amber-50 to-orange-50 border border-amber-200 text-center space-y-1">
              <div className="text-xs font-semibold text-amber-800">Điểm dự kiến Học kỳ I</div>
              <div className="text-3xl font-black text-orange-600">{totalActivityPoints} / 30</div>
              <div className="text-[11px] text-slate-600">
                {totalActivityPoints >= 15 ? 'Đạt mức Tích cực (Xếp loại Rèn luyện Tốt)' : 'Nên tham gia thêm ít nhất 1 CLB'}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filteredClubs.map((club) => {
            const isJoined = joinedIds.includes(club.id);
            return (
              <div
                key={club.id}
                className="bg-white rounded-2xl border border-slate-100 hover:border-orange-300 p-5 shadow-2xs hover:shadow-md transition-all flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="px-2.5 py-0.5 rounded-lg bg-orange-50 text-orange-700 border border-orange-200 text-[11px] font-extrabold">
                      {club.category}
                    </span>
                    <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2.5 py-0.5 rounded-full border border-emerald-200">
                      +{club.pointsPerSemester} điểm RL / kỳ
                    </span>
                  </div>

                  <div>
                    <h3 className="text-sm sm:text-base font-extrabold text-slate-900">{club.name}</h3>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">{club.description}</p>
                  </div>

                  <div className="space-y-1.5 text-[11px] text-slate-600 bg-slate-50 p-3 rounded-xl border border-slate-100">
                    <div className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5 text-orange-500 shrink-0" /><span><strong>Lịch sinh hoạt:</strong> {club.schedule}</span></div>
                    <div className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5 text-orange-500 shrink-0" /><span><strong>Địa điểm:</strong> {club.location}</span></div>
                    <div className="flex items-center gap-1.5"><Users className="w-3.5 h-3.5 text-orange-500 shrink-0" /><span><strong>Phụ trách:</strong> {club.advisor} ({club.membersCount + (isJoined ? 1 : 0)}/{club.maxMembers} thành viên)</span></div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  {isJoined ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                      <span>Đang là thành viên</span>
                    </span>
                  ) : (
                    <span className="text-[11px] text-slate-500">Đang mở tuyển thành viên</span>
                  )}

                  <button
                    type="button"
                    onClick={() => handleToggleJoin(club)}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 cursor-pointer transition-colors ${
                      isJoined
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-600 border border-rose-200'
                        : 'bg-orange-500 hover:bg-orange-600 text-white shadow-xs'
                    }`}
                  >
                    {isJoined ? (
                      <>
                        <LogOut className="w-3.5 h-3.5" />
                        <span>Rời CLB</span>
                      </>
                    ) : (
                      <>
                        <Plus className="w-3.5 h-3.5" />
                        <span>Đăng ký tham gia</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
