import {
  Bell, BookOpen, CalendarDays, CalendarClock, ChartNoAxesCombined, ClipboardCheck,
  ClipboardList, Mail, MessageSquare, Monitor, NotebookPen, Users, CalendarCheck,
  ArrowRightLeft, ListChecks,
} from 'lucide-react';

export const teacherLinks = [
  ['exams', 'Lịch kiểm tra', CalendarCheck], ['grades', 'Sổ điểm', NotebookPen],
  ['attendance', 'Điểm danh & đổi tiết', ClipboardCheck], ['cover', 'Dạy thay', ArrowRightLeft],
  ['leave', 'Đơn nghỉ', CalendarClock], ['tasks', 'Nhiệm vụ', ListChecks],
  ['class', 'Chủ nhiệm', Users], ['assets', 'Thiết bị', Monitor],
  ['inbox', 'Thông báo', Bell], ['chat', 'Trao đổi phụ huynh', MessageSquare],
] as const;
export const departmentLinks = [
  ['assignments', 'Phân công', Users], ['proposals', 'Đề xuất phân công', ClipboardList],
  ['plans', 'Kế hoạch tổ', BookOpen], ['meetings', 'Họp tổ', CalendarDays],
  ['broadcast', 'Thông báo tổ', Mail], ['requests', 'Đơn nghỉ & đổi tiết', CalendarClock],
  ['replacement', 'Đề xuất dạy thay', ArrowRightLeft], ['progress', 'Tiến độ nhập điểm', ChartNoAxesCombined],
  ['delegate', 'Nhiệm vụ tổ', ListChecks],
] as const;


export function teachingRoute(path: string) {
  const [, area, page, ...extra] = path.split('/');
  if (extra.length || !page) return;
  if (area === 'teacher' && (page === 'dashboard' || page === 'schedule' || teacherLinks.some(([id]) => id === page)))
    return { area, page, role: 'teacher' } as const;
  if (area === 'department' && (page === 'dashboard' || departmentLinks.some(([id]) => id === page)))
    return { area, page, role: 'head_of_department' } as const;
}
