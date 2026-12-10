import {
  Home,
  User,
  BookOpen,
  CalendarCheck,
  Wallet,
  Bell,
  MessageSquare,
  Headphones,
  ClipboardCheck,
  ShieldCheck,
  Settings,
  LucideIcon
} from 'lucide-react';

export interface ParentNavItem {
  id: string;
  title: string;
  route: string;
  icon: LucideIcon;
  badge?: string;
  hasNotificationDot?: boolean;
  description: string;
}

export const PARENT_NAV_ITEMS: ParentNavItem[] = [
  {
    id: 'dashboard',
    title: 'Tổng quan',
    route: '/parent/dashboard',
    icon: Home,
    description: 'Bảng theo dõi tổng quan tình hình con em'
  },
  {
    id: 'children',
    title: 'Hồ sơ con em',
    route: '/parent/children',
    icon: User,
    description: 'Thông tin học sinh, lớp học và lý lịch'
  },
  {
    id: 'academic',
    title: 'Học tập',
    route: '/parent/academic',
    icon: BookOpen,
    description: 'Kết quả học tập, thời khóa biểu và lịch thi'
  },
  {
    id: 'attendance',
    title: 'Chuyên cần & Nghỉ học',
    route: '/parent/attendance',
    icon: CalendarCheck,
    description: 'Lịch sử điểm danh và gửi đơn xin nghỉ học'
  },
  {
    id: 'conduct',
    title: 'Rèn luyện & Kỷ luật',
    route: '/parent/conduct',
    icon: ShieldCheck,
    description: 'Điểm rèn luyện, khen thưởng, nhắc nhở và tư vấn học đường'
  },
  {
    id: 'fees',
    title: 'Khoản thu',
    route: '/parent/fees',
    icon: Wallet,
    description: 'Tra cứu học phí, công nợ và biên lai'
  },
  {
    id: 'procedures',
    title: 'Thủ tục & Xác nhận',
    route: '/parent/procedures',
    icon: ClipboardCheck,
    description: 'Ký xác nhận đơn từ và theo dõi thủ tục của con'
  },
  {
    id: 'announcements',
    title: 'Thông báo',
    route: '/parent/announcements',
    icon: Bell,
    badge: '3',
    hasNotificationDot: true,
    description: 'Thông báo chung và họp phụ huynh'
  },
  {
    id: 'messages',
    title: 'Trao đổi với giáo viên',
    route: '/parent/messages',
    icon: MessageSquare,
    description: 'Kênh liên lạc trực tiếp với giáo viên chủ nhiệm'
  },
  {
    id: 'support',
    title: 'Hỗ trợ & Phản ánh',
    route: '/parent/support',
    icon: Headphones,
    description: 'Gửi yêu cầu hỗ trợ và đóng góp ý kiến'
  },
  {
    id: 'settings',
    title: 'Tài khoản & Bảo mật',
    route: '/parent/settings',
    icon: Settings,
    description: 'Cập nhật liên hệ phụ huynh, kênh thông báo và mật khẩu'
  }
];
