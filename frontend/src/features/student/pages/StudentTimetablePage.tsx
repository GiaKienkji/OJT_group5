import React, { useState, useEffect, useMemo } from 'react';
import {
  CalendarDays,
  Calendar,
  Clock,
  MapPin,
  User,
  Printer,
  ChevronLeft,
  ChevronRight,
  Sun,
  Moon,
  ArrowLeftRight,
  BookOpen,
  Megaphone,
  History,
  X,
  ChevronDown,
  Flame,
  Sparkles,
  Coffee,
  Phone,
  FileText,
  Activity,
  StickyNote,
  CheckSquare,
  Square,
  Plus,
  Trash2,
  Edit3,
  Bell,
  RotateCw,
  Download,
  Check,
  CalendarX,
  FileDown,
  Send,
  CheckCircle2,
  FolderDown,
  FileCheck,
  Search,
  BarChart3,
  TrendingUp,
  UploadCloud,
  Link as LinkIcon,
  AlignLeft,
  Undo2,
  RefreshCw,
  Eye,
  Lock,
  AlertTriangle
} from 'lucide-react';
import { 
  TimetableItem, 
  TimetableChangeNotification, 
  SchoolHolidayEvent,
  StudentTimetableNote,
  StudentLeaveRequest,
  TimetableHomework
} from '../types/student.types';
import { studentApi } from '../services/studentApi';
import { studentConfirm, studentToast } from '../components/StudentFeedbackHost';
import { PersonalNoteModal } from '../components/PersonalNoteModal';
import { PersonalNotesDrawer } from '../components/PersonalNotesDrawer';

// Subject badge color helper
const getSubjectCellBadge = (subjectName: string) => {
  const norm = subjectName.toLowerCase();
  if (norm.includes('toán') || norm.includes('toan')) {
    return {
      bg: 'bg-red-50 hover:bg-red-100/80 border-red-200 text-red-700',
      iconColor: 'text-red-500',
      badgeBg: 'bg-red-100 text-red-700',
      boxBg: 'bg-red-50 text-red-600'
    };
  }
  if (norm.includes('văn') || norm.includes('van') || norm.includes('ngữ văn') || norm.includes('nghệ thuật') || norm.includes('âm nhạc')) {
    return {
      bg: 'bg-purple-50 hover:bg-purple-100/80 border-purple-200 text-purple-700',
      iconColor: 'text-purple-500',
      badgeBg: 'bg-purple-100 text-purple-700',
      boxBg: 'bg-purple-50 text-purple-700'
    };
  }
  if (norm.includes('anh') || norm.includes('tiếng anh') || norm.includes('ielts')) {
    return {
      bg: 'bg-blue-50 hover:bg-blue-100/80 border-blue-200 text-blue-700',
      iconColor: 'text-blue-500',
      badgeBg: 'bg-blue-100 text-blue-700',
      boxBg: 'bg-blue-50 text-blue-700'
    };
  }
  if (norm.includes('lý') || norm.includes('vật lý') || norm.includes('lịch sử') || norm.includes('sử')) {
    return {
      bg: 'bg-amber-50 hover:bg-amber-100/80 border-amber-200 text-amber-700',
      iconColor: 'text-amber-500',
      badgeBg: 'bg-amber-100 text-amber-700',
      boxBg: 'bg-amber-50 text-amber-700'
    };
  }
  if (norm.includes('hóa') || norm.includes('hóa học')) {
    return {
      bg: 'bg-sky-50 hover:bg-sky-100/80 border-sky-200 text-sky-700',
      iconColor: 'text-sky-500',
      badgeBg: 'bg-sky-100 text-sky-700',
      boxBg: 'bg-sky-50 text-sky-700'
    };
  }
  if (norm.includes('thể dục') || norm.includes('gdtc') || norm.includes('bóng rổ') || norm.includes('thể thao')) {
    return {
      bg: 'bg-emerald-50 hover:bg-emerald-100/80 border-emerald-200 text-emerald-800',
      iconColor: 'text-emerald-600',
      badgeBg: 'bg-emerald-100 text-emerald-800',
      boxBg: 'bg-emerald-50 text-emerald-700'
    };
  }
  if (norm.includes('sinh') || norm.includes('địa') || norm.includes('tin') || norm.includes('stem') || norm.includes('quốc phòng') || norm.includes('robotics')) {
    return {
      bg: 'bg-teal-50 hover:bg-teal-100/80 border-teal-200 text-teal-800',
      iconColor: 'text-teal-600',
      badgeBg: 'bg-teal-100 text-teal-800',
      boxBg: 'bg-teal-50 text-teal-700'
    };
  }
  if (norm.includes('dạy bù') || norm.includes('phụ đạo') || norm.includes('bồi dưỡng')) {
    return {
      bg: 'bg-orange-50 hover:bg-orange-100/80 border-orange-200 text-orange-800',
      iconColor: 'text-orange-600',
      badgeBg: 'bg-orange-100 text-orange-800',
      boxBg: 'bg-orange-50 text-orange-700'
    };
  }
  if (norm.includes('clb') || norm.includes('ngoại khóa') || norm.includes('đoàn') || norm.includes('sinh hoạt')) {
    return {
      bg: 'bg-indigo-50 hover:bg-indigo-100/80 border-indigo-200 text-indigo-800',
      iconColor: 'text-indigo-600',
      badgeBg: 'bg-indigo-100 text-indigo-800',
      boxBg: 'bg-indigo-50 text-indigo-700'
    };
  }
  return {
    bg: 'bg-slate-50 hover:bg-slate-100 border-slate-200 text-slate-700',
    iconColor: 'text-slate-500',
    badgeBg: 'bg-slate-200 text-slate-700',
    boxBg: 'bg-slate-100 text-slate-700'
  };
};

// Break Time Definitions (Giờ ra chơi sáng & chiều)
export const MORNING_BREAKS = [
  {
    afterPeriod: 2,
    name: 'Ra chơi lớn & Thể dục giữa giờ',
    startTime: '08:35',
    endTime: '08:55',
    duration: '20 phút',
    note: 'Tập thể dục tại sân trường và giải lao nạp năng lượng giữa giờ.'
  },
  {
    afterPeriod: 4,
    name: 'Ra chơi ngắn',
    startTime: '10:30',
    endTime: '10:40',
    duration: '10 phút',
    note: 'Nghỉ giải lao 10 phút chuẩn bị cho tiết học cuối buổi sáng.'
  }
];

export const AFTERNOON_BREAKS = [
  {
    afterPeriod: 2,
    name: 'Giờ giải lao chiều',
    startTime: '15:05',
    endTime: '15:25',
    duration: '20 phút',
    note: 'Nghỉ ngơi, uống nước và chuyển đổi sân bãi / phòng học năng khiếu.'
  }
];

// Special School Events & Holidays (Năm học 2026 – 2027)
export const SCHOOL_EVENTS_AND_HOLIDAYS: SchoolHolidayEvent[] = [
  {
    id: 'event-1',
    dateStr: '2026-11-20',
    title: 'Lễ Kỷ niệm Ngày Nhà giáo Việt Nam 20/11',
    type: 'festival',
    badgeText: 'Tri ân thầy cô 20/11',
    isDayOff: false,
    description: 'Chương trình mít-tinh tri ân các thầy cô giáo và hội diễn văn nghệ truyền thống tại Hội trường lớn.'
  },
  {
    id: 'event-newyear-2027',
    dateStr: '2027-01-01',
    title: 'Nghỉ lễ Tết Dương lịch 2027',
    type: 'holiday',
    badgeText: 'Nghỉ Tết Dương lịch',
    isDayOff: true,
    description: 'Học sinh toàn trường được nghỉ học 01 ngày nhân dịp Tết Dương lịch theo quy định của Nhà nước.'
  },
  {
    id: 'event-2',
    dateStr: '2027-01-16',
    title: 'Ngày hội Sáng tạo Khoa học STEM & Robotics khối THPT',
    type: 'event',
    badgeText: 'Ngày hội STEM',
    isDayOff: false,
    description: 'Triển lãm các mô hình khoa học kỹ thuật, gian hàng sáng tạo của các câu lạc bộ học sinh tại sân trường.'
  },
  {
    id: 'event-4',
    dateStr: '2027-02-06',
    title: 'Kỳ nghỉ Tết Nguyên Đán Đinh Mùi 2027',
    type: 'holiday',
    badgeText: 'Nghỉ Tết Nguyên Đán',
    isDayOff: true,
    description: 'Học sinh toàn trường được nghỉ Tết Nguyên Đán Đinh Mùi theo quy định của Sở GD&ĐT.'
  },
  {
    id: 'event-3',
    dateStr: '2027-03-26',
    title: 'Hội trại truyền thống & Ngày hội Thanh niên 26/3',
    type: 'festival',
    badgeText: 'Hội trại 26/3',
    isDayOff: false,
    description: 'Cắm trại, trò chơi vận động dân gian, thi nhảy dân vũ và đêm nhạc giao lưu thanh niên.'
  },
  {
    id: 'event-hungkings-2027',
    dateStr: '2027-04-16',
    title: 'Nghỉ lễ Giỗ Tổ Hùng Vương (10/3 Âm lịch)',
    type: 'holiday',
    badgeText: 'Nghỉ Giỗ Tổ Hùng Vương',
    isDayOff: true,
    description: 'Học sinh toàn trường nghỉ học nhân ngày Giỗ Tổ Hùng Vương mùng 10 tháng 3 Âm lịch.'
  },
  {
    id: 'event-304-2027',
    dateStr: '2027-04-30',
    title: 'Nghỉ lễ Ngày Giải phóng miền Nam 30/4 & Quốc tế Lao động 1/5',
    type: 'holiday',
    badgeText: 'Nghỉ lễ 30/4 – 1/5',
    isDayOff: true,
    description: 'Học sinh toàn trường được nghỉ lễ dịp 30/4 và 01/5 theo lịch công bố của nhà trường.'
  }
];

// Comprehensive 7-Day Timetable Dataset matching Vietnamese high-school reality
const DEFAULT_CLASSROOM = 'Phòng 302 - Nhà A';

const FALLBACK_TIMETABLE_ITEMS: TimetableItem[] = [
  // ================= THỨ HAI (Thứ 2) =================
  // Buổi sáng: 5 tiết chính khóa
  {
    weekday: 2,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Chào cờ & Sinh hoạt dưới cờ',
    subjectCode: 'CHAO_CO',
    teacherName: 'BGH & Đoàn trường',
    teacherPhone: '024 3858 1234',
    roomName: 'Sân trường chính',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'event',
    teacherInstructions: 'Học sinh mặc đồng phục lễ phục áo trắng, đeo huy hiệu Đoàn và tập trung tại sân trường lúc 06:45.'
  },
  {
    weekday: 2,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Toán học',
    subjectCode: 'TOAN11',
    teacherName: 'Thầy Trần Quốc Huy',
    teacherPhone: '0912 345 678',
    teacherEmail: 'huy.tq@nguyentrai.edu.vn',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Chữa bài tập phương trình lượng giác cơ bản trong SGK Đại số trang 28 - 30.'
  },
  {
    weekday: 2,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Ngữ văn',
    subjectCode: 'VAN11',
    teacherName: 'Cô Lê Thị Mai',
    teacherPhone: '0983 111 222',
    teacherEmail: 'mai.lt@nguyentrai.edu.vn',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Đọc trước văn bản "Chữ người tử tù" (Nguyễn Tuân) và soạn câu hỏi hướng dẫn bài học.'
  },
  {
    weekday: 2,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Tiếng Anh',
    subjectCode: 'ANH11',
    teacherName: 'Cô Phạm Minh Thư',
    teacherPhone: '0978 333 444',
    teacherEmail: 'thu.pm@nguyentrai.edu.vn',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Unit 3: Cities of the Future - Grammar: Stative verbs in continuous form.'
  },
  {
    weekday: 2,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Lịch sử',
    subjectCode: 'SU11',
    teacherName: 'Cô Phan Hoàng Oanh',
    teacherPhone: '0904 555 666',
    teacherEmail: 'oanh.ph@nguyentrai.edu.vn',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Thuyết trình nhóm: Cuộc cách mạng công nghiệp lần thứ tư và tác động xã hội.'
  },
  // Buổi chiều Thứ Hai: Cấp 3 học 1 buổi chính sáng -> Chiều Thứ Hai NGHỈ để tự học

  // ================= THỨ BA (Thứ 3) =================
  // Buổi sáng: 5 tiết chính khóa (Có KIỂM TRA 15 PHÚT Toán)
  {
    weekday: 3,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Ngữ văn',
    subjectCode: 'VAN11',
    teacherName: 'Cô Lê Thị Mai',
    teacherPhone: '0983 111 222',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Phân tích hình tượng nhân vật Huấn Cao trong tác phẩm Chữ người tử tù.'
  },
  {
    weekday: 3,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Toán học',
    subjectCode: 'TOAN11',
    teacherName: 'Thầy Trần Quốc Huy',
    teacherPhone: '0912 345 678',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'test',
    testInfo: {
      testType: 'test_15m',
      testName: 'Kiểm tra thường xuyên 15 phút - Đại số',
      durationMinutes: 15,
      format: 'trac_nghiem',
      scope: 'Chương II: Phương trình lượng giác cơ bản & Công thức biến đổi lượng giác',
      materialsNeeded: 'Máy tính cầm tay Casio FX-580VNX, giấy nháp và bút chì.'
    },
    teacherInstructions: 'Đầu tiết sẽ tiến hành phát đề kiểm tra 15 phút. Học sinh ôn kỹ các dạng bài giải phương trình sin, cos.'
  },
  {
    weekday: 3,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Vật lý',
    subjectCode: 'LY11',
    teacherName: 'Thầy Nguyễn Văn An',
    teacherPhone: '0913 888 999',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Lực hấp dẫn và định luật vạn vật hấp dẫn. Chuẩn bị thước kẻ và máy tính.'
  },
  {
    weekday: 3,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Địa lý',
    subjectCode: 'DIA11',
    teacherName: 'Cô Đặng Thu Trang',
    teacherPhone: '0966 777 888',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Địa lý khu vực Đông Nam Á: Tự nhiên, dân cư và chuyển dịch kinh tế.'
  },
  {
    weekday: 3,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Giáo dục kinh tế & Pháp luật',
    subjectCode: 'GDKT_PL',
    teacherName: 'Thầy Vũ Hải Đăng',
    teacherPhone: '0972 000 111',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Quyền bình đẳng của công dân trước pháp luật trong lĩnh vực kinh tế.'
  },
  // Buổi chiều Thứ Ba: 2 tiết Giáo dục thể chất (ĐỔI PHÒNG -> Sân vận động & Nhà thi đấu)
  {
    weekday: 3,
    periodNo: 1,
    periodName: 'Tiết 1 (Chiều)',
    startTime: '13:30',
    endTime: '14:15',
    subjectName: 'Giáo dục thể chất (Bóng chuyền)',
    subjectCode: 'GDTC11',
    teacherName: 'Thầy Mai Văn Trọng',
    teacherPhone: '0988 222 333',
    roomName: 'Sân bóng chuyền ngoài trời',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'standard',
    teacherInstructions: 'LƯU Ý: Học sinh mặc đồng phục thể dục, mang giày thể thao và tập trung đúng 13:25 tại Sân bóng.'
  },
  {
    weekday: 3,
    periodNo: 2,
    periodName: 'Tiết 2 (Chiều)',
    startTime: '14:20',
    endTime: '15:05',
    subjectName: 'Giáo dục thể chất (Cầu lông)',
    subjectCode: 'GDTC11',
    teacherName: 'Thầy Mai Văn Trọng',
    teacherPhone: '0988 222 333',
    roomName: 'Nhà thi đấu Đa năng',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'standard',
    teacherInstructions: 'Kỹ thuật phát cầu và đập cầu thuận tay. Học sinh có thể mang theo vợt cá nhân.'
  },

  // ================= THỨ TƯ (Thứ 4) =================
  // Buổi sáng: 5 tiết chính khóa (Có KIỂM TRA 1 TIẾT Vật lý & Giảng viên dạy thay Hóa)
  {
    weekday: 4,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Tiếng Anh',
    subjectCode: 'ANH11',
    teacherName: 'Cô Phạm Minh Thư',
    teacherPhone: '0978 333 444',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Listening comprehension: Sustainable architecture and green cities.'
  },
  {
    weekday: 4,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Hóa học',
    subjectCode: 'HOA11',
    teacherName: 'Thầy Phan Văn Hùng',
    teacherPhone: '0935 444 555',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    isSubstitute: true,
    substituteTeacherName: 'Thầy Phan Văn Hùng',
    note: 'Dạy thay: Thầy Phan Văn Hùng (Cô Nguyễn Thanh Tâm đi công tác bồi dưỡng).',
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Hợp chất hữu cơ và nhóm chức. Thầy Hùng dạy thay tiết này.'
  },
  {
    weekday: 4,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Toán học (Hình học)',
    subjectCode: 'TOAN11',
    teacherName: 'Thầy Trần Quốc Huy',
    teacherPhone: '0912 345 678',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Hai đường thẳng song song trong không gian. Mang compa và thước kẻ vẽ hình học không gian.'
  },
  {
    weekday: 4,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Vật lý',
    subjectCode: 'LY11',
    teacherName: 'Thầy Nguyễn Văn An',
    teacherPhone: '0913 888 999',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'test',
    testInfo: {
      testType: 'test_45m',
      testName: 'Kiểm tra định kỳ 1 tiết (45 phút) - Vật lý',
      durationMinutes: 45,
      format: 'hon_hop',
      scope: 'Chương II: Động lực học chất điểm (Các định luật Newton, lực ma sát, lực hướng tâm)',
      materialsNeeded: 'Bút chì 2B để tô phiếu trắc nghiệm, máy tính bỏ túi Casio, thước kẻ, tẩy chì.'
    },
    teacherInstructions: 'Bài kiểm tra 1 tiết tính hệ số 2. Cấu trúc gồm 28 câu trắc nghiệm (7 điểm) và 2 bài tự luận (3 điểm).'
  },
  {
    weekday: 4,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Sinh học',
    subjectCode: 'SINH11',
    teacherName: 'Thầy Bùi Minh Đức',
    teacherPhone: '0915 678 999',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Quang hợp ở thực vật C3, C4 và CAM. Chuẩn bị bảng so sánh hiệu suất quang hợp.'
  },
  // Buổi chiều Thứ Tư: Nghỉ học chính khóa (Học sinh tự học)

  // ================= THỨ NĂM (Thứ 5) =================
  // Buổi sáng: 5 tiết chính khóa (Có tiết HÓA HỌC THỰC HÀNH -> ĐỔI PHÒNG TN HÓA)
  {
    weekday: 5,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Vật lý',
    subjectCode: 'LY11',
    teacherName: 'Thầy Nguyễn Văn An',
    teacherPhone: '0913 888 999',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Sửa bài kiểm tra định kỳ 1 tiết và giải đáp các câu hỏi học sinh làm sai.'
  },
  {
    weekday: 5,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Sinh học',
    subjectCode: 'SINH11',
    teacherName: 'Thầy Bùi Minh Đức',
    teacherPhone: '0915 678 999',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Hô hấp ở thực vật và vai trò của hô hấp đối với quá trình sinh trưởng.'
  },
  {
    weekday: 5,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Ngữ văn',
    subjectCode: 'VAN11',
    teacherName: 'Cô Lê Thị Mai',
    teacherPhone: '0983 111 222',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Thực hành tiếng Việt: Biện pháp tu từ ẩn dụ và hoán dụ nâng cao.'
  },
  {
    weekday: 5,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Hóa học (Thực hành thí nghiệm)',
    subjectCode: 'HOA11',
    teacherName: 'Cô Nguyễn Thanh Tâm',
    teacherPhone: '0945 123 789',
    roomName: 'Phòng thực hành Hóa B101 (Nhà B)',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'LƯU Ý ĐỔI PHÒNG: Di chuyển sang Phòng thực hành Hóa B101. Học sinh mặc áo blouse trắng và đeo găng tay bảo hộ.'
  },
  {
    weekday: 5,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Tiếng Anh',
    subjectCode: 'ANH11',
    teacherName: 'Cô Phạm Minh Thư',
    teacherPhone: '0978 333 444',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Reading skills: Autonomous transportation in smart urban areas.'
  },
  // Buổi chiều Thứ Năm: 2 tiết THỰC HÀNH TIN HỌC (ĐỔI PHÒNG -> Phòng máy 2 - Nhà C)
  {
    weekday: 5,
    periodNo: 1,
    periodName: 'Tiết 1 (Chiều)',
    startTime: '13:30',
    endTime: '14:15',
    subjectName: 'Tin học thực hành (Lập trình Python)',
    subjectCode: 'TIN11',
    teacherName: 'Cô Đặng Thu Trang',
    teacherPhone: '0966 777 888',
    roomName: 'Phòng máy tính 2 (Tầng 3 Nhà C)',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'standard',
    teacherInstructions: 'LƯU Ý ĐỔI PHÒNG: Học sinh lên Phòng máy 2 tầng 3 Nhà C. Bài thực hành: Cấu trúc lặp for và while trong Python.'
  },
  {
    weekday: 5,
    periodNo: 2,
    periodName: 'Tiết 2 (Chiều)',
    startTime: '14:20',
    endTime: '15:05',
    subjectName: 'Tin học thực hành (Cơ sở dữ liệu)',
    subjectCode: 'TIN11',
    teacherName: 'Cô Đặng Thu Trang',
    teacherPhone: '0966 777 888',
    roomName: 'Phòng máy tính 2 (Tầng 3 Nhà C)',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'standard',
    teacherInstructions: 'Tạo cơ sở dữ liệu học sinh với SQLite và viết truy vấn SELECT cơ bản.'
  },

  // ================= THỨ SÁU (Thứ 6) =================
  // Buổi sáng: 5 tiết chính khóa (Có KIỂM TRA 15P Tiếng Anh & GDQP Sân trường)
  {
    weekday: 6,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Toán học',
    subjectCode: 'TOAN11',
    teacherName: 'Thầy Trần Quốc Huy',
    teacherPhone: '0912 345 678',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Quy tắc cộng và quy tắc nhân trong giải tích tổ hợp.'
  },
  {
    weekday: 6,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Tin học (Lý thuyết)',
    subjectCode: 'TIN11',
    teacherName: 'Cô Đặng Thu Trang',
    teacherPhone: '0966 777 888',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Lý thuyết thuật toán tìm kiếm nhị phân và độ phức tạp tính toán.'
  },
  {
    weekday: 6,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Tiếng Anh',
    subjectCode: 'ANH11',
    teacherName: 'Cô Phạm Minh Thư',
    teacherPhone: '0978 333 444',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'test',
    testInfo: {
      testType: 'test_15m',
      testName: 'Kiểm tra thường xuyên 15 phút - Tiếng Anh',
      durationMinutes: 15,
      format: 'trac_nghiem',
      scope: 'Unit 3 & 4: Vocabulary, Prepositions and Reported Speech',
      materialsNeeded: 'Bút bi và giấy kiểm tra theo mẫu nhà trường.'
    },
    teacherInstructions: 'Kiểm tra 15 phút từ vựng và cấu trúc câu tường thuật Unit 4.'
  },
  {
    weekday: 6,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Lịch sử',
    subjectCode: 'SU11',
    teacherName: 'Cô Phan Hoàng Oanh',
    teacherPhone: '0904 555 666',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Chiến tranh thế giới thứ nhất và hệ quả đối với các nước thuộc địa.'
  },
  {
    weekday: 6,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Giáo dục Quốc phòng - An ninh',
    subjectCode: 'GDQP11',
    teacherName: 'Thầy Hoàng Nam',
    teacherPhone: '0918 333 999',
    roomName: 'Sân tập Quốc phòng (Khu B)',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'LƯU Ý ĐỔI PHÒNG: Học sinh tập trung tại Sân tập Quân sự. Mặc trang phục quân sự đúng điều lệnh, đội mũ tai bèo.'
  },
  // Buổi chiều Thứ Sáu: 1 tiết DẠY BÙ HÓA HỌC (NGOÀI GIỜ CHÍNH KHÓA)
  {
    weekday: 6,
    periodNo: 1,
    periodName: 'Tiết 1 (Chiều)',
    startTime: '13:30',
    endTime: '14:15',
    subjectName: 'Dạy bù: Hóa học chuyên đề',
    subjectCode: 'HOA_BU',
    teacherName: 'Cô Nguyễn Thanh Tâm',
    teacherPhone: '0945 123 789',
    roomName: 'Phòng chuyên đề B204',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'makeup',
    note: 'Tiết dạy bù cho bài học bị hoãn ngày 08/01.',
    teacherInstructions: 'Dạy bù kiến thức: Phương pháp giải nhanh bài toán cân bằng phản ứng oxi hóa - khử phức tạp.'
  },

  // ================= THỨ BẢY (Thứ 7) =================
  // Buổi sáng: 5 tiết chính khóa (Toán, Văn, Anh Lab, Sinh hoạt lớp)
  {
    weekday: 7,
    periodNo: 1,
    periodName: 'Tiết 1',
    startTime: '07:00',
    endTime: '07:45',
    subjectName: 'Toán học (Luyện đề)',
    subjectCode: 'TOAN11',
    teacherName: 'Thầy Trần Quốc Huy',
    teacherPhone: '0912 345 678',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Luyện tập phương pháp hoán vị, chỉnh hợp, tổ hợp.'
  },
  {
    weekday: 7,
    periodNo: 2,
    periodName: 'Tiết 2',
    startTime: '07:50',
    endTime: '08:35',
    subjectName: 'Ngữ văn',
    subjectCode: 'VAN11',
    teacherName: 'Cô Lê Thị Mai',
    teacherPhone: '0983 111 222',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Rèn luyện kỹ năng viết bài văn nghị luận xã hội về lối sống có trách nhiệm.'
  },
  {
    weekday: 7,
    periodNo: 3,
    periodName: 'Tiết 3',
    startTime: '08:55',
    endTime: '09:40',
    subjectName: 'Tiếng Anh (Phòng Lab Nghe - Nói)',
    subjectCode: 'ANH11',
    teacherName: 'Cô Phạm Minh Thư',
    teacherPhone: '0978 333 444',
    roomName: 'Phòng Lab Ngoại ngữ 2 (Nhà A)',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'LƯU Ý ĐỔI PHÒNG: Lớp học tại Phòng Lab 2. Đeo tai nghe chuyên dụng thực hành bài thi nghe định dạng chuẩn VSTEP.'
  },
  {
    weekday: 7,
    periodNo: 4,
    periodName: 'Tiết 4',
    startTime: '09:45',
    endTime: '10:30',
    subjectName: 'Hóa học',
    subjectCode: 'HOA11',
    teacherName: 'Cô Nguyễn Thanh Tâm',
    teacherPhone: '0945 123 789',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Tổng kết kiến thức chương Halogen và giải đáp thắc mắc bài tập.'
  },
  {
    weekday: 7,
    periodNo: 5,
    periodName: 'Tiết 5',
    startTime: '10:40',
    endTime: '11:25',
    subjectName: 'Sinh hoạt lớp & Công tác Đoàn',
    subjectCode: 'SHL11',
    teacherName: 'Cô Lê Thị Mai (GVCN)',
    teacherPhone: '0983 111 222',
    roomName: DEFAULT_CLASSROOM,
    isRoomChanged: false,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'standard',
    teacherInstructions: 'Đánh giá thi đua tuần 20, kế hoạch tham gia Ngày hội sáng tạo STEM tuần tới và bình bầu cá nhân xuất sắc.'
  },
  // Buổi chiều Thứ Bảy: CÂU LẠC BỘ & HOẠT ĐỘNG NGOẠI KHÓA (NGOÀI GIỜ CHÍNH KHÓA)
  {
    weekday: 7,
    periodNo: 1,
    periodName: 'Chiều (14:00 – 15:30)',
    startTime: '14:00',
    endTime: '15:30',
    subjectName: 'CLB Robotics & Sáng tạo STEM',
    subjectCode: 'CLB_STEM',
    teacherName: 'Thầy Bùi Minh Đức & Cô Trang',
    teacherPhone: '0915 678 999',
    roomName: 'Hội trường đa năng tầng 1',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'club',
    teacherInstructions: 'Lắp ráp mô hình cánh tay robot và lập trình điều khiển mạch Arduino qua cảm biến siêu âm.'
  },
  {
    weekday: 7,
    periodNo: 2,
    periodName: 'Chiều (15:30 – 17:00)',
    startTime: '15:30',
    endTime: '17:00',
    subjectName: 'CLB Thể thao & Giải bóng rổ khối 11',
    subjectCode: 'CLB_SPORT',
    teacherName: 'Thầy Mai Văn Trọng',
    teacherPhone: '0988 222 333',
    roomName: 'Sân bóng rổ trường THPT',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'afternoon',
    lessonType: 'extracurricular',
    teacherInstructions: 'Thi đấu giao hữu giải bóng rổ 3x3 giữa các lớp khối 11. Các bạn đến cổ vũ đúng giờ.'
  },

  // ================= CHỦ NHẬT (Chủ nhật) =================
  // Buổi sáng: TIẾT DẠY BÙ & BỒI DƯỠNG HSG (08:00 – 09:30)
  {
    weekday: 8,
    periodNo: 1,
    periodName: 'Sáng (08:00 – 09:30)',
    startTime: '08:00',
    endTime: '09:30',
    subjectName: 'Bồi dưỡng học sinh giỏi: Vật lý nâng cao',
    subjectCode: 'LY_HSG',
    teacherName: 'Thầy Nguyễn Văn An',
    teacherPhone: '0913 888 999',
    teacherEmail: 'an.nv@nguyentrai.edu.vn',
    roomName: 'Phòng chuyên đề B204',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'makeup',
    note: 'Buổi bồi dưỡng nâng cao và bù lịch ôn tập HSG.',
    teacherInstructions: 'Chuyên đề: Dao động điều hòa của con lắc lò xo biến dạng và phương pháp đồ thị pha dao động.'
  },
  {
    weekday: 8,
    periodNo: 2,
    periodName: 'Sáng (09:45 – 11:30)',
    startTime: '09:45',
    endTime: '11:30',
    subjectName: 'Hoạt động Tình nguyện Xanh & CLB Tranh biện',
    subjectCode: 'HOAT_DONG_TN',
    teacherName: 'Đoàn trường THPT Chuyên “Học Lại”',
    teacherPhone: '024 3858 1234',
    roomName: 'Thư viện & Vườn thực nghiệm',
    isRoomChanged: true,
    defaultRoomName: DEFAULT_CLASSROOM,
    session: 'morning',
    lessonType: 'extracurricular',
    teacherInstructions: 'Dự án "Trường học xanh": Trồng cây hoa trang trí hành lang lớp học và sinh hoạt tranh biện tiếng Anh.'
  }
];

const FALLBACK_TIMETABLE_CHANGES: TimetableChangeNotification[] = [
  {
    id: 'change-1',
    title: 'Giáo viên dạy thay môn Hóa học',
    type: 'substitute',
    badgeText: 'Dạy thay',
    description: 'Thứ Tư (09/12) – Tiết 2: Môn Hóa học',
    detail: 'Giáo viên dạy thay: Thầy Phan Văn Hùng (Cô Nguyễn Thanh Tâm đi công tác bồi dưỡng chuyên môn).',
    effectiveDate: '09/12/2026'
  },
  {
    id: 'change-2',
    title: 'Chuyển phòng học thực hành Hóa',
    type: 'room_change',
    badgeText: 'Đổi phòng',
    description: 'Thứ Năm (10/12) – Tiết 4: Môn Hóa học',
    detail: 'Chuyển từ Phòng học 302 - Nhà A sang Phòng thực hành Hóa học B101 để học sinh thực hành.',
    effectiveDate: '10/12/2026'
  },
  {
    id: 'change-3',
    title: 'Lịch dạy bù môn Hóa học',
    type: 'substitute',
    badgeText: 'Dạy bù',
    description: 'Chiều Thứ Sáu (11/12) – 13:30 tại Phòng B204',
    detail: 'Dạy bù bài học bị hoãn tuần trước do bảo trì điện toàn khu.',
    effectiveDate: '11/12/2026'
  }
];

export interface WeekdayInfo {
  no: number;
  label: string;
  day: string;
  month: string;
  year: number;
  dateStr: string;
  fullDateStr: string;
  isToday: boolean;
  isWeekend: boolean;
}

export interface WeekRangeInfo {
  weekNo: number;
  startDateStr: string;
  endDateStr: string;
  rangeStr: string;
  days: WeekdayInfo[];
}

export function getAcademicYearStartYear(date: Date): number {
  return date.getMonth() >= 8 ? date.getFullYear() : date.getFullYear() - 1;
}

export function getAcademicYearLabel(date: Date): string {
  const startYear = getAcademicYearStartYear(date);
  return `${startYear} – ${startYear + 1}`;
}

export function getAcademicYearWeek1Monday(startYear: number): Date {
  // Khai giảng 05/09: nếu rơi vào T7/CN thì Tuần 1 bắt đầu Thứ Hai tuần kế tiếp; ngược lại là Thứ Hai cùng tuần
  const openingDay = new Date(startYear, 8, 5);
  const dow = openingDay.getDay(); // 0=Sun, 1=Mon, ..., 6=Sat
  const monday = new Date(openingDay);
  if (dow === 6) {
    monday.setDate(openingDay.getDate() + 2);
  } else if (dow === 0) {
    monday.setDate(openingDay.getDate() + 1);
  } else {
    monday.setDate(openingDay.getDate() - (dow - 1));
  }
  monday.setHours(0, 0, 0, 0);
  return monday;
}

export function getCurrentAcademicWeekInfo(now: Date): {
  weekNo: number;
  semester: 'semester_1' | 'semester_2';
  weekdayNo: number;
  academicYearLabel: string;
} {
  const startYear = getAcademicYearStartYear(now);
  const week1Monday = getAcademicYearWeek1Monday(startYear);
  const todayMidnight = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const diffDays = Math.floor((todayMidnight.getTime() - week1Monday.getTime()) / (1000 * 60 * 60 * 24));
  const rawWeek = Math.floor(diffDays / 7) + 1;
  const weekNo = Math.min(37, Math.max(1, rawWeek));
  const semester: 'semester_1' | 'semester_2' = weekNo <= 19 ? 'semester_1' : 'semester_2';
  const dow = now.getDay();
  const weekdayNo = dow === 0 ? 8 : dow + 1;
  return {
    weekNo,
    semester,
    weekdayNo,
    academicYearLabel: `${startYear} – ${startYear + 1}`
  };
}

export function formatVietnameseDate(date: Date): string {
  const dayNames = ['Chủ Nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];
  const dayLabel = dayNames[date.getDay()];
  const dd = String(date.getDate()).padStart(2, '0');
  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${dayLabel}, ${dd}/${mm}/${yyyy}`;
}

// Generates dynamic dates for Monday to Sunday (7 days) for any selected week in current academic year
export function getWeekDates(weekNumber: number, currentRealDate: Date): WeekRangeInfo {
  const startYear = getAcademicYearStartYear(currentRealDate);
  const week1Monday = getAcademicYearWeek1Monday(startYear);
  const diffDays = (weekNumber - 1) * 7;

  const monday = new Date(week1Monday);
  monday.setDate(week1Monday.getDate() + diffDays);

  const labelMap: Record<number, string> = {
    2: 'Thứ Hai',
    3: 'Thứ Ba',
    4: 'Thứ Tư',
    5: 'Thứ Năm',
    6: 'Thứ Sáu',
    7: 'Thứ Bảy',
    8: 'Chủ Nhật'
  };

  // 2 = Mon, 3 = Tue, 4 = Wed, 5 = Thu, 6 = Fri, 7 = Sat, 8 = Sun
  const days: WeekdayInfo[] = [2, 3, 4, 5, 6, 7, 8].map((dayNo, index) => {
    const d = new Date(monday);
    d.setDate(monday.getDate() + index);

    const day = String(d.getDate()).padStart(2, '0');
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const year = d.getFullYear();

    const isToday =
      d.getDate() === currentRealDate.getDate() &&
      d.getMonth() === currentRealDate.getMonth() &&
      d.getFullYear() === currentRealDate.getFullYear();

    return {
      no: dayNo,
      label: labelMap[dayNo],
      day,
      month,
      year,
      dateStr: `${day}/${month}`,
      fullDateStr: `${day}/${month}/${year}`,
      isToday,
      isWeekend: dayNo === 7 || dayNo === 8
    };
  });

  const startStr = `${days[0].day}/${days[0].month}/${days[0].year}`;
  const endStr = `${days[6].day}/${days[6].month}/${days[6].year}`;

  return {
    weekNo: weekNumber,
    startDateStr: startStr,
    endDateStr: endStr,
    rangeStr: `${startStr} – ${endStr}`,
    days
  };
}

export const StudentTimetablePage: React.FC = () => {
  const initialWeekInfo = useMemo(() => getCurrentAcademicWeekInfo(new Date()), []);
  const [timetable, setTimetable] = useState<TimetableItem[]>(FALLBACK_TIMETABLE_ITEMS);
  const [changes, setChanges] = useState<TimetableChangeNotification[]>(FALLBACK_TIMETABLE_CHANGES);
  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isLiveConnected, setIsLiveConnected] = useState(false);

  // Semester selector: 'semester_1' (Tuần 1 - 19) | 'semester_2' (Tuần 20 - 37)
  const [semester, setSemester] = useState<'semester_1' | 'semester_2'>(initialWeekInfo.semester);

  // Week number synchronized with current real date
  const [weekNo, setWeekNo] = useState(initialWeekInfo.weekNo);

  // Min / Max week for current semester
  const minWeek = semester === 'semester_1' ? 1 : 20;
  const maxWeek = semester === 'semester_1' ? 19 : 37;

  // Handle switching semester
  const handleSemesterChange = (newSem: 'semester_1' | 'semester_2') => {
    setSemester(newSem);
    if (newSem === initialWeekInfo.semester) {
      setWeekNo(initialWeekInfo.weekNo);
    } else if (newSem === 'semester_1') {
      setWeekNo(1);
    } else {
      setWeekNo(20);
    }
  };

  // Fetch live timetable and changes from backend API
  const fetchTimetable = async (showFullLoading = false) => {
    try {
      if (showFullLoading) {
        setIsLoading(true);
      } else {
        setIsRefreshing(true);
      }

      const [timetableData, changesData] = await Promise.all([
        studentApi.getTimetable(undefined, undefined, weekNo, semester),
        studentApi.getTimetableChanges()
      ]);

      if (timetableData && timetableData.length >= 10) {
        setTimetable(timetableData);
        setIsLiveConnected(true);
      } else if (timetableData && timetableData.length > 0) {
        // Khi Giáo vụ mới công bố lẻ một vài tiết, gộp (merge) lên khung TKB chuẩn thay vì xóa trắng cả tuần
        const merged = [...FALLBACK_TIMETABLE_ITEMS];
        for (const liveSlot of timetableData) {
          const liveSession = (liveSlot.session || 'morning').toLowerCase();
          const idx = merged.findIndex(
            (s) =>
              s.weekday === liveSlot.weekday &&
              s.periodNo === liveSlot.periodNo &&
              (s.session || 'morning').toLowerCase() === liveSession
          );
          if (idx >= 0) {
            merged[idx] = { ...merged[idx], ...liveSlot };
          } else {
            merged.push(liveSlot);
          }
        }
        setTimetable(merged);
        setIsLiveConnected(true);
      } else {
        setTimetable(FALLBACK_TIMETABLE_ITEMS);
        setIsLiveConnected(false);
      }
      if (changesData && changesData.length > 0) {
        setChanges(changesData);
      }
    } catch (err) {
      console.warn('Lỗi kết nối API thời khóa biểu, dùng dữ liệu dự phòng:', err);
      setIsLiveConnected(false);
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  };

  useEffect(() => {
    fetchTimetable(true);
  }, [weekNo, semester]);

  // Real-time Clock updated every second
  const [currentTime, setCurrentTime] = useState<Date>(new Date());
  useEffect(() => {
    const timer = setInterval(() => {
      setCurrentTime(new Date());
    }, 1000);
    return () => clearInterval(timer);
  }, []);

  const currentAcademicYearLabel = useMemo(() => getAcademicYearLabel(currentTime), [currentTime]);

  // Chỉ hiển thị các sự kiện / ngày lễ sắp tới (từ hôm nay trở đi), sắp xếp theo thứ tự thời gian gần nhất
  const upcomingEventsAndHolidays = useMemo(() => {
    const todayMidnight = new Date(currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate()).getTime();
    return SCHOOL_EVENTS_AND_HOLIDAYS
      .map((evt) => {
        const [y, m, d] = evt.dateStr.split('-').map(Number);
        const evtTime = new Date(y, (m || 1) - 1, d || 1).getTime();
        const daysLeft = Math.round((evtTime - todayMidnight) / (1000 * 60 * 60 * 24));
        const formattedDate = `${String(d).padStart(2, '0')}/${String(m).padStart(2, '0')}/${y}`;
        return { ...evt, evtTime, daysLeft, formattedDate };
      })
      .filter((evt) => evt.evtTime >= todayMidnight)
      .sort((a, b) => a.evtTime - b.evtTime);
  }, [currentTime.getFullYear(), currentTime.getMonth(), currentTime.getDate()]);

  // View tabs: 'week' | 'day' | 'changes' | 'history'
  const [viewTab, setViewTab] = useState<'week' | 'day' | 'changes' | 'history'>('week');

  // Session: 'morning' | 'afternoon'
  const [session, setSession] = useState<'morning' | 'afternoon'>('morning');

  // Weekdays view mode: 'all' (T2 - CN) or 'main' (T2 - T6)
  const [weekScope, setWeekScope] = useState<'all' | 'main'>('all');

  // Selected day for 'day' view: synchronized with today's real weekday
  const [selectedDayNo, setSelectedDayNo] = useState(initialWeekInfo.weekdayNo);

  // Active slot for detailed view & modal
  const [selectedSlot, setSelectedSlot] = useState<TimetableItem | null>(null);
  const [isDetailModalOpen, setIsDetailModalOpen] = useState(false);

  // Print & Calendar Export Modal
  const [isPrintModalOpen, setIsPrintModalOpen] = useState(false);

  // Personal Timetable Notes State
  const [notes, setNotes] = useState<StudentTimetableNote[]>([]);
  const [isNotesDrawerOpen, setIsNotesDrawerOpen] = useState(false);
  const [isNoteModalOpen, setIsNoteModalOpen] = useState(false);
  const [noteModalSlot, setNoteModalSlot] = useState<TimetableItem | null>(null);
  const [editingNote, setEditingNote] = useState<StudentTimetableNote | null>(null);

  // Phase 4: Smart Search, Quick Filter & Analytics Modal
  const [searchKeyword, setSearchKeyword] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'test' | 'change' | 'homework' | 'materials'>('all');
  const [isAnalyticsModalOpen, setIsAnalyticsModalOpen] = useState(false);

  // Online Homework Submission State
  const [isHomeworkModalOpen, setIsHomeworkModalOpen] = useState(false);
  const [activeHomework, setActiveHomework] = useState<TimetableHomework | null>(null);
  const [homeworkSlot, setHomeworkSlot] = useState<TimetableItem | null>(null);
  const [submissionTab, setSubmissionTab] = useState<'file' | 'text' | 'link'>('file');
  const [submitText, setSubmitText] = useState('');
  const [submitLink, setSubmitLink] = useState('');
  const [submitFile, setSubmitFile] = useState<{ name: string; size: string; url: string; rawFile?: File } | null>(null);
  const [studentNote, setStudentNote] = useState('');
  const [isSubmittingHw, setIsSubmittingHw] = useState(false);
  const [hwSuccessMsg, setHwSuccessMsg] = useState<string | null>(null);

  const fetchNotes = async () => {
    try {
      const data = await studentApi.getNotes();
      setNotes(data || []);
    } catch (err) {
      console.error('Lỗi nạp danh sách ghi chú thời khóa biểu', err);
    }
  };

  useEffect(() => {
    fetchNotes();
  }, []);

  const getSlotNotes = (slot: TimetableItem) => {
    return notes.filter(n =>
      n.weekday === slot.weekday &&
      n.periodNo === slot.periodNo &&
      (!n.session || n.session.toLowerCase() === (slot.session || 'morning').toLowerCase())
    );
  };

  const uncompletedNotesCount = useMemo(() => {
    return notes.filter(n => n.status !== 'completed').length;
  }, [notes]);

  // Leave requests state
  const [leaveRequests, setLeaveRequests] = useState<StudentLeaveRequest[]>([]);
  const [isLeaveModalOpen, setIsLeaveModalOpen] = useState(false);
  const [isLeaveListModalOpen, setIsLeaveListModalOpen] = useState(false);
  const [leaveSlot] = useState<TimetableItem | null>(null);
  const [leaveReason, setLeaveReason] = useState('');
  const LEAVE_REASON_OPTIONS: Array<{
    id: string;
    label: string;
    apiCategory: 'medical' | 'family' | 'official' | 'other';
    sampleReason: string;
  }> = [
    { id: 'sick', label: 'Ốm đau / Sốt mệt', apiCategory: 'medical', sampleReason: 'Em bị ốm, sốt mệt nên xin phép nghỉ học ở nhà theo dõi sức khỏe.' },
    { id: 'medical_visit', label: 'Đi khám bệnh / Tái khám', apiCategory: 'medical', sampleReason: 'Em có lịch khám bệnh / tái khám tại bệnh viện cùng gia đình.' },
    { id: 'family', label: 'Việc riêng gia đình', apiCategory: 'family', sampleReason: 'Gia đình em có việc riêng đột xuất cần em hỗ trợ.' },
    { id: 'family_event', label: 'Gia đình có việc hiếu / hỉ', apiCategory: 'family', sampleReason: 'Gia đình em có việc hiếu / hỉ nên xin phép nghỉ học.' },
    { id: 'competition', label: 'Thi HSG / Bồi dưỡng đội tuyển', apiCategory: 'official', sampleReason: 'Em tham gia ôn luyện / dự thi đội tuyển Học sinh giỏi theo phân công của trường.' },
    { id: 'school_activity', label: 'Hoạt động Đoàn / Ngoại khóa', apiCategory: 'official', sampleReason: 'Em tham gia hoạt động tập thể / văn nghệ / thể thao theo kế hoạch Đoàn trường.' },
    { id: 'weather_traffic', label: 'Thời tiết xấu / Sự cố đi lại', apiCategory: 'other', sampleReason: 'Do mưa lớn / ngập lụt hoặc sự cố phương tiện nên em không thể đến lớp đúng giờ.' },
    { id: 'other', label: 'Lý do khác', apiCategory: 'other', sampleReason: '' }
  ];

  const [leaveReasonOptionId, setLeaveReasonOptionId] = useState<string>('sick');
  const [leaveCategory, setLeaveCategory] = useState<'medical' | 'family' | 'official' | 'other'>('medical');
  const [leaveParentPhone, setLeaveParentPhone] = useState('0912345678');
  const [leaveNote, setLeaveNote] = useState('');
  const [isSubmittingLeave, setIsSubmittingLeave] = useState(false);
  const [leaveSuccessMsg, setLeaveSuccessMsg] = useState<string | null>(null);

  const fetchLeaveRequests = async () => {
    try {
      const data = await studentApi.getLeaveRequests();
      setLeaveRequests(data || []);
    } catch (err) {
      console.error('Lỗi tải danh sách đơn xin nghỉ', err);
    }
  };

  useEffect(() => {
    fetchLeaveRequests();
  }, []);

  // State for inline checklist item adding in slot detail modal
  const [inlineSlotNoteItem, setInlineSlotNoteItem] = useState<{ [noteId: string]: string }>({});

  const handleAddSlotChecklistItem = async (noteId: string) => {
    const text = (inlineSlotNoteItem[noteId] || '').trim();
    if (!text) return;
    try {
      await studentApi.addChecklistItem(noteId, text);
      setInlineSlotNoteItem(prev => ({ ...prev, [noteId]: '' }));
      fetchNotes();
    } catch (err) {
      console.error('Lỗi thêm checklist item trong tiết học', err);
    }
  };

  const handleDeleteSlotChecklistItem = async (noteId: string, itemId: string) => {
    try {
      await studentApi.deleteChecklistItem(noteId, itemId);
      fetchNotes();
    } catch (err) {
      console.error('Lỗi xóa checklist item trong tiết học', err);
    }
  };

  // Helper checking if a homework assignment is overdue
  const checkHomeworkDeadline = (hw: TimetableHomework) => {
    const rawDate = hw.deadline;
    if (!rawDate) return { isOverdue: false, statusText: 'Chưa có hạn', timeStr: '' };
    try {
      let day = 1, month = 0, year = 2026;
      if (rawDate.includes('/')) {
        const parts = rawDate.split('/');
        day = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        year = parseInt(parts[2], 10);
      } else if (rawDate.includes('-')) {
        const parts = rawDate.split('-');
        year = parseInt(parts[0], 10);
        month = parseInt(parts[1], 10) - 1;
        day = parseInt(parts[2], 10);
      }
      let hours = 23, minutes = 59;
      if (hw.dueTime && hw.dueTime.includes(':')) {
        const tParts = hw.dueTime.split(':');
        hours = parseInt(tParts[0], 10);
        minutes = parseInt(tParts[1], 10);
      }
      const due = new Date(year, month, day, hours, minutes, 0);

      const currentRef = currentTime;
      const isOverdue = currentRef.getTime() > due.getTime();
      const diffMs = due.getTime() - currentRef.getTime();
      const diffDays = Math.ceil(diffMs / (1000 * 60 * 60 * 24));

      let statusText = '';
      if (isOverdue) {
        statusText = 'Đã quá hạn nộp';
      } else {
        const diffHours = Math.floor(diffMs / (1000 * 60 * 60));
        if (diffHours < 24) {
          statusText = diffHours <= 1 ? 'Hạn chót trong 1 giờ tới' : `Còn ${diffHours} giờ`;
        } else if (diffDays === 1) {
          statusText = 'Còn 1 ngày';
        } else {
          statusText = `Còn ${diffDays} ngày`;
        }
      }

      return {
        isOverdue,
        statusText,
        timeStr: `${hw.dueTime ? hw.dueTime + ' ' : ''}${rawDate}`
      };
    } catch {
      return { isOverdue: false, statusText: 'Còn hạn', timeStr: rawDate };
    }
  };

  const handleOpenHomeworkModal = (hw: TimetableHomework, slot: TimetableItem) => {
    setActiveHomework(hw);
    setHomeworkSlot(slot);
    
    // Auto-detect previous submission method & pre-fill form for resubmission
    const method = hw.submissionMethod || (hw.submissionText ? 'text' : hw.submissionLinkUrl ? 'link' : 'file');
    setSubmissionTab(method === 'text' ? 'text' : method === 'link' ? 'link' : 'file');
    setSubmitText(hw.submissionText || '');
    setSubmitLink(hw.submissionLinkUrl || '');
    setSubmitFile(hw.submissionFileName ? { 
      name: hw.submissionFileName, 
      size: hw.submissionFileSize || '1.5 MB', 
      url: hw.submissionFileUrl || '' 
    } : null);
    setStudentNote(hw.studentNote || '');
    setHwSuccessMsg(null);
    setIsHomeworkModalOpen(true);
  };

  const handleSubmitHomework = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeHomework) return;

    if (submissionTab === 'file' && !submitFile) {
      studentToast('Vui lòng chọn hoặc tải lên tệp tin bài làm của bạn.', 'warning');
      return;
    }
    if (submissionTab === 'text' && !submitText.trim()) {
      studentToast('Vui lòng nhập nội dung bài làm của bạn.', 'warning');
      return;
    }
    if (submissionTab === 'link' && !submitLink.trim()) {
      studentToast('Vui lòng nhập đường dẫn liên kết bài làm của bạn.', 'warning');
      return;
    }

    setIsSubmittingHw(true);
    try {
      let uploadedFileUrl = submitFile?.url;
      let uploadedFileName = submitFile?.name;
      if (submissionTab === 'file' && submitFile?.rawFile) {
        const uploaded = await studentApi.uploadFile(submitFile.rawFile, 'homework');
        uploadedFileUrl = uploaded.url;
        uploadedFileName = uploaded.fileName;
      }

      const updatedHw = await studentApi.submitHomework({
        homeworkId: activeHomework.id,
        submissionType: submissionTab,
        textContent: submissionTab === 'text' ? submitText.trim() : undefined,
        fileName: submissionTab === 'file' ? uploadedFileName : undefined,
        fileSize: submissionTab === 'file' ? (submitFile?.size || '1.0 MB') : undefined,
        fileUrl: submissionTab === 'file' ? uploadedFileUrl : undefined,
        linkUrl: submissionTab === 'link' ? submitLink.trim() : undefined,
        studentNote: studentNote.trim() || undefined
      });

      // Update state in timetable
      setTimetable(prev => prev.map(slot => {
        if (!slot.homeworkList) return slot;
        return {
          ...slot,
          homeworkList: slot.homeworkList.map(h => h.id === activeHomework.id ? { ...h, ...updatedHw, isSubmitted: true } : h)
        };
      }));

      // Update selectedSlot if open
      if (selectedSlot && selectedSlot.homeworkList) {
        setSelectedSlot({
          ...selectedSlot,
          homeworkList: selectedSlot.homeworkList.map(h => h.id === activeHomework.id ? { ...h, ...updatedHw, isSubmitted: true } : h)
        });
      }

      setHwSuccessMsg('Bạn đã nộp bài tập thành công!');
      setTimeout(() => {
        setIsHomeworkModalOpen(false);
        setHwSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      studentToast(err.message || 'Lỗi khi nộp bài tập.', 'error');
    } finally {
      setIsSubmittingHw(false);
    }
  };

  const handleUnsubmitHomework = async () => {
    if (!activeHomework) return;
    const ok = await studentConfirm({
      title: 'Hủy nộp bài tập',
      message: 'Bạn có chắc chắn muốn hủy nộp bài tập này để nộp lại bài khác không?',
      confirmText: 'Hủy nộp',
      tone: 'danger'
    });
    if (!ok) return;

    setIsSubmittingHw(true);
    try {
      const updatedHw = await studentApi.unsubmitHomework(activeHomework.id);

      setTimetable(prev => prev.map(slot => {
        if (!slot.homeworkList) return slot;
        return {
          ...slot,
          homeworkList: slot.homeworkList.map(h => h.id === activeHomework.id ? { ...h, ...updatedHw, isSubmitted: false } : h)
        };
      }));

      if (selectedSlot && selectedSlot.homeworkList) {
        setSelectedSlot({
          ...selectedSlot,
          homeworkList: selectedSlot.homeworkList.map(h => h.id === activeHomework.id ? { ...h, ...updatedHw, isSubmitted: false } : h)
        });
      }

      setActiveHomework(prev => prev ? { ...prev, ...updatedHw, isSubmitted: false } : null);
      setSubmitFile(null);
      setSubmitText('');
      setSubmitLink('');
      setHwSuccessMsg('Đã hủy nộp bài thành công. Bạn có thể nộp lại bài mới.');
      setTimeout(() => setHwSuccessMsg(null), 2000);
    } catch (err: any) {
      studentToast(err.message || 'Lỗi khi hủy nộp bài.', 'error');
    } finally {
      setIsSubmittingHw(false);
    }
  };

  // Dynamic dates for chosen week
  const weekDates = useMemo<WeekRangeInfo>(() => getWeekDates(weekNo, currentTime), [weekNo, currentTime]);

  const handleSubmitLeave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!leaveReason.trim()) {
      studentToast('Vui lòng nhập lý do xin nghỉ', 'warning');
      return;
    }
    setIsSubmittingLeave(true);
    try {
      const dayObj = leaveSlot ? weekDates.days.find(d => d.no === leaveSlot.weekday) : null;
      const dateStr = dayObj ? `${dayObj.fullDateStr} (${dayObj.label})` : new Date().toLocaleDateString('vi-VN');
      const periodRangeStr = leaveSlot ? `${leaveSlot.periodName} (${leaveSlot.startTime} - ${leaveSlot.endTime})` : 'Cả buổi học';

      const newReq = await studentApi.createLeaveRequest({
        reason: leaveReason.trim(),
        reasonCategory: leaveCategory,
        date: dateStr,
        periodRange: periodRangeStr,
        subjectName: leaveSlot?.subjectName || 'Nghỉ học',
        teacherName: leaveSlot?.teacherName || 'GVCN Lớp 11A1',
        parentPhone: leaveParentPhone.trim(),
        note: leaveNote.trim() || undefined
      });

      setLeaveRequests(prev => [newReq, ...prev]);
      setLeaveSuccessMsg('Đơn xin nghỉ đã được gửi thành công đến Giáo viên chủ nhiệm!');
      setTimeout(() => {
        setIsLeaveModalOpen(false);
        setLeaveSuccessMsg(null);
      }, 1500);
    } catch (err: any) {
      studentToast(err.message || 'Có lỗi xảy ra khi gửi đơn xin nghỉ.', 'error');
    } finally {
      setIsSubmittingLeave(false);
    }
  };
  
  // Filter weekdays based on scope
  const visibleWeekdays: WeekdayInfo[] = useMemo(() => {
    if (weekScope === 'main') {
      return weekDates.days.filter(d => d.no <= 6);
    }
    return weekDates.days;
  }, [weekDates, weekScope]);

  // Weeks list filtered by current semester
  const DISPLAYED_WEEKS: WeekRangeInfo[] = useMemo(() => {
    if (semester === 'semester_1') {
      return Array.from({ length: 19 }, (_, i) => getWeekDates(i + 1, currentTime));
    } else {
      return Array.from({ length: 18 }, (_, i) => getWeekDates(i + 20, currentTime));
    }
  }, [semester, currentTime]);

  // Build clean A4 Landscape printable HTML and print/save as PDF via hidden iframe (no popup blocker)
  const handlePrintTimetable = () => {
    const semLabel = semester === 'semester_1' ? 'Học kỳ I' : 'Học kỳ II';
    const printDays = visibleWeekdays;
    const morningPeriods = [
      { no: 1, time: '07:00 – 07:45' },
      { no: 2, time: '07:50 – 08:35' },
      { no: 3, time: '08:55 – 09:40' },
      { no: 4, time: '09:45 – 10:30' },
      { no: 5, time: '10:40 – 11:25' }
    ];
    const afternoonPeriods = [
      { no: 1, time: '13:30 – 14:15' },
      { no: 2, time: '14:20 – 15:05' },
      { no: 3, time: '15:25 – 16:10' },
      { no: 4, time: '16:15 – 17:00' }
    ];

    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const renderSessionRows = (sessionKey: 'morning' | 'afternoon', periods: Array<{ no: number; time: string }>, sessionTitle: string) => {
      const headerRow = `<tr class="session-row"><td colspan="${printDays.length + 1}">${esc(sessionTitle)}</td></tr>`;
      const bodyRows = periods.map((p) => {
        const cells = printDays.map((d) => {
          const slot = getSlot(d.no, p.no, sessionKey);
          if (!slot) return `<td class="empty-cell">—</td>`;
          const tags: string[] = [];
          if (slot.testInfo || slot.lessonType === 'test') {
            tags.push(`<span class="tag tag-test">${slot.testInfo?.testType === 'test_45m' ? 'KT 45p' : 'KT 15p'}</span>`);
          }
          if (slot.lessonType === 'makeup') tags.push(`<span class="tag tag-makeup">Dạy bù</span>`);
          if (slot.isSubstitute) tags.push(`<span class="tag tag-sub">Dạy thay</span>`);
          if (slot.isRoomChanged) tags.push(`<span class="tag tag-room">Đổi phòng</span>`);
          return `
            <td class="slot-cell">
              <div class="subj">${esc(slot.subjectName)}</div>
              ${tags.length > 0 ? `<div class="tags">${tags.join(' ')}</div>` : ''}
              <div class="meta">${esc(slot.teacherName || '')}</div>
              <div class="room">${esc(slot.roomName || '')}</div>
            </td>
          `;
        }).join('');
        return `
          <tr>
            <td class="period-cell">
              <div class="p-no">Tiết ${p.no}</div>
              <div class="p-time">${esc(p.time)}</div>
            </td>
            ${cells}
          </tr>
        `;
      }).join('');
      return headerRow + bodyRows;
    };

    const html = `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <title>Thời khóa biểu Lớp 11A1 - Tuần ${weekNo}</title>
  <style>
    @page { size: A4 landscape; margin: 10mm; }
    * { box-sizing: border-box; }
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      color: #0f172a;
      margin: 0;
      padding: 0;
      -webkit-print-color-adjust: exact;
      print-color-adjust: exact;
    }
    .doc-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #0b4f8a;
      padding-bottom: 8px;
      margin-bottom: 10px;
    }
    .school-info { font-size: 11px; line-height: 1.45; }
    .school-info strong { font-size: 12px; color: #0b4f8a; }
    .title-block { text-align: center; flex: 1; }
    .title-block h1 { margin: 0; font-size: 16px; letter-spacing: 0.4px; color: #0f172a; }
    .title-block p { margin: 3px 0 0; font-size: 11px; color: #475569; }
    .meta-right { font-size: 10px; text-align: right; color: #475569; line-height: 1.45; }
    table { width: 100%; border-collapse: collapse; table-layout: fixed; }
    th, td { border: 1px solid #cbd5e1; padding: 4px 5px; vertical-align: middle; }
    thead th { background: #eff6ff; color: #1e3a8a; font-size: 11px; font-weight: 700; text-align: center; }
    thead th .subdate { font-size: 9.5px; font-weight: 500; color: #475569; display: block; margin-top: 1px; }
    .session-row td {
      background: #f1f5f9;
      color: #0f172a;
      font-weight: 700;
      font-size: 10.5px;
      text-align: left;
      padding: 4px 8px;
      text-transform: uppercase;
      letter-spacing: 0.3px;
    }
    .period-cell { width: 76px; text-align: center; background: #f8fafc; }
    .p-no { font-weight: 700; font-size: 11px; }
    .p-time { font-size: 9px; color: #64748b; margin-top: 1px; }
    .empty-cell { text-align: center; color: #cbd5e1; font-size: 11px; }
    .slot-cell { text-align: left; vertical-align: top; }
    .subj { font-weight: 700; font-size: 10.5px; color: #0f172a; line-height: 1.25; }
    .meta { font-size: 9px; color: #475569; margin-top: 2px; line-height: 1.2; }
    .room { font-size: 9px; color: #1d4ed8; font-weight: 600; margin-top: 1px; }
    .tags { margin-top: 2px; display: flex; flex-wrap: wrap; gap: 2px; }
    .tag { display: inline-block; font-size: 8px; font-weight: 700; padding: 1px 4px; border-radius: 3px; }
    .tag-test { background: #ffe4e6; color: #be123c; }
    .tag-room { background: #f3e8ff; color: #7e22ce; }
    .tag-sub { background: #fee2e2; color: #b91c1c; }
    .tag-makeup { background: #ffedd5; color: #c2410c; }
    .doc-footer {
      margin-top: 8px;
      display: flex;
      justify-content: space-between;
      font-size: 9.5px;
      color: #64748b;
    }
  </style>
</head>
<body>
  <div class="doc-header">
    <div class="school-info">
      <strong>TRƯỜNG THPT CHUYÊN “HỌC LẠI”</strong><br />
      Phòng học cố định: ${esc(DEFAULT_CLASSROOM)}
    </div>
    <div class="title-block">
      <h1>THỜI KHÓA BIỂU LỚP 11A1</h1>
      <p>Tuần ${weekNo} (${esc(weekDates.rangeStr)}) • ${esc(semLabel)} • Năm học ${esc(currentAcademicYearLabel)}</p>
    </div>
    <div class="meta-right">
      Hệ thống SOMS<br />
      Ngày xuất: ${esc(formatVietnameseDate(currentTime))}
    </div>
  </div>
  <table>
    <thead>
      <tr>
        <th style="width: 76px;">Tiết / Giờ</th>
        ${printDays.map(d => `<th>${esc(d.label)}<span class="subdate">${esc(d.dateStr)}</span></th>`).join('')}
      </tr>
    </thead>
    <tbody>
      ${renderSessionRows('morning', morningPeriods, 'Buổi sáng (07:00 – 11:25)')}
      ${renderSessionRows('afternoon', afternoonPeriods, 'Buổi chiều (13:30 – 17:00)')}
    </tbody>
  </table>
  <div class="doc-footer">
    <span>Ghi chú: [KT 15p / KT 45p] Tiết kiểm tra • [Đổi phòng] Di chuyển phòng thực hành/sân bãi • [Dạy thay / Dạy bù] Điều chỉnh lịch học.</span>
    <span>SOMS – School Operations Management System</span>
  </div>
</body>
</html>`;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      studentToast('Không thể khởi tạo khung in trên trình duyệt này.', 'error');
      return;
    }
    doc.open();
    doc.write(html);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1000);
    }, 250);
  };

  // Export timetable as a properly formatted 2D Excel workbook (.xls) with borders, colors, and merged headers
  const handleExportTimetableExcel = () => {
    const semLabel = semester === 'semester_1' ? 'Học kỳ I' : 'Học kỳ II';
    const semFile = semester === 'semester_1' ? 'HocKy1' : 'HocKy2';
    const exportDays = visibleWeekdays;
    const morningPeriods = [
      { no: 1, time: '07:00 - 07:45' },
      { no: 2, time: '07:50 - 08:35' },
      { no: 3, time: '08:55 - 09:40' },
      { no: 4, time: '09:45 - 10:30' },
      { no: 5, time: '10:40 - 11:25' }
    ];
    const afternoonPeriods = [
      { no: 1, time: '13:30 - 14:15' },
      { no: 2, time: '14:20 - 15:05' },
      { no: 3, time: '15:25 - 16:10' },
      { no: 4, time: '16:15 - 17:00' }
    ];

    const esc = (s: string) =>
      String(s || '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

    const totalCols = exportDays.length + 1;

    const buildSessionRows = (
      sessionKey: 'morning' | 'afternoon',
      periods: Array<{ no: number; time: string }>,
      sessionTitle: string
    ) => {
      const sectionHeader = `
        <tr>
          <td colspan="${totalCols}" style="background:#e2e8f0;color:#0f172a;font-weight:bold;font-size:11pt;text-align:left;padding:6px 8px;border:1px solid #94a3b8;">
            ${esc(sessionTitle)}
          </td>
        </tr>`;

      const rowsHtml = periods.map((p) => {
        const dayCells = exportDays.map((d) => {
          const slot = getSlot(d.no, p.no, sessionKey);
          if (!slot) {
            return `<td style="border:1px solid #cbd5e1;text-align:center;vertical-align:middle;color:#94a3b8;background:#f8fafc;">—</td>`;
          }
          const flags: string[] = [];
          if (slot.testInfo || slot.lessonType === 'test') {
            flags.push(slot.testInfo?.testType === 'test_45m' ? '[KT 45p]' : '[KT 15p]');
          }
          if (slot.lessonType === 'makeup') flags.push('[Dạy bù]');
          if (slot.isSubstitute) flags.push('[Dạy thay]');
          if (slot.isRoomChanged) flags.push('[Đổi phòng]');

          const bgColor = (slot.testInfo || slot.lessonType === 'test')
            ? '#fff1f2'
            : slot.isRoomChanged
            ? '#faf5ff'
            : slot.lessonType === 'club'
            ? '#eef2ff'
            : '#ffffff';

          return `
            <td style="border:1px solid #cbd5e1;vertical-align:top;text-align:left;padding:6px;background:${bgColor};mso-number-format:'\\@';">
              <div style="font-weight:bold;color:#0f172a;font-size:10.5pt;">${esc(slot.subjectName)}</div>
              ${flags.length > 0 ? `<div style="font-weight:bold;color:#be123c;font-size:9pt;">${esc(flags.join(' '))}</div>` : ''}
              ${slot.teacherName ? `<div style="color:#475569;font-size:9.5pt;">GV: ${esc(slot.teacherName)}</div>` : ''}
              ${slot.roomName ? `<div style="color:#1d4ed8;font-size:9.5pt;font-weight:bold;">Phòng: ${esc(slot.roomName)}</div>` : ''}
            </td>`;
        }).join('');

        return `
          <tr style="height:58pt;">
            <td style="border:1px solid #cbd5e1;text-align:center;vertical-align:middle;background:#f1f5f9;font-weight:bold;mso-number-format:'\\@';">
              <div style="font-size:10.5pt;color:#0f172a;">Tiết ${p.no}</div>
              <div style="font-size:9pt;color:#475569;font-weight:normal;">${esc(p.time)}</div>
            </td>
            ${dayCells}
          </tr>`;
      }).join('');

      return sectionHeader + rowsHtml;
    };

    const excelHtml = `<html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
<head>
  <meta http-equiv="Content-Type" content="text/html; charset=UTF-8" />
  <!--[if gte mso 9]>
  <xml>
    <x:ExcelWorkbook>
      <x:ExcelWorksheets>
        <x:ExcelWorksheet>
          <x:Name>ThoiKhoaBieu_Tuan${weekNo}</x:Name>
          <x:WorksheetOptions>
            <x:DisplayGridlines/>
            <x:Print>
              <x:ValidPrinterInfo/>
              <x:PaperSizeIndex>9</x:PaperSizeIndex>
              <x:HorizontalResolution>600</x:HorizontalResolution>
              <x:VerticalResolution>600</x:VerticalResolution>
            </x:Print>
          </x:WorksheetOptions>
        </x:ExcelWorksheet>
      </x:ExcelWorksheets>
    </x:ExcelWorkbook>
  </xml>
  <![endif]-->
  <style>
    body, table, td, th { font-family: Arial, sans-serif; }
    td { white-space: normal; word-wrap: break-word; }
    br { mso-data-placement: same-cell; }
  </style>
</head>
<body>
  <table cellspacing="0" cellpadding="4" style="border-collapse:collapse;width:100%;">
    <colgroup>
      <col style="width:95px;" />
      ${exportDays.map(() => `<col style="width:165px;" />`).join('')}
    </colgroup>
    <tr>
      <td colspan="${totalCols}" style="text-align:center;font-weight:bold;font-size:12pt;color:#0b4f8a;border:none;padding:4px;">
        TRƯỜNG THPT CHUYÊN “HỌC LẠI”
      </td>
    </tr>
    <tr>
      <td colspan="${totalCols}" style="text-align:center;font-weight:bold;font-size:15pt;color:#0f172a;border:none;padding:4px;">
        THỜI KHÓA BIỂU LỚP 11A1 – NĂM HỌC ${esc(currentAcademicYearLabel)}
      </td>
    </tr>
    <tr>
      <td colspan="${totalCols}" style="text-align:center;font-size:10.5pt;color:#475569;border:none;padding:2px 4px 10px;">
        Tuần ${weekNo} (${esc(weekDates.rangeStr)}) • ${esc(semLabel)} • Phòng cố định: ${esc(DEFAULT_CLASSROOM)}
      </td>
    </tr>
    <tr style="height:30pt;">
      <th style="border:1px solid #94a3b8;background:#0b4f8a;color:#ffffff;font-weight:bold;font-size:10.5pt;text-align:center;">
        Tiết / Giờ
      </th>
      ${exportDays.map(d => `
        <th style="border:1px solid #94a3b8;background:#0b4f8a;color:#ffffff;font-weight:bold;font-size:10.5pt;text-align:center;">
          ${esc(d.label)}<br/><span style="font-size:9pt;font-weight:normal;">(${esc(d.dateStr)})</span>
        </th>`).join('')}
    </tr>
    ${buildSessionRows('morning', morningPeriods, 'BUỔI SÁNG (07:00 – 11:25)')}
    ${buildSessionRows('afternoon', afternoonPeriods, 'BUỔI CHIỀU (13:30 – 17:00)')}
    <tr>
      <td colspan="${totalCols}" style="font-size:9.5pt;color:#64748b;border:none;padding-top:8px;">
        Ghi chú: [KT 15p / KT 45p] Tiết kiểm tra • [Đổi phòng] Chuyển phòng thực hành/sân bãi • [Dạy thay / Dạy bù] Điều chỉnh lịch học • Xuất từ SOMS ngày ${esc(formatVietnameseDate(currentTime))}.
      </td>
    </tr>
  </table>
</body>
</html>`;

    const blob = new Blob(['\uFEFF' + excelHtml], { type: 'application/vnd.ms-excel;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ThoiKhoaBieu_Lop11A1_Tuan${weekNo}_${semFile}.xls`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    studentToast(`Đã xuất file Excel Thời khóa biểu Tuần ${weekNo} (.xls).`, 'success');
  };

  // Real-time calculation helper
  const getSlotRealtimeStatus = (item: TimetableItem, isTargetDayToday: boolean) => {
    if (!isTargetDayToday) return { status: 'not_today' as const };

    const nowHours = currentTime.getHours();
    const nowMinutes = currentTime.getMinutes();
    const currentTotal = nowHours * 60 + nowMinutes;

    const [sh, sm] = item.startTime.split(':').map(Number);
    const [eh, em] = item.endTime.split(':').map(Number);
    const startTotal = sh * 60 + sm;
    const endTotal = eh * 60 + em;

    if (currentTotal >= startTotal && currentTotal <= endTotal) {
      const elapsed = currentTotal - startTotal;
      const duration = endTotal - startTotal;
      const remaining = endTotal - currentTotal;
      const percent = Math.min(100, Math.max(0, Math.round((elapsed / Math.max(1, duration)) * 100)));
      return { status: 'ongoing' as const, remaining, elapsed, percent };
    } else if (currentTotal < startTotal) {
      const diff = startTotal - currentTotal;
      return { status: 'upcoming' as const, diffMinutes: diff };
    } else {
      return { status: 'finished' as const };
    }
  };

  // Dynamic today weekday: 2 = T2, 3 = T3, ..., 7 = T7, 8 = CN
  const todayWeekdayNumber = useMemo(() => {
    const d = currentTime.getDay();
    return d === 0 ? 8 : d + 1;
  }, [currentTime]);

  // Find currently ongoing slot across the timetable today
  const currentOngoingSlot = useMemo(() => {
    return timetable.find(item => {
      if (item.weekday !== todayWeekdayNumber) return false;
      const res = getSlotRealtimeStatus(item, true);
      return res.status === 'ongoing';
    });
  }, [timetable, currentTime, todayWeekdayNumber]);

  // Find upcoming slot today
  const nextUpcomingSlot = useMemo(() => {
    const upcoming = timetable
      .filter(item => {
        if (item.weekday !== todayWeekdayNumber) return false;
        const res = getSlotRealtimeStatus(item, true);
        return res.status === 'upcoming';
      })
      .sort((a, b) => a.periodNo - b.periodNo);
    return upcoming[0] || null;
  }, [timetable, currentTime, todayWeekdayNumber]);

  const ongoingSlotStatus = useMemo(() => {
    if (!currentOngoingSlot) return null;
    return getSlotRealtimeStatus(currentOngoingSlot, true);
  }, [currentOngoingSlot, currentTime]);

  const upcomingSlotStatus = useMemo(() => {
    if (!nextUpcomingSlot) return null;
    return getSlotRealtimeStatus(nextUpcomingSlot, true);
  }, [nextUpcomingSlot, currentTime]);

  // Phase 4: Slot filter matching checker
  const slotMatchesFilter = (slot: TimetableItem): boolean => {
    // Keyword search
    if (searchKeyword.trim()) {
      const q = searchKeyword.trim().toLowerCase();
      const matchSubject = slot.subjectName.toLowerCase().includes(q);
      const matchTeacher = slot.teacherName.toLowerCase().includes(q);
      const matchRoom = slot.roomName.toLowerCase().includes(q);
      const matchCode = (slot.subjectCode || '').toLowerCase().includes(q);
      if (!matchSubject && !matchTeacher && !matchRoom && !matchCode) {
        return false;
      }
    }

    // Quick filter chip
    if (activeFilter === 'test') {
      return !!slot.testInfo;
    }
    if (activeFilter === 'change') {
      return !!slot.isRoomChanged || !!slot.isSubstitute;
    }
    if (activeFilter === 'homework') {
      return !!(slot.homeworkList && slot.homeworkList.some(hw => !hw.isSubmitted));
    }
    if (activeFilter === 'materials') {
      return !!(slot.materials && slot.materials.length > 0);
    }

    return true;
  };

  // Phase 4: Filter counts for badges
  const filterCounts = useMemo(() => {
    let test = 0;
    let change = 0;
    let homework = 0;
    let materials = 0;

    timetable.forEach(slot => {
      if (slot.testInfo) test++;
      if (slot.isRoomChanged || slot.isSubstitute) change++;
      if (slot.homeworkList && slot.homeworkList.some(hw => !hw.isSubmitted)) homework++;
      if (slot.materials && slot.materials.length > 0) materials++;
    });

    return { total: timetable.length, test, change, homework, materials };
  }, [timetable]);

  // Phase 4: Weekly Workload & Analytics
  const weeklyAnalytics = useMemo(() => {
    const totalSlots = timetable.length;
    const testCount = timetable.filter(s => s.testInfo).length;
    const homeworkCount = timetable.reduce((acc, s) => acc + (s.homeworkList ? s.homeworkList.length : 0), 0);
    const materialsCount = timetable.reduce((acc, s) => acc + (s.materials ? s.materials.length : 0), 0);

    const subjectMap: Record<string, number> = {};
    timetable.forEach(s => {
      subjectMap[s.subjectName] = (subjectMap[s.subjectName] || 0) + 1;
    });

    const subjectBreakdown = Object.entries(subjectMap)
      .map(([name, count]) => ({
        name,
        count,
        percentage: Math.round((count / Math.max(1, totalSlots)) * 100)
      }))
      .sort((a, b) => b.count - a.count);

    const dayMap: Record<number, { count: number; tests: number; changes: number }> = {};
    for (let day = 2; day <= 8; day++) {
      dayMap[day] = { count: 0, tests: 0, changes: 0 };
    }

    timetable.forEach(s => {
      if (dayMap[s.weekday]) {
        dayMap[s.weekday].count++;
        if (s.testInfo) dayMap[s.weekday].tests++;
        if (s.isRoomChanged || s.isSubstitute) dayMap[s.weekday].changes++;
      }
    });

    const dayLabels: Record<number, string> = {
      2: 'Thứ Hai',
      3: 'Thứ Ba',
      4: 'Thứ Tư',
      5: 'Thứ Năm',
      6: 'Thứ Sáu',
      7: 'Thứ Bảy',
      8: 'Chủ Nhật'
    };

    const dailyWorkload = Object.entries(dayMap)
      .map(([dayStr, data]) => {
        const day = Number(dayStr);
        let level: 'light' | 'moderate' | 'heavy' = 'light';
        let advice = 'Lịch học nhẹ nhàng, thích hợp làm bài tập và giải trí.';

        if (data.count >= 5 || data.tests > 0) {
          level = 'heavy';
          advice = data.tests > 0
            ? `Có ${data.tests} bài kiểm tra! Nên ôn bài kỹ từ tối hôm trước.`
            : 'Lịch học kín 5 tiết, cần chuẩn bị đầy đủ sách vở.';
        } else if (data.count >= 4) {
          level = 'moderate';
          advice = 'Khối lượng học vừa phải, tập trung nghe giảng trên lớp.';
        }

        return {
          weekday: day,
          label: dayLabels[day] || `Thứ ${day}`,
          periodCount: data.count,
          testCount: data.tests,
          changeCount: data.changes,
          level,
          advice
        };
      })
      .filter(d => d.periodCount > 0);

    return {
      totalSlots,
      testCount,
      homeworkCount,
      materialsCount,
      subjectBreakdown,
      dailyWorkload
    };
  }, [timetable]);

  // Click slot handler - opens rich inspection modal
  const handleSlotClick = (slot: TimetableItem) => {
    setSelectedSlot(slot);
    setIsDetailModalOpen(true);
  };

  // Helper to query slot by day & period
  const getSlot = (weekday: number, periodNo: number, sess: 'morning' | 'afternoon') => {
    return timetable.find(
      t => t.weekday === weekday && 
           t.periodNo === periodNo && 
           (t.session || 'morning').toLowerCase() === sess.toLowerCase()
    );
  };

  // Standard Morning & Afternoon periods configuration
  const morningPeriods = [
    { no: 1, time: '07:00 – 07:45' },
    { no: 2, time: '07:50 – 08:35' },
    { no: 3, time: '08:55 – 09:40' },
    { no: 4, time: '09:45 – 10:30' },
    { no: 5, time: '10:40 – 11:25' }
  ];

  const afternoonPeriods = [
    { no: 1, time: '13:30 – 14:15' },
    { no: 2, time: '14:20 – 15:05' },
    { no: 3, time: '15:25 – 16:10' },
    { no: 4, time: '16:15 – 17:00' }
  ];

  const currentPeriods = session === 'morning' ? morningPeriods : afternoonPeriods;

  // Selected Day items for 'day' view
  const selectedDayLessons = useMemo(() => {
    return timetable
      .filter(t => t.weekday === selectedDayNo)
      .sort((a, b) => {
        if ((a.session || 'morning') !== (b.session || 'morning')) {
          return a.session === 'morning' ? -1 : 1;
        }
        return a.periodNo - b.periodNo;
      });
  }, [timetable, selectedDayNo]);

  // Count tests in current week
  const weekTestsCount = useMemo(() => {
    return timetable.filter(t => t.lessonType === 'test' || t.testInfo).length;
  }, [timetable]);

  // Count room changes in current week
  const weekRoomChangesCount = useMemo(() => {
    return timetable.filter(t => t.isRoomChanged).length;
  }, [timetable]);

  if (isLoading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-32 bg-white rounded-3xl border border-slate-100" />
        <div className="h-14 bg-white rounded-2xl border border-slate-100" />
        <div className="h-96 bg-white rounded-2xl border border-slate-100" />
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* 1. Header Banner with School Campus Backdrop & Real-time Live Status Bar */}
      <div className="bg-white rounded-3xl border border-slate-100 shadow-sm relative overflow-hidden">
        {/* School campus backdrop */}
        <div className="absolute inset-y-0 right-0 w-full sm:w-3/5 lg:w-1/2 pointer-events-none select-none overflow-hidden">
          <div
            className="w-full h-full bg-cover bg-right bg-no-repeat transition-transform duration-700 hover:scale-105"
            style={{
              backgroundImage: "url('/assets/clean-school-bg.jpg')",
              backgroundPosition: "right 20% center"
            }}
          />
          <div className="absolute inset-0 bg-gradient-to-r from-white via-white/85 via-35% to-transparent" />
        </div>

        {/* Content of Header Banner */}
        <div className="relative z-10 p-5 sm:p-7 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0 shadow-inner">
              <CalendarDays className="w-7 h-7" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-tight">
                  Thời khóa biểu học sinh
                </h1>
                <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-blue-50 text-blue-700 border border-blue-200">
                  Lớp 11A1 • {semester === 'semester_1' ? 'Học kỳ I' : 'Học kỳ II'}
                </span>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold flex items-center gap-1.5 border transition-all ${
                  isLiveConnected
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                    : 'bg-amber-50 text-amber-700 border-amber-200'
                }`}>
                  <span className={`w-1.5 h-1.5 rounded-full ${isLiveConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'}`} />
                  {isLiveConnected ? 'API Trực tiếp' : 'Dữ liệu cục bộ'}
                </span>
              </div>
              <p className="text-xs sm:text-sm text-slate-500 font-medium mt-1">
                Phòng học cố định: <strong className="text-slate-800">{DEFAULT_CLASSROOM}</strong> • Năm học {currentAcademicYearLabel}
              </p>
            </div>
          </div>

          {/* Real-time Ticker Box on Right */}
          <div className="bg-slate-900/90 text-white backdrop-blur-md rounded-2xl p-3 sm:px-4 sm:py-2.5 border border-slate-800 shadow-sm flex items-center gap-3 shrink-0">
            <div className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
            </div>
            <div className="text-left">
              <div className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">
                Thời gian thực tế
              </div>
              <div className="text-xs sm:text-sm font-black font-mono text-emerald-400">
                {currentTime.toLocaleTimeString('vi-VN')} • {formatVietnameseDate(currentTime)}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* 2. Real-Time Status Notification Pill (Thông báo tiết đang diễn ra / Giờ ra chơi / Kiểm tra) */}
      <div className="bg-gradient-to-r from-blue-900 via-indigo-900 to-[#0A2E68] text-white rounded-2xl p-3.5 sm:p-4 shadow-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-white/10 backdrop-blur-xs flex items-center justify-center shrink-0 border border-white/15">
            {currentOngoingSlot ? (
              <Activity className="w-5 h-5 text-emerald-400 animate-pulse" />
            ) : (
              <Clock className="w-5 h-5 text-amber-300" />
            )}
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-black uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/25 border border-emerald-400/40 text-emerald-300">
                {currentOngoingSlot ? 'ĐANG TRONG TIẾT HỌC' : 'THÔNG TIN HIỆN TẠI'}
              </span>
              <span className="text-xs text-blue-200 hidden sm:inline">•</span>
              <span className="text-xs text-blue-100 font-semibold truncate">
                {currentOngoingSlot 
                  ? `${currentOngoingSlot.periodName}: ${currentOngoingSlot.subjectName} – ${currentOngoingSlot.roomName}`
                  : nextUpcomingSlot
                    ? `Tiết tiếp theo: ${nextUpcomingSlot.periodName} – ${nextUpcomingSlot.subjectName} (bắt đầu ${nextUpcomingSlot.startTime})`
                    : 'Không còn tiết học nào trong ngày hôm nay'}
              </span>
            </div>
            <p className="text-xs text-blue-200/90 mt-0.5 truncate">
              {currentOngoingSlot?.teacherInstructions ||
                nextUpcomingSlot?.teacherInstructions ||
                `Tuần ${weekNo} có ${weekTestsCount} tiết kiểm tra và ${weekRoomChangesCount} tiết đổi phòng / khu thực hành.`}
            </p>
          </div>
        </div>

        {/* Quick KPI stats & filter actions in week */}
        <div className="flex flex-wrap items-center gap-2 shrink-0 text-xs">
          {(currentOngoingSlot || nextUpcomingSlot) && (
            <button
              type="button"
              onClick={() => handleSlotClick((currentOngoingSlot || nextUpcomingSlot)!)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 font-bold transition-all cursor-pointer"
              title="Xem chi tiết tiết học hiện tại / sắp tới"
            >
              <Eye className="w-3.5 h-3.5" />
              <span>Xem tiết này</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setViewTab('week');
              setActiveFilter(prev => (prev === 'test' ? 'all' : 'test'));
            }}
            title="Bấm để lọc nhanh các tiết có kiểm tra trong tuần"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeFilter === 'test' && viewTab === 'week'
                ? 'bg-rose-500/35 border-rose-300 text-white shadow-sm ring-2 ring-rose-400/40'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            <Flame className="w-3.5 h-3.5 text-rose-400" />
            <span><strong>{weekTestsCount}</strong> tiết có kiểm tra</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setViewTab('week');
              setActiveFilter(prev => (prev === 'change' ? 'all' : 'change'));
            }}
            title="Bấm để lọc nhanh các tiết đổi phòng / dạy thay trong tuần"
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border transition-all cursor-pointer ${
              activeFilter === 'change' && viewTab === 'week'
                ? 'bg-amber-500/35 border-amber-300 text-white shadow-sm ring-2 ring-amber-400/40'
                : 'bg-white/10 hover:bg-white/20 border-white/15 text-white'
            }`}
          >
            <MapPin className="w-3.5 h-3.5 text-amber-300" />
            <span><strong>{weekRoomChangesCount}</strong> tiết đổi phòng</span>
          </button>
        </div>
      </div>

      {/* 3. Main View Selector & Export Action Bar (Chia làm 2 hàng rõ ràng, thoáng mắt) */}
      <div className="bg-white rounded-2xl p-3 sm:p-3.5 border border-slate-100 shadow-xs space-y-3">
        {/* Hàng 1: Chuyển đổi các chế độ xem thời khóa biểu (View Tabs) */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-1.5 sm:gap-2 overflow-x-auto scrollbar-none pb-0.5">
            <button
              onClick={() => setViewTab('week')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                viewTab === 'week'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
              }`}
            >
              <Calendar className="w-4 h-4" />
              <span>Theo tuần (T2 – CN)</span>
            </button>

            <button
              onClick={() => setViewTab('day')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                viewTab === 'day'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
              }`}
            >
              <CalendarDays className="w-4 h-4" />
              <span>Theo ngày</span>
            </button>

            <button
              onClick={() => setViewTab('changes')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                viewTab === 'changes'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
              }`}
            >
              <ArrowLeftRight className="w-4 h-4" />
              <span>Lịch đổi & Dạy bù</span>
              {changes.length > 0 && (
                <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
              )}
            </button>

            <button
              onClick={() => setViewTab('history')}
              className={`px-3.5 py-2 rounded-xl font-bold text-xs sm:text-sm flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                viewTab === 'history'
                  ? 'bg-blue-600 text-white shadow-xs'
                  : 'bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200/80'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Sự kiện & Ngày lễ</span>
            </button>
          </div>

          <div className="hidden md:flex items-center gap-2 text-xs text-slate-400 font-medium shrink-0">
            <span>Chế độ:</span>
            <span className="font-bold text-slate-700 bg-slate-100 px-2 py-0.5 rounded-lg">
              {viewTab === 'week' ? 'Xem cả tuần' : viewTab === 'day' ? 'Xem chi tiết ngày' : viewTab === 'changes' ? 'Lịch đổi & dạy bù' : 'Sự kiện & ngày lễ'}
            </span>
          </div>
        </div>

        {/* Đường kẻ phân cách tinh tế giữa 2 hàng */}
        <div className="border-t border-slate-100" />

        {/* Hàng 2: Các tiện ích học tập & thao tác nhanh (Utilities & Actions) */}
        <div className="flex flex-wrap items-center justify-between gap-2">
          {/* Nhóm tiện ích học tập bên trái */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsNotesDrawerOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200/80 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              title="Quản lý ghi chú cá nhân của bạn"
            >
              <StickyNote className="w-4 h-4 text-amber-600" />
              <span>Ghi chú cá nhân</span>
              {uncompletedNotesCount > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-amber-600 text-white text-[10px] font-black">
                  {uncompletedNotesCount}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsLeaveListModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200/80 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              title="Xem danh sách các đơn xin nghỉ tiết / buổi học"
            >
              <CalendarX className="w-4 h-4 text-rose-600" />
              <span>Đơn xin nghỉ</span>
              {leaveRequests.length > 0 && (
                <span className="px-1.5 py-0.2 rounded-full bg-rose-600 text-white text-[10px] font-black">
                  {leaveRequests.length}
                </span>
              )}
            </button>

            <button
              onClick={() => setIsAnalyticsModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-indigo-50 hover:bg-indigo-100 text-indigo-700 border border-indigo-200/80 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              title="Xem phân tích khối lượng học tập và chỉ số tải lượng tuần"
            >
              <BarChart3 className="w-4 h-4 text-indigo-600" />
              <span>Tải lượng tuần</span>
            </button>
          </div>

          {/* Nhóm công cụ & hành động bên phải */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={() => setIsPrintModalOpen(true)}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer"
              title="In hoặc xuất Thời khóa biểu (PDF / Excel)"
            >
              <Printer className="w-4 h-4 text-blue-600" />
              <span>In & Xuất TKB</span>
            </button>

            <button
              onClick={() => fetchTimetable(false)}
              disabled={isRefreshing}
              className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-bold text-xs sm:text-sm flex items-center gap-2 shadow-xs transition-all cursor-pointer disabled:opacity-50"
              title="Làm mới thời khóa biểu từ máy chủ"
            >
              <RotateCw className={`w-4 h-4 text-slate-600 ${isRefreshing ? 'animate-spin text-blue-600' : ''}`} />
              <span>{isRefreshing ? 'Đang tải...' : 'Làm mới'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* 4. Week Navigation & Session Toggle Bar */}
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-100 shadow-xs flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Left: Semester Selector & Week Navigator */}
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          {/* Semester Toggle Pill */}
          <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
            <button
              type="button"
              onClick={() => handleSemesterChange('semester_1')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                semester === 'semester_1'
                  ? 'bg-white text-blue-600 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Học kỳ I
            </button>
            <button
              type="button"
              onClick={() => handleSemesterChange('semester_2')}
              className={`px-3 py-1.5 rounded-lg transition-all cursor-pointer ${
                semester === 'semester_2'
                  ? 'bg-white text-blue-600 font-bold shadow-2xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Học kỳ II
            </button>
          </div>

          <div className="flex items-center gap-1">
            <button
              onClick={() => setWeekNo(prev => Math.max(minWeek, prev - 1))}
              disabled={weekNo <= minWeek}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
              title="Tuần trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>

            {/* Dropdown Selector */}
            <div className="relative group">
              <select
                value={weekNo}
                onChange={(e) => setWeekNo(Number(e.target.value))}
                aria-label="Chọn tuần học"
                className="appearance-none pl-3 pr-8 py-2 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200 text-xs sm:text-sm font-bold text-slate-800 cursor-pointer focus:outline-none focus:ring-2 focus:ring-blue-500/30 focus:border-blue-500 transition-all shadow-2xs"
              >
                {DISPLAYED_WEEKS.map(w => (
                  <option key={w.weekNo} value={w.weekNo}>
                    Tuần {w.weekNo} ({w.rangeStr}) {w.weekNo === initialWeekInfo.weekNo ? '• (Tuần này)' : ''}
                  </option>
                ))}
              </select>
              <ChevronDown className="w-4 h-4 text-slate-400 absolute right-2.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>

            <button
              onClick={() => setWeekNo(prev => Math.min(maxWeek, prev + 1))}
              disabled={weekNo >= maxWeek}
              className="p-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 disabled:opacity-40 transition-colors cursor-pointer"
              title="Tuần kế tiếp"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>

          {/* Today button shortcut */}
          <button
            onClick={() => {
              if (semester !== initialWeekInfo.semester) setSemester(initialWeekInfo.semester);
              setWeekNo(initialWeekInfo.weekNo);
            }}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
              weekNo === initialWeekInfo.weekNo && semester === initialWeekInfo.semester
                ? 'bg-blue-50 text-blue-600 border border-blue-200 font-black'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            Tuần này (T{initialWeekInfo.weekNo})
          </button>

          {/* 7-Day Scope Toggle: T2-CN vs T2-T6 */}
          {viewTab === 'week' && (
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
              <button
                onClick={() => setWeekScope('all')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  weekScope === 'all'
                    ? 'bg-white text-blue-600 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Cả tuần (T2 – CN)
              </button>
              <button
                onClick={() => setWeekScope('main')}
                className={`px-2.5 py-1 rounded-lg transition-all ${
                  weekScope === 'main'
                    ? 'bg-white text-blue-600 font-bold shadow-2xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                Chính khóa (T2 – T6)
              </button>
            </div>
          )}
        </div>

        {/* Right: Morning / Afternoon Session Switcher */}
        <div className="flex items-center gap-1.5 p-1 bg-slate-100 rounded-xl w-full md:w-auto justify-center">
          <button
            onClick={() => setSession('morning')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              session === 'morning'
                ? 'bg-white text-blue-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Sun className="w-4 h-4 text-amber-500" />
            <span>Buổi sáng (Chính khóa)</span>
          </button>

          <button
            onClick={() => setSession('afternoon')}
            className={`flex items-center gap-1.5 px-4 py-2 rounded-lg font-bold text-xs sm:text-sm transition-all cursor-pointer ${
              session === 'afternoon'
                ? 'bg-white text-indigo-600 shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Moon className="w-4 h-4 text-indigo-500" />
            <span>Buổi chiều (Thể dục & CLB)</span>
          </button>
        </div>
      </div>

      {/* 4.5. REALTIME COUNTDOWN & NEXT CLASS WIDGET */}
      {(() => {
        if (currentOngoingSlot && ongoingSlotStatus && ongoingSlotStatus.status === 'ongoing') {
          return (
            <div className="bg-gradient-to-r from-emerald-600 via-teal-600 to-cyan-600 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                  <Clock className="w-6 h-6 text-white animate-pulse" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-emerald-400/30 text-emerald-100 text-[10px] font-black uppercase tracking-wider">
                      ● Đang diễn ra
                    </span>
                    <span className="text-xs text-emerald-100 font-semibold">
                      {currentOngoingSlot.periodName} ({currentOngoingSlot.startTime} – {currentOngoingSlot.endTime})
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight mt-0.5">
                    {currentOngoingSlot.subjectName} • {currentOngoingSlot.roomName}
                  </h3>
                  <p className="text-xs text-emerald-100">
                    GV: <strong>{currentOngoingSlot.teacherName}</strong>
                    {currentOngoingSlot.testInfo && ' • 🔥 Tiết có bài kiểm tra'}
                    {currentOngoingSlot.isRoomChanged && ' • 📍 Đổi phòng học'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                <div className="text-right">
                  <div className="text-xs text-emerald-100 font-medium">Thời gian còn lại</div>
                  <div className="text-xl font-black text-white">
                    {ongoingSlotStatus.remaining ?? 0} phút
                  </div>
                </div>
                <button
                  onClick={() => handleSlotClick(currentOngoingSlot)}
                  className="px-4 py-2.5 rounded-xl bg-white text-emerald-800 hover:bg-emerald-50 font-bold text-xs shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  Xem chi tiết
                </button>
              </div>
            </div>
          );
        }

        if (nextUpcomingSlot && upcomingSlotStatus && upcomingSlotStatus.status === 'upcoming') {
          return (
            <div className="bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 rounded-2xl p-4 sm:p-5 text-white shadow-md flex flex-col md:flex-row items-start md:items-center justify-between gap-4 animate-in fade-in">
              <div className="flex items-center gap-3.5">
                <div className="w-12 h-12 rounded-xl bg-white/20 backdrop-blur-md flex items-center justify-center shrink-0">
                  <Sparkles className="w-6 h-6 text-yellow-300" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-blue-400/30 text-blue-100 text-[10px] font-black uppercase tracking-wider">
                      ⏱️ Tiết học sắp tới
                    </span>
                    <span className="text-xs text-blue-100 font-semibold">
                      {nextUpcomingSlot.periodName} ({nextUpcomingSlot.startTime} – {nextUpcomingSlot.endTime})
                    </span>
                  </div>
                  <h3 className="text-lg sm:text-xl font-black tracking-tight mt-0.5">
                    {nextUpcomingSlot.subjectName} • {nextUpcomingSlot.roomName}
                  </h3>
                  <p className="text-xs text-blue-100">
                    GV: <strong>{nextUpcomingSlot.teacherName}</strong>
                    {nextUpcomingSlot.testInfo && ' • 🔥 Tiết có bài kiểm tra'}
                    {nextUpcomingSlot.isRoomChanged && ' • 📍 Lưu ý đổi phòng'}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-4 w-full md:w-auto justify-between md:justify-end">
                <div className="text-right">
                  <div className="text-xs text-blue-100 font-medium">Bắt đầu sau</div>
                  <div className="text-xl font-black text-yellow-300">
                    {upcomingSlotStatus.diffMinutes ?? 0} phút
                  </div>
                </div>
                <button
                  onClick={() => handleSlotClick(nextUpcomingSlot)}
                  className="px-4 py-2.5 rounded-xl bg-white text-indigo-800 hover:bg-blue-50 font-bold text-xs shadow-sm transition-all cursor-pointer whitespace-nowrap"
                >
                  Chuẩn bị bài
                </button>
              </div>
            </div>
          );
        }

        return (
          <div className="bg-gradient-to-r from-slate-800 to-slate-900 rounded-2xl p-4 text-white shadow-xs flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <Coffee className="w-5 h-5 text-amber-400" />
              <div>
                <p className="text-xs sm:text-sm font-bold">
                  {todayWeekdayNumber >= 2 && todayWeekdayNumber <= 7
                    ? 'Bạn hiện không có tiết học nào đang diễn ra trong khung giờ này.'
                    : 'Hôm nay là ngày nghỉ cuối tuần! Chúc bạn có thời gian nghỉ ngơi vui vẻ.'}
                </p>
                <p className="text-[11px] text-slate-300">
                  Hãy kiểm tra bài tập về nhà và tài liệu đính kèm để chuẩn bị sẵn sàng cho các tiết học tiếp theo.
                </p>
              </div>
            </div>
            <button
              onClick={() => setIsAnalyticsModalOpen(true)}
              className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-bold transition-all cursor-pointer shrink-0"
            >
              <BarChart3 className="w-3.5 h-3.5 text-amber-300" />
              <span>Xem tải lượng tuần</span>
            </button>
          </div>
        );
      })()}

      {/* 4.6. SMART SEARCH & QUICK FILTER BAR (chỉ hiển thị ở tab Theo tuần & Theo ngày) */}
      {(viewTab === 'week' || viewTab === 'day') && (
      <div className="bg-white rounded-2xl p-3 sm:p-4 border border-slate-100 shadow-xs flex flex-col md:flex-row items-stretch md:items-center justify-between gap-3">
        {/* Left: Search input */}
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3 pointer-events-none" />
          <input
            type="text"
            value={searchKeyword}
            onChange={(e) => setSearchKeyword(e.target.value)}
            placeholder="Tìm theo môn học, giáo viên, phòng học..."
            className="w-full pl-9 pr-8 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 text-slate-800 placeholder-slate-400"
          />
          {searchKeyword && (
            <button
              type="button"
              onClick={() => setSearchKeyword('')}
              className="absolute right-2.5 top-2.5 text-slate-400 hover:text-slate-600 p-0.5 rounded-full"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {/* Center: Quick Filter Chips */}
        <div className="flex flex-wrap items-center gap-1.5 text-xs font-bold overflow-x-auto pb-1 md:pb-0">
          <button
            type="button"
            onClick={() => setActiveFilter('all')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'all'
                ? 'bg-blue-600 text-white shadow-2xs'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            <span>Tất cả</span>
            <span className="text-[10px] opacity-80">({filterCounts.total})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('test')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'test'
                ? 'bg-rose-600 text-white shadow-2xs'
                : 'bg-rose-50 text-rose-700 hover:bg-rose-100 border border-rose-100'
            }`}
          >
            <Flame className="w-3 h-3 text-rose-500" />
            <span>Có kiểm tra</span>
            {filterCounts.test > 0 && <span className="text-[10px] opacity-80">({filterCounts.test})</span>}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('change')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'change'
                ? 'bg-purple-600 text-white shadow-2xs'
                : 'bg-purple-50 text-purple-700 hover:bg-purple-100 border border-purple-100'
            }`}
          >
            <ArrowLeftRight className="w-3 h-3 text-purple-500" />
            <span>Đổi phòng / Dạy thay</span>
            {filterCounts.change > 0 && <span className="text-[10px] opacity-80">({filterCounts.change})</span>}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('homework')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'homework'
                ? 'bg-amber-600 text-white shadow-2xs'
                : 'bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-100'
            }`}
          >
            <CheckSquare className="w-3 h-3 text-amber-500" />
            <span>Bài tập</span>
            {filterCounts.homework > 0 && <span className="text-[10px] opacity-80">({filterCounts.homework})</span>}
          </button>

          <button
            type="button"
            onClick={() => setActiveFilter('materials')}
            className={`px-3 py-1.5 rounded-xl transition-all cursor-pointer flex items-center gap-1 ${
              activeFilter === 'materials'
                ? 'bg-indigo-600 text-white shadow-2xs'
                : 'bg-indigo-50 text-indigo-700 hover:bg-indigo-100 border border-indigo-100'
            }`}
          >
            <FolderDown className="w-3 h-3 text-indigo-500" />
            <span>Tài liệu</span>
            {filterCounts.materials > 0 && <span className="text-[10px] opacity-80">({filterCounts.materials})</span>}
          </button>
        </div>
      </div>
      )}

      {/* 5. TAB VIEW 1: THEO TUẦN (WEEKLY GRID) */}
      {viewTab === 'week' && (
        <div className="space-y-4">
          <div className="bg-white rounded-2xl border border-slate-100 p-4 sm:p-5 shadow-xs overflow-hidden">
            {/* Header info bar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pb-3 mb-2 border-b border-slate-100">
              <div className="flex items-center gap-2">
                {session === 'morning' ? (
                  <Sun className="w-4 h-4 text-amber-500" />
                ) : (
                  <Moon className="w-4 h-4 text-indigo-500" />
                )}
                <span className="font-bold text-slate-800 text-xs sm:text-sm">
                  Thời khóa biểu {session === 'morning' ? 'Buổi sáng (07:00 – 11:25)' : 'Buổi chiều (13:30 – 17:00)'}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline">• Nhấn vào tiết bất kỳ để xem chi tiết bài học & dặn dò</span>
              </div>
              
              <div className="flex items-center gap-3 text-xs text-slate-500">
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  <span>Có kiểm tra</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-purple-500" />
                  <span>Đổi phòng</span>
                </span>
                <span className="flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                  <span>Ngoại khóa/CLB</span>
                </span>
              </div>
            </div>

            {/* Timetable Table with BREAK TIME ROWS inserted */}
            <div className="overflow-x-auto lg:overflow-x-visible">
              <table className="w-full table-fixed text-center border-collapse min-w-[640px] lg:min-w-0">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-700 text-xs bg-slate-50/60">
                    <th className="py-2.5 px-1.5 w-[78px] font-bold text-center">Tiết / Giờ</th>
                    {visibleWeekdays.map(d => (
                      <th
                        key={d.no}
                        className={`py-2.5 px-1 font-bold text-center transition-colors ${
                          d.isToday ? 'bg-blue-50 text-blue-900 font-black rounded-t-xl' : ''
                        }`}
                      >
                        <div className="flex items-center justify-center gap-1">
                          <span className="truncate">{d.label}</span>
                          {d.isToday && (
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-600 animate-ping shrink-0" />
                          )}
                        </div>
                        <div className="text-[10px] font-medium text-slate-500 font-mono mt-0.5 truncate">
                          {d.dateStr}
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-xs">
                  {currentPeriods.map((period) => {
                    // Check if a morning break follows this period
                    const morningBreak = session === 'morning' 
                      ? MORNING_BREAKS.find(b => b.afterPeriod === period.no) 
                      : null;
                    const afternoonBreak = session === 'afternoon'
                      ? AFTERNOON_BREAKS.find(b => b.afterPeriod === period.no)
                      : null;
                    const currentBreak = morningBreak || afternoonBreak;

                    return (
                      <React.Fragment key={period.no}>
                        <tr className="hover:bg-slate-50/50 transition-colors">
                          {/* Combined Period No + Time */}
                          <td className="py-2 px-1 text-center align-middle">
                            <div className="font-black text-slate-800 text-xs leading-tight">
                              Tiết {period.no}
                            </div>
                            <div className="font-mono text-[10px] font-semibold text-slate-500 mt-0.5 leading-tight">
                              {period.time.replace(/\s*–\s*/g, '-')}
                            </div>
                          </td>

                          {/* Day Cells */}
                          {visibleWeekdays.map(d => {
                            const slot = getSlot(d.no, period.no, session);
                            
                            // Free slot (để trống gọn gàng)
                            if (!slot) {
                              return (
                                <td
                                  key={d.no}
                                  className={`p-1 align-stretch ${d.isToday ? 'bg-blue-50/20' : ''}`}
                                >
                                  <div className="min-h-[76px] rounded-xl border border-dashed border-slate-200/80 bg-slate-50/30 flex items-center justify-center text-xs text-slate-300">
                                    —
                                  </div>
                                </td>
                              );
                            }

                            const badgeStyle = getSubjectCellBadge(slot.subjectName);
                            const realtimeInfo = getSlotRealtimeStatus(slot, d.isToday);
                            const isOngoing = realtimeInfo.status === 'ongoing';
                            const hasTest = !!slot.testInfo || slot.lessonType === 'test';
                            const isRoomChanged = !!slot.isRoomChanged;
                            const slotNotes = getSlotNotes(slot);
                            const isMatch = slotMatchesFilter(slot);
                            const hasUnsubmittedHw = slot.homeworkList && slot.homeworkList.some(h => !h.isSubmitted);
                            const hasMaterials = slot.materials && slot.materials.length > 0;

                            return (
                              <td
                                key={d.no}
                                className={`p-1 align-stretch ${d.isToday ? 'bg-blue-50/20' : ''}`}
                              >
                                <div
                                  onClick={() => handleSlotClick(slot)}
                                  className={`min-h-[76px] p-1.5 sm:p-2 rounded-xl border flex flex-col justify-between cursor-pointer transition-all duration-150 text-left relative group overflow-hidden ${badgeStyle.bg} ${
                                    !isMatch ? 'opacity-20 grayscale-[70%] scale-[0.98] hover:opacity-100 hover:grayscale-0 hover:scale-100' : ''
                                  } ${
                                    isOngoing
                                      ? 'ring-2 ring-emerald-500 shadow-md bg-emerald-50/90 scale-[1.01]'
                                      : hasTest
                                      ? 'ring-1.5 ring-rose-400 shadow-xs hover:shadow-md'
                                      : 'shadow-2xs hover:shadow-xs hover:border-blue-300'
                                  }`}
                                >
                                  {/* Subject Title & Test / Extracurricular icon */}
                                  <div className="min-w-0">
                                    <div className="flex items-center justify-between gap-1">
                                      <div className="flex items-center gap-1 min-w-0">
                                        <BookOpen className={`w-3 h-3 shrink-0 ${badgeStyle.iconColor}`} />
                                        <span className="font-bold truncate leading-tight text-[11px] sm:text-xs" title={slot.subjectName}>
                                          {slot.subjectName}
                                        </span>
                                      </div>

                                      {/* Right indicators */}
                                      <div className="flex items-center gap-0.5 shrink-0">
                                        {/* Live Ongoing Indicator */}
                                        {isOngoing && (
                                          <span className="flex h-2 w-2 relative shrink-0">
                                            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                                          </span>
                                        )}

                                        {/* Homework Indicator */}
                                        {hasUnsubmittedHw && (
                                          <span title="Có bài tập chưa nộp" className="text-[10px]">📝</span>
                                        )}

                                        {/* Materials Indicator */}
                                        {hasMaterials && (
                                          <span title="Có tài liệu đính kèm" className="text-[10px]">📎</span>
                                        )}

                                        {/* Personal Note Indicator */}
                                        {slotNotes.length > 0 && (() => {
                                          const allCompleted = slotNotes.every(n => n.status === 'completed');
                                          const hasInProgress = slotNotes.some(n => n.status === 'in_progress');
                                          return (
                                            <span
                                              className={`inline-flex items-center gap-0.5 px-1 py-0.2 rounded-md text-white text-[9px] font-black shrink-0 shadow-2xs ${
                                                allCompleted
                                                  ? 'bg-emerald-600'
                                                  : hasInProgress
                                                  ? 'bg-blue-600'
                                                  : 'bg-amber-500'
                                              }`}
                                              title={`${slotNotes.length} ghi chú cá nhân (${
                                                allCompleted ? 'Đã hoàn thành' : hasInProgress ? 'Đang thực hiện' : 'Chưa hoàn thành'
                                              })`}
                                            >
                                              <StickyNote className="w-2.5 h-2.5" />
                                              <span>{slotNotes.length}</span>
                                              {allCompleted && <Check className="w-2 h-2" />}
                                            </span>
                                          );
                                        })()}
                                      </div>
                                    </div>

                                    {/* Test Badge or Extracurricular badge if applicable (shown in comfortable mode or if test) */}
                                    {hasTest && (
                                      <div className="mt-0.5">
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-rose-600 text-white text-[9px] font-black uppercase tracking-wider shadow-2xs">
                                          <Flame className="w-2.5 h-2.5" />
                                          {slot.testInfo?.testType === 'test_45m' ? 'KT 1 Tiết (45p)' : 'KT 15p'}
                                        </span>
                                      </div>
                                    )}

                                    {slot.lessonType === 'makeup' && !hasTest && (
                                      <div className="mt-0.5">
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-orange-600 text-white text-[9px] font-black uppercase tracking-wider">
                                          Dạy bù
                                        </span>
                                      </div>
                                    )}

                                    {slot.lessonType === 'club' && (
                                      <div className="mt-0.5">
                                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.2 rounded-md bg-indigo-600 text-white text-[9px] font-black uppercase tracking-wider">
                                          CLB & Ngoại khóa
                                        </span>
                                      </div>
                                    )}
                                  </div>

                                  {/* Bottom: Room Name with Changed Room Flag */}
                                  <div className="flex items-center justify-between text-[10px] font-semibold mt-0.5">
                                    <span className={`truncate flex items-center gap-0.5 ${
                                      isRoomChanged ? 'text-purple-700 font-bold bg-purple-100/70 px-1 rounded' : 'text-slate-600'
                                    }`}>
                                      {isRoomChanged && <MapPin className="w-2.5 h-2.5 text-purple-600 shrink-0" />}
                                      {slot.roomName}
                                    </span>

                                    {slot.isSubstitute && (
                                      <span className="text-[9px] bg-red-100 text-red-700 px-1 rounded font-bold shrink-0">
                                        Thay
                                      </span>
                                    )}
                                  </div>
                                </div>
                              </td>
                            );
                          })}
                        </tr>

                        {/* ================= INSERT BREAK TIME ROW ================= */}
                        {currentBreak && (
                          <tr className="bg-amber-50/60 border-y border-amber-200/60 text-amber-900 font-medium">
                            <td colSpan={1 + visibleWeekdays.length} className="py-2 px-3">
                              <div className="flex items-center justify-between text-xs max-w-4xl mx-auto">
                                <div className="flex items-center gap-2">
                                  <div className="w-6 h-6 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                                    <Coffee className="w-3.5 h-3.5" />
                                  </div>
                                  <span className="font-bold text-amber-900">
                                    🔔 {currentBreak.name} ({currentBreak.startTime} – {currentBreak.endTime} • {currentBreak.duration})
                                  </span>
                                  <span className="text-amber-700/80 text-[11px] hidden md:inline">
                                    – {currentBreak.note}
                                  </span>
                                </div>
                                <span className="text-[11px] font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
                                  Giải lao
                                </span>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* 6. TAB VIEW 2: THEO NGÀY (DAILY TIMELINE VIEW) */}
      {viewTab === 'day' && (
        <div className="space-y-4">
          {/* Day Selector Pill Bar (Thứ Hai -> Chủ Nhật) */}
          <div className="bg-white rounded-2xl p-2 border border-slate-100 shadow-xs flex items-center gap-1.5 overflow-x-auto scrollbar-none">
            {weekDates.days.map(d => {
              const isSelected = d.no === selectedDayNo;
              return (
                <button
                  key={d.no}
                  onClick={() => setSelectedDayNo(d.no)}
                  className={`flex flex-col items-center py-2 px-4 rounded-xl min-w-[95px] transition-all cursor-pointer ${
                    isSelected
                      ? 'bg-blue-600 text-white shadow-xs'
                      : 'text-slate-700 hover:bg-slate-50 border border-slate-100'
                  }`}
                >
                  <span className="text-xs font-bold leading-tight">
                    {d.label}
                  </span>
                  <span className={`text-[11px] font-mono mt-0.5 ${isSelected ? 'text-blue-100' : 'text-slate-400'}`}>
                    {d.dateStr}
                  </span>
                </button>
              );
            })}
          </div>

          {/* Daily Schedule List */}
          <div className="bg-white rounded-2xl border border-slate-100 p-5 shadow-xs space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-2">
                <CalendarDays className="w-5 h-5 text-blue-600" />
                <h3 className="font-bold text-slate-900 text-base">
                  Lịch học chi tiết: {weekDates.days.find(d => d.no === selectedDayNo)?.label} ({weekDates.days.find(d => d.no === selectedDayNo)?.fullDateStr})
                </h3>
              </div>
              <span className="text-xs font-semibold text-slate-500">
                Tổng cộng: {selectedDayLessons.length} tiết học / hoạt động
              </span>
            </div>

            {selectedDayLessons.length === 0 ? (
              <div className="py-12 text-center text-slate-400 text-sm">
                Không có lịch học nào trong ngày này. Học sinh tự học và nghỉ ngơi.
              </div>
            ) : (
              <div className="space-y-3">
                {selectedDayLessons.map((slot, sIdx) => {
                  const badgeStyle = getSubjectCellBadge(slot.subjectName);
                  const hasTest = !!slot.testInfo || slot.lessonType === 'test';
                  const isRoomChanged = !!slot.isRoomChanged;
                  const slotNotes = getSlotNotes(slot);
                  const isMatch = slotMatchesFilter(slot);

                  return (
                    <div
                      key={sIdx}
                      onClick={() => handleSlotClick(slot)}
                      className={`p-4 rounded-2xl border transition-all cursor-pointer flex flex-col md:flex-row items-start md:items-center justify-between gap-3 ${badgeStyle.bg} hover:shadow-md hover:border-blue-300 ${
                        !isMatch ? 'opacity-25 grayscale-[70%] scale-[0.99] hover:opacity-100 hover:grayscale-0' : ''
                      }`}
                    >
                      <div className="flex items-start gap-3.5 min-w-0">
                        {/* Period No & Time */}
                        <div className="w-14 h-14 rounded-xl bg-white shadow-xs border border-slate-200/60 flex flex-col items-center justify-center shrink-0">
                          <span className="text-xs font-black text-slate-800">
                            {slot.periodName}
                          </span>
                          <span className="text-[10px] font-mono text-slate-400 font-bold">
                            {slot.session === 'afternoon' ? 'Chiều' : 'Sáng'}
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-bold text-slate-900 text-sm sm:text-base">
                              {slot.subjectName}
                            </h4>
                            <span className="text-xs font-mono text-slate-500 font-semibold">
                              ({slot.startTime} – {slot.endTime})
                            </span>

                            {hasTest && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-rose-600 text-white flex items-center gap-1 shadow-2xs">
                                <Flame className="w-3 h-3" />
                                {slot.testInfo?.testName || 'Có bài kiểm tra'}
                              </span>
                            )}

                            {isRoomChanged && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-100 text-purple-700 border border-purple-200 flex items-center gap-1">
                                <MapPin className="w-3 h-3" />
                                Đổi phòng: {slot.roomName}
                              </span>
                            )}

                            {slotNotes.length > 0 && (
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 border border-amber-200 flex items-center gap-1">
                                <StickyNote className="w-3 h-3 text-amber-600" />
                                <span>{slotNotes.length} ghi chú</span>
                              </span>
                            )}
                          </div>

                          <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600 mt-1.5">
                            <span className="flex items-center gap-1">
                              <User className="w-3.5 h-3.5 text-slate-400" />
                              {slot.teacherName}
                            </span>
                            <span className="flex items-center gap-1">
                              <MapPin className="w-3.5 h-3.5 text-slate-400" />
                              {slot.roomName}
                            </span>
                            {slot.teacherPhone && (
                              <span className="flex items-center gap-1 text-slate-500">
                                <Phone className="w-3.5 h-3.5 text-slate-400" />
                                {slot.teacherPhone}
                              </span>
                            )}
                          </div>

                          {slot.teacherInstructions && (
                            <p className="text-xs text-slate-700 font-medium mt-1.5 bg-white/70 p-2 rounded-lg border border-slate-200/50">
                              💬 <strong>Dặn dò:</strong> {slot.teacherInstructions}
                            </p>
                          )}
                        </div>
                      </div>

                      <div className="shrink-0 self-end md:self-center">
                        <button
                          type="button"
                          className="px-3 py-1.5 rounded-xl bg-white hover:bg-slate-50 text-blue-600 border border-slate-200 text-xs font-bold transition-all shadow-2xs"
                        >
                          Xem chi tiết
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* 7. TAB VIEW 3: LỊCH ĐỔI & DẠY BÙ (SUBSTITUTE & ROOM CHANGES) */}
      {viewTab === 'changes' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Megaphone className="w-5 h-5 text-blue-600" />
              <h3 className="font-bold text-slate-900 text-base">
                Thông báo thay đổi lịch học & Dạy bù tuần 20
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              3 thông báo có hiệu lực
            </span>
          </div>

          <div className="space-y-3">
            {changes.map(ch => (
              <div
                key={ch.id}
                className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-200 transition-all space-y-2 shadow-2xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      ch.type === 'substitute' ? 'bg-red-50 text-red-600 border border-red-200' : 'bg-blue-50 text-blue-600 border border-blue-200'
                    }`}>
                      {ch.badgeText}
                    </span>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {ch.title}
                    </h4>
                  </div>
                  <span className="text-xs font-mono text-slate-400">
                    Áp dụng: {ch.effectiveDate}
                  </span>
                </div>
                <p className="text-xs font-semibold text-slate-700">
                  {ch.description}
                </p>
                <p className="text-xs text-slate-500 bg-white p-2.5 rounded-lg border border-slate-200/60">
                  {ch.detail}
                </p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 8. TAB VIEW 4: SỰ KIỆN & NGÀY LỄ TRƯỜNG TỔ CHỨC */}
      {viewTab === 'history' && (
        <div className="bg-white rounded-2xl border border-slate-100 p-5 sm:p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-amber-500" />
              <h3 className="font-bold text-slate-900 text-base">
                Sự kiện lễ hội & ngày nghỉ lễ sắp tới ({upcomingEventsAndHolidays.length})
              </h3>
            </div>
            <span className="text-xs text-slate-500 font-medium">
              Năm học {currentAcademicYearLabel}
            </span>
          </div>

          {upcomingEventsAndHolidays.length === 0 ? (
            <div className="py-8 text-center text-xs text-slate-500 font-medium">
              Hiện chưa có sự kiện hoặc ngày nghỉ lễ sắp tới trong năm học này.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {upcomingEventsAndHolidays.map(evt => (
                <div
                  key={evt.id}
                  className="p-4 rounded-2xl border border-slate-200/80 bg-slate-50/50 hover:bg-white hover:border-blue-300 transition-all space-y-2 shadow-2xs"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                      evt.isDayOff 
                        ? 'bg-rose-50 text-rose-700 border border-rose-200' 
                        : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                    }`}>
                      {evt.badgeText}
                    </span>
                    <div className="flex items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-blue-50 text-blue-700">
                        {evt.daysLeft === 0 ? 'Hôm nay' : `Còn ${evt.daysLeft} ngày`}
                      </span>
                      <span className="text-xs font-mono text-slate-500 font-semibold">
                        {evt.formattedDate}
                      </span>
                    </div>
                  </div>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {evt.title}
                  </h4>
                  <p className="text-xs text-slate-600 leading-relaxed">
                    {evt.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* =========================================================================
          9. MODAL CHI TIẾT TIẾT HỌC (DETAILED SLOT INSPECTION MODAL)
          Hiển thị đầy đủ thông tin: kiểm tra, phòng học đổi/chính, giáo viên, dặn dò
         ========================================================================= */}
      {isDetailModalOpen && selectedSlot && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            onClick={(e) => e.stopPropagation()}
            className="bg-white rounded-3xl max-w-xl w-full p-5 sm:p-7 shadow-2xl border border-slate-100 max-h-[92vh] overflow-y-auto space-y-5"
          >
            {/* Header: Subject Title & Close button */}
            <div className="flex items-start justify-between gap-3 pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-2xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <BookOpen className="w-6 h-6" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-lg sm:text-xl font-black text-slate-900">
                      {selectedSlot.subjectName}
                    </h2>
                    <span className="text-xs font-mono font-bold px-2 py-0.5 rounded-md bg-slate-100 text-slate-700">
                      {selectedSlot.subjectCode}
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 font-medium mt-0.5">
                    {selectedSlot.periodName} ({selectedSlot.startTime} – {selectedSlot.endTime}) • {selectedSlot.session === 'afternoon' ? 'Buổi chiều' : 'Buổi sáng'}
                  </p>
                </div>
              </div>

              <button
                onClick={() => setIsDetailModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
                title="Đóng chi tiết"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* BLOCK 1: THÔNG TIN KIỂM TRA (NẾU CÓ BÀI KIỂM TRA) */}
            {selectedSlot.testInfo && (
              <div className="p-4 rounded-2xl bg-gradient-to-r from-rose-50 via-rose-50/70 to-orange-50 border border-rose-200 space-y-2.5">
                <div className="flex items-center gap-2 text-rose-700 font-black text-sm">
                  <Flame className="w-4 h-4 text-rose-600" />
                  <span>TIẾT HỌC CÓ BÀI KIỂM TRA THƯỜNG XUYÊN / ĐỊNH KỲ</span>
                </div>
                <div className="text-xs space-y-1.5 text-slate-800">
                  <div>
                    <strong>Tên bài kiểm tra:</strong> {selectedSlot.testInfo.testName}
                  </div>
                  <div className="flex flex-wrap gap-4 text-slate-700">
                    <span><strong>Thời gian:</strong> {selectedSlot.testInfo.durationMinutes} phút</span>
                    <span><strong>Hình thức:</strong> {selectedSlot.testInfo.format === 'trac_nghiem' ? 'Trắc nghiệm khách quan' : selectedSlot.testInfo.format === 'hon_hop' ? 'Trắc nghiệm (70%) + Tự luận (30%)' : 'Tự luận'}</span>
                  </div>
                  <div>
                    <strong>Phạm vi kiến thức:</strong> {selectedSlot.testInfo.scope}
                  </div>
                  {selectedSlot.testInfo.materialsNeeded && (
                    <div className="p-2 rounded-lg bg-white/80 border border-rose-100 text-rose-900 font-semibold">
                      ✏️ <strong>Dụng cụ cần mang theo:</strong> {selectedSlot.testInfo.materialsNeeded}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* BLOCK 2: THÔNG TIN PHÒNG HỌC (ĐỔI PHÒNG VS PHÒNG CỐ ĐỊNH) */}
            <div className={`p-4 rounded-2xl border space-y-2 ${
              selectedSlot.isRoomChanged
                ? 'bg-purple-50/70 border-purple-200'
                : 'bg-slate-50 border-slate-200/80'
            }`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <MapPin className={`w-4 h-4 ${selectedSlot.isRoomChanged ? 'text-purple-600' : 'text-slate-500'}`} />
                  <span>Địa điểm & Phòng học</span>
                </div>
                <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded-full ${
                  selectedSlot.isRoomChanged
                    ? 'bg-purple-600 text-white'
                    : 'bg-slate-200 text-slate-700'
                }`}>
                  {selectedSlot.isRoomChanged ? 'LƯU Ý: ĐỔI PHÒNG CHỨC NĂNG' : 'PHÒNG HỌC CỐ ĐỊNH'}
                </span>
              </div>

              <div className="text-sm font-black text-slate-900">
                {selectedSlot.roomName}
              </div>

              {selectedSlot.isRoomChanged ? (
                <p className="text-xs text-purple-900 font-medium">
                  Tiết học diễn ra tại phòng chức năng đặc thù. Học sinh vui lòng di chuyển trước giờ vào lớp 5 phút để ổn định vị trí.
                </p>
              ) : (
                <p className="text-xs text-slate-500">
                  Học tại phòng học văn hóa cố định của lớp 11A1 (Nhà A, Tầng 3).
                </p>
              )}
            </div>

            {/* BLOCK 3: GIÁO VIÊN BỘ MÔN & THÔNG TIN LIÊN HỆ */}
            <div className="p-4 rounded-2xl bg-white border border-slate-200 space-y-2.5">
              <div className="text-xs font-bold text-slate-800 flex items-center gap-2">
                <User className="w-4 h-4 text-blue-600" />
                <span>Giáo viên giảng dạy</span>
                {selectedSlot.isSubstitute && (
                  <span className="text-[10px] bg-red-100 text-red-700 px-1.5 py-0.2 rounded font-bold">
                    Dạy thay
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-blue-100 text-blue-700 font-bold flex items-center justify-center shrink-0 text-sm">
                    {selectedSlot.teacherName.split(' ').slice(-1)[0][0]}
                  </div>
                  <div>
                    <h4 className="font-bold text-slate-900 text-sm">
                      {selectedSlot.teacherName}
                    </h4>
                    <p className="text-xs text-slate-500">
                      Giáo viên bộ môn {selectedSlot.subjectName}
                    </p>
                  </div>
                </div>

                {selectedSlot.teacherPhone && (
                  <a
                    href={`tel:${selectedSlot.teacherPhone.replace(/\s+/g, '')}`}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-100 hover:bg-blue-50 hover:text-blue-600 text-slate-700 text-xs font-bold transition-colors cursor-pointer"
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>{selectedSlot.teacherPhone}</span>
                  </a>
                )}
              </div>
            </div>

            {/* BLOCK 4: DẶN DÒ CỦA GIÁO VIÊN */}
            {selectedSlot.teacherInstructions && (
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100 space-y-1.5 text-xs text-slate-800">
                <div className="font-bold text-blue-900 flex items-center gap-1.5">
                  <FileText className="w-4 h-4 text-blue-600" />
                  <span>Dặn dò & Hướng dẫn chuẩn bị bài của giáo viên:</span>
                </div>
                <p className="leading-relaxed text-slate-700">
                  {selectedSlot.teacherInstructions}
                </p>
              </div>
            )}

            {/* BLOCK 4.1: TÀI LIỆU HỌC TẬP & SLIDE BÀI GIẢNG */}
            {selectedSlot.materials && selectedSlot.materials.length > 0 && (
              <div className="p-4 rounded-2xl bg-indigo-50/60 border border-indigo-100 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-indigo-950">
                    <FolderDown className="w-4 h-4 text-indigo-600" />
                    <span>Tài liệu học tập & Slide bài giảng ({selectedSlot.materials.length})</span>
                  </div>
                  <span className="text-[10px] text-indigo-600 bg-indigo-100/70 font-semibold px-2 py-0.5 rounded-full">
                    Đính kèm bài học
                  </span>
                </div>

                <div className="space-y-2">
                  {selectedSlot.materials.map(mat => (
                    <div
                      key={mat.id}
                      className="p-2.5 bg-white rounded-xl border border-indigo-100/80 shadow-2xs flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-black text-[10px] shrink-0 uppercase ${
                          mat.fileType === 'pdf'
                            ? 'bg-red-100 text-red-700'
                            : mat.fileType === 'pptx'
                            ? 'bg-orange-100 text-orange-700'
                            : mat.fileType === 'docx'
                            ? 'bg-blue-100 text-blue-700'
                            : 'bg-emerald-100 text-emerald-700'
                        }`}>
                          {mat.fileType}
                        </div>
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 truncate">{mat.title}</p>
                          <div className="flex items-center gap-2 text-[10px] text-slate-500">
                            {mat.fileSize && <span>{mat.fileSize}</span>}
                            {mat.uploadDate && <span>• Tải lên: {mat.uploadDate}</span>}
                          </div>
                        </div>
                      </div>

                      <a
                        href={mat.fileUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="px-2.5 py-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                        title="Tải về hoặc mở tài liệu"
                      >
                        <FileDown className="w-3.5 h-3.5" />
                        <span className="hidden sm:inline">Xem tài liệu</span>
                      </a>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BLOCK 4.2: NHIỆM VỤ & BÀI TẬP VỀ NHÀ */}
            {selectedSlot.homeworkList && selectedSlot.homeworkList.length > 0 && (
              <div className="p-4 rounded-2xl bg-amber-50/70 border border-amber-200/80 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                    <CheckSquare className="w-4 h-4 text-amber-600" />
                    <span>Nhiệm vụ & Bài tập về nhà ({selectedSlot.homeworkList.length})</span>
                  </div>
                  <span className="text-[10px] text-amber-700 bg-amber-100 font-semibold px-2 py-0.5 rounded-full">
                    Cần hoàn thành
                  </span>
                </div>

                <div className="space-y-2.5">
                  {selectedSlot.homeworkList.map((hw) => (
                    <div
                      key={hw.id}
                      className="p-3 bg-white rounded-xl border border-amber-200/70 shadow-2xs space-y-2 text-left"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-xs font-bold text-slate-900 leading-snug">{hw.title}</p>
                          {(hw.description || hw.notes) && (
                            <p className="text-[11px] text-slate-600 mt-1 line-clamp-2">
                              {hw.description || hw.notes}
                            </p>
                          )}
                        </div>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                          hw.isSubmitted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                        }`}>
                          {hw.isSubmitted ? 'Đã nộp bài' : 'Chưa làm'}
                        </span>
                      </div>

                      {(() => {
                        const deadline = checkHomeworkDeadline(hw);
                        return (
                          <div className="flex flex-wrap items-center justify-between text-[11px] pt-1.5 border-t border-slate-100 gap-2">
                            <div className="flex items-center gap-2">
                              <span className={`flex items-center gap-1 font-semibold ${
                                deadline.isOverdue ? 'text-rose-600' : 'text-slate-600'
                              }`}>
                                <Clock className="w-3 h-3" />
                                Hạn chót: {deadline.timeStr}
                              </span>
                              <span className={`px-2 py-0.2 rounded-md font-bold text-[10px] ${
                                deadline.isOverdue
                                  ? 'bg-rose-100 text-rose-700'
                                  : 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                              }`}>
                                {deadline.statusText}
                              </span>
                            </div>

                            <div className="flex items-center gap-2">
                              <span className="text-slate-400">
                                {hw.submissionType === 'online' ? 'Trực tuyến' : 'Nộp trên lớp'}
                              </span>

                              {hw.submissionType === 'online' ? (
                                hw.isSubmitted ? (
                                  !deadline.isOverdue ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHomeworkModal(hw, selectedSlot)}
                                      className="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 shadow-2xs bg-indigo-600 hover:bg-indigo-700 text-white"
                                      title="Bài tập chưa hết hạn - Bạn có thể nộp lại bài làm mới"
                                    >
                                      <RefreshCw className="w-3.5 h-3.5" />
                                      <span>Nộp lại bài</span>
                                    </button>
                                  ) : (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHomeworkModal(hw, selectedSlot)}
                                      className="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-2xs bg-slate-100 hover:bg-slate-200 text-slate-700"
                                      title="Đã hết hạn - Xem bài nộp"
                                    >
                                      <Eye className="w-3.5 h-3.5" />
                                      <span>Xem bài nộp</span>
                                    </button>
                                  )
                                ) : (
                                  !deadline.isOverdue ? (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenHomeworkModal(hw, selectedSlot)}
                                      className="px-3 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1 shadow-2xs bg-emerald-600 hover:bg-emerald-700 text-white"
                                    >
                                      <UploadCloud className="w-3.5 h-3.5" />
                                      <span>Nộp bài ngay</span>
                                    </button>
                                  ) : (
                                    <span className="px-2.5 py-1 rounded-lg text-xs font-bold bg-rose-50 text-rose-600 border border-rose-200 flex items-center gap-1">
                                      <Lock className="w-3 h-3" />
                                      <span>Đã khóa nộp bài</span>
                                    </span>
                                  )
                                )
                              ) : (
                                <button
                                  type="button"
                                  onClick={() => {
                                    const newSubmitted = !hw.isSubmitted;
                                    setTimetable(prev => prev.map(slot => {
                                      if (!slot.homeworkList) return slot;
                                      return {
                                        ...slot,
                                        homeworkList: slot.homeworkList.map(h => h.id === hw.id ? { ...h, isSubmitted: newSubmitted } : h)
                                      };
                                    }));
                                    setSelectedSlot(prev => {
                                      if (!prev || !prev.homeworkList) return prev;
                                      return {
                                        ...prev,
                                        homeworkList: prev.homeworkList.map(h => h.id === hw.id ? { ...h, isSubmitted: newSubmitted } : h)
                                      };
                                    });
                                  }}
                                  className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                                    hw.isSubmitted
                                      ? 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                                      : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                  }`}
                                >
                                  <Check className="w-3 h-3" />
                                  <span>{hw.isSubmitted ? 'Đã làm xong' : 'Đánh dấu đã làm'}</span>
                                </button>
                              )}
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* BLOCK 5: GHI CHÚ CÁ NHÂN CỦA TIẾT HỌC */}
            <div className="p-4 rounded-2xl bg-amber-50/60 border border-amber-200/80 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-amber-900">
                  <StickyNote className="w-4 h-4 text-amber-600" />
                  <span>Ghi chú cá nhân của tôi ({getSlotNotes(selectedSlot).length})</span>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setNoteModalSlot(selectedSlot);
                    setEditingNote(null);
                    setIsNoteModalOpen(true);
                  }}
                  className="px-3 py-1.5 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition-colors cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm ghi chú</span>
                </button>
              </div>

              {getSlotNotes(selectedSlot).length === 0 ? (
                <div className="text-center py-4 bg-white/70 rounded-xl border border-amber-100 text-xs text-amber-800 space-y-1">
                  <p className="font-semibold">Chưa có ghi chú nào cho tiết học này.</p>
                  <p className="text-[11px] text-slate-500">
                    Bạn có thể thêm ghi chú bài tập về nhà, chuẩn bị sách vở hoặc dụng cụ thí nghiệm.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5 max-h-60 overflow-y-auto pr-1">
                  {getSlotNotes(selectedSlot).map(note => {
                    const isCompleted = note.status === 'completed';
                    const isInProgress = note.status === 'in_progress';

                    return (
                      <div
                        key={note.id}
                        className={`p-3 rounded-xl border shadow-2xs space-y-2 text-left transition-all ${
                          isCompleted
                            ? 'bg-slate-50/90 border-slate-200'
                            : isInProgress
                            ? 'bg-blue-50/40 border-blue-200'
                            : 'bg-white border-amber-200/70'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <div className="flex items-center gap-2 mb-0.5">
                              {/* Status Chip (Clickable to switch status) */}
                              <button
                                type="button"
                                onClick={async () => {
                                  const nextStatus = isCompleted ? 'pending' : isInProgress ? 'completed' : 'in_progress';
                                  await studentApi.updateNoteStatus(note.id, nextStatus);
                                  fetchNotes();
                                }}
                                className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider transition-all cursor-pointer flex items-center gap-1 shadow-2xs ${
                                  isCompleted
                                    ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                    : isInProgress
                                    ? 'bg-blue-100 text-blue-800 hover:bg-blue-200'
                                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                                }`}
                                title="Bấm để đổi trạng thái ghi chú (Chưa xong -> Đang làm -> Đã xong)"
                              >
                                {isCompleted ? (
                                  <>
                                    <CheckCircle2 className="w-3 h-3 text-emerald-700" />
                                    <span>Đã xong</span>
                                  </>
                                ) : isInProgress ? (
                                  <>
                                    <Clock className="w-3 h-3 text-blue-700" />
                                    <span>Đang làm</span>
                                  </>
                                ) : (
                                  <>
                                    <Square className="w-3 h-3 text-slate-500" />
                                    <span>Chưa xong</span>
                                  </>
                                )}
                              </button>

                              <h5 className={`text-xs font-bold ${isCompleted ? 'line-through text-slate-400' : 'text-slate-900'}`}>
                                {note.noteTitle}
                              </h5>
                            </div>
                            {note.content && (
                              <p className="text-[11px] text-slate-600 mt-0.5 leading-relaxed whitespace-pre-line">
                                {note.content}
                              </p>
                            )}
                          </div>
                          <div className="flex items-center gap-1 shrink-0">
                            {/* Quick status action button */}
                            {isCompleted ? (
                              <button
                                type="button"
                                onClick={async () => {
                                  await studentApi.updateNoteStatus(note.id, 'pending');
                                  fetchNotes();
                                }}
                                className="px-2 py-0.5 rounded-lg text-slate-600 hover:text-amber-800 hover:bg-amber-50 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer border border-slate-200"
                                title="Mở lại ghi chú này"
                              >
                                <Undo2 className="w-3 h-3 text-slate-500" />
                                <span>Mở lại</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                onClick={async () => {
                                  await studentApi.updateNoteStatus(note.id, 'completed');
                                  fetchNotes();
                                }}
                                className="px-2 py-0.5 rounded-lg text-emerald-700 hover:bg-emerald-100 bg-emerald-50 border border-emerald-200 text-[11px] font-bold flex items-center gap-1 transition-colors cursor-pointer shadow-2xs"
                                title="Đánh dấu ghi chú này đã hoàn thành"
                              >
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                                <span>Hoàn thành</span>
                              </button>
                            )}

                            <button
                              type="button"
                              onClick={() => {
                                setEditingNote(note);
                                setNoteModalSlot(selectedSlot);
                                setIsNoteModalOpen(true);
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-blue-600 hover:bg-blue-50 transition-colors"
                              title="Sửa ghi chú"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                            </button>
                            <button
                              type="button"
                              onClick={async () => {
                                const ok = await studentConfirm({
                                  title: 'Xóa ghi chú cá nhân',
                                  message: 'Bạn có chắc chắn muốn xóa ghi chú này không?',
                                  confirmText: 'Xóa ghi chú',
                                  tone: 'danger'
                                });
                                if (ok) {
                                  await studentApi.deleteNote(note.id);
                                  studentToast('Đã xóa ghi chú cá nhân.', 'success');
                                  fetchNotes();
                                }
                              }}
                              className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                              title="Xóa ghi chú"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                      {/* Checklist items with inline add & delete */}
                      <div className="space-y-1 pt-1 border-t border-slate-100">
                        {note.items && note.items.map(item => (
                          <div
                            key={item.id}
                            className="flex items-center justify-between group p-1 rounded-lg hover:bg-slate-50 text-[11px]"
                          >
                            <button
                              type="button"
                              onClick={async () => {
                                await studentApi.updateChecklistItem(note.id, item.id, {
                                  isCompleted: !item.isCompleted
                                });
                                fetchNotes();
                              }}
                              className="flex items-center gap-2 text-left flex-1 min-w-0 cursor-pointer"
                            >
                              {item.isCompleted ? (
                                <CheckSquare className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                              ) : (
                                <Square className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span className={item.isCompleted ? 'line-through text-slate-400' : 'text-slate-700'}>
                                {item.content}
                              </span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleDeleteSlotChecklistItem(note.id, item.id)}
                              className="opacity-0 group-hover:opacity-100 p-0.5 rounded text-slate-300 hover:text-rose-600 transition-all cursor-pointer"
                              title="Xóa mục này"
                            >
                              <Trash2 className="w-3 h-3" />
                            </button>
                          </div>
                        ))}

                        {/* Quick inline add input */}
                        <div className="flex items-center gap-1.5 pt-1">
                          <input
                            type="text"
                            value={inlineSlotNoteItem[note.id] || ''}
                            onChange={(e) => setInlineSlotNoteItem({ ...inlineSlotNoteItem, [note.id]: e.target.value })}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') {
                                e.preventDefault();
                                handleAddSlotChecklistItem(note.id);
                              }
                            }}
                            placeholder="Thêm việc cần làm (nhấn Enter)..."
                            className="flex-1 px-2.5 py-1 text-[11px] rounded-lg border border-slate-200 bg-slate-50/70 focus:bg-white focus:outline-none focus:ring-1 focus:ring-emerald-500 text-slate-800 placeholder-slate-400"
                          />
                          <button
                            type="button"
                            onClick={() => handleAddSlotChecklistItem(note.id)}
                            className="px-2 py-1 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                          >
                            <Plus className="w-3 h-3" />
                            <span>Thêm</span>
                          </button>
                        </div>
                      </div>

                      {/* Reminder alert */}
                      {note.reminderAt && (
                        <div className="text-[10px] text-amber-700 font-semibold flex items-center gap-1 pt-0.5">
                          <Bell className="w-3 h-3" />
                          <span>Nhắc lúc: {new Date(note.reminderAt).toLocaleString('vi-VN')}</span>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
              )}
            </div>

            {/* Action buttons */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <p className="text-[11px] text-slate-500">
                * Đơn xin nghỉ học do Phụ huynh nộp qua Cổng Phụ huynh và GVCN phê duyệt.
              </p>

              <button
                type="button"
                onClick={() => setIsDetailModalOpen(false)}
                className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-xs sm:text-sm transition-colors cursor-pointer shadow-xs"
              >
                Đã hiểu & Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          10. MODAL IN & XUẤT THỜI KHÓA BIỂU (CHUẨN A4 & EXCEL/CSV)
         ========================================================================= */}
      {isPrintModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/60 backdrop-blur-xs animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl max-w-5xl w-full p-5 sm:p-6 shadow-2xl border border-slate-200 max-h-[92vh] overflow-y-auto space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center shrink-0">
                  <Printer className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-slate-900">
                    In & Xuất Thời khóa biểu
                  </h3>
                  <p className="text-xs text-slate-500 font-medium">
                    Lớp 11A1 • Tuần {weekNo} ({weekDates.rangeStr}) • {semester === 'semester_1' ? 'Học kỳ I' : 'Học kỳ II'} • Năm học {currentAcademicYearLabel}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsPrintModalOpen(false)}
                className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Official A4 Preview */}
            <div className="border border-slate-200 rounded-2xl p-4 bg-slate-50/50 space-y-3">
              <div className="text-center border-b border-slate-200 pb-2.5">
                <div className="text-[11px] font-bold text-blue-800 uppercase tracking-wider">
                  TRƯỜNG THPT CHUYÊN “HỌC LẠI”
                </div>
                <div className="text-sm sm:text-base font-black text-slate-900 mt-0.5">
                  THỜI KHÓA BIỂU LỚP 11A1 (NĂM HỌC {currentAcademicYearLabel})
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Tuần {weekNo} ({weekDates.rangeStr}) • {semester === 'semester_1' ? 'Học kỳ I' : 'Học kỳ II'} • Phòng cố định: {DEFAULT_CLASSROOM}
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full table-fixed border-collapse text-[11px] bg-white rounded-xl overflow-hidden">
                  <thead>
                    <tr className="bg-blue-50 text-blue-900">
                      <th className="border border-slate-200 py-1.5 px-1 w-[70px] font-bold">Tiết / Giờ</th>
                      {visibleWeekdays.map(d => (
                        <th key={d.no} className="border border-slate-200 py-1.5 px-1 font-bold">
                          <div>{d.label}</div>
                          <div className="text-[10px] font-normal text-slate-500 font-mono">{d.dateStr}</div>
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {[
                      {
                        key: 'morning' as const,
                        label: 'Buổi sáng (07:00 – 11:25)',
                        periods: [
                          { no: 1, time: '07:00-07:45' },
                          { no: 2, time: '07:50-08:35' },
                          { no: 3, time: '08:55-09:40' },
                          { no: 4, time: '09:45-10:30' },
                          { no: 5, time: '10:40-11:25' }
                        ]
                      },
                      {
                        key: 'afternoon' as const,
                        label: 'Buổi chiều (13:30 – 17:00)',
                        periods: [
                          { no: 1, time: '13:30-14:15' },
                          { no: 2, time: '14:20-15:05' },
                          { no: 3, time: '15:25-16:10' },
                          { no: 4, time: '16:15-17:00' }
                        ]
                      }
                    ].map(group => (
                      <React.Fragment key={group.key}>
                        <tr className="bg-slate-100 text-slate-800 font-bold text-left">
                          <td colSpan={visibleWeekdays.length + 1} className="border border-slate-200 px-2.5 py-1 text-[10px] uppercase tracking-wider">
                            {group.label}
                          </td>
                        </tr>
                        {group.periods.map(p => (
                          <tr key={`${group.key}-${p.no}`}>
                            <td className="border border-slate-200 px-1 py-1.5 text-center bg-slate-50">
                              <div className="font-bold text-slate-800">Tiết {p.no}</div>
                              <div className="text-[9px] text-slate-500 font-mono">{p.time}</div>
                            </td>
                            {visibleWeekdays.map(d => {
                              const slot = getSlot(d.no, p.no, group.key);
                              if (!slot) {
                                return (
                                  <td key={d.no} className="border border-slate-200 px-1 py-1.5 text-center text-slate-300">
                                    —
                                  </td>
                                );
                              }
                              return (
                                <td key={d.no} className="border border-slate-200 px-1.5 py-1.5 align-top text-left">
                                  <div className="font-bold text-slate-900 leading-tight truncate" title={slot.subjectName}>
                                    {slot.subjectName}
                                  </div>
                                  <div className="text-[9px] text-slate-500 truncate mt-0.5">{slot.teacherName}</div>
                                  <div className="text-[9px] text-blue-700 font-semibold truncate">{slot.roomName}</div>
                                </td>
                              );
                            })}
                          </tr>
                        ))}
                      </React.Fragment>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-[11px] text-slate-500">
                * Khi bấm <strong>In / Lưu PDF chuẩn A4</strong>, chọn đích <em>Lưu dưới dạng PDF</em> trong hộp thoại in nếu muốn lưu file.
              </p>
              <div className="flex items-center gap-2 ml-auto">
                <button
                  type="button"
                  onClick={() => setIsPrintModalOpen(false)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  onClick={handleExportTimetableExcel}
                  className="px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Download className="w-4 h-4" />
                  <span>Xuất Excel (.XLS)</span>
                </button>
                <button
                  type="button"
                  onClick={handlePrintTimetable}
                  className="px-5 py-2.5 rounded-xl bg-blue-600 hover:bg-blue-700 text-white text-xs font-bold flex items-center gap-2 cursor-pointer shadow-xs"
                >
                  <Printer className="w-4 h-4" />
                  <span>In / Lưu PDF chuẩn A4</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          11. PERSONAL NOTES DRAWER (QUẢN LÝ TẤT CẢ GHI CHÚ)
         ========================================================================= */}
      <PersonalNotesDrawer
        isOpen={isNotesDrawerOpen}
        onClose={() => setIsNotesDrawerOpen(false)}
        notes={notes}
        onRefresh={fetchNotes}
        onOpenCreateModal={() => {
          setEditingNote(null);
          setNoteModalSlot(null);
          setIsNoteModalOpen(true);
        }}
        onEditNote={(note) => {
          setEditingNote(note);
          setNoteModalSlot(null);
          setIsNoteModalOpen(true);
        }}
      />

      {/* =========================================================================
          12. PERSONAL NOTE MODAL (THÊM / SỬA GHI CHÚ TIẾT HỌC)
         ========================================================================= */}
      <PersonalNoteModal
        isOpen={isNoteModalOpen}
        onClose={() => {
          setIsNoteModalOpen(false);
          setEditingNote(null);
          setNoteModalSlot(null);
        }}
        initialSlot={noteModalSlot}
        existingNote={editingNote}
        onSuccess={() => {
          fetchNotes();
        }}
      />

      {/* =========================================================================
          13. MODAL BÁO VẮNG / XIN NGHỈ PHÉP TIẾT HỌC HOẶC BUỔI HỌC
         ========================================================================= */}
      {isLeaveModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/80 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <CalendarX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Đơn báo vắng / Xin nghỉ học
                  </h3>
                  <p className="text-xs text-slate-500">
                    Gửi yêu cầu xin nghỉ tiết hoặc buổi học đến GVCN
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLeaveModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSubmitLeave} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
              {leaveSuccessMsg && (
                <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span>{leaveSuccessMsg}</span>
                </div>
              )}

              {/* Prefilled slot details box */}
              {leaveSlot && (
                <div className="p-3 rounded-xl bg-rose-50/50 border border-rose-100 space-y-1.5 text-xs">
                  <div className="font-bold text-rose-950 flex items-center justify-between">
                    <span>{leaveSlot.subjectName} ({leaveSlot.periodName})</span>
                    <span className="text-rose-700 bg-rose-100 px-2 py-0.5 rounded-md text-[10px]">
                      {leaveSlot.startTime} – {leaveSlot.endTime}
                    </span>
                  </div>
                  <div className="text-slate-600 flex flex-wrap gap-x-4 gap-y-1">
                    <span>GV: <strong>{leaveSlot.teacherName}</strong></span>
                    <span>Phòng: <strong>{leaveSlot.roomName}</strong></span>
                  </div>
                </div>
              )}

              {/* Category selector */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Phân loại lý do nghỉ <span className="text-rose-500">*</span>
                </label>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  {LEAVE_REASON_OPTIONS.map(cat => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        setLeaveReasonOptionId(cat.id);
                        setLeaveCategory(cat.apiCategory);
                        const isPresetOrEmpty =
                          !leaveReason.trim() ||
                          LEAVE_REASON_OPTIONS.some(opt => opt.sampleReason === leaveReason.trim());
                        if (isPresetOrEmpty && cat.sampleReason) {
                          setLeaveReason(cat.sampleReason);
                        } else if (cat.id === 'other' && isPresetOrEmpty) {
                          setLeaveReason('');
                        }
                      }}
                      className={`p-2.5 rounded-xl border text-left font-semibold transition-all cursor-pointer ${
                        leaveReasonOptionId === cat.id
                          ? 'border-rose-500 bg-rose-50/70 text-rose-800'
                          : 'border-slate-200 hover:border-slate-300 text-slate-700 bg-white'
                      }`}
                    >
                      {cat.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Reason input */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Lý do chi tiết <span className="text-rose-500">*</span>
                </label>
                <textarea
                  value={leaveReason}
                  onChange={(e) => setLeaveReason(e.target.value)}
                  placeholder="Ví dụ: Em bị sốt cao cần ở nhà theo dõi và đi khám bác sĩ..."
                  rows={3}
                  className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-slate-800 placeholder-slate-400"
                  required
                />
              </div>

              {/* Parent Phone */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Số điện thoại phụ huynh xác nhận <span className="text-rose-500">*</span>
                </label>
                <div className="relative">
                  <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="tel"
                    value={leaveParentPhone}
                    onChange={(e) => setLeaveParentPhone(e.target.value)}
                    placeholder="09xx xxx xxx"
                    className="w-full text-xs rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-slate-800"
                    required
                  />
                </div>
                <p className="text-[10px] text-slate-500 mt-1">
                  Giáo viên chủ nhiệm sẽ đối chiếu với danh bạ phụ huynh lớp trước khi phê duyệt có phép.
                </p>
              </div>

              {/* Additional Note */}
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1.5">
                  Ghi chú thêm (tùy chọn)
                </label>
                <input
                  type="text"
                  value={leaveNote}
                  onChange={(e) => setLeaveNote(e.target.value)}
                  placeholder="Ví dụ: Đã nhờ bạn chép bài và xin phép trước qua Zalo..."
                  className="w-full text-xs rounded-xl border border-slate-200 py-2 px-3 focus:outline-none focus:border-rose-500 focus:ring-1 focus:ring-rose-500 text-slate-800"
                />
              </div>

              {/* Modal Buttons */}
              <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsLeaveModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
                >
                  Hủy bỏ
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingLeave}
                  className="px-5 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSubmittingLeave ? 'Đang gửi...' : 'Gửi đơn xin nghỉ'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* =========================================================================
          14. MODAL DANH SÁCH ĐƠN XIN NGHỈ HỌC ĐÃ GỬI
         ========================================================================= */}
      {isLeaveListModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[90vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-rose-50/60 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-rose-100 text-rose-600 flex items-center justify-center font-bold">
                  <CalendarX className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Danh sách đơn xin nghỉ phép của tôi
                  </h3>
                  <p className="text-xs text-slate-500">
                    Theo dõi trạng thái phê duyệt từ Giáo viên chủ nhiệm & Ban giám hiệu
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsLeaveListModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-5 overflow-y-auto space-y-3">
              {leaveRequests.length === 0 ? (
                <div className="text-center py-10 bg-slate-50/70 rounded-2xl border border-slate-100 text-slate-500 space-y-2">
                  <CalendarX className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs font-bold text-slate-700">Chưa có đơn xin nghỉ phép nào</p>
                  <p className="text-[11px] text-slate-500 max-w-sm mx-auto">
                    Theo quy định nhà trường, đơn xin nghỉ học do Phụ huynh gửi qua Cổng Phụ huynh và được GVCN phê duyệt.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {leaveRequests.map(req => (
                    <div
                      key={req.id}
                      className="p-3.5 bg-white rounded-xl border border-slate-200/90 shadow-2xs space-y-2 text-left hover:border-slate-300 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xs font-black text-slate-900">{req.subjectName || 'Nghỉ học'}</h4>
                            <span className="text-[11px] text-slate-500 font-medium">
                              • {req.date} {req.periodRange && `(${req.periodRange})`}
                            </span>
                          </div>
                          <p className="text-xs text-slate-700 mt-1 leading-relaxed">
                            {req.reason}
                          </p>
                        </div>
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 ${
                          req.status === 'approved'
                            ? 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                            : req.status === 'rejected'
                            ? 'bg-rose-100 text-rose-800 border border-rose-200'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {req.statusTextVi || (req.status === 'approved' ? 'Đã duyệt (Có phép)' : 'Chờ GVCN duyệt')}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between text-[11px] text-slate-500 pt-2 border-t border-slate-100 gap-2">
                        <div className="flex items-center gap-3">
                          <span>SĐT PH: <strong>{req.parentPhone || 'Chưa cập nhật'}</strong></span>
                          {req.note && <span>• Ghi chú: {req.note}</span>}
                        </div>
                        <span className="text-[10px] text-slate-400">
                          Gửi lúc: {req.createdAt}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Tổng cộng: <strong>{leaveRequests.length}</strong> đơn xin nghỉ
              </span>
              <button
                type="button"
                onClick={() => setIsLeaveListModalOpen(false)}
                className="px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs transition-colors cursor-pointer"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          15. MODAL PHÂN TÍCH TẢI LƯỢNG HỌC TẬP & THỐNG KÊ TUẦN (WEEKLY ANALYTICS)
         ========================================================================= */}
      {isAnalyticsModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
          <div className="bg-white rounded-2xl w-full max-w-2xl shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
            <div className="p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between bg-gradient-to-r from-indigo-50/70 via-blue-50/40 to-white">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold">
                  <BarChart3 className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-black text-slate-900 text-base sm:text-lg">
                    Phân tích tải lượng học tập Tuần {weekNo}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Thống kê phân bổ môn học, lịch kiểm tra & chỉ số tải lượng từng ngày
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsAnalyticsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-4 sm:p-6 overflow-y-auto space-y-6">
              {/* 4 Metric Cards */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="p-3 bg-blue-50/60 rounded-xl border border-blue-100 space-y-1">
                  <span className="text-[11px] font-bold text-blue-700">Tổng số tiết học</span>
                  <div className="text-2xl font-black text-blue-900">{weeklyAnalytics.totalSlots}</div>
                  <span className="text-[10px] text-blue-600">tiết / tuần này</span>
                </div>

                <div className="p-3 bg-rose-50/60 rounded-xl border border-rose-100 space-y-1">
                  <span className="text-[11px] font-bold text-rose-700">Bài kiểm tra</span>
                  <div className="text-2xl font-black text-rose-900">{weeklyAnalytics.testCount}</div>
                  <span className="text-[10px] text-rose-600">15 phút & 1 tiết</span>
                </div>

                <div className="p-3 bg-amber-50/60 rounded-xl border border-amber-100 space-y-1">
                  <span className="text-[11px] font-bold text-amber-700">Nhiệm vụ & BTVN</span>
                  <div className="text-2xl font-black text-amber-900">{weeklyAnalytics.homeworkCount}</div>
                  <span className="text-[10px] text-amber-600">bài tập được giao</span>
                </div>

                <div className="p-3 bg-indigo-50/60 rounded-xl border border-indigo-100 space-y-1">
                  <span className="text-[11px] font-bold text-indigo-700">Tài liệu & Slide</span>
                  <div className="text-2xl font-black text-indigo-900">{weeklyAnalytics.materialsCount}</div>
                  <span className="text-[10px] text-indigo-600">tệp đính kèm</span>
                </div>
              </div>

              {/* Subject Distribution */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <TrendingUp className="w-4 h-4 text-indigo-600" />
                    <span>Phân bổ số tiết theo môn học</span>
                  </h4>
                  <span className="text-[11px] text-slate-400">
                    {weeklyAnalytics.subjectBreakdown.length} môn học
                  </span>
                </div>

                <div className="space-y-2 max-h-44 overflow-y-auto pr-1">
                  {weeklyAnalytics.subjectBreakdown.map(sub => (
                    <div key={sub.name} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-bold text-slate-800">{sub.name}</span>
                        <span className="font-semibold text-slate-500">
                          {sub.count} tiết ({sub.percentage}%)
                        </span>
                      </div>
                      <div className="w-full bg-slate-100 h-2 rounded-full overflow-hidden">
                        <div
                          className="bg-indigo-600 h-full rounded-full transition-all duration-300"
                          style={{ width: `${sub.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Daily Workload Index */}
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 flex items-center gap-1.5">
                    <Flame className="w-4 h-4 text-rose-500" />
                    <span>Chỉ số tải lượng học tập theo từng ngày</span>
                  </h4>
                </div>

                <div className="space-y-2">
                  {weeklyAnalytics.dailyWorkload.map(day => (
                    <div
                      key={day.weekday}
                      className="p-3 rounded-xl border border-slate-100 bg-slate-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                    >
                      <div className="space-y-0.5">
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-black text-slate-900">{day.label}</span>
                          <span className="text-[11px] text-slate-500">
                            ({day.periodCount} tiết học {day.testCount > 0 && `• ${day.testCount} bài kiểm tra`})
                          </span>
                        </div>
                        <p className="text-[11px] text-slate-600">
                          {day.advice}
                        </p>
                      </div>

                      <span className={`px-2.5 py-1 rounded-full text-[10px] font-black shrink-0 self-start sm:self-auto ${
                        day.level === 'heavy'
                          ? 'bg-rose-100 text-rose-800 border border-rose-200'
                          : day.level === 'moderate'
                          ? 'bg-amber-100 text-amber-800 border border-amber-200'
                          : 'bg-emerald-100 text-emerald-800 border border-emerald-200'
                      }`}>
                        {day.level === 'heavy' ? 'Tải lượng cao' : day.level === 'moderate' ? 'Trung bình' : 'Nhẹ nhàng'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
              <span className="text-xs text-slate-500">
                Tuần {weekNo} • Năm học {currentAcademicYearLabel}
              </span>
              <button
                type="button"
                onClick={() => setIsAnalyticsModalOpen(false)}
                className="px-5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs transition-colors cursor-pointer shadow-xs"
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================================
          16. MODAL NỘP BÀI TẬP VỀ NHÀ TRỰC TUYẾN (ONLINE HOMEWORK SUBMISSION)
         ========================================================================= */}
      {isHomeworkModalOpen && activeHomework && (() => {
        const deadlineInfo = checkHomeworkDeadline(activeHomework);
        const isResubmit = activeHomework.isSubmitted && !deadlineInfo.isOverdue;
        const isOverdue = deadlineInfo.isOverdue;

        return (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-2xl w-full max-w-lg shadow-2xl border border-slate-100 overflow-hidden flex flex-col max-h-[92vh]">
              {/* Modal Header */}
              <div className={`p-4 sm:p-5 border-b border-slate-100 flex items-center justify-between ${
                isOverdue
                  ? 'bg-gradient-to-r from-rose-50/90 to-white'
                  : isResubmit
                  ? 'bg-gradient-to-r from-indigo-50/90 to-white'
                  : 'bg-gradient-to-r from-emerald-50/80 to-white'
              }`}>
                <div className="flex items-center gap-2.5">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold ${
                    isOverdue
                      ? 'bg-rose-100 text-rose-700'
                      : isResubmit
                      ? 'bg-indigo-100 text-indigo-700'
                      : 'bg-emerald-100 text-emerald-700'
                  }`}>
                    {isOverdue ? (
                      <Lock className="w-5 h-5" />
                    ) : isResubmit ? (
                      <RefreshCw className="w-5 h-5" />
                    ) : (
                      <FileCheck className="w-5 h-5" />
                    )}
                  </div>
                  <div>
                    <h3 className="font-black text-slate-900 text-base sm:text-lg">
                      {isOverdue
                        ? 'Chi tiết bài tập (Đã quá hạn)'
                        : isResubmit
                        ? 'Cập nhật / Nộp lại bài làm'
                        : 'Nộp bài tập trực tuyến'}
                    </h3>
                    <p className="text-xs text-slate-500">
                      {homeworkSlot ? `${homeworkSlot.subjectName} • ${homeworkSlot.periodName}` : 'Bài tập về nhà'}
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setIsHomeworkModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Modal Body */}
              <form onSubmit={handleSubmitHomework} className="p-4 sm:p-5 space-y-4 overflow-y-auto">
                {/* Success Feedback */}
                {hwSuccessMsg && (
                  <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2 animate-in fade-in">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{hwSuccessMsg}</span>
                  </div>
                )}

                {/* Deadline Status Banner */}
                {isOverdue ? (
                  <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 text-xs flex items-start gap-2.5 text-left">
                    <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-black text-rose-950">
                        Đã quá thời hạn nộp bài ({deadlineInfo.timeStr})
                      </p>
                      <p className="text-[11px] text-rose-700 leading-relaxed">
                        Cổng nộp bài trực tuyến đã khóa ({deadlineInfo.statusText}). Bạn không thể nộp thêm hoặc sửa bài làm.
                      </p>
                    </div>
                  </div>
                ) : isResubmit ? (
                  <div className="p-3.5 rounded-xl bg-indigo-50 border border-indigo-200 text-indigo-950 text-xs flex items-start gap-2.5 text-left">
                    <RefreshCw className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
                    <div className="space-y-1">
                      <p className="font-black text-indigo-950 flex items-center gap-1.5">
                        <span>Chế độ nộp lại bài làm</span>
                        <span className="px-2 py-0.5 rounded-full bg-indigo-100 text-indigo-800 text-[10px] font-bold">
                          {deadlineInfo.statusText}
                        </span>
                      </p>
                      <p className="text-[11px] text-indigo-800 leading-relaxed">
                        Thời hạn vẫn còn đến <strong>{deadlineInfo.timeStr}</strong>. Bạn có thể thay đổi tệp, chỉnh sửa nội dung hoặc gửi liên kết mới. Khi bấm nộp, hệ thống sẽ <strong>ghi đè bản nộp trước</strong> của bạn.
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="p-3 rounded-xl bg-emerald-50/80 border border-emerald-200/80 text-emerald-900 text-xs flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-emerald-600" />
                      Hạn chót: <strong>{deadlineInfo.timeStr}</strong>
                    </span>
                    <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 font-bold text-[10px]">
                      {deadlineInfo.statusText}
                    </span>
                  </div>
                )}

                {/* Assignment Overview Box */}
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80 space-y-1.5 text-xs text-left">
                  <div className="flex items-start justify-between gap-2">
                    <h4 className="font-black text-slate-900 text-sm">{activeHomework.title}</h4>
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black shrink-0 ${
                      activeHomework.isSubmitted ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'
                    }`}>
                      {activeHomework.isSubmitted ? 'Đã nộp bài' : 'Chưa nộp'}
                    </span>
                  </div>
                  {(activeHomework.description || activeHomework.notes) && (
                    <p className="text-slate-600 leading-relaxed">
                      {activeHomework.description || activeHomework.notes}
                    </p>
                  )}
                  <div className="flex items-center gap-4 text-slate-500 pt-1 text-[11px]">
                    <span className={`flex items-center gap-1 font-semibold ${
                      isOverdue ? 'text-rose-600' : 'text-slate-600'
                    }`}>
                      <Clock className="w-3 h-3" />
                      Hạn nộp: {activeHomework.deadline} {activeHomework.dueTime && `(${activeHomework.dueTime})`}
                    </span>
                    {homeworkSlot && (
                      <span>GV: <strong>{homeworkSlot.teacherName}</strong></span>
                    )}
                  </div>
                </div>

                {/* Previous Submission Warning & Unsubmit option */}
                {activeHomework.isSubmitted && (
                  <div className="p-3 rounded-xl bg-emerald-50/60 border border-emerald-200/80 text-xs space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-emerald-900 flex items-center gap-1.5">
                        <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                        Đã nộp bài lúc: {activeHomework.submittedAt || 'Đúng hạn'}
                      </span>
                      {!isOverdue && (
                        <button
                          type="button"
                          onClick={handleUnsubmitHomework}
                          disabled={isSubmittingHw}
                          className="px-2.5 py-1 rounded-lg bg-white border border-rose-200 text-rose-700 hover:bg-rose-50 font-bold text-[11px] flex items-center gap-1 cursor-pointer transition-colors shadow-2xs"
                        >
                          <Undo2 className="w-3 h-3" />
                          <span>Hủy nộp bài</span>
                        </button>
                      )}
                    </div>
                    {activeHomework.grade !== undefined && activeHomework.grade !== null && (
                      <div className="p-2 rounded-lg bg-white border border-emerald-100 text-emerald-950 font-bold flex items-center justify-between">
                        <span>Điểm số:</span>
                        <span className="text-base text-emerald-700">{activeHomework.grade}/10</span>
                      </div>
                    )}
                    {activeHomework.teacherFeedback && (
                      <p className="text-[11px] text-slate-600 italic">
                        Nhận xét: "{activeHomework.teacherFeedback}"
                      </p>
                    )}
                  </div>
                )}

                {/* Submission Method Tabs */}
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1.5">
                    Chọn phương thức nộp bài <span className="text-emerald-600">*</span>
                  </label>
                  <div className="grid grid-cols-3 gap-1.5 bg-slate-100 p-1 rounded-xl text-xs font-semibold">
                    <button
                      type="button"
                      onClick={() => setSubmissionTab('file')}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        submissionTab === 'file'
                          ? 'bg-white text-emerald-700 font-bold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <UploadCloud className="w-3.5 h-3.5" />
                      <span>Tải tệp tin</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmissionTab('text')}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        submissionTab === 'text'
                          ? 'bg-white text-emerald-700 font-bold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <AlignLeft className="w-3.5 h-3.5" />
                      <span>Nhập văn bản</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setSubmissionTab('link')}
                      className={`py-1.5 rounded-lg transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                        submissionTab === 'link'
                          ? 'bg-white text-emerald-700 font-bold shadow-2xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      <LinkIcon className="w-3.5 h-3.5" />
                      <span>Gửi liên kết</span>
                    </button>
                  </div>
                </div>

                {/* Tab 1: File Upload */}
                {submissionTab === 'file' && (
                  <div className="space-y-2">
                    {!isOverdue && (
                      <div className="border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-2xl p-4 sm:p-6 text-center bg-slate-50/50 hover:bg-emerald-50/20 transition-all cursor-pointer relative">
                        <input
                          type="file"
                          disabled={isOverdue}
                          onChange={(e) => {
                            const file = e.target.files?.[0];
                            if (file) {
                              const sizeMb = Math.max(0.1, file.size / (1024 * 1024)).toFixed(1);
                              setSubmitFile({
                                name: file.name,
                                size: `${sizeMb} MB`,
                                url: URL.createObjectURL(file),
                                rawFile: file
                              });
                            }
                          }}
                          className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                          accept=".pdf,.doc,.docx,.jpg,.jpeg,.png,.zip"
                        />
                        <div className="w-10 h-10 rounded-xl bg-emerald-100 text-emerald-700 flex items-center justify-center mx-auto mb-2">
                          <UploadCloud className="w-5 h-5" />
                        </div>
                        <p className="text-xs font-bold text-slate-800">
                          Bấm để chọn tệp hoặc kéo & thả vào đây
                        </p>
                        <p className="text-[11px] text-slate-400 mt-1">
                          Hỗ trợ PDF, DOCX, ảnh bài làm (JPG, PNG), ZIP (Tối đa 25MB)
                        </p>
                      </div>
                    )}

                    {/* Selected file preview */}
                    {submitFile && (
                      <div className="p-3 bg-white rounded-xl border border-emerald-200 flex items-center justify-between gap-3 text-xs shadow-2xs animate-in fade-in">
                        <div className="flex items-center gap-2.5 min-w-0">
                          <div className="w-8 h-8 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[10px] shrink-0">
                            FILE
                          </div>
                          <div className="min-w-0 text-left">
                            <p className="font-bold text-slate-900 truncate">{submitFile.name}</p>
                            <span className="text-[10px] text-slate-400">{submitFile.size}</span>
                          </div>
                        </div>
                        {!isOverdue && (
                          <button
                            type="button"
                            onClick={() => setSubmitFile(null)}
                            className="p-1 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors"
                            title="Bỏ tệp này"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                )}

                {/* Tab 2: Text Response */}
                {submissionTab === 'text' && (
                  <div className="space-y-1.5 text-left">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="font-bold">Nội dung bài làm trực tiếp</span>
                      <span className="text-[10px] font-mono">{submitText.trim().split(/\s+/).filter(Boolean).length} từ</span>
                    </div>
                    <textarea
                      value={submitText}
                      disabled={isOverdue}
                      onChange={(e) => setSubmitText(e.target.value)}
                      placeholder="Soạn thảo câu trả lời, lời giải hoặc nội dung bài tập của bạn tại đây..."
                      rows={6}
                      className="w-full text-xs rounded-xl border border-slate-200 p-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-slate-800 placeholder-slate-400 leading-relaxed font-sans disabled:bg-slate-100 disabled:text-slate-500"
                      required={submissionTab === 'text'}
                    />
                  </div>
                )}

                {/* Tab 3: Link Submission */}
                {submissionTab === 'link' && (
                  <div className="space-y-1.5 text-left">
                    <label className="block text-xs font-bold text-slate-700">
                      Đường dẫn liên kết bài làm
                    </label>
                    <div className="relative">
                      <LinkIcon className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                      <input
                        type="url"
                        value={submitLink}
                        disabled={isOverdue}
                        onChange={(e) => setSubmitLink(e.target.value)}
                        placeholder="https://drive.google.com/... hoặc link Canva, Github"
                        className="w-full text-xs rounded-xl border border-slate-200 py-2.5 pl-9 pr-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-slate-800 font-mono disabled:bg-slate-100 disabled:text-slate-500"
                        required={submissionTab === 'link'}
                      />
                    </div>
                    <p className="text-[10px] text-slate-400">
                      * Lưu ý: Hãy đảm bảo quyền xem liên kết đã được mở (Bất kỳ ai có đường liên kết đều có thể xem).
                    </p>
                  </div>
                )}

                {/* Student Note */}
                <div className="text-left">
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    Lời nhắn gửi giáo viên (tùy chọn)
                  </label>
                  <input
                    type="text"
                    value={studentNote}
                    disabled={isOverdue}
                    onChange={(e) => setStudentNote(e.target.value)}
                    placeholder="Ví dụ: Em đã nộp đủ phần 1 và 2 ạ..."
                    className="w-full text-xs rounded-xl border border-slate-200 py-2 px-3 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 text-slate-800 disabled:bg-slate-100 disabled:text-slate-500"
                  />
                </div>

                {/* Modal Buttons */}
                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsHomeworkModalOpen(false)}
                    className="px-4 py-2 rounded-xl text-slate-600 hover:bg-slate-100 font-bold text-xs cursor-pointer transition-colors"
                  >
                    Đóng
                  </button>

                  {isOverdue ? (
                    <button
                      type="button"
                      disabled
                      className="px-5 py-2 rounded-xl bg-slate-200 text-slate-500 font-bold text-xs flex items-center gap-1.5 cursor-not-allowed shadow-none"
                    >
                      <Lock className="w-3.5 h-3.5" />
                      <span>Đã khóa do quá hạn</span>
                    </button>
                  ) : isResubmit ? (
                    <button
                      type="submit"
                      disabled={isSubmittingHw}
                      className="px-5 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                    >
                      <RefreshCw className={`w-3.5 h-3.5 ${isSubmittingHw ? 'animate-spin' : ''}`} />
                      <span>{isSubmittingHw ? 'Đang cập nhật...' : 'Nộp lại bài làm (Ghi đè bản cũ)'}</span>
                    </button>
                  ) : (
                    <button
                      type="submit"
                      disabled={isSubmittingHw}
                      className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-xs flex items-center gap-1.5 cursor-pointer shadow-xs transition-colors"
                    >
                      <Send className="w-3.5 h-3.5" />
                      <span>{isSubmittingHw ? 'Đang nộp...' : 'Xác nhận nộp bài'}</span>
                    </button>
                  )}
                </div>
              </form>
            </div>
          </div>
        );
      })()}
    </div>
  );
};
