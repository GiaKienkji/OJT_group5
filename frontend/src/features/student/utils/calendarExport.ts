import { TimetableItem } from '../types/student.types';

export interface WeekdayDateInfo {
  no: number;
  day: string;
  month: string;
  year: number;
  fullDateStr: string;
}

export interface WeekDatesInfo {
  weekNo: number;
  rangeStr: string;
  days: WeekdayDateInfo[];
}

/**
 * Format string for iCalendar RFC 5545 compliance (escapes newlines and commas)
 */
function escapeIcsText(text: string): string {
  return text
    .replace(/\\/g, '\\\\')
    .replace(/;/g, '\\;')
    .replace(/,/g, '\\,')
    .replace(/\r?\n/g, '\\n');
}

/**
 * Tạo file chuẩn iCalendar (.ics) từ danh sách tiết học theo tuần
 */
export function generateTimetableIcs(
  slots: TimetableItem[],
  weekInfo: WeekDatesInfo,
  options?: {
    className?: string;
    reminderMinutes?: number;
  }
): string {
  const className = options?.className || 'Lớp 11A1';
  const reminderMinutes = options?.reminderMinutes ?? 15;
  const now = new Date();
  const dtstamp = now.toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//SOMS//Student Timetable Calendar//VI',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:Thời khóa biểu Tuần ${weekInfo.weekNo} - ${className}`,
    'X-WR-TIMEZONE:Asia/Ho_Chi_Minh'
  ];

  for (const slot of slots) {
    const day = weekInfo.days.find(d => d.no === slot.weekday);
    if (!day) continue;

    const [sh, sm] = slot.startTime.split(':');
    const [eh, em] = slot.endTime.split(':');
    if (!sh || !sm || !eh || !em) continue;

    const startLocal = `${day.year}${day.month}${day.day}T${sh.padStart(2, '0')}${sm.padStart(2, '0')}00`;
    const endLocal = `${day.year}${day.month}${day.day}T${eh.padStart(2, '0')}${em.padStart(2, '0')}00`;
    const uid = `soms-slot-${weekInfo.weekNo}-${slot.weekday}-${slot.periodNo}-${day.year}${day.month}${day.day}@soms.edu.vn`;

    // Mô tả chi tiết cho sự kiện
    const descParts: string[] = [
      `Môn học: ${slot.subjectName} (${slot.periodName})`,
      `Giáo viên: ${slot.teacherName}${slot.isSubstitute ? ' (Dạy thay)' : ''}`,
      `Phòng học: ${slot.roomName}`
    ];

    if (slot.teacherPhone) descParts.push(`Số điện thoại GV: ${slot.teacherPhone}`);
    if (slot.teacherEmail) descParts.push(`Email GV: ${slot.teacherEmail}`);
    if (slot.isRoomChanged) descParts.push(`LƯU Ý: Tiết học đổi sang phòng chức năng!`);
    if (slot.testInfo) {
      descParts.push(`[KIỂM TRA]: ${slot.testInfo.testName} (${slot.testInfo.durationMinutes}p) - Phạm vi: ${slot.testInfo.scope}`);
      if (slot.testInfo.materialsNeeded) {
        descParts.push(`Dụng cụ mang theo: ${slot.testInfo.materialsNeeded}`);
      }
    }
    if (slot.teacherInstructions) {
      descParts.push(`Dặn dò bài vở: ${slot.teacherInstructions}`);
    }

    const description = escapeIcsText(descParts.join('\n'));
    const summary = escapeIcsText(`[SOMS] ${slot.subjectName} (${slot.periodName})`);
    const location = escapeIcsText(slot.roomName);

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${uid}`);
    lines.push(`DTSTAMP:${dtstamp}`);
    lines.push(`DTSTART;TZID=Asia/Ho_Chi_Minh:${startLocal}`);
    lines.push(`DTEND;TZID=Asia/Ho_Chi_Minh:${endLocal}`);
    lines.push(`SUMMARY:${summary}`);
    lines.push(`LOCATION:${location}`);
    lines.push(`DESCRIPTION:${description}`);
    lines.push('STATUS:CONFIRMED');

    if (reminderMinutes > 0) {
      lines.push('BEGIN:VALARM');
      lines.push(`TRIGGER:-PT${reminderMinutes}M`);
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:Nhắc nhở: Sắp đến tiết học ${escapeIcsText(slot.subjectName)} lúc ${slot.startTime}`);
      lines.push('END:VALARM');
    }

    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

/**
 * Tải file .ics về thiết bị người dùng
 */
export function downloadIcsFile(content: string, filename: string): void {
  const blob = new Blob([content], { type: 'text/calendar;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename.endsWith('.ics') ? filename : `${filename}.ics`);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

/**
 * Tạo link thêm trực tiếp tiết học vào Google Calendar
 */
export function getGoogleCalendarUrl(slot: TimetableItem, day: WeekdayDateInfo): string {
  const [sh, sm] = slot.startTime.split(':');
  const [eh, em] = slot.endTime.split(':');

  const startUtc = `${day.year}${day.month}${day.day}T${sh.padStart(2, '0')}${sm.padStart(2, '0')}00`;
  const endUtc = `${day.year}${day.month}${day.day}T${eh.padStart(2, '0')}${em.padStart(2, '0')}00`;

  const details = [
    `Môn học: ${slot.subjectName} (${slot.periodName})`,
    `Giáo viên: ${slot.teacherName}`,
    `Phòng học: ${slot.roomName}`,
    slot.teacherInstructions ? `Dặn dò: ${slot.teacherInstructions}` : '',
    slot.testInfo ? `Kiểm tra: ${slot.testInfo.testName}` : ''
  ].filter(Boolean).join('\n');

  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `[SOMS] ${slot.subjectName} - ${slot.periodName}`,
    dates: `${startUtc}/${endUtc}`,
    details: details,
    location: slot.roomName,
    ctz: 'Asia/Ho_Chi_Minh'
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}
