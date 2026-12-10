import React, { useState, useRef, useEffect } from 'react';
import { 
  Menu, 
  Bell, 
  Search, 
  GraduationCap, 
  User, 
  LogOut, 
  School,
  ChevronDown,
  X,
  ArrowRight
} from 'lucide-react';
import { useAuth } from '../../../context/AuthContext';
import { StudentProfile, AnnouncementItem } from '../types/student.types';
import { useStudentAnnouncements } from '../context/StudentAnnouncementsContext';
import { NotificationPopover } from './NotificationPopover';

interface StudentHeaderProps {
  currentRoute: string;
  onNavigate: (route: string) => void;
  onOpenMobile: () => void;
  profile?: StudentProfile | null;
  unreadCount?: number;
}

interface QuickSearchItem {
  label: string;
  description: string;
  route: string;
  keywords: string;
}

const QUICK_SEARCH_ITEMS: QuickSearchItem[] = [
  { label: 'Khoản thu & Học phí', description: 'Công nợ, VietQR, biên lai điện tử, miễn giảm NĐ 81', route: '/student/fees', keywords: 'hoc phi khoan thu tien nop vietqr bien lai mien giam' },
  { label: 'Thời khóa biểu', description: 'Lịch học theo tuần, bài tập và tài liệu môn học', route: '/student/timetable', keywords: 'thoi khoa bieu lich hoc tiet hoc bai tap' },
  { label: 'Bài tập & Nhiệm vụ', description: 'Nộp bài trực tuyến, hạn nộp và nhận xét của giáo viên', route: '/student/assignments', keywords: 'bai tap nhiem vu nop bai deadline homework' },
  { label: 'Kho tài liệu học tập', description: 'Slide bài giảng, phiếu bài tập, đề cương và đề thi các năm', route: '/student/materials', keywords: 'tai lieu de cuong slide de thi on tap thu vien' },
  { label: 'Bảng điểm & Học lực', description: 'Điểm thành phần, ĐTB môn, giả lập điểm What-If', route: '/student/grades', keywords: 'bang diem diem so ket qua hoc luc phuc khao' },
  { label: 'Lịch thi & Kiểm tra', description: 'Phòng thi, SBD, kế hoạch ôn tập, xin hoãn thi', route: '/student/exams', keywords: 'lich thi kiem tra phong thi hoan thi on tap' },
  { label: 'Chuyên cần & Điểm danh', description: 'Thống kê đi học, xin nghỉ phép, báo sai điểm danh', route: '/student/attendance', keywords: 'chuyen can diem danh nghi phep vang muon' },
  { label: 'Thông báo nhà trường', description: 'Tin tức, sự kiện, đăng ký RSVP và hỏi đáp', route: '/student/announcements', keywords: 'thong bao tin tuc su kien rsvp' },
  { label: 'Nhắn tin giáo viên', description: 'Trao đổi trực tiếp với GVCN và giáo viên bộ môn', route: '/student/messages', keywords: 'nhan tin chat giao vien gvcn gvbm hop thu' },
  { label: 'CLB & Ngoại khóa', description: 'Đăng ký câu lạc bộ, lịch sinh hoạt và điểm rèn luyện', route: '/student/clubs', keywords: 'clb cau lac bo ngoai khoa hoat dong diem ren luyen' },
  { label: 'Thủ tục & Đơn từ', description: 'Nộp đơn trực tuyến, xin giấy xác nhận, theo dõi hồ sơ một cửa', route: '/student/procedures', keywords: 'thu tuc don tu mot cua giay xac nhan nghi phep phuc khao hoan thi' },
  { label: 'Hỗ trợ & Hành chính', description: 'Yêu cầu hỗ trợ, xin giấy xác nhận, trợ lý AI', route: '/student/support', keywords: 'ho tro hanh chinh giay xac nhan tro ly ai' },
  { label: 'Hồ sơ cá nhân', description: 'Thông tin học sinh, đổi mật khẩu, bảo mật', route: '/student/profile', keywords: 'ho so ca nhan mat khau thong tin' }
];

const ROUTE_LABELS: Record<string, string> = {
  '/student/dashboard': 'Tổng quan học tập',
  '/student/fees': 'Khoản thu & Học phí',
  '/student/timetable': 'Thời khóa biểu',
  '/student/assignments': 'Bài tập & Nhiệm vụ',
  '/student/materials': 'Kho tài liệu học tập',
  '/student/grades': 'Bảng điểm & Học lực',
  '/student/exams': 'Lịch thi & Kiểm tra',
  '/student/attendance': 'Chuyên cần & Điểm danh',
  '/student/announcements': 'Thông báo nhà trường',
  '/student/messages': 'Nhắn tin giáo viên',
  '/student/clubs': 'CLB & Ngoại khóa',
  '/student/procedures': 'Thủ tục & Đơn từ',
  '/student/support': 'Hỗ trợ & Hành chính',
  '/student/profile': 'Hồ sơ cá nhân'
};

const normalizeText = (str: string) =>
  str.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

export const StudentHeader: React.FC<StudentHeaderProps> = ({
  currentRoute,
  onNavigate,
  onOpenMobile,
  profile,
  unreadCount = 2
}) => {
  const { user, logout } = useAuth();
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isNotificationOpen, setIsNotificationOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [isMobileSearchOpen, setIsMobileSearchOpen] = useState(false);
  const [isScrolled, setIsScrolled] = useState(false);

  const dropdownRef = useRef<HTMLDivElement>(null);
  const notificationRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  let announcementsList: AnnouncementItem[] = [];
  let markAsReadFn = (_id: string) => {};
  let markAllAsReadFn = () => {};

  try {
    const annContext = useStudentAnnouncements();
    announcementsList = annContext.announcements;
    markAsReadFn = annContext.markAsRead;
    markAllAsReadFn = annContext.markAllAsRead;
  } catch {
    // Fallback if rendered outside provider
  }

  const fullName = profile?.fullName || user?.fullName || 'Nguyễn Minh Anh';
  const className = profile?.className || '11A1';
  const schoolName = profile?.schoolName || user?.schoolName || 'Trường THPT Chuyên “Học Lại”';
  const avatarUrl = profile?.avatarUrl || user?.avatarPath || 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=200&h=200&fit=crop&crop=face';
  const currentPageLabel = ROUTE_LABELS[currentRoute] || 'Cổng thông tin học sinh';

  // Close dropdowns on outside click, Ctrl+K shortcut, and scroll shadow
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setIsNotificationOpen(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setIsSearchOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        setIsSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (event.key === 'Escape') {
        setIsSearchOpen(false);
        setIsDropdownOpen(false);
        setIsNotificationOpen(false);
      }
    };

    const handleScroll = () => {
      setIsScrolled(window.scrollY > 4);
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const filteredSearchItems = searchQuery.trim()
    ? QUICK_SEARCH_ITEMS.filter((item) => {
        const q = normalizeText(searchQuery.trim());
        return (
          normalizeText(item.label).includes(q) ||
          normalizeText(item.description).includes(q) ||
          normalizeText(item.keywords).includes(q)
        );
      })
    : QUICK_SEARCH_ITEMS.slice(0, 5);

  const handleSelectSearchRoute = (route: string) => {
    onNavigate(route);
    setIsSearchOpen(false);
    setIsMobileSearchOpen(false);
    setSearchQuery('');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchQuery.trim()) return;
    if (filteredSearchItems.length > 0) {
      handleSelectSearchRoute(filteredSearchItems[0].route);
    } else {
      handleSelectSearchRoute('/student/announcements');
    }
  };

  return (
    <header
      className={`sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b transition-shadow duration-200 ${
        isScrolled ? 'border-slate-200/90 shadow-xs' : 'border-slate-200'
      }`}
    >
      <div className="px-3 sm:px-6 h-15 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        {/* Left: Mobile hamburger + School Branding */}
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          {/* Mobile hamburger */}
          <button
            onClick={onOpenMobile}
            className="md:hidden p-1.5 sm:p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 cursor-pointer shrink-0"
            aria-label="Mở menu di động"
          >
            <Menu className="w-5 h-5" />
          </button>

          {/* School Name & Dynamic Page Breadcrumb */}
          <button
            type="button"
            onClick={() => onNavigate('/student/dashboard')}
            title="Quay về Tổng quan học tập"
            className="flex items-center gap-2 sm:gap-2.5 min-w-0 text-left hover:opacity-85 transition-opacity cursor-pointer"
          >
            <div className="w-7 h-7 sm:w-8 sm:h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
              <School className="w-4 h-4 sm:w-5 sm:h-5" />
            </div>
            <div className="flex items-center gap-2 truncate">
              <span className="font-extrabold text-slate-900 text-xs sm:text-base tracking-tight truncate max-w-[130px] sm:max-w-none">
                {schoolName}
              </span>
              <span className="text-slate-300 font-light hidden sm:inline">|</span>
              <span className="text-xs sm:text-sm text-slate-600 font-semibold hidden sm:inline whitespace-nowrap">
                {currentPageLabel}
              </span>
            </div>
          </button>
        </div>

        {/* Right: Search pill + Notification bell + User identity badge */}
        <div className="flex items-center gap-2 sm:gap-3 shrink-0">
          {/* Mobile Search Toggle */}
          <button
            type="button"
            onClick={() => setIsMobileSearchOpen(!isMobileSearchOpen)}
            className="md:hidden p-1.5 rounded-full text-slate-600 hover:text-blue-600 hover:bg-slate-100 transition-colors cursor-pointer"
            aria-label="Tìm kiếm"
          >
            {isMobileSearchOpen ? <X className="w-5 h-5" /> : <Search className="w-5 h-5" />}
          </button>

          {/* Rounded Pill Quick Search Bar (Desktop) */}
          <div className="relative hidden md:block" ref={searchRef}>
            <form onSubmit={handleSearchSubmit} className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={searchInputRef}
                type="text"
                value={searchQuery}
                onFocus={() => setIsSearchOpen(true)}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setIsSearchOpen(true);
                }}
                placeholder="Tìm kiếm (học phí, TKB, điểm...)"
                className="w-64 lg:w-80 pl-9 pr-14 py-2 bg-slate-100/90 hover:bg-slate-100 focus:bg-white text-xs sm:text-sm text-slate-700 placeholder-slate-400 rounded-full border border-transparent focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-100 transition-all"
              />
              <kbd className="hidden lg:inline-flex items-center px-1.5 py-0.5 text-[10px] font-semibold text-slate-400 bg-white border border-slate-200 rounded-md absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                Ctrl K
              </kbd>
            </form>

            {isSearchOpen && (
              <div className="absolute right-0 mt-2 w-80 lg:w-96 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-1 duration-150">
                <div className="px-3.5 py-1.5 text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {searchQuery.trim() ? 'Kết quả phù hợp' : 'Truy cập nhanh'}
                </div>
                {filteredSearchItems.length === 0 ? (
                  <div className="px-4 py-4 text-xs text-slate-500 text-center">
                    Không tìm thấy mục phù hợp. Nhấn Enter để tìm trong Thông báo.
                  </div>
                ) : (
                  <div className="max-h-72 overflow-y-auto divide-y divide-slate-50">
                    {filteredSearchItems.map((item) => (
                      <button
                        key={item.route}
                        type="button"
                        onClick={() => handleSelectSearchRoute(item.route)}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-blue-50/70 flex items-center justify-between gap-2 transition-colors cursor-pointer group"
                      >
                        <div className="min-w-0">
                          <div className="text-xs font-bold text-slate-800 group-hover:text-blue-700 truncate">
                            {item.label}
                          </div>
                          <div className="text-[11px] text-slate-500 truncate">{item.description}</div>
                        </div>
                        <ArrowRight className="w-3.5 h-3.5 text-slate-300 group-hover:text-blue-600 shrink-0" />
                      </button>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Notification Bell with Dropdown Popover */}
          <div className="relative" ref={notificationRef}>
            <button
              onClick={() => setIsNotificationOpen(!isNotificationOpen)}
              className={`relative p-1.5 sm:p-2 rounded-full transition-colors cursor-pointer ${
                isNotificationOpen ? 'bg-blue-50 text-blue-600' : 'text-slate-600 hover:text-blue-600 hover:bg-slate-100'
              }`}
              title={unreadCount > 0 ? `Bạn có ${unreadCount} thông báo chưa đọc` : 'Thông báo'}
              aria-label="Thông báo"
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-rose-600 text-white text-[10px] font-black flex items-center justify-center ring-2 ring-white shadow-xs">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <NotificationPopover
              isOpen={isNotificationOpen}
              onClose={() => setIsNotificationOpen(false)}
              announcements={announcementsList}
              unreadCount={unreadCount}
              onMarkAsRead={markAsReadFn}
              onMarkAllAsRead={markAllAsReadFn}
              onSelectAnnouncement={(item) => {
                sessionStorage.setItem('soms_selected_announcement_id', item.id);
                window.dispatchEvent(new CustomEvent('soms:select-announcement', { detail: item.id }));
                setIsNotificationOpen(false);
                onNavigate('/student/announcements');
              }}
              onViewAll={() => onNavigate('/student/announcements')}
            />
          </div>

          {/* User Profile Pill & Dropdown */}
          <div className="relative" ref={dropdownRef}>
            <button
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
              className="flex items-center gap-2 py-1 pl-1 pr-2 rounded-full hover:bg-slate-100/80 transition-colors cursor-pointer text-left"
              aria-expanded={isDropdownOpen}
            >
              <img
                src={avatarUrl}
                alt={fullName}
                className="w-8 h-8 sm:w-9 sm:h-9 rounded-full object-cover ring-2 ring-blue-500/20 shrink-0"
              />
              <div className="hidden sm:block min-w-0">
                <div className="text-xs font-bold text-slate-900 leading-tight truncate">
                  {fullName}
                </div>
                <div className="text-[11px] text-slate-500 font-medium leading-none mt-0.5">
                  Học sinh – {className}
                </div>
              </div>
              <ChevronDown
                className={`hidden sm:block w-3.5 h-3.5 text-slate-400 transition-transform duration-150 ${
                  isDropdownOpen ? 'rotate-180 text-blue-600' : ''
                }`}
              />
            </button>

            {/* Profile Dropdown Menu */}
            {isDropdownOpen && (
              <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-slate-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-150">
                <div className="px-4 py-3 border-b border-slate-100">
                  <div className="text-xs font-bold text-slate-900">{fullName}</div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">Mã HS: {profile?.studentCode || 'HS230145'}</div>
                  <div className="text-[11px] text-blue-600 font-medium">Lớp {className} • {schoolName}</div>
                </div>

                <div className="py-1">
                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('/student/profile');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 cursor-pointer"
                  >
                    <User className="w-4 h-4 text-slate-400" />
                    <span>Hồ sơ cá nhân</span>
                  </button>

                  <button
                    onClick={() => {
                      setIsDropdownOpen(false);
                      onNavigate('/student/dashboard');
                    }}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 hover:text-blue-600 cursor-pointer"
                  >
                    <GraduationCap className="w-4 h-4 text-slate-400" />
                    <span>Bảng điều khiển học tập</span>
                  </button>
                </div>

                <div className="pt-1 border-t border-slate-100">
                  <button
                    onClick={() => logout()}
                    className="w-full flex items-center gap-2.5 px-4 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <LogOut className="w-4 h-4 text-rose-500" />
                    <span>Đăng xuất</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Mobile Expandable Search Bar */}
      {isMobileSearchOpen && (
        <div className="md:hidden px-3 pb-3 pt-1 border-t border-slate-100 bg-white space-y-2">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Tìm kiếm (học phí, TKB, điểm...)"
              className="w-full pl-9 pr-3 py-2 bg-slate-100 text-xs text-slate-700 rounded-xl focus:outline-none focus:ring-2 focus:ring-blue-100 focus:bg-white"
            />
          </form>
          <div className="flex flex-wrap gap-1.5">
            {filteredSearchItems.slice(0, 4).map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => handleSelectSearchRoute(item.route)}
                className="px-2.5 py-1 rounded-lg bg-slate-100 hover:bg-blue-50 text-[11px] font-semibold text-slate-700 hover:text-blue-700"
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      )}
    </header>
  );
};
